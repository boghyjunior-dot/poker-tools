import { describe, expect, it } from 'vitest'
import {
  DRILL_SPOTS,
  dealRound,
  parseCardToken,
  priceOf,
  requiredEquityFor,
  solveDrill,
  villainRangeOf,
} from './equityDrill'
import { EQUITY_PRESET_RANGES } from './predefinedRanges'

describe('reading a drill spot', () => {
  it('parses a card the way people write one', () => {
    expect(parseCardToken('As')).toEqual({ rank: 0, suit: 's' })
    expect(parseCardToken('2c')).toEqual({ rank: 12, suit: 'c' })
    expect(parseCardToken('td')).toEqual({ rank: 4, suit: 'd' })
  })

  it('refuses anything that is not a card rather than guessing one', () => {
    for (const bad of ['', 'A', 'Axs', 'Xs', 'Ax', '  ', '10s']) {
      expect(parseCardToken(bad), bad).toBeNull()
    }
  })

  it('prices the call off the pot', () => {
    expect(requiredEquityFor({ ...DRILL_SPOTS[0], pot: 3000, call: 1000 })).toBeCloseTo(25, 6)
    expect(priceOf({ ...DRILL_SPOTS[0], pot: 3000, call: 1000 })).toBe('3.0 : 1')
  })
})

describe('the authored drill', () => {
  it('has a hundred spots, each with a range that exists', () => {
    expect(DRILL_SPOTS).toHaveLength(100)
    for (const spot of DRILL_SPOTS) {
      expect(
        EQUITY_PRESET_RANGES.some((preset) => preset.id === spot.villain),
        `${spot.id}: ${spot.villain}`,
      ).toBe(true)
      expect(villainRangeOf(spot), spot.id).not.toBeNull()
    }
  })

  it('deals every hand out of one deck', () => {
    for (const spot of DRILL_SPOTS) {
      const [a, b] = spot.hand.map(parseCardToken)
      expect(a, `${spot.id} first card`).not.toBeNull()
      expect(b, `${spot.id} second card`).not.toBeNull()
      expect(a).not.toEqual(b)
    }
  })

  it('gives every spot a price worth asking about', () => {
    for (const spot of DRILL_SPOTS) {
      expect(spot.pot, spot.id).toBeGreaterThan(0)
      expect(spot.call, spot.id).toBeGreaterThan(0)
      const needed = requiredEquityFor(spot)
      expect(needed, spot.id).toBeGreaterThan(5)
      expect(needed, spot.id).toBeLessThan(60)
    }
  })

  it('has unique ids, so the score cannot double-count one', () => {
    const ids = DRILL_SPOTS.map((spot) => spot.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('never asks the same hand against the same range twice', () => {
    const pairs = DRILL_SPOTS.map((spot) => `${spot.hand.join('')}|${spot.villain}`)
    expect(new Set(pairs).size).toBe(pairs.length)
  })

  it('does not always cost the same to call', () => {
    // A pool where four spots in five cost 800 chips reads as a generator
    // rather than as a tournament, whatever the equities behind it say.
    const calls = new Set(DRILL_SPOTS.map((spot) => spot.call))
    expect(calls.size).toBeGreaterThan(8)
    const commonest = Math.max(
      ...[...calls].map((c) => DRILL_SPOTS.filter((s) => s.call === c).length),
    )
    expect(commonest).toBeLessThan(DRILL_SPOTS.length / 3)
  })

  it('says nothing in the blurb that gives the answer away', () => {
    for (const spot of DRILL_SPOTS) {
      expect(spot.blurb, spot.id).not.toMatch(/\b(call it|fold it|is a call|is a fold)\b/i)
      expect(spot.blurb.length, spot.id).toBeGreaterThan(20)
    }
  })

  // The one that matters. A question whose answer sits inside the sampling
  // error is a coin flip being marked right or wrong, and the player has no
  // way to tell it apart from a question they got wrong fairly.
  it.each(DRILL_SPOTS)('$id is decided, not a coin flip', (spot) => {
    const solved = solveDrill(spot, 60_000)
    const gap = Math.abs(solved.equity - solved.needed)
    expect(solved.tooClose, `${spot.id} sits within the margin`).toBe(false)
    expect(gap, `${spot.id} is only ${gap.toFixed(1)}pts clear`).toBeGreaterThan(2.5)
  }, 30_000)

  it('is close everywhere, not just decided', () => {
    // The pool is meant to be hard. A spot twenty points clear of its price
    // is a free mark and teaches nothing, so nothing in here is allowed to
    // be one — bar the opening ten, which were written to be read rather
    // than searched for.
    const searched = DRILL_SPOTS.filter((spot) => Number(spot.id.slice(1)) > 10)
    expect(searched).toHaveLength(90)
    for (const spot of searched) {
      const solved = solveDrill(spot, 60_000)
      const gap = Math.abs(solved.equity - solved.needed)
      expect(gap, `${spot.id} is ${gap.toFixed(1)}pts clear`).toBeLessThan(8)
    }
  }, 240_000)

  it('is not answerable by always saying the same thing', () => {
    // Both answers have to be worth considering, or the drill teaches a
    // reflex. Across a hundred spots that means a near-even split, not just
    // a few of each.
    const verdicts = DRILL_SPOTS.map((spot) => solveDrill(spot, 20_000).enough)
    const calls = verdicts.filter(Boolean).length
    expect(calls).toBeGreaterThan(DRILL_SPOTS.length * 0.4)
    expect(calls).toBeLessThan(DRILL_SPOTS.length * 0.6)
  }, 240_000)
})

describe('solving a spot that cannot be solved', () => {
  it('says so rather than inventing an answer', () => {
    const broken = solveDrill({ ...DRILL_SPOTS[0], villain: 'no-such-range' })
    expect(broken.tooClose).toBe(true)
    expect(broken.iterations).toBe(0)
    const badHand = solveDrill({ ...DRILL_SPOTS[0], hand: ['Zz', 'Kd'] })
    expect(badHand.iterations).toBe(0)
  })
})

describe('dealing a round', () => {
  // A fixed sequence, so a round can be asserted rather than described.
  const counting = () => {
    let i = 0
    return () => ((i = (i + 37) % 97) / 97)
  }

  it('deals the size asked for', () => {
    expect(dealRound(DRILL_SPOTS, 10, counting())).toHaveLength(10)
    expect(dealRound(DRILL_SPOTS, 1, counting())).toHaveLength(1)
  })

  it('never deals the same spot twice in a round', () => {
    for (let run = 0; run < 25; run++) {
      const round = dealRound(DRILL_SPOTS, 12)
      expect(new Set(round.map((spot) => spot.id)).size).toBe(round.length)
    }
  })

  it('deals only spots that are in the pool', () => {
    const ids = new Set(DRILL_SPOTS.map((spot) => spot.id))
    for (const spot of dealRound(DRILL_SPOTS, 20)) expect(ids.has(spot.id)).toBe(true)
  })

  it('gives the same round back for the same randomness', () => {
    const once = dealRound(DRILL_SPOTS, 10, counting())
    const twice = dealRound(DRILL_SPOTS, 10, counting())
    expect(once.map((spot) => spot.id)).toEqual(twice.map((spot) => spot.id))
  })

  it('reaches past the opening ten', () => {
    // The reason the round exists. Walking the pool in order would mean the
    // first ten every time and the other ninety never.
    const seen = new Set<string>()
    for (let run = 0; run < 40; run++) {
      for (const spot of dealRound(DRILL_SPOTS, 10)) seen.add(spot.id)
    }
    expect(seen.size).toBeGreaterThan(60)
  })

  it('cannot be asked for more than there is', () => {
    expect(dealRound(DRILL_SPOTS, 500)).toHaveLength(DRILL_SPOTS.length)
    expect(dealRound(DRILL_SPOTS, 0)).toEqual([])
    expect(dealRound(DRILL_SPOTS, -3)).toEqual([])
    expect(dealRound([], 10)).toEqual([])
  })

  it('leaves the pool alone', () => {
    const before = DRILL_SPOTS.map((spot) => spot.id)
    dealRound(DRILL_SPOTS, 10)
    expect(DRILL_SPOTS.map((spot) => spot.id)).toEqual(before)
  })
})
