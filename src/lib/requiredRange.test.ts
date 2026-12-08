import { describe, expect, it } from 'vitest'
import { cardToIndex } from './cards'
import { cardFromRankSuit } from '../components/PlayingCard'
import { calculateEquity } from './equity'
import { parsePredefinedRange } from './predefinedRanges'
import { EQUITY_PRESET_RANGES, PERCENT_RANGES } from './predefinedRanges'
import {
  equityVsRange,
  heroVsCells,
  rangeWidthPct,
  requiredRanges,
  type VillainCellGrid,
} from './requiredRange'
import type { HoleCombo, RangeCellStates } from './equityRange'
import type { BoardCard, RankIndex, SuitId } from '../types/poker'

/** RANKS is ace-first, so 0 is an ace and 12 is a deuce. */
const A = 0
const K = 1
const SEVEN = 7
const TWO = 12

function card(rank: number, suit: SuitId): BoardCard {
  return cardFromRankSuit(rank as RankIndex, suit)
}

function hand(a: BoardCard, b: BoardCard): HoleCombo {
  return [cardToIndex(a), cardToIndex(b)]
}

const AKo = hand(card(A, 's'), card(K, 'h'))
const AA = hand(card(A, 's'), card(A, 'h'))
const SEVEN_TWO = hand(card(SEVEN, 's'), card(TWO, 'h'))

/** A range holding exactly one cell, at full frequency. */
function onlyCell(key: string): RangeCellStates {
  return { [key]: 'in' }
}

function states(id: string): RangeCellStates {
  const preset = EQUITY_PRESET_RANGES.find((range) => range.id === id)
  if (!preset) throw new Error(`no preset ${id}`)
  return parsePredefinedRange(preset) as RangeCellStates
}

function cellOf(grid: VillainCellGrid, label: string) {
  const cell = grid.cells.find((entry) => entry.label === label)
  if (!cell) throw new Error(`no cell ${label}`)
  return cell
}

// One grid per hero hand, shared by the assertions below: the simulation is
// the slow part and it is seeded, so running it once is both faster and
// exactly what the production page does.
const akoGrid = heroVsCells(AKo, { iterations: 30_000 })
const aaGrid = heroVsCells(AA, { iterations: 30_000 })
const trashGrid = heroVsCells(SEVEN_TWO, { iterations: 30_000 })

describe('hero against each hand villain could hold', () => {
  it('scores all 169 hands', () => {
    expect(akoGrid.cells).toHaveLength(169)
  })

  it('agrees with the textbook on the matchups everybody knows', () => {
    // AA vs KK is 82.4%, AKo vs QQ is 43.2% — the two numbers any solver,
    // book or equity tool will give you. If the simulation is wired up
    // backwards or the board is dealt wrong, these are what move.
    expect(cellOf(aaGrid, 'KK').equityPct).toBeCloseTo(82.4, 0)
    expect(cellOf(akoGrid, 'QQ').equityPct).toBeCloseTo(43.2, 0)
  })

  it('knows a hand is nearly dead against the hand that dominates it', () => {
    expect(cellOf(trashGrid, 'AA').equityPct).toBeLessThan(15)
  })

  it('takes hero cards out of the deck before counting villain combos', () => {
    // Hero has the ace of spades and the king of hearts. Aces lose the three
    // combos holding the spade; AKs loses the spade and the heart one each;
    // offsuit ace-king loses five of its twelve. Counting the nominal 6, 4
    // and 12 instead would have villain holding cards hero is looking at.
    expect(cellOf(akoGrid, 'AA').combos).toBe(3)
    expect(cellOf(akoGrid, 'KK').combos).toBe(3)
    expect(cellOf(akoGrid, 'AKs').combos).toBe(2)
    expect(cellOf(akoGrid, 'AKo').combos).toBe(7)
    // A hand sharing no card with hero keeps all of them.
    expect(cellOf(akoGrid, 'QQ').combos).toBe(6)
    expect(cellOf(akoGrid, 'T9s').combos).toBe(4)
    expect(cellOf(akoGrid, 'T9o').combos).toBe(12)
  })

  it('is the same every time for the same hand', () => {
    const again = heroVsCells(AKo, { iterations: 2_000 })
    const twice = heroVsCells(AKo, { iterations: 2_000 })
    expect(again.cells.map((cell) => cell.equityPct)).toEqual(
      twice.cells.map((cell) => cell.equityPct),
    )
  })

  it('reports a margin that shrinks as the sample grows', () => {
    const small = heroVsCells(AKo, { iterations: 2_000 })
    const large = heroVsCells(AKo, { iterations: 20_000 })
    expect(cellOf(large, 'QQ').marginPct).toBeLessThan(cellOf(small, 'QQ').marginPct)
  })

  it('refuses to divide by a sample it never took', () => {
    const grid = heroVsCells(AKo, { iterations: 0 })
    expect(grid.iterations).toBe(1)
    expect(grid.cells.every((cell) => Number.isFinite(cell.equityPct))).toBe(true)
  })
})

describe('equity against a range', () => {
  it('against a one-hand range is that hand', () => {
    const kk = cellOf(akoGrid, 'KK')
    expect(equityVsRange(akoGrid, onlyCell(kk.key)).equityPct).toBeCloseTo(kk.equityPct, 10)
  })

  it('weights by the combos villain can actually hold', () => {
    // Aces and kings, with hero holding one of each: three combos apiece, so
    // the two hands weigh the same and the answer is the midpoint. Nominal
    // counts would say the same here, which is the point of the next case.
    const aces = cellOf(akoGrid, 'AA')
    const kings = cellOf(akoGrid, 'KK')
    const both = equityVsRange(akoGrid, { ...onlyCell(aces.key), ...onlyCell(kings.key) })
    expect(both.equityPct).toBeCloseTo((aces.equityPct + kings.equityPct) / 2, 6)
  })

  it('weighs a twelve-combo hand above a four-combo one', () => {
    const suited = cellOf(akoGrid, 'T9s')
    const offsuit = cellOf(akoGrid, 'T9o')
    const both = equityVsRange(akoGrid, {
      ...onlyCell(suited.key),
      ...onlyCell(offsuit.key),
    })
    const naive = (suited.equityPct + offsuit.equityPct) / 2
    const weighted = (4 * suited.equityPct + 12 * offsuit.equityPct) / 16
    expect(both.equityPct).toBeCloseTo(weighted, 6)
    expect(both.equityPct).not.toBeCloseTo(naive, 6)
    expect(both.combos).toBe(16)
  })

  it('halves the weight of a hand played half the time', () => {
    const aces = cellOf(akoGrid, 'AA')
    const kings = cellOf(akoGrid, 'KK')
    const mixed = equityVsRange(akoGrid, { [aces.key]: 50, [kings.key]: 100 })
    expect(mixed.equityPct).toBeCloseTo((aces.equityPct + 2 * kings.equityPct) / 3, 6)
    expect(mixed.combos).toBeCloseTo(4.5, 6)
  })

  it('gives an empty range nothing rather than a number', () => {
    const empty = equityVsRange(akoGrid, {})
    expect(empty.combos).toBe(0)
    expect(empty.marginPct).toBe(100)
  })

  it('agrees with the full simulator it is standing in for', () => {
    // The real check: the same matchup through the general engine, which
    // samples villain's range directly instead of averaging per-hand
    // equities. Two different methods, one answer.
    const direct = calculateEquity(
      [
        { type: 'hand', name: 'Hero', cards: [card(A, 's'), card(K, 'h')] },
        { type: 'range', name: 'Villain', cellStates: states('top-20') },
      ],
      // Seeded, like the grids above, and a far bigger sample than the
      // rest of this file uses.
      //
      // Unseeded at 40,000 this drew afresh every run: measured over eight
      // runs the gap ranged from 0.01 to 0.49 against a bound of 0.5, so
      // the suite failed roughly one run in twenty and took a deploy with
      // it when it did. Seeding alone does not fix that — it only freezes
      // the dice, and seed 1 at 40,000 happens to land 0.63 out, which
      // would have been red every single time instead.
      //
      // The gap stops shrinking at about 0.17: 500,000 gives 0.27, a
      // million 0.18, two million 0.17. That floor is not this simulation
      // at all, it is the grids above — a combo-weighted mean of per-cell
      // estimates at 30,000 draws each, which no amount of sampling on
      // this side can sharpen. A million is where this side stops being
      // what limits the comparison, and it costs under a second.
      { iterations: 1_000_000, seed: 1 },
    )
    const averaged = equityVsRange(akoGrid, states('top-20'))
    expect(averaged.equityPct).toBeCloseTo(direct.players[0].equity, 0)
  })

  it('gets worse for a good hand as villain tightens up', () => {
    const wide = equityVsRange(akoGrid, states('full-range')).equityPct
    const narrow = equityVsRange(akoGrid, states('top-10')).equityPct
    const premium = equityVsRange(akoGrid, states('prem-qq-ako')).equityPct
    expect(wide).toBeGreaterThan(narrow)
    expect(narrow).toBeGreaterThan(premium)
  })
})

describe('how wide a range is', () => {
  it('reads any two cards as the whole deck', () => {
    expect(rangeWidthPct(states('full-range'))).toBeCloseTo(100, 6)
  })

  it('matches what the preset calls itself', () => {
    // Each top-X% preset is built to land within about a point of its label.
    for (const preset of PERCENT_RANGES) {
      const nominal = Number(preset.label.replace(/[^0-9]/g, ''))
      expect(rangeWidthPct(parsePredefinedRange(preset) as RangeCellStates)).toBeCloseTo(nominal, -0.6)
    }
  })

  it('counts a half-frequency hand as half of its combos', () => {
    const aces = cellOf(akoGrid, 'AA')
    expect(rangeWidthPct({ [aces.key]: 50 })).toBeCloseTo((3 / 1326) * 100, 6)
  })
})

describe('the range villain needs', () => {
  const ladder = EQUITY_PRESET_RANGES

  it('orders the presets hardest first', () => {
    const { ranges } = requiredRanges(akoGrid, EQUITY_PRESET_RANGES, 40)
    const equities = ranges.map((range) => range.equityPct)
    expect([...equities].sort((a, b) => a - b)).toEqual(equities)
    // The hard end is the premium ranges and the easy end is the wide ones.
    // Not pinned to an exact row: the widest two differ by hundredths of a
    // point for ace-king — top 90% drops only the hands it was beating
    // anyway — so which of them lands last is sampling noise, and a test
    // that insisted would be testing the seed.
    const place = (label: string) => ranges.findIndex((range) => range.label === label)
    expect(place('QQ+ / AKo')).toBeLessThan(place('Top 25%'))
    expect(place('Top 25%')).toBeLessThan(place('Top 100%'))
    expect(ranges[ranges.length - 1].widthPct).toBeGreaterThan(80)
  })

  it('splits the list exactly once, folds above calls', () => {
    // The reason strength is the sort key. A verdict is one equity against
    // one threshold, so ordered by equity the list cannot interleave — and
    // the single boundary is what the panel highlights.
    const { ranges } = requiredRanges(akoGrid, ladder, 45)
    const firstCall = ranges.findIndex((range) => range.verdict === 'call')
    expect(firstCall).toBeGreaterThan(-1)
    expect(ranges.slice(0, firstCall).every((r) => r.verdict === 'fold')).toBe(true)
    expect(ranges.slice(firstCall).every((r) => r.verdict === 'call')).toBe(true)
  })

  it('names the strongest range beaten and the one just out of reach', () => {
    const { ranges, beaten, missed } = requiredRanges(akoGrid, ladder, 45)
    expect(beaten).not.toBeNull()
    expect(missed).not.toBeNull()
    // They are neighbours across the line, in that order.
    expect(ranges.indexOf(missed!)).toBe(ranges.indexOf(beaten!) - 1)
    expect(missed!.equityPct).toBeLessThan(45)
    expect(beaten!.equityPct).toBeGreaterThanOrEqual(45)
    // Nothing hero beats is harder than the one named.
    const calls = ranges.filter((range) => range.verdict === 'call')
    expect(Math.min(...calls.map((r) => r.equityPct))).toBeCloseTo(beaten!.equityPct, 10)
  })

  it('picks the strongest beaten range by strength, not by width', () => {
    // The case that drove the change. A polarised range can be narrower than
    // the ladder cut and still a call; sorted by width it turns up in the
    // middle of the green and needs explaining, sorted by strength it simply
    // sits where it belongs.
    const { beaten, cut } = requiredRanges(akoGrid, EQUITY_PRESET_RANGES, 45)
    expect(beaten).not.toBeNull()
    expect(cut).not.toBeNull()
    // The cut is a ladder rung; the strongest thing beaten need not be.
    expect(cut!.category).toBe('Top %')
    expect(beaten!.equityPct).toBeLessThanOrEqual(cut!.equityPct)
  })

  it('leaves both ends null when there is nothing on the other side', () => {
    expect(requiredRanges(akoGrid, ladder, 0).missed).toBeNull()
    expect(requiredRanges(trashGrid, ladder, 99).beaten).toBeNull()
  })

  it('needs villain wider when the price is worse', () => {
    const cheap = requiredRanges(akoGrid, ladder, 35).cut
    const dear = requiredRanges(akoGrid, ladder, 50).cut
    expect(cheap).not.toBeNull()
    expect(dear).not.toBeNull()
    // A steeper price can only move the cut towards looser ranges.
    expect(dear!.widthPct).toBeGreaterThanOrEqual(cheap!.widthPct)
  })

  it('cuts at the tightest rung with every looser rung still calling', () => {
    const { cut, ranges } = requiredRanges(akoGrid, ladder, 45)
    expect(cut).not.toBeNull()
    const rungs = ranges.filter((range) => range.category === 'Top %')
    const looser = rungs.filter((range) => range.widthPct > cut!.widthPct)
    expect(looser.every((range) => range.verdict === 'call')).toBe(true)
    const tighterRung = rungs.find((range) => range.widthPct < cut!.widthPct)
    if (tighterRung) expect(tighterRung.verdict).toBe('fold')
  })

  it('takes the whole ladder when any two cards is already a fold', () => {
    expect(requiredRanges(trashGrid, ladder, 99).cut).toBeNull()
  })

  it('takes the tightest rung when the call is free', () => {
    const { cut } = requiredRanges(trashGrid, ladder, 0)
    expect(cut?.label).toBe('Top 10%')
  })

  it('marks a verdict the sample cannot separate from break-even', () => {
    const anchor = equityVsRange(akoGrid, states('top-40')).equityPct
    const { ranges } = requiredRanges(akoGrid, ladder, anchor)
    const top40 = ranges.find((range) => range.id === 'top-40')!
    expect(top40.marginal).toBe(true)
    expect(top40.verdict).toBe('call')
  })

  it('carries the preset through so the page can name and explain it', () => {
    const { ranges } = requiredRanges(akoGrid, ladder, 40)
    const top25 = ranges.find((range) => range.id === 'top-25')!
    expect(top25.label).toBe('Top 25%')
    expect(top25.category).toBe('Top %')
    expect(top25.description).toContain('Top 25%')
    expect(top25.combos).toBeGreaterThan(0)
  })

  it('answers for an empty preset list without inventing a cut', () => {
    const { ranges, cut, beaten, missed } = requiredRanges(akoGrid, [], 40)
    expect(ranges).toEqual([])
    expect(cut).toBeNull()
    expect(beaten).toBeNull()
    expect(missed).toBeNull()
  })
})

describe('what the two halves of the calculator say together', () => {
  it('puts a hand in the calling range exactly when it beats the threshold', () => {
    // The page shows both: "hands you can call with" against a chosen range,
    // and "ranges you can call against" with a chosen hand. They are two
    // readings of the same comparison and must not disagree.
    const threshold = 40
    const { ranges } = requiredRanges(akoGrid, EQUITY_PRESET_RANGES, threshold)
    for (const range of ranges) {
      expect(range.verdict).toBe(range.equityPct >= threshold ? 'call' : 'fold')
    }
  })
})
