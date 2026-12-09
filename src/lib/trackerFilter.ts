/**
 * Narrowing the results table down to the rows you are looking for, and
 * handing them out a page at a time.
 *
 * A log that works is a log that grows: an imported archive is thousands of
 * rows, and a table that draws all of them is both unreadable and slow — the
 * page builds every cell whether or not anybody scrolls to it. So the table
 * shows one page, and the filter decides which rows the pages are cut from.
 *
 * All of it is pure and lives here rather than in the page, because these are
 * the decisions somebody will disagree with — where a final table ends, which
 * number a buy-in range is measured against — and a decision worth arguing
 * about is worth a test.
 *
 * Every box is held as the text that was typed, not as a parsed number or
 * date. An empty box means "this end is open", which is a different thing
 * from zero or from 1970, and parsing on the way in would turn a half-typed
 * "2" into a $2 ceiling and empty the table while somebody was still typing.
 */

import type { EntryView } from './tracker'

/**
 * Where a result finished, as three buckets that between them hold every row.
 *
 * `ft` is decided by finishing position and `itm` by prize money, which is
 * the same rule the ITM figure at the top of the page uses: a knockout
 * collected on the way out is money, but it is not a cash, and counting it
 * would report a schedule of bounty tournaments as ITM near half.
 *
 * A row can be `itm` with no position at all — GG writes the place down only
 * sometimes, and plenty of hand-typed rows leave it out — so position is
 * never required for anything except `ft`.
 */
export type Place = 'ft' | 'itm' | 'other' | 'unknown'

/** Place, plus the option of not asking. */
export type PlaceFilter = Place | 'any'

/**
 * Where a final table starts.
 *
 * Nine, because that is what a final table means in an MTT and the log does
 * not record how many seats the last table actually had. A six-max event
 * finishing 8th was not at its final table and this will say it was; the
 * alternative is a field the importer cannot fill in from GG's summaries and
 * nobody would fill in by hand.
 */
export const FINAL_TABLE = 9

/** Rows a page holds. */
export const PAGE_SIZE = 50

export interface ResultFilter {
  /** ISO day, inclusive. Empty means no earliest. */
  from: string
  /** ISO day, inclusive. Empty means no latest. */
  to: string
  /** Exact room name, as the rows carry it. Empty means every room. */
  site: string
  /** Inclusive bound on what the tournament cost. Empty means open. */
  minCost: string
  maxCost: string
  place: PlaceFilter
}

export const NO_FILTER: ResultFilter = {
  from: '',
  to: '',
  site: '',
  minCost: '',
  maxCost: '',
  place: 'any',
}

/** Which bucket a row falls in. Exhaustive: every row is one of the three. */
export function placeOf(view: Pick<EntryView, 'position' | 'itm' | 'itmKnown'>): Place {
  if (view.position !== undefined && view.position >= 1 && view.position <= FINAL_TABLE) {
    return 'ft'
  }
  // A bounty event that is not at a final table cannot be sorted any further:
  // GG reports prize and bounty as one figure, so there is no telling a small
  // cash from a couple of knockouts. Its own bucket rather than "no cash",
  // which would be a claim the row does not support — and would put these
  // rows in a different place from the ITM figure above the table, which
  // leaves them out altogether.
  if (view.itmKnown === false) return 'unknown'
  return view.itm ? 'itm' : 'other'
}

/**
 * A typed bound as a number, or null when there is no bound to apply.
 *
 * Anything unreadable is treated as no bound rather than as zero. A filter
 * nobody can see the effect of is worse than one that has not been applied:
 * "abc" in the box emptying the table would look like a log that had lost its
 * rows.
 */
function bound(text: string): number | null {
  const trimmed = text.trim()
  if (trimmed === '') return null
  const value = Number(trimmed)
  return Number.isFinite(value) ? value : null
}

/** Whether this filter would leave anything out at all. */
export function isFiltering(filter: ResultFilter): boolean {
  return (
    filter.from !== '' ||
    filter.to !== '' ||
    filter.site !== '' ||
    bound(filter.minCost) !== null ||
    bound(filter.maxCost) !== null ||
    filter.place !== 'any'
  )
}

/**
 * Whether one row survives the filter.
 *
 * Dates compare as text, which works because the log keeps them as ISO days
 * and sorts them that way everywhere else.
 *
 * The cost bounds are read against the same figure the Cost column shows, so
 * what is filtered is what can be seen. That figure includes the fee, and for
 * a tournament re-entered twice it includes both bullets — so a $22 event
 * fired three times is a $66 row and a ceiling of $30 will not hold it. That
 * is the honest answer: $66 is what it cost.
 */
export function matches(view: EntryView, filter: ResultFilter): boolean {
  if (filter.from !== '' && view.date < filter.from) return false
  if (filter.to !== '' && view.date > filter.to) return false
  if (filter.site !== '' && view.site !== filter.site) return false

  const min = bound(filter.minCost)
  if (min !== null && view.cost < min) return false
  const max = bound(filter.maxCost)
  if (max !== null && view.cost > max) return false

  if (filter.place !== 'any' && placeOf(view) !== filter.place) return false
  return true
}

/** The surviving rows, in the order they came in. */
export function applyFilter(
  views: readonly EntryView[],
  filter: ResultFilter,
): EntryView[] {
  if (!isFiltering(filter)) return [...views]
  return views.filter((view) => matches(view, filter))
}

/** The rooms these rows were actually played in, for the dropdown. */
export function sitesIn(views: readonly EntryView[]): string[] {
  return [...new Set(views.map((view) => view.site))].sort((a, b) => a.localeCompare(b))
}

/** How many pages these rows need. Always at least one, so "1 of 1" reads. */
export function pageCount(total: number, size = PAGE_SIZE): number {
  if (size <= 0) return 1
  return Math.max(1, Math.ceil(total / size))
}

/**
 * A page number that exists, given how many rows there are now.
 *
 * Filtering while on page 30 leaves a page number with nothing behind it, and
 * an empty table there reads as "no results" rather than "you are past the
 * end". Clamped rather than reset to 1, so narrowing the dates slightly does
 * not throw away where you were.
 */
export function clampPage(page: number, total: number, size = PAGE_SIZE): number {
  const last = pageCount(total, size)
  if (!Number.isFinite(page)) return 1
  return Math.min(Math.max(1, Math.trunc(page)), last)
}

/** The rows on a page, counting pages from one. */
export function pageOf<T>(items: readonly T[], page: number, size = PAGE_SIZE): T[] {
  if (size <= 0) return [...items]
  const safe = clampPage(page, items.length, size)
  const start = (safe - 1) * size
  return items.slice(start, start + size)
}

/**
 * Which rows a page is showing, counting from one, for the count line.
 *
 * `first` is 0 when there is nothing to show, so the line can say so rather
 * than claiming to show row 1 of 0.
 */
export function pageRange(
  total: number,
  page: number,
  size = PAGE_SIZE,
): { first: number; last: number } {
  if (total <= 0 || size <= 0) return { first: 0, last: 0 }
  const safe = clampPage(page, total, size)
  const first = (safe - 1) * size + 1
  return { first, last: Math.min(total, safe * size) }
}
