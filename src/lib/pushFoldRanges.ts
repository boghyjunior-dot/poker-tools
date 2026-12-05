/**
 * Who calls a shove with what, and who shoves what, before anybody says
 * otherwise.
 *
 * These started life inside the Push or Fold page as its opening state. They
 * live here because the drill needs the same opponents: a drill scored
 * against ranges of its own would mark you wrong for an answer the chart on
 * the next tab calls right, and two copies of "what the big blind calls
 * with" would drift apart the first time either was touched.
 *
 * Nothing here holds range data. Every range is a preset id resolved through
 * `predefinedRanges`, which is where the hands themselves are written down.
 */

import { cellKey, type RankIndex } from '../types/poker'
import { ALL_CELLS } from './matrix'
import type { Position } from './preflopCharts'
import { EQUITY_PRESET_RANGES, parsePredefinedRange } from './predefinedRanges'
import type { RangeCellStates } from './equityRange'
import { CELL_COUNT, cellIndex, flattenRange } from './preflopEquityTable'

/**
 * Who calls a shove with what.
 *
 * Somebody has to be the default and one range for every seat is the wrong
 * somebody. A big blind closing the action has a blind in the pot and is
 * getting a price nobody else is getting, so it calls far wider than the
 * hijack — and giving them all the same tight range makes the chart say
 * "shove everything" at ten big blinds, which is true against that caller
 * and useless as a starting point.
 *
 * These are roughly where a reasonable player lands at push/fold depths: the
 * big blind near the heads-up equilibrium, the small blind tighter for having
 * somebody still to act behind it, everyone else tighter again.
 */
export const DEFAULT_CALLING_PRESETS: Partial<Record<Position, string>> = {
  BB: 'top-40',
  SB: 'top-25',
}
export const DEFAULT_CALLING_PRESET = 'top-15'

/**
 * And what each seat shoves, which is the wider of its two ranges.
 *
 * Shoving is the side with the fold equity, so every seat does it with more
 * hands than it calls with, and the later the seat the more of them — a
 * small blind at ten big blinds is shoving half the deck.
 */
export const DEFAULT_SHOVING_PRESETS: Partial<Record<Position, string>> = {
  SB: 'top-50',
  BTN: 'top-40',
  CO: 'top-30',
}
export const DEFAULT_SHOVING_PRESET = 'top-20'

/** The preset a seat calls a shove with. */
export function callingPresetFor(seat: Position): string {
  return DEFAULT_CALLING_PRESETS[seat] ?? DEFAULT_CALLING_PRESET
}

/** The preset a seat shoves. */
export function shovingPresetFor(seat: Position): string {
  return DEFAULT_SHOVING_PRESETS[seat] ?? DEFAULT_SHOVING_PRESET
}

/** A preset id as cell weights the grid and the editor understand. */
export function presetStates(id: string): RangeCellStates {
  const preset = EQUITY_PRESET_RANGES.find((range) => range.id === id)
  return preset ? (parsePredefinedRange(preset) as RangeCellStates) : {}
}

// Flattening a preset walks all 169 cells and every spot in a drill run asks
// for the same handful of them, so the answers are kept. They are never
// handed out directly — a Float64Array is mutable and the EV engine takes it
// by reference.
const flattened = new Map<string, Float64Array>()

/** A seat's calling range, flattened for the EV engine. */
export function callingRangeFor(seat: Position): Float64Array {
  const id = callingPresetFor(seat)
  let range = flattened.get(id)
  if (!range) {
    range = flattenRange(presetStates(id))
    flattened.set(id, range)
  }
  return new Float64Array(range)
}

/** Which of the 169 cells a hand like `A5s` is, or null if it is not one. */
export function cellIndexOf(label: string): number | null {
  const cell = ALL_CELLS.find((candidate) => candidate.label === label)
  return cell ? cellIndex(cell.row, cell.col) : null
}

/** The hand at a cell, written the way the matrix writes it. */
export function labelOf(index: number): string | null {
  if (!Number.isInteger(index) || index < 0 || index >= CELL_COUNT) return null
  const cell = ALL_CELLS[index]
  return cell ? cell.label : null
}

/** The grid key for a cell index, for anything that reads cell states. */
export function keyOf(index: number): string | null {
  const cell = ALL_CELLS[index]
  return cell ? cellKey(cell.row as RankIndex, cell.col as RankIndex) : null
}

/** What a preset is called, for a page that has to say which range it used. */
export function presetLabelFor(id: string): string {
  return EQUITY_PRESET_RANGES.find((range) => range.id === id)?.label ?? id
}
