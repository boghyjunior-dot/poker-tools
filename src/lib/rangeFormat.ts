/**
 * The range standard: one text form every tool reads and writes.
 *
 * The app had three ways of holding a range and two of parsing one. The
 * matrix tools keep a map of cell keys to weights, the MDF tool keeps its own
 * cell states, and the built-in ranges are lists of tokens expanded by a
 * second, weaker parser that knows nothing of runs or wildcards. So the same
 * string could mean two things depending on which screen you typed it into,
 * and a range could not leave the tool it was built in.
 *
 * This is the one form in the middle. Text in, weighted hands out, text back,
 * and the text you get back means exactly what you put in.
 *
 * ## The notation
 *
 *     77+, AJs+, KQo, A5s-A2s          hands, as everybody writes them
 *     AKs:50                           at half frequency
 *
 * Hand tokens are whatever `rangeParser` accepts — pairs, runs either way
 * round, `K6s+` with the kicker climbing, `Ax` wildcards, a bare `AJ` for
 * both halves. That parser is the only one now; the built-in ranges go
 * through it too, which is what makes a token mean one thing everywhere.
 *
 * A weight is a percentage after a colon: `AKs:50` is in half the time.
 * Nothing after the colon means the whole hand, so `AKs` and `AKs:100` are
 * the same range and only the shorter is ever written back.
 *
 * ## Reading is lenient, writing is not
 *
 * A format for sharing has to swallow what other tools emit, because the
 * person pasting it did not choose how their solver spells a frequency. So
 * `AKs:50`, `AKs:0.5` and Equilab's `AKs[50]` all read as half, while only
 * `AKs:50` is ever produced. A fraction and a percentage are told apart by
 * the only rule that can tell them apart: at or below 1 with a decimal point
 * is a fraction, and `AKs:1` is one percent rather than all of it, because a
 * tool that writes fractions writes `1.0`.
 *
 * Unreadable tokens are collected rather than thrown, so one typo in a pasted
 * range does not cost the other forty hands.
 */

import { cellKey, type RankIndex } from '../types/poker'
import { ALL_CELLS } from './matrix'
import { formatRange, parseRangeString } from './rangeParser'
import { cellWeight, type RangeCellStates } from './equityRange'

/** Hand label to the cell key the matrix tools use, built once. */
const KEY_OF_LABEL = new Map<string, string>()
/** And back, for writing a range out. */
const LABEL_OF_KEY = new Map<string, string>()
// One square per hand: pairs down the diagonal, suited above it, offsuit
// below. So this is a bijection, and 169 squares are 169 distinct hands.
for (const cell of ALL_CELLS) {
  const key = cellKey(cell.row, cell.col)
  KEY_OF_LABEL.set(cell.label, key)
  LABEL_OF_KEY.set(key, cell.label)
}

/** The cell key for a hand label, or undefined if it is not a hand. */
export function keyForLabel(label: string): string | undefined {
  return KEY_OF_LABEL.get(label)
}

export interface ReadRange {
  /** Hand label to percentage, 0 exclusive to 100 inclusive. */
  weights: Map<string, number>
  /** Tokens that could not be read, in the order they appeared. */
  errors: string[]
}

/**
 * Split a token from its weight.
 *
 * Returns a weight of null when the token carries none, which is a different
 * thing from a weight of zero: `AKs` is the whole hand, `AKs:0` is none of it.
 */
function splitWeight(token: string): { hand: string; weight: number | null } {
  // Equilab writes the frequency in brackets.
  const bracketed = token.match(/^(.*?)\s*\[\s*([\d.]+)\s*%?\s*\]$/)
  if (bracketed) return { hand: bracketed[1].trim(), weight: readWeight(bracketed[2]) }

  const colon = token.match(/^(.*?)\s*[:@]\s*([\d.]+)\s*%?$/)
  if (colon) return { hand: colon[1].trim(), weight: readWeight(colon[2]) }

  return { hand: token.trim(), weight: null }
}

/**
 * A frequency as a percentage.
 *
 * A fraction and a percentage cannot be told apart in general — 1 is both
 * "all of it" and "one percent" — so the rule is the one that matches how
 * tools actually write them: a decimal point at or below 1 is a fraction,
 * everything else is a percentage. A solver emitting fractions writes `1.0`
 * for certainty, never a bare `1`.
 */
function readWeight(text: string): number | null {
  const value = Number(text)
  if (!Number.isFinite(value) || value < 0) return null
  const asFraction = text.includes('.') && value <= 1
  const pct = asFraction ? value * 100 : value
  return Math.min(100, pct)
}

/**
 * Read a range.
 *
 * Tokens separate on commas, semicolons and newlines but NOT on spaces: a
 * weight may be written with spaces around its colon, and `AKs : 50` is one
 * hand rather than three bad tokens. Spaces inside a hand token are then
 * closed up, so `A Ks` still reads, which is what a line wrapped by an email
 * client looks like.
 */
export function readRange(input: string): ReadRange {
  const weights = new Map<string, number>()
  const errors: string[] = []

  for (const raw of input.split(/[,;\n\r]+/)) {
    const token = raw.trim()
    if (!token) continue

    const { hand, weight } = splitWeight(token)
    if (weight === null && /[:@[]/.test(token)) {
      errors.push(token)
      continue
    }
    // A hand token never contains a space; a pasted one might.
    const parsed = parseRangeString(hand.replace(/\s+/g, ''))
    if (parsed.errors.length > 0 || parsed.labels.size === 0) {
      errors.push(token)
      continue
    }

    const pct = weight === null ? 100 : weight
    for (const label of parsed.labels) {
      // A hand named twice takes the larger weight rather than the last one:
      // ranges are built up in layers, and "77+, 99:50" plainly means the
      // nines are in, not that the writer changed their mind about them.
      if (pct <= 0) continue
      weights.set(label, Math.max(weights.get(label) ?? 0, pct))
    }
  }

  return { weights, errors }
}

/** The hands of a range, in the order the matrix lays them out. */
function orderedLabels(weights: ReadonlyMap<string, number>): string[] {
  return ALL_CELLS.filter((cell) => (weights.get(cell.label) ?? 0) > 0).map((cell) => cell.label)
}

/**
 * Write a range out, canonically.
 *
 * Hands at the same frequency are collapsed together by the existing
 * formatter, so a full range comes back as `22+, A2s+, …` rather than as a
 * list of 169 hands. Each frequency gets its own group, full-strength hands
 * first and unmarked, which is the form somebody would have typed.
 */
export function writeRange(weights: ReadonlyMap<string, number>): string {
  const byWeight = new Map<number, Set<string>>()
  for (const label of orderedLabels(weights)) {
    const pct = Math.round(weights.get(label) ?? 0)
    const group = byWeight.get(pct) ?? new Set<string>()
    group.add(label)
    byWeight.set(pct, group)
  }

  const parts: string[] = []
  for (const pct of [...byWeight.keys()].sort((a, b) => b - a)) {
    const text = formatRange(byWeight.get(pct)!)
    if (!text) continue
    parts.push(pct >= 100 ? text : text.split(', ').map((token) => `${token}:${pct}`).join(', '))
  }
  return parts.join(', ')
}

/** A range as the matrix tools hold it: cell key to weight. */
export function toCellStates(weights: ReadonlyMap<string, number>): RangeCellStates {
  const states: RangeCellStates = {}
  for (const [label, pct] of weights) {
    if (!(pct > 0)) continue
    const key = KEY_OF_LABEL.get(label)
    if (key) states[key] = Math.round(pct)
  }
  return states
}

/** And back out of them, so painting and typing are the same range. */
export function fromCellStates(states: RangeCellStates): Map<string, number> {
  const weights = new Map<string, number>()
  for (const [key, raw] of Object.entries(states)) {
    const label = LABEL_OF_KEY.get(key)
    if (!label) continue
    const pct = cellWeight({ [key]: raw }, key)
    if (pct > 0) weights.set(label, pct)
  }
  return weights
}

/** Text straight to cell states, which is what loading a saved range does. */
export function cellStatesFromText(text: string): {
  states: RangeCellStates
  errors: string[]
} {
  const { weights, errors } = readRange(text)
  return { states: toCellStates(weights), errors }
}

/** Cell states straight to text, which is what the painter shows as you paint. */
export function textFromCellStates(states: RangeCellStates): string {
  return writeRange(fromCellStates(states))
}

/**
 * How much of all 1,326 starting hands a range covers, as a percentage.
 *
 * Weighted, because a range that plays AKs half the time holds half of those
 * four combos, and the headline figure on every range tool is this one.
 */
export function rangePercent(weights: ReadonlyMap<string, number>): number {
  let combos = 0
  let total = 0
  for (const cell of ALL_CELLS) {
    total += cell.combos
    combos += (cell.combos * (weights.get(cell.label) ?? 0)) / 100
  }
  return total > 0 ? (combos / total) * 100 : 0
}

/** The hand a matrix cell holds, for painting straight onto weights. */
export function labelAt(row: RankIndex, col: RankIndex): string | undefined {
  return LABEL_OF_KEY.get(cellKey(row, col))
}
