import { describe, expect, it } from 'vitest'
import {
  analyzeKelly,
  growthAtBuyIn,
  growthRate,
  kellyFraction,
  outcomesFor,
  zeroGrowthFraction,
  type KellyConfig,
} from './kelly'

const BASE: KellyConfig = {
  bankroll: 5000,
  roiPct: 20,
  fieldSize: 1000,
  itmPct: 15,
  feePct: 8,
}

const at = (overrides: Partial<KellyConfig> = {}) => ({ ...BASE, ...overrides })

describe('the outcome distribution', () => {
  it('is a distribution', () => {
    const { outcomes } = outcomesFor(BASE)
    const total = outcomes.reduce((sum, outcome) => sum + outcome.p, 0)
    expect(total).toBeCloseTo(1, 10)
    for (const outcome of outcomes) expect(outcome.p).toBeGreaterThanOrEqual(0)
  })

  it('has the ROI that was asked for', () => {
    // The invariant that ties this module to the variance model: if the mean
    // return were not the entered ROI, every Kelly number here would be
    // sizing a different player from the one the tier cards size.
    for (const roiPct of [3, 10, 20, 45]) {
      const { outcomes } = outcomesFor(at({ roiPct }))
      const mean = outcomes.reduce((sum, outcome) => sum + outcome.p * outcome.r, 0)
      expect(mean, `${roiPct}%`).toBeCloseTo(roiPct / 100, 6)
    }
  })

  it('loses the whole stake most of the time', () => {
    const { outcomes, itmProbability } = outcomesFor(BASE)
    const bust = outcomes.find((outcome) => outcome.r === -1)
    expect(bust).toBeDefined()
    expect(bust?.p).toBeCloseTo(1 - itmProbability, 10)
    expect(bust?.p).toBeGreaterThan(0.5)
  })

  it('pays a win many times the entry', () => {
    const { outcomes } = outcomesFor(BASE)
    expect(outcomes[0].r).toBeGreaterThan(100)
  })
})

describe('the Kelly fraction', () => {
  it('is where growth peaks', () => {
    const { outcomes } = outcomesFor(BASE)
    const fraction = kellyFraction(outcomes)
    const peak = growthRate(outcomes, fraction)
    // Swept rather than asserted against a number, because "it is the
    // maximum" is the whole claim and a hard-coded figure would only be
    // testing that the arithmetic has not changed.
    for (let i = 1; i <= 400; i += 1) {
      const other = (i / 400) * fraction * 4
      expect(growthRate(outcomes, other)).toBeLessThanOrEqual(peak + 1e-12)
    }
  })

  it('grows with the edge', () => {
    const fractions = [3, 5, 10, 20, 40].map((roiPct) =>
      kellyFraction(outcomesFor(at({ roiPct })).outcomes),
    )
    for (let i = 1; i < fractions.length; i += 1) {
      expect(fractions[i]).toBeGreaterThan(fractions[i - 1])
    }
  })

  it('shrinks as the field grows', () => {
    // Same edge, more variance: a 5,000-runner field pays its edge out in
    // rarer, bigger lumps, and Kelly wants a smaller slice of the roll on each.
    const fractions = [180, 1000, 5000, 20_000].map((fieldSize) =>
      kellyFraction(outcomesFor(at({ fieldSize })).outcomes),
    )
    for (let i = 1; i < fractions.length; i += 1) {
      expect(fractions[i]).toBeLessThan(fractions[i - 1])
    }
  })

  it('is nothing at all without an edge', () => {
    for (const roiPct of [0, -5, -40]) {
      expect(kellyFraction(outcomesFor(at({ roiPct })).outcomes), `${roiPct}%`).toBe(0)
    }
  })

  it('never stakes the whole roll', () => {
    // A 300% ROI is not a real player, but the clamp has to hold for one:
    // staking everything on a tournament you lose 70% of the time is ruin
    // with extra steps, and Kelly has to say so rather than overflow.
    for (const roiPct of [100, 300, 2000]) {
      const fraction = kellyFraction(outcomesFor(at({ roiPct })).outcomes)
      expect(fraction, `${roiPct}%`).toBeLessThan(1)
      expect(fraction).toBeGreaterThan(0)
    }
  })

  it('leaves the roll solvent at every stake it allows', () => {
    const { outcomes } = outcomesFor(BASE)
    const fraction = kellyFraction(outcomes)
    expect(growthRate(outcomes, fraction)).toBeGreaterThan(0)
    expect(Number.isFinite(growthRate(outcomes, fraction))).toBe(true)
  })
})

describe('the zero-growth point', () => {
  it('is where growth runs out', () => {
    const { outcomes } = outcomesFor(BASE)
    const kelly = kellyFraction(outcomes)
    const zero = zeroGrowthFraction(outcomes, kelly)
    expect(zero).toBeGreaterThan(kelly)
    expect(growthRate(outcomes, zero)).toBeCloseTo(0, 6)
    expect(growthRate(outcomes, zero * 1.1)).toBeLessThan(0)
    expect(growthRate(outcomes, zero * 0.9)).toBeGreaterThan(0)
  })

  it('sits around twice the Kelly stake', () => {
    // The textbook result for a symmetric bet is exactly twice; a tournament
    // is nothing like symmetric, so this checks the shape survives the skew
    // rather than checking the textbook.
    for (const fieldSize of [180, 1000, 5000]) {
      const { outcomes } = outcomesFor(at({ fieldSize }))
      const kelly = kellyFraction(outcomes)
      const ratio = zeroGrowthFraction(outcomes, kelly) / kelly
      expect(ratio, `${fieldSize}`).toBeGreaterThan(2)
      expect(ratio, `${fieldSize}`).toBeLessThan(2.6)
    }
  })

  it('is nothing without an edge', () => {
    expect(zeroGrowthFraction(outcomesFor(at({ roiPct: -5 })).outcomes, 0)).toBe(0)
  })
})

describe('the stakes a player is handed', () => {
  it('reads the same in buy-ins as in cash', () => {
    const result = analyzeKelly(BASE)
    for (const stake of [result.full, result.half, result.quarter]) {
      // buyIn is floored for display, so the two agree to within that floor.
      expect(BASE.bankroll / stake.buyIn).toBeGreaterThanOrEqual(stake.buyInsDeep - 1)
      expect(stake.entryCost).toBeCloseTo(stake.buyIn * 1.08, 0)
    }
  })

  it('halves the stake rather than the buy-ins', () => {
    const result = analyzeKelly(BASE)
    expect(result.half.fraction).toBeCloseTo(result.full.fraction / 2, 12)
    // Which doubles the number of buy-ins. Worth pinning, because "half
    // Kelly" sounds like a smaller requirement and is a larger one.
    expect(result.half.buyInsDeep).toBeCloseTo(result.full.buyInsDeep * 2, 6)
  })

  it('keeps most of the growth at half the stake', () => {
    // The reason fractional Kelly is the practical answer: the top of the
    // curve is flat, so halving the stake costs around a fifth of the growth.
    const result = analyzeKelly(BASE)
    expect(result.half.growthShare).toBeGreaterThan(0.7)
    expect(result.half.growthShare).toBeLessThan(0.85)
    expect(result.quarter.growthShare).toBeLessThan(result.half.growthShare)
  })

  it('has nothing to offer a losing player', () => {
    const result = analyzeKelly(at({ roiPct: -10 }))
    expect(result.hasEdge).toBe(false)
    expect(result.full.buyIn).toBe(0)
    expect(result.full.doubling).toBeNull()
    expect(result.zeroGrowth.buyIn).toBe(0)
  })

  it('quotes a doubling time only when the roll doubles', () => {
    const result = analyzeKelly(BASE)
    expect(result.full.doubling).toBeGreaterThan(0)
    expect(result.zeroGrowth.doubling).toBeNull()
  })

  it('scales with the roll and nothing else', () => {
    // The fraction is a property of the games, not of the account: ten times
    // the bankroll is ten times the buy-in and the same advice.
    const small = analyzeKelly(at({ bankroll: 500 }))
    const large = analyzeKelly(at({ bankroll: 50_000 }))
    expect(large.full.fraction).toBeCloseTo(small.full.fraction, 12)
    expect(large.full.entryCost).toBeCloseTo(small.full.entryCost * 100, 6)
  })

  it('draws a curve that brackets the peak and crosses zero', () => {
    const result = analyzeKelly(BASE)
    expect(result.curve.length).toBeGreaterThan(20)
    const best = result.curve.reduce((a, b) => (b.growth > a.growth ? b : a))
    expect(best.fraction).toBeCloseTo(result.full.fraction, 3)
    expect(result.curve[result.curve.length - 1].growth).toBeLessThan(0)
    expect(result.curve.every((point) => point.buyIn >= 0)).toBe(true)
  })

  it('ends the curve as far below the line as the peak is above it', () => {
    // So the chart needs no clipping and no second y scale: both halves of
    // the shape are drawn at the same size, which is the only way the
    // steepness of the right-hand side means anything.
    const result = analyzeKelly(BASE)
    const last = result.curve[result.curve.length - 1]
    expect(last.growth).toBeCloseTo(-result.full.growth, 6)
    expect(result.curve[0]).toEqual({ fraction: 0, buyIn: 0, growth: 0 })
  })

  it('has no curve to draw for a player with no edge', () => {
    const result = analyzeKelly(at({ roiPct: -10 }))
    expect(result.curve.every((point) => point.fraction === 0)).toBe(true)
  })
})

describe('growth at a buy-in somebody names', () => {
  it('agrees with the fraction it stands for', () => {
    const result = analyzeKelly(BASE)
    const direct = growthAtBuyIn(result.outcomes, BASE.bankroll, BASE.feePct, 22)
    const fraction = (22 * 1.08) / BASE.bankroll
    expect(direct).toBeCloseTo(growthRate(result.outcomes, fraction), 12)
  })

  it('turns negative above the zero-growth buy-in', () => {
    const result = analyzeKelly(BASE)
    const edge = result.zeroGrowth.buyIn
    expect(growthAtBuyIn(result.outcomes, BASE.bankroll, BASE.feePct, edge * 0.5)).toBeGreaterThan(0)
    expect(growthAtBuyIn(result.outcomes, BASE.bankroll, BASE.feePct, edge * 1.5)).toBeLessThan(0)
  })

  it('says nothing rather than something wrong for a missing buy-in', () => {
    const result = analyzeKelly(BASE)
    expect(growthAtBuyIn(result.outcomes, BASE.bankroll, BASE.feePct, 0)).toBe(0)
    expect(growthAtBuyIn(result.outcomes, 0, BASE.feePct, 22)).toBe(0)
  })
})

describe('the fee', () => {
  it('shrinks the buy-in you can afford', () => {
    // Same edge after the fee, so the stake is the same share of the roll —
    // but more of that share is rake, so the buy-in behind it is smaller.
    const free = analyzeKelly(at({ feePct: 0 }))
    const raked = analyzeKelly(at({ feePct: 20 }))
    expect(raked.full.buyIn).toBeLessThan(free.full.buyIn)
  })
})
