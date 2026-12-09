/**
 * A range somebody built and named.
 *
 * Stored as the text form rather than as a grid of 169 weights, which is the
 * one decision in this file worth arguing about. The grid would be the direct
 * representation and it would be the wrong one: the text is what can be
 * pasted into a message, read by another tool, diffed, and understood a year
 * later without this app to open it. A saved range is a shareable string with
 * a name on it, and the grid is a view of that string.
 *
 * It also means a range survives a change of mind about the matrix. The
 * weights are a rendering detail; `22+, A2s+, KTs+` is the range.
 */

import { newEntryId } from './tracker'
import { readRange, writeRange, rangePercent } from './rangeFormat'

export interface SavedRange {
  id: string
  /** What the player calls it. Not unique: two spots can share a name. */
  name: string
  /** The range itself, in the shared text form. */
  text: string
  /** ISO timestamp of the last save, so a list can be ordered by use. */
  updatedAt: string
}

/** The longest a stored range may be, in characters. */
export const MAX_TEXT = 2000
/** And the longest a name may be. */
export const MAX_NAME = 60

/** How many ranges one account may keep, matching the database's own cap. */
export const MAX_RANGES = 200

/**
 * Make one, with its text put through the standard on the way in.
 *
 * Normalising at the door means every stored range is canonical, so two
 * ranges that mean the same thing are the same string and the list can say
 * so. What somebody typed is not kept: `AKs:100, AKs` was never a fact worth
 * preserving.
 */
export function newRange(name: string, text: string, now = new Date()): SavedRange {
  return {
    id: newEntryId(),
    name: cleanName(name),
    text: canonical(text),
    updatedAt: now.toISOString(),
  }
}

/** The canonical spelling of a range, or '' if there is nothing readable in it. */
export function canonical(text: string): string {
  return writeRange(readRange(text.slice(0, MAX_TEXT)).weights)
}

function cleanName(name: string): string {
  const trimmed = name.trim().replace(/\s+/g, ' ').slice(0, MAX_NAME)
  return trimmed || 'Untitled range'
}

/** Save over one that exists, keeping its id so links to it still hold. */
export function updateRange(
  range: SavedRange,
  change: { name?: string; text?: string },
  now = new Date(),
): SavedRange {
  return {
    ...range,
    name: change.name === undefined ? range.name : cleanName(change.name),
    text: change.text === undefined ? range.text : canonical(change.text),
    updatedAt: now.toISOString(),
  }
}

/** Newest first, which is the order somebody wants their own list in. */
export function byNewest(ranges: readonly SavedRange[]): SavedRange[] {
  return [...ranges].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

/** By name, for a picker that has to be scanned rather than scrolled. */
export function byName(ranges: readonly SavedRange[]): SavedRange[] {
  return [...ranges].sort(
    (a, b) => a.name.localeCompare(b.name) || b.updatedAt.localeCompare(a.updatedAt),
  )
}

/** How much of the deck a saved range covers, for showing beside its name. */
export function percentOf(range: SavedRange): number {
  return rangePercent(readRange(range.text).weights)
}

/** Replace one in a list by id, or add it if it is not there yet. */
export function put(ranges: readonly SavedRange[], range: SavedRange): SavedRange[] {
  const without = ranges.filter((existing) => existing.id !== range.id)
  return [...without, range]
}

export function remove(ranges: readonly SavedRange[], id: string): SavedRange[] {
  return ranges.filter((range) => range.id !== id)
}

/**
 * A name that is free, by adding "(2)" and counting up.
 *
 * Used when a range is duplicated rather than when it is saved: two spots
 * really can want the same name, and refusing a duplicate would be the app
 * telling somebody how to label their own work.
 */
export function freeName(ranges: readonly SavedRange[], wanted: string): string {
  const taken = new Set(ranges.map((range) => range.name))
  const base = cleanName(wanted)
  if (!taken.has(base)) return base
  for (let n = 2; n < 1000; n += 1) {
    const candidate = cleanName(`${base} (${n})`)
    if (!taken.has(candidate)) return candidate
  }
  return base
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Read stored ranges back, distrusting every field.
 *
 * Same discipline as the results log: this comes out of a database an older
 * build wrote, and one bad row must not take the page down with it. A row
 * whose text no longer reads as a range is dropped rather than kept as an
 * empty one, because an empty range under a familiar name is worse than a
 * range that is plainly gone.
 */
export function parseStoredRanges(raw: unknown): SavedRange[] {
  if (!Array.isArray(raw)) return []
  const out = new Map<string, SavedRange>()
  for (const record of raw) {
    if (!isRecord(record)) continue
    const id = typeof record.id === 'string' ? record.id.trim() : ''
    const text = typeof record.text === 'string' ? canonical(record.text) : ''
    if (!id || !text) continue
    const name = typeof record.name === 'string' ? cleanName(record.name) : 'Untitled range'
    const updatedAt =
      typeof record.updatedAt === 'string' && !Number.isNaN(new Date(record.updatedAt).getTime())
        ? record.updatedAt
        : new Date(0).toISOString()
    out.set(id, { id, name, text, updatedAt })
  }
  return [...out.values()]
}
