import { describe, expect, it } from 'vitest'
import { ALL_CELLS } from './matrix'
import {
  CELL_COUNT,
  LIVE_COMBOS,
  TABLE_MARGIN_PCT,
  cellEquityPct,
  cellIndex,
  equityVsRange,
  flattenRange,
  liveComboCount,
  rangeFrequency,
} from './preflopEquityTable'

/** The table index of a hand, by the label the grid shows. */
function at(label: string): number {
  const found = ALL_CELLS.findIndex((cell) => cell.label === label)
  if (found === -1) throw new Error(`No such hand: ${label}`)
  return found
}

function only(label: string): Float64Array {
  const range = new Float64Array(CELL_COUNT)
  range[at(label)] = 1
  return range
}

describe('the shipped equity table', () => {
  /**
   * The table against the truth.
   *
   * This is the test that matters: the table is produced by a script that
   * samples, and nothing else here would notice if it sampled the wrong
   * thing. The figures below are not remembered from a reference — they are
   * exact, every one of the 1,712,304 boards played out by
   * `scripts/checkPreflopEquity.mjs`, which is also how to regenerate them.
   *
   * Beware the published figures for these matchups, which is why they are
   * not used here: the familiar "AA against KK is 82.4%" is two specific
   * combos, and a cell in this table is the average over all of them. The
   * suit-averaged answer is 81.95%, and a test built on the other number
   * would have failed against a correct table.
   *
   * The tolerance is the table's own accuracy. Every way the generator can be
   * wrong — a card index off by one, a score that overflowed its array, a
   * transposed pairing — moves these by whole points, not by tenths.
   */
  it('agrees with exactly enumerated equities', () => {
    const exact: [string, string, number][] = [
      ['AA', 'KK', 81.946],
      ['AA', '22', 82.217],
      ['AA', 'AKs', 87.859],
      ['AA', 'AKo', 93.172],
      ['KK', 'AKo', 69.881],
      ['KK', 'AKs', 65.894],
      ['QQ', 'AKs', 53.951],
      ['QQ', 'AKo', 56.758],
      ['JJ', 'AQo', 56.923],
      ['AKs', '22', 49.893],
      ['AKo', '22', 47.351],
      ['99', 'AJs', 52.774],
    ]

    for (const [hero, villain, truth] of exact) {
      const actual = cellEquityPct(at(hero), at(villain))
      expect(Math.abs(actual - truth), `${hero} vs ${villain}`).toBeLessThan(
        TABLE_MARGIN_PCT + 0.02,
      )
    }
  })

  it('is accurate enough to be worth shipping', () => {
    expect(TABLE_MARGIN_PCT).toBeLessThan(0.25)
  })

  it('has both sides of every pairing adding to a whole hand', () => {
    // Ties count half to each side, so there is no third outcome: if these
    // did not add to 100 the table would be storing something other than
    // equity.
    for (let a = 0; a < CELL_COUNT; a++) {
      for (let b = 0; b < CELL_COUNT; b++) {
        expect(cellEquityPct(a, b) + cellEquityPct(b, a)).toBeCloseTo(100, 6)
      }
    }
  })

  it('makes every hand a coin flip against itself', () => {
    for (let a = 0; a < CELL_COUNT; a++) expect(cellEquityPct(a, a)).toBe(50)
  })

  it('ranks the obvious hands in the obvious order', () => {
    const field = flattenRange({})
    for (const cell of ALL_CELLS) field[cellIndex(cell.row, cell.col)] = 1

    const aces = equityVsRange(at('AA'), field)
    const deuces = equityVsRange(at('22'), field)
    const trash = equityVsRange(at('72o'), field)

    expect(aces).toBeGreaterThan(deuces)
    expect(deuces).toBeGreaterThan(trash)
    expect(aces).toBeGreaterThan(80)
    expect(trash).toBeLessThan(40)
  })

  it('reads a one-hand range straight off the table', () => {
    expect(equityVsRange(at('AKs'), only('QQ'))).toBeCloseTo(
      cellEquityPct(at('AKs'), at('QQ')),
      6,
    )
  })

  it('maps the grid to the table the way the generator wrote it', () => {
    // A transposed row and column would still pass the symmetry checks above
    // while quietly swapping every suited hand for its offsuit twin, so the
    // ordering is pinned by a matchup where suitedness is the whole story.
    expect(cellEquityPct(at('AKs'), at('22'))).toBeGreaterThan(
      cellEquityPct(at('AKo'), at('22')),
    )
    expect(cellIndex(0, 0)).toBe(at('AA'))
    expect(cellIndex(0, 1)).toBe(at('AKs'))
    expect(cellIndex(1, 0)).toBe(at('AKo'))
    expect(cellIndex(12, 12)).toBe(at('22'))
  })
})

describe('blockers', () => {
  it('leaves one way to hold a hand hero is already holding', () => {
    expect(liveComboCount(at('AA'), at('AA'))).toBe(1)
  })

  it('takes a quarter of the aces away when hero holds one', () => {
    // Hero has one ace, so three are left: three pairs rather than six.
    expect(liveComboCount(at('AKs'), at('AA'))).toBe(3)
    expect(liveComboCount(at('AKs'), at('KK'))).toBe(3)
  })

  it('leaves a hand alone when it shares no card', () => {
    expect(liveComboCount(at('AA'), at('KK'))).toBe(6)
    expect(liveComboCount(at('AA'), at('KQs'))).toBe(4)
    expect(liveComboCount(at('AA'), at('KQo'))).toBe(12)
  })

  it('accounts for every combo left in the deck', () => {
    // Hero's two cards gone leaves C(50,2) = 1,225 hands, so the per-hand
    // counts have to add up to exactly that or some frequency is wrong.
    for (let hero = 0; hero < CELL_COUNT; hero++) {
      let total = 0
      for (let villain = 0; villain < CELL_COUNT; villain++) {
        total += liveComboCount(hero, villain)
      }
      expect(total, ALL_CELLS[hero].label).toBeCloseTo(LIVE_COMBOS, 6)
    }
  })

  it('makes an opponent who plays everything certain to have a hand', () => {
    const everything = new Float64Array(CELL_COUNT).fill(1)
    for (let hero = 0; hero < CELL_COUNT; hero++) {
      expect(rangeFrequency(hero, everything), ALL_CELLS[hero].label).toBeCloseTo(1, 6)
    }
  })

  it('shrinks an ace-heavy range when hero turns up with an ace', () => {
    const aces = only('AA')
    expect(rangeFrequency(at('AKo'), aces)).toBeLessThan(rangeFrequency(at('KQo'), aces))
  })
})
