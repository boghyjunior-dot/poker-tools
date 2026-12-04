import { describe, expect, it } from 'vitest'
import { ALL_CELLS } from './matrix'
import { CELL_COUNT, flattenRange } from './preflopEquityTable'
import { parsePredefinedRange, getPredefinedRange, PERCENT_RANGES } from './predefinedRanges'
import type { RangeCellStates } from './equityRange'
import {
  activeSeats,
  buildCallSpot,
  buildSpot,
  callChart,
  callPrice,
  foldOutGain,
  rangeWidthPct,
  shoveChart,
  shoveEv,
  shovingSeats,
  solveNash,
  type PushFoldSpot,

} from './pushFold'

function at(label: string): number {
  const found = ALL_CELLS.findIndex((cell) => cell.label === label)
  if (found === -1) throw new Error(`No such hand: ${label}`)
  return found
}

function preset(id: string): Float64Array {
  const range = PERCENT_RANGES.find((entry) => entry.id === id) ?? getPredefinedRange(id)
  if (!range) throw new Error(`No such preset: ${id}`)
  return flattenRange(parsePredefinedRange(range) as RangeCellStates)
}

function everything(): Float64Array {
  return new Float64Array(CELL_COUNT).fill(1)
}

/** Heads-up, hero in the small blind, no ante: the textbook push/fold spot. */
function headsUp(stack: number): PushFoldSpot {
  return buildSpot({ players: 2, heroPosition: 'SB', heroStack: stack, ante: 0, anteMode: 'none' })
}

describe('building a spot', () => {
  it('seats the short tables in the late positions', () => {
    expect(activeSeats(2)).toEqual(['SB', 'BB'])
    expect(activeSeats(3)).toEqual(['BTN', 'SB', 'BB'])
    expect(activeSeats(6)).toEqual(['LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'])
    expect(activeSeats(8)).toHaveLength(8)
  })

  it('never offers the big blind as a shoving seat', () => {
    // There is nobody behind the big blind to fold, so the decision this tool
    // answers does not exist there.
    for (const players of [2, 3, 6, 8]) {
      expect(shovingSeats(players)).not.toContain('BB')
      expect(shovingSeats(players)).toHaveLength(players - 1)
    }
    expect(() =>
      buildSpot({ players: 3, heroPosition: 'BB', heroStack: 10, ante: 0, anteMode: 'none' }),
    ).toThrow()
  })

  it('posts the blinds and leaves hero one opponent heads-up', () => {
    const spot = headsUp(10)
    expect(spot.heroPosted).toBe(0.5)
    expect(spot.deadChips).toBe(0)
    expect(spot.opponents).toHaveLength(1)
    expect(spot.opponents[0]).toEqual({ label: 'BB', stack: 10, posted: 1 })
    expect(foldOutGain(spot)).toBe(1)
  })

  it('leaves the folded blinds in the middle as dead money', () => {
    // Hero on the button has nobody behind but the blinds; from the big
    // blind's seat the small blind's half is dead money neither player owns.
    const spot = buildSpot({
      players: 3,
      heroPosition: 'SB',
      heroStack: 12,
      ante: 0,
      anteMode: 'none',
    })
    expect(spot.deadChips).toBe(0)
    const fromBigBlind = buildSpot({
      players: 8,
      heroPosition: 'BTN',
      heroStack: 12,
      ante: 0,
      anteMode: 'none',
    })
    // UTG through CO folded without posting; the blinds are still to act.
    expect(fromBigBlind.deadChips).toBe(0)
    expect(fromBigBlind.opponents.map((seat) => seat.label)).toEqual(['SB', 'BB'])
    expect(foldOutGain(fromBigBlind)).toBe(1.5)
  })

  it('puts a big-blind ante on the big blind and a table ante on everyone', () => {
    const bbAnte = buildSpot({
      players: 3,
      heroPosition: 'BTN',
      heroStack: 10,
      ante: 1,
      anteMode: 'bb',
    })
    expect(bbAnte.heroPosted).toBe(0)
    expect(bbAnte.opponents.find((seat) => seat.label === 'BB')?.posted).toBe(2)
    expect(foldOutGain(bbAnte)).toBe(2.5)

    const tableAnte = buildSpot({
      players: 4,
      heroPosition: 'CO',
      heroStack: 10,
      ante: 1,
      anteMode: 'each',
    })
    // A quarter each, hero's own included, and hero's quarter is not won back.
    expect(tableAnte.heroPosted).toBeCloseTo(0.25, 10)
    expect(foldOutGain(tableAnte)).toBeCloseTo(2.25, 10)
  })

  it('gives every seat the same stack as hero unless told otherwise', () => {
    const spot = buildSpot({
      players: 3,
      heroPosition: 'BTN',
      heroStack: 10,
      stacks: { BB: 4 },
      ante: 0,
      anteMode: 'none',
    })
    expect(spot.opponents.find((seat) => seat.label === 'SB')?.stack).toBe(10)
    expect(spot.opponents.find((seat) => seat.label === 'BB')?.stack).toBe(4)
  })
})

describe('the EV of shoving', () => {
  it('is the hand-worked number on a spot small enough to check', () => {
    // Heads-up, 10bb each, hero in the small blind against a caller who takes
    // exactly the top 20%. Worked out longhand:
    //   fold-out gain  = 1bb (the big blind)
    //   called         = 20% of the time for 10bb into a 20bb pot
    //   EV vs folding  = 0.8 x 1 + 0.2 x (eq x 20 - 10) + 0.5
    const spot = headsUp(10)
    const range = preset('top-20')
    const hero = at('72o')
    const result = shoveEv(hero, spot, [range])

    const called = result.calledPct / 100
    const equity = result.equityWhenCalledPct / 100
    const byHand = (1 - called) * 1 + called * (equity * 20 - 10) + 0.5

    expect(result.evBb).toBeCloseTo(byHand, 10)
    expect(result.foldOutPct + result.calledPct).toBeCloseTo(100, 10)
  })

  it('pays the dead money when everybody folds', () => {
    // Against a caller who folds everything, shoving wins the blinds every
    // time, so the EV is exactly what is in the middle.
    const spot = headsUp(10)
    const nobody = new Float64Array(CELL_COUNT)
    const result = shoveEv(at('72o'), spot, [nobody])
    expect(result.foldOutPct).toBe(100)
    expect(result.evBb).toBeCloseTo(foldOutGain(spot) + spot.heroPosted, 10)
  })

  it('breaks even with a coin flip against a caller who never folds', () => {
    // Every hand called, no fold equity: the only thing left is the showdown,
    // so a hand with exactly half the equity has to come out at zero.
    const spot = headsUp(10)
    const result = shoveEv(at('AA'), spot, [everything()])
    const equity = result.equityWhenCalledPct / 100
    expect(result.calledPct).toBeCloseTo(100, 6)
    expect(result.evBb).toBeCloseTo(equity * 20 - 10 + 0.5, 8)
  })

  it('likes aces more than anything else, at every depth', () => {
    for (const stack of [5, 10, 20, 40]) {
      const chart = shoveChart(headsUp(stack), [preset('top-20')])
      const sorted = [...chart.cells].sort((a, b) => b.evBb - a.evBb)
      expect(sorted[0].label, `${stack}bb`).toBe('AA')
    }
  })

  it('shoves wider the shorter hero gets', () => {
    const range = preset('top-20')
    const widths = [25, 20, 15, 10, 6, 3].map(
      (stack) => shoveChart(headsUp(stack), [range]).shovePct,
    )
    for (let i = 1; i < widths.length; i++) {
      expect(widths[i], `${widths}`).toBeGreaterThanOrEqual(widths[i - 1])
    }
    expect(widths[widths.length - 1]).toBeGreaterThan(90)
  })

  it('shoves tighter into more players', () => {
    // Same stack, same ranges, more hands left to dodge.
    const range = preset('top-20')
    const heads = shoveChart(
      buildSpot({ players: 2, heroPosition: 'SB', heroStack: 12, ante: 0, anteMode: 'none' }),
      [range],
    )
    const sixHanded = shoveChart(
      buildSpot({ players: 6, heroPosition: 'LJ', heroStack: 12, ante: 0, anteMode: 'none' }),
      Array.from({ length: 5 }, () => range),
    )
    expect(sixHanded.shovePct).toBeLessThan(heads.shovePct)
  })

  it('shoves wider when there is an ante to win', () => {
    // At twenty big blinds against this caller the range is about half the
    // deck, so there is room to see it move. Much shorter and hero is already
    // shoving everything, which is the right answer and a useless test.
    const withAnte = shoveChart(
      buildSpot({ players: 2, heroPosition: 'SB', heroStack: 20, ante: 1, anteMode: 'bb' }),
      [preset('top-20')],
    )
    const without = shoveChart(
      buildSpot({ players: 2, heroPosition: 'SB', heroStack: 20, ante: 0, anteMode: 'none' }),
      [preset('top-20')],
    )
    expect(withAnte.shovePct).toBeGreaterThan(without.shovePct)
  })

  it('shoves wider into a tighter caller', () => {
    const spot = headsUp(12)
    const vsTight = shoveChart(spot, [preset('top-10')]).shovePct
    const vsLoose = shoveChart(spot, [preset('top-40')]).shovePct
    expect(vsTight).toBeGreaterThan(vsLoose)
  })

  it('counts blockers', () => {
    // 32o blocks almost nothing a tight range wanted, so it is the hand that
    // gets called most often. Every hand holding a card the caller was hoping
    // for buys itself a few extra folds, and at this depth those folds are
    // most of what a shove is worth.
    const spot = headsUp(13)
    const callers = [preset('top-15')]
    const blocksNothing = shoveEv(at('32o'), spot, callers)
    for (const hand of ['A2o', 'A5o', 'K9o', 'K5o', 'Q9o']) {
      expect(shoveEv(at(hand), spot, callers).foldOutPct, hand).toBeGreaterThan(
        blocksNothing.foldOutPct,
      )
    }
  })

  it('halves the calls when hero holds one of the cards that would call', () => {
    // Against aces and nothing else, an ace in hero's hand leaves three of
    // them rather than six, so the call comes exactly half as often.
    const spot = headsUp(13)
    const aces = new Float64Array(CELL_COUNT)
    aces[at('AA')] = 1
    const holdingAce = shoveEv(at('A2o'), spot, [aces])
    const holdingNone = shoveEv(at('K2o'), spot, [aces])
    expect(holdingAce.calledPct).toBeCloseTo(holdingNone.calledPct / 2, 6)
  })

  it('reports where the shoving range stops', () => {
    // Deep enough that the range has an edge to report. Shorter than this
    // against a caller this tight and every hand shoves, so there is no
    // boundary to find.
    const chart = shoveChart(headsUp(22), [preset('top-20')])
    expect(chart.worstShove).not.toBeNull()
    expect(chart.bestFold).not.toBeNull()
    expect(chart.worstShove!.evBb).toBeGreaterThan(0)
    expect(chart.bestFold!.evBb).toBeLessThanOrEqual(0)
    // Every shoving hand is worth more than every folding one, by definition
    // of where the line is drawn.
    expect(chart.worstShove!.evBb).toBeGreaterThan(chart.bestFold!.evBb)
  })
})

describe('the price of calling a shove', () => {
  it('is the pot odds everybody quotes', () => {
    // Hero in the big blind with 10bb against a 10bb shove: 9 more to win 20.
    const price = callPrice({ heroStack: 10, heroPosted: 1, shove: 10, deadChips: 0 })
    expect(price.committed).toBe(10)
    expect(price.toCall).toBe(9)
    expect(price.pot).toBe(20)
    expect(price.requiredEquityPct).toBeCloseTo(45, 10)
  })

  it('caps the pot at the shorter stack', () => {
    const price = callPrice({ heroStack: 6, heroPosted: 1, shove: 20, deadChips: 0 })
    expect(price.committed).toBe(6)
    expect(price.pot).toBe(12)
    expect(price.toCall).toBe(5)
  })

  it('gets cheaper as dead money piles up', () => {
    const bare = callPrice({ heroStack: 10, heroPosted: 1, shove: 10, deadChips: 0 })
    const withAnte = callPrice({ heroStack: 10, heroPosted: 1, shove: 10, deadChips: 1.5 })
    expect(withAnte.requiredEquityPct).toBeLessThan(bare.requiredEquityPct)
  })

  it('calls exactly the hands that beat the price', () => {
    const chart = callChart(
      { heroStack: 10, heroPosted: 1, shove: 10, deadChips: 0 },
      preset('top-20'),
    )
    for (const cell of chart.cells) {
      expect(cell.call, cell.label).toBe(cell.equityPct >= chart.price.requiredEquityPct)
      // The two ways of saying the same thing have to agree in sign.
      if (!cell.marginal) expect(cell.evBb > 0, cell.label).toBe(cell.call)
    }
    expect(chart.callCombos).toBeGreaterThan(0)
  })

  it('calls wider against a wider shove', () => {
    const spot = { heroStack: 10, heroPosted: 1, shove: 10, deadChips: 0 }
    const vsTight = callChart(spot, preset('top-10')).callPct
    const vsWide = callChart(spot, everything()).callPct
    expect(vsWide).toBeGreaterThan(vsTight)
  })

  it('calls off everything against a shove it is getting a free look at', () => {
    // A tiny shove into a big blind that has already posted most of it.
    const chart = callChart(
      { heroStack: 50, heroPosted: 1, shove: 1.05, deadChips: 0 },
      everything(),
    )
    expect(chart.callPct).toBeGreaterThan(99)
  })
})

describe('solving the spot', () => {
  it('needs exactly one player behind', () => {
    expect(() =>
      solveNash(
        buildSpot({ players: 3, heroPosition: 'BTN', heroStack: 10, ante: 0, anteMode: 'none' }),
      ),
    ).toThrow(/one player behind/)
  })

  it('settles', () => {
    const nash = solveNash(headsUp(10))
    expect(nash.drift).toBeLessThan(0.01)
  })

  it('is an equilibrium: neither side wants to move', () => {
    // The property that makes it a solution rather than a fixed point of
    // something. Against the calling range it produced, every hand the shover
    // plays has to be worth shoving and every hand it passes has to not be —
    // otherwise there is a better strategy sitting right there.
    const spot = headsUp(10)
    const nash = solveNash(spot)

    for (let hero = 0; hero < CELL_COUNT; hero++) {
      const ev = shoveEv(hero, spot, [nash.callRange])
      const label = ALL_CELLS[hero].label
      if (nash.shoveRange[hero] > 0.98) expect(ev.evBb, label).toBeGreaterThan(-0.02)
      if (nash.shoveRange[hero] < 0.02) expect(ev.evBb, label).toBeLessThan(0.02)
    }
  })

  it('shoves wider than it calls', () => {
    // Fold equity belongs to whoever moves first, so the caller is always the
    // tighter of the two at the same depth.
    for (const stack of [8, 12, 16]) {
      const nash = solveNash(headsUp(stack))
      expect(nash.shovePct, `${stack}bb`).toBeGreaterThan(nash.callPct)
    }
  })

  it('tightens as the stacks get deeper', () => {
    const widths = [4, 8, 12, 16, 20].map((stack) => solveNash(headsUp(stack)).shovePct)
    for (let i = 1; i < widths.length; i++) {
      expect(widths[i], `${widths}`).toBeLessThan(widths[i - 1])
    }
  })

  it('shoves essentially every hand when the blinds are most of the stack', () => {
    // Not quite every hand, and rightly so: at a stack of one and a half
    // blinds hero risks 1.5 to win 1 against a caller who never folds, which
    // needs a third of the equity, and the very worst hand does not have that
    // against a random one. Fictitious play averages as well, so a hand that
    // belongs in the range arrives near one rather than exactly at it.
    const nash = solveNash(headsUp(1.5))
    expect(nash.shovePct).toBeGreaterThan(98)
  })

  it('lands where the published heads-up charts land', () => {
    // Deliberately loose bounds. The point is to catch a solver that has gone
    // somewhere absurd, not to pin numbers that depend on the exact table —
    // at ten big blinds every published heads-up Nash chart has the small
    // blind shoving somewhere around half its hands and the big blind calling
    // a good deal less.
    const nash = solveNash(headsUp(10))
    expect(nash.shovePct).toBeGreaterThan(35)
    expect(nash.shovePct).toBeLessThan(70)
    expect(nash.callPct).toBeGreaterThan(20)
    expect(nash.callPct).toBeLessThan(50)
  })

  it('always shoves aces and never shoves the worst hand at depth', () => {
    const nash = solveNash(headsUp(15))
    expect(nash.shoveRange[at('AA')]).toBeGreaterThan(0.98)
    expect(nash.shoveRange[at('72o')]).toBeLessThan(0.02)
  })
})

describe('range width', () => {
  it('is the share of all 1,326 combos', () => {
    expect(rangeWidthPct(everything())).toBeCloseTo(100, 6)
    expect(rangeWidthPct(new Float64Array(CELL_COUNT))).toBe(0)
    const aces = new Float64Array(CELL_COUNT)
    aces[at('AA')] = 1
    expect(rangeWidthPct(aces)).toBeCloseTo((6 / 1326) * 100, 6)
  })

  it('counts a hand played half the time as half of it', () => {
    const half = new Float64Array(CELL_COUNT).fill(0.5)
    expect(rangeWidthPct(half)).toBeCloseTo(50, 6)
  })
})

describe('the spot a caller faces', () => {
  it('leaves the folded seats money in the middle', () => {
    // Hero closing the action in the big blind with a one-blind ante: the
    // small blind's half and the button's nothing are dead, and hero's own
    // ante and blind are already in.
    const spot = buildCallSpot({
      players: 3,
      heroPosition: 'BB',
      shoverPosition: 'BTN',
      heroStack: 12,
      shoverStack: 10,
      ante: 1,
      anteMode: 'bb',
    })
    expect(spot.heroPosted).toBe(2)
    expect(spot.shove).toBe(10)
    expect(spot.deadChips).toBe(0.5)

    const price = callPrice(spot)
    expect(price.committed).toBe(10)
    expect(price.toCall).toBe(8)
    expect(price.pot).toBe(20.5)
  })

  it('refuses a shover who acts after hero', () => {
    expect(() =>
      buildCallSpot({
        players: 3,
        heroPosition: 'SB',
        shoverPosition: 'BB',
        heroStack: 10,
        shoverStack: 10,
        ante: 0,
        anteMode: 'none',
      }),
    ).toThrow(/before hero/)
  })

  it('agrees with the shove side about what is in the middle', () => {
    // The two builders describe the same hand from the two seats, so the pot
    // the shover is playing for has to be the pot the caller is offered.
    const shove = buildSpot({
      players: 2,
      heroPosition: 'SB',
      heroStack: 10,
      ante: 1,
      anteMode: 'bb',
    })
    const call = buildCallSpot({
      players: 2,
      heroPosition: 'BB',
      shoverPosition: 'SB',
      heroStack: 10,
      shoverStack: 10,
      ante: 1,
      anteMode: 'bb',
    })
    const shoverSide = 2 * 10 + (foldOutGain(shove) - shove.opponents[0].posted)
    expect(callPrice(call).pot).toBeCloseTo(shoverSide, 10)
  })
})
