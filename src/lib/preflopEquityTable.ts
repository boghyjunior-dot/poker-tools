/**
 * Preflop equity between any two starting hands, read off a shipped table.
 *
 * Push/fold asks the same question thousands of times — every hand against
 * every calling range, again on every round of a Nash solve — so the answer
 * cannot be simulated at the moment it is wanted. `handEquities` runs a fresh
 * simulation per range and takes a second or two doing it, which is right for
 * a calculator you press a button on and wrong for a chart that has to move
 * while a stack slider does. Here the simulation has already happened, in
 * `scripts/buildPreflopEquity.mjs`, and what is left is arithmetic.
 *
 * The table is the 169 hands against each other, averaged over suits. That
 * average is exactly what range work wants: a range is written per cell, so
 * "AKs against QJs" has to mean all four ways their suits can line up, not
 * one of them. It is not the number a hand-versus-hand calculator shows for
 * two specific combos, and it is not trying to be.
 */

import { ALL_CELLS } from './matrix'
import { cellKey, type RankIndex } from '../types/poker'
import { cellWeight, type RangeCellStates } from './equityRange'
import table from '../content/preflopEquity.json'

export const CELL_COUNT = 169

/** Combos left in the deck once hero's two cards are gone. */
export const LIVE_COMBOS = 1225

/** Where a hand sits in the table: the grid read row by row, as `ALL_CELLS`. */
export function cellIndex(row: number, col: number): number {
  return row * 13 + col
}

const rowStart = new Int32Array(CELL_COUNT)
for (let i = 0, at = 0; i < CELL_COUNT; i++) {
  rowStart[i] = at - i - 1
  at += CELL_COUNT - i - 1
}

/**
 * Hundredths of a percent, upper triangle only.
 *
 * Decoded little-endian explicitly rather than by pointing a Uint16Array at
 * the bytes: that would read whatever order the machine happens to use, and
 * the file has one.
 */
const packed: Uint16Array = (() => {
  const binary = atob(table.data)
  const view = new DataView(new ArrayBuffer(binary.length))
  for (let i = 0; i < binary.length; i++) view.setUint8(i, binary.charCodeAt(i))
  const values = new Uint16Array(binary.length / 2)
  for (let i = 0; i < values.length; i++) values[i] = view.getUint16(i * 2, true)
  return values
})()

/** How accurate the shipped table is, worst case, as a 95% half-width. */
export const TABLE_MARGIN_PCT: number = table.worstMarginPct

/** How many boards the table was built from. */
export const TABLE_BOARDS: number = table.boards

/**
 * Equity of hand `a` against hand `b`, as a percentage.
 *
 * Only one side of each pairing is stored, because the two always add to 100:
 * a tie counts half to each, so there is no third outcome to account for.
 */
export function cellEquityPct(a: number, b: number): number {
  if (a === b) return 50
  if (a < b) return packed[rowStart[a] + b] / 100
  return 100 - packed[rowStart[b] + a] / 100
}

/**
 * How many combos of hand `b` are left when hero holds hand `a`.
 *
 * Averaged over hero's own combos, because a range names a cell and not a
 * pair of suits: holding "an ace" leaves three aces behind on average whether
 * hero's ace is a spade or a club, and the caller's frequency has to be the
 * one hero can actually work out from the cell.
 *
 * This is what keeps blockers in the answer. Holding an ace cuts villain's
 * aces in half and his ace-king by a quarter, which at the stack depths this
 * tool is for is the difference between a shove and a fold on the margin.
 */
const liveCombos: Float64Array = (() => {
  const combos: number[][][] = ALL_CELLS.map((cell) => comboCards(cell.row, cell.col))
  const out = new Float64Array(CELL_COUNT * CELL_COUNT)
  for (let a = 0; a < CELL_COUNT; a++) {
    const mine = combos[a]
    for (let b = 0; b < CELL_COUNT; b++) {
      const theirs = combos[b]
      let total = 0
      for (const [a0, a1] of mine) {
        for (const [b0, b1] of theirs) {
          if (a0 === b0 || a0 === b1 || a1 === b0 || a1 === b1) continue
          total++
        }
      }
      out[a * CELL_COUNT + b] = total / mine.length
    }
  }
  return out
})()

/** Card index for a rank and suit, matching `cardToIndex` in cards.ts. */
function card(rank: number, suit: number): number {
  return (12 - rank) * 4 + suit
}

/** Every combo of one cell, as pairs of card indices. */
function comboCards(row: number, col: number): number[][] {
  const combos: number[][] = []
  if (row === col) {
    for (let a = 0; a < 4; a++) {
      for (let b = a + 1; b < 4; b++) combos.push([card(row, a), card(row, b)])
    }
  } else if (row < col) {
    for (let s = 0; s < 4; s++) combos.push([card(row, s), card(col, s)])
  } else {
    for (let a = 0; a < 4; a++) {
      for (let b = 0; b < 4; b++) {
        if (a !== b) combos.push([card(col, a), card(row, b)])
      }
    }
  }
  return combos
}

/** Combos of hand `b` still available to an opponent when hero holds `a`. */
export function liveComboCount(a: number, b: number): number {
  return liveCombos[a * CELL_COUNT + b]
}

/**
 * A range as a flat array of frequencies, 0–1, indexed the way the table is.
 *
 * Every inner loop in the push/fold math walks a range once per hero hand, so
 * the ranges are flattened out of their keyed object first and the string
 * lookups happen 169 times instead of 28,561.
 */
export function flattenRange(states: RangeCellStates): Float64Array {
  const weights = new Float64Array(CELL_COUNT)
  for (const cell of ALL_CELLS) {
    weights[cellIndex(cell.row, cell.col)] =
      cellWeight(states, cellKey(cell.row as RankIndex, cell.col as RankIndex)) / 100
  }
  return weights
}

/** How often an opponent holding a hand from `range` is dealt one, 0–1. */
export function rangeFrequency(hero: number, range: Float64Array): number {
  let held = 0
  for (let b = 0; b < CELL_COUNT; b++) {
    const weight = range[b]
    if (weight === 0) continue
    held += weight * liveCombos[hero * CELL_COUNT + b]
  }
  return held / LIVE_COMBOS
}

/**
 * Hero's equity against a range, weighted by the combos villain can hold.
 *
 * Exact given the table: a range is a distribution over hands, so equity
 * against it is equity against each hand weighted by how often it is held.
 */
export function equityVsRange(hero: number, range: Float64Array): number {
  let weight = 0
  let weighted = 0
  for (let b = 0; b < CELL_COUNT; b++) {
    const frequency = range[b]
    if (frequency === 0) continue
    const share = frequency * liveCombos[hero * CELL_COUNT + b]
    if (share === 0) continue
    weight += share
    weighted += share * cellEquityPct(hero, b)
  }
  return weight > 0 ? weighted / weight : 0
}
