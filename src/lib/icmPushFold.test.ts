import { describe, expect, it } from 'vitest'
import { payoutStructure } from './icm'
import {
  callValues,
  icmCallChart,
  icmCallPrice,
  icmNash,
  icmShoveChart,
  shoveOutcomes,
  shoveValues,
} from './icmPushFold'
import { flattenRange } from './preflopEquityTable'
import { PERCENT_RANGES, getPredefinedRange, parsePredefinedRange } from './predefinedRanges'
import type { RangeCellStates } from './equityRange'
import {
  buildCallSpot,
  buildSpot,
  callPrice,
  shoveChart,
  solveNash,
  type AnteMode,
} from './pushFold'

const WINNER_TAKES_ALL = [100]
const SNG = [50, 30, 20]
const NO_ANTE = { ante: 0, anteMode: 'none' as AnteMode }

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0)

function preset(id: string): Float64Array {
  const range = PERCENT_RANGES.find((entry) => entry.id === id) ?? getPredefinedRange(id)
  if (!range) throw new Error()
  return flattenRange(parsePredefinedRange(range) as RangeCellStates)
}

function callers(id: string, count: number) {
  const range = preset(id)
  return Array.from({ length: count }, () => range)
}

describe('the outcomes a shove leaves behind', () => {
  it('moves chips without making or losing any', () => {
    // Every branch has to add up to the chips that were on the table, or the
    // prize equity of the branches is being read off a different tournament.
    const spot = buildSpot({ players: 4, heroPosition: 'BTN', heroStack: 12, ...NO_ANTE })
    const chips = sum(spot.seats!.map((seat) => seat.stack))
    const outcomes = shoveOutcomes(spot)
    const branches = [outcomes.heroFolds, outcomes.foldOut, ...outcomes.win, ...outcomes.lose]
    for (const branch of branches) expect(sum(branch)).toBeCloseTo(chips, 9)
  })

  it('leaves nobody with less than nothing', () => {
    const spot = buildSpot({
      players: 3,
      heroPosition: 'BTN',
      heroStack: 25,
      stacks: { SB: 4, BB: 6 },
      ante: 1,
      anteMode: 'each',
    })
    const outcomes = shoveOutcomes(spot)
    for (const branch of [outcomes.heroFolds, outcomes.foldOut, ...outcomes.win, ...outcomes.lose]) {
      for (const stack of branch) expect(stack).toBeGreaterThanOrEqual(0)
    }
  })

  it('busts the caller when hero wins and hero when the caller wins', () => {
    const spot = buildSpot({ players: 2, heroPosition: 'SB', heroStack: 10, ...NO_ANTE })
    const outcomes = shoveOutcomes(spot)
    expect(outcomes.win[0][1]).toBe(0)
    expect(outcomes.lose[0][0]).toBe(0)
  })

  it('pays the shove back when hero is covered', () => {
    // Hero has 30 against a 10, so a lost all-in leaves hero with 20 and the
    // caller with their double-up, not with hero's whole stack.
    const spot = buildSpot({
      players: 2,
      heroPosition: 'SB',
      heroStack: 30,
      stacks: { BB: 10 },
      ...NO_ANTE,
    })
    const outcomes = shoveOutcomes(spot)
    expect(outcomes.lose[0][0]).toBeCloseTo(20, 9)
    expect(outcomes.lose[0][1]).toBeCloseTo(20, 9)
  })
})

describe('one prize means chips and money agree', () => {
  it('scores every shove at the same sign as chip EV', () => {
    // With a single payout, prize equity is chip share times a hundred, so
    // the two charts have to pick exactly the same hands. If they ever
    // disagree, one of the two is wrong about the spot.
    const spot = buildSpot({ players: 3, heroPosition: 'BTN', heroStack: 11, ...NO_ANTE })
    const ranges = callers('top-15', 2)
    const chips = shoveChart(spot, ranges)
    const money = icmShoveChart(spot, ranges, WINNER_TAKES_ALL)
    expect(money.shovePct).toBeCloseTo(chips.shovePct, 9)
    money.cells.forEach((cell, index) => {
      expect(cell.shove, cell.label).toBe(chips.cells[index].shove)
    })
  })

  it('scales chip EV by what a chip is worth', () => {
    const spot = buildSpot({ players: 3, heroPosition: 'BTN', heroStack: 11, ...NO_ANTE })
    const ranges = callers('top-15', 2)
    const chips = shoveChart(spot, ranges)
    const money = icmShoveChart(spot, ranges, WINNER_TAKES_ALL)
    const perChip = 100 / sum(spot.seats!.map((seat) => seat.stack))
    money.cells.forEach((cell, index) => {
      expect(cell.evPool, cell.label).toBeCloseTo(chips.cells[index].evBb * perChip, 9)
    })
  })

  it('asks a call for the same equity the pot odds do', () => {
    const spot = buildCallSpot({
      players: 4,
      heroPosition: 'BB',
      shoverPosition: 'CO',
      heroStack: 14,
      shoverStack: 9,
      ...NO_ANTE,
    })
    const price = icmCallPrice(spot, WINNER_TAKES_ALL)
    expect(price.requiredEquityPct).toBeCloseTo(price.chipRequiredEquityPct, 9)
    expect(price.riskPremiumPct).toBeCloseTo(0, 9)
    expect(price.bubbleFactor).toBeCloseTo(1, 9)
  })
})

describe('heads-up for the whole tournament has no premium', () => {
  it('prices a call in chips however flat the two prizes are', () => {
    // Two players and two prizes make equity an affine function of chips, so
    // there is nothing for ICM to bend. A tool that shows a premium here is
    // double-counting something, and it is the easiest mistake to make.
    const spot = buildCallSpot({
      players: 2,
      heroPosition: 'BB',
      shoverPosition: 'SB',
      heroStack: 10,
      shoverStack: 10,
      ...NO_ANTE,
    })
    for (const payouts of [[65, 35], [55, 45], [90, 10]]) {
      const price = icmCallPrice(spot, payouts)
      expect(price.riskPremiumPct, payouts.join('/')).toBeCloseTo(0, 9)
    }
  })

  it('solves to the same two ranges as chips do', () => {
    const spot = buildSpot({ players: 2, heroPosition: 'SB', heroStack: 10, ...NO_ANTE })
    const chips = solveNash(spot, { rounds: 300 })
    const money = icmNash(spot, [65, 35], { rounds: 300 })
    expect(money.shovePct).toBeCloseTo(chips.shovePct, 6)
    expect(money.callPct).toBeCloseTo(chips.callPct, 6)
  })
})

describe('the price of a call under ICM', () => {
  it('matches the worked example', () => {
    // Three handed, ten big blinds each, paying 50/30/20. The button folds,
    // the small blind shoves, hero is the big blind. Done by hand:
    //   fold  -> stacks 10/11/9, hero's ICM equity 32.236842
    //   call and win  -> 10/0/20, the small blind takes third      43.333333
    //   call and lose -> 10/20/0, hero takes third                 20
    //   needs (32.236842 - 20) / (43.333333 - 20) = 52.4436%
    // against 9 into 20 in chips, which is 45%. The bubble factor is the
    // same two numbers per chip: (12.236842 / 9) / (11.096491 / 11), or
    // 1.3478 - every chip hero risks costs a third more than a chip won pays.
    const spot = buildCallSpot({
      players: 3,
      heroPosition: 'BB',
      shoverPosition: 'SB',
      heroStack: 10,
      shoverStack: 10,
      stacks: { BTN: 10 },
      ...NO_ANTE,
    })
    const values = callValues(spot, SNG)
    expect(values.fold).toBeCloseTo(32.236842, 6)
    expect(values.win).toBeCloseTo(43.333333, 6)
    expect(values.lose).toBeCloseTo(20, 9)

    const price = icmCallPrice(spot, SNG)
    expect(price.chipRequiredEquityPct).toBeCloseTo(45, 9)
    expect(price.requiredEquityPct).toBeCloseTo(52.443609, 6)
    expect(price.riskPremiumPct).toBeCloseTo(7.443609, 6)
    expect(price.bubbleFactor).toBeCloseTo(1.3478261, 6)
  })

  it('charges more the closer the money gets', () => {
    // The same call on a bubble that pays four of five, then three of five,
    // then two: every place that stops being paid is a place hero can no
    // longer ladder into, so busting costs more each time.
    const premiums = [
      [30, 25, 23, 22],
      [40, 32, 28],
      [60, 40],
    ].map((payouts) => {
      const spot = buildCallSpot({
        players: 5,
        heroPosition: 'BB',
        shoverPosition: 'CO',
        heroStack: 12,
        shoverStack: 12,
        stacks: { HJ: 12, BTN: 12, SB: 12 },
        ...NO_ANTE,
      })
      return icmCallPrice(spot, payouts).riskPremiumPct
    })
    expect(premiums[0]).toBeGreaterThan(0)
    for (let i = 1; i < premiums.length; i++) {
      expect(premiums[i], `step ${i}`).toBeLessThan(premiums[i - 1])
    }
  })

  it('charges a real bubble about what a bubble charges', () => {
    // Five left and four paid, everyone on ten big blinds: the spot every
    // ICM tool is shown off with. Published bubble factors for it sit around
    // two and a half, and a call that wants 44% in chips wants nearer 65%
    // in money. If this number ever drifts, the model has moved.
    const spot = buildCallSpot({
      players: 5,
      heroPosition: 'BB',
      shoverPosition: 'CO',
      heroStack: 10,
      shoverStack: 10,
      stacks: { HJ: 10, BTN: 10, SB: 10 },
      ...NO_ANTE,
    })
    const price = icmCallPrice(spot, [40, 25, 18, 17])
    expect(price.chipRequiredEquityPct).toBeCloseTo(43.902439, 6)
    expect(price.requiredEquityPct).toBeGreaterThan(60)
    expect(price.requiredEquityPct).toBeLessThan(70)
    expect(price.bubbleFactor).toBeGreaterThan(2)
    expect(price.bubbleFactor).toBeLessThan(3)
  })

  it('finds no premium in a payout that is already flat', () => {
    // Three players and prizes of 34/33/33 make equity thirty-three plus the
    // chip share — affine, so there is nothing to bend and the premium is
    // exactly zero. Worth pinning: it is the one flat structure that is not
    // a satellite, and a model that fudges it would hide the fudge here.
    const spot = buildCallSpot({
      players: 3,
      heroPosition: 'BB',
      shoverPosition: 'SB',
      heroStack: 15,
      shoverStack: 15,
      stacks: { BTN: 15 },
      ...NO_ANTE,
    })
    const price = icmCallPrice(spot, [34, 33, 33])
    expect(price.riskPremiumPct).toBeCloseTo(0, 9)
    expect(price.bubbleFactor).toBeCloseTo(1, 9)
  })

  it('charges a covered stack more than a covering one', () => {
    // The reason a big stack can bully a bubble. Calling with 50 against a 10
    // cannot end hero's tournament, so hero risks almost nothing; calling
    // with 10 against a 10 risks all of it.
    const covered = buildCallSpot({
      players: 4,
      heroPosition: 'BB',
      shoverPosition: 'BTN',
      heroStack: 10,
      shoverStack: 10,
      stacks: { CO: 10, SB: 10 },
      ...NO_ANTE,
    })
    const covering = buildCallSpot({
      players: 4,
      heroPosition: 'BB',
      shoverPosition: 'BTN',
      heroStack: 50,
      shoverStack: 10,
      stacks: { CO: 10, SB: 10 },
      ...NO_ANTE,
    })
    expect(icmCallPrice(covering, SNG).riskPremiumPct).toBeLessThan(
      icmCallPrice(covered, SNG).riskPremiumPct,
    )
    expect(icmCallPrice(covering, SNG).bubbleFactor).toBeLessThan(
      icmCallPrice(covered, SNG).bubbleFactor,
    )
  })

  it('stops a satellite seat from being called off', () => {
    // Five left, four seats, all paying the same. Hero and the shover are
    // both huge and the other three are a hand from busting, so hero's seat
    // is as good as won by folding. Winning the pot adds nothing — there is
    // no prize above a seat — and losing it gives the seat away, which is
    // the one spot in poker where no hand is a call.
    const spot = buildCallSpot({
      players: 5,
      heroPosition: 'BB',
      shoverPosition: 'CO',
      heroStack: 40,
      shoverStack: 40,
      stacks: { HJ: 1, BTN: 1, SB: 1 },
      ...NO_ANTE,
    })
    const price = icmCallPrice(spot, payoutStructure('satellite')!.payouts)
    expect(price.requiredEquityPct).toBeGreaterThan(90)
    expect(price.bubbleFactor).toBeGreaterThan(10)

    const chart = icmCallChart(spot, preset('top-20'), [25, 25, 25, 25])
    expect(chart.callPct).toBe(0)
    expect(chart.chipCallPct).toBeGreaterThan(5)
  })

  it('narrows the calling range it draws', () => {
    const spot = buildCallSpot({
      players: 4,
      heroPosition: 'BB',
      shoverPosition: 'BTN',
      heroStack: 12,
      shoverStack: 12,
      stacks: { CO: 12, SB: 12 },
      ...NO_ANTE,
    })
    const chart = icmCallChart(spot, preset('top-30'), SNG)
    expect(chart.callPct).toBeLessThan(chart.chipCallPct)
    expect(chart.callPct).toBeGreaterThan(0)
  })
})

describe('shoving under ICM', () => {
  it('tightens a shove when there is a ladder to fall down', () => {
    const spot = buildSpot({
      players: 4,
      heroPosition: 'CO',
      heroStack: 12,
      stacks: { BTN: 12, SB: 12, BB: 12 },
      ...NO_ANTE,
    })
    const ranges = callers('top-15', 3)
    const chips = shoveChart(spot, ranges)
    const money = icmShoveChart(spot, ranges, SNG)
    expect(money.shovePct).toBeLessThan(chips.shovePct)
    expect(money.shovePct).toBeGreaterThan(0)
  })

  it('tightens it further the shorter the stacks behind', () => {
    // Shoving into stacks that can bust hero is the expensive version; the
    // same shove into stacks hero covers is nearly free.
    const atRisk = buildSpot({
      players: 3,
      heroPosition: 'BTN',
      heroStack: 12,
      stacks: { SB: 30, BB: 30 },
      ...NO_ANTE,
    })
    const safe = buildSpot({
      players: 3,
      heroPosition: 'BTN',
      heroStack: 30,
      stacks: { SB: 12, BB: 12 },
      ...NO_ANTE,
    })
    const ranges = callers('top-15', 2)
    expect(icmShoveChart(atRisk, ranges, SNG).shovePct).toBeLessThan(
      icmShoveChart(safe, ranges, SNG).shovePct,
    )
  })

  it('still shoves everything when folding is worth nothing', () => {
    // One big blind left and three places paid: hero is all in next hand
    // whatever happens, so there is no tournament life left to protect.
    const spot = buildSpot({
      players: 3,
      heroPosition: 'BTN',
      heroStack: 1,
      stacks: { SB: 20, BB: 20 },
      ...NO_ANTE,
    })
    const chart = icmShoveChart(spot, callers('top-40', 2), SNG)
    expect(chart.shovePct).toBeGreaterThan(95)
  })

  it('reports folding as worth something, unlike chip EV', () => {
    const spot = buildSpot({ players: 4, heroPosition: 'CO', heroStack: 12, ...NO_ANTE })
    const chart = icmShoveChart(spot, callers('top-15', 3), SNG)
    expect(chart.foldValue).toBeGreaterThan(0)
    expect(chart.values.lose[0]).toBeLessThan(chart.foldValue)
    expect(chart.values.win[0]).toBeGreaterThan(chart.foldValue)
    expect(chart.values.foldOut).toBeGreaterThan(chart.foldValue)
  })
})

describe('solving a spot in money', () => {
  it('tightens the caller more than the shover', () => {
    // The point of solving rather than charting: hero's shove barely moves
    // because the caller behind has a premium too, and a tighter caller is
    // what pays for a wide shove.
    const spot = buildSpot({
      players: 3,
      heroPosition: 'SB',
      heroStack: 10,
      stacks: { BTN: 10, BB: 10 },
      ...NO_ANTE,
    })
    const chips = solveNash(spot, { rounds: 300 })
    const money = icmNash(spot, SNG, { rounds: 300 })
    expect(money.callPct).toBeLessThan(chips.callPct)
    expect(chips.callPct - money.callPct).toBeGreaterThan(money.shovePct - chips.shovePct)
  })

  it('settles down', () => {
    const spot = buildSpot({
      players: 3,
      heroPosition: 'SB',
      heroStack: 10,
      stacks: { BTN: 10, BB: 10 },
      ...NO_ANTE,
    })
    const money = icmNash(spot, SNG, { rounds: 400 })
    expect(money.drift).toBeLessThan(0.01)
    expect(money.shovePct).toBeGreaterThan(0)
    expect(money.callPct).toBeGreaterThan(0)
  })

  it('refuses a spot with more than one player behind', () => {
    const spot = buildSpot({ players: 4, heroPosition: 'CO', heroStack: 10, ...NO_ANTE })
    expect(() => icmNash(spot, SNG)).toThrow(/one player behind/)
  })
})

describe('what it refuses to guess', () => {
  it('will not price a spot that has no table' , () => {
    const spot = { heroStack: 10, heroPosted: 0.5, deadChips: 0, opponents: [] }
    expect(() => shoveValues(spot, SNG)).toThrow(/whole table/)
  })

  it('will not price a call without knowing who shoved', () => {
    const spot = {
      heroStack: 10,
      heroPosted: 1,
      shove: 10,
      deadChips: 0,
      seats: [{ label: 'SB', stack: 10, posted: 0.5 }, { label: 'BB', stack: 10, posted: 1 }],
      heroIndex: 1,
    }
    expect(() => callValues(spot, SNG)).toThrow(/who shoved/)
  })

  it('falls back to chips when there is no money on the table', () => {
    const spot = buildCallSpot({
      players: 3,
      heroPosition: 'BB',
      shoverPosition: 'SB',
      heroStack: 10,
      shoverStack: 10,
      ...NO_ANTE,
    })
    const price = icmCallPrice(spot, [])
    expect(price.requiredEquityPct).toBeCloseTo(callPrice(spot).requiredEquityPct, 9)
    expect(price.riskPremiumPct).toBe(0)
  })
})
