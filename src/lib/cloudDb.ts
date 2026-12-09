/**
 * The four Grind lists, in the account rather than in the browser.
 *
 * This is `localDb.ts` with the network in the middle, and deliberately the
 * same four operations: read a store, replace a store, put one record. The
 * table behind it is `grind_records`, one row per record, keyed by the `id`
 * the app already puts on everything it stores — see
 * `supabase/migrations/0006_grind.sql` for why one table with a jsonb payload
 * rather than four tables of columns.
 *
 * Thin, like every other store in here that talks to Supabase, because this
 * file ships to the browser and can be rewritten by anybody with the
 * developer tools open. It decides nothing: row-level security decides whose
 * rows these are, and the two functions in 0006 decide how many there may be
 * and how big one may get. There is no row id in this file and no `user_id`
 * either — the server knows who is asking and there is no way to ask on
 * somebody else's behalf.
 *
 * Everything here throws on failure, and that is the important difference
 * from a store whose failures can be shrugged off. A read that quietly
 * returned an empty list would be indistinguishable from an account with
 * nothing in it, and the very next thing the page does is save what it is
 * holding — which would replace a year of results with the empty array it
 * started with. So a failed read has to be loud enough to stop the save.
 */

import { loadSupabase } from './supabase'
import { failureWith, type ApiError } from './supabaseError'
import type { StoreName } from './localDb'

/**
 * How many rows one request asks for.
 *
 * PostgREST caps a response at a thousand rows by default and says nothing
 * about it: the thousand-and-first result would simply not be there, and the
 * next save would delete it for good. So the read pages explicitly rather
 * than trusting one request to bring everything.
 */
export const PAGE = 1000

function failure(error: ApiError): Error {
  return failureWith(error, 'no_grind_tables')
}

/**
 * Whether paging should ask for another page.
 *
 * A short page is the last page. A full one might be the last page too, and
 * asking once more for nothing is the price of knowing. Pure, so the rule can
 * be tested without a network.
 */
export function wantsAnotherPage(received: number, page = PAGE): boolean {
  return received === page
}

/**
 * A stored row, as a record.
 *
 * Rows come back as `{ payload: … }` and the payload is whatever the app
 * wrote, which is to say untrusted: the shape has already changed twice, and
 * a row written by last month's bundle is as unknown as one typed into the
 * SQL editor. Anything that is not an object is dropped here, and every
 * caller puts what survives through its own `parseStored` as well.
 */
export function payloadsOf(rows: unknown): unknown[] {
  if (!Array.isArray(rows)) return []
  const out: unknown[] = []
  for (const row of rows) {
    if (typeof row !== 'object' || row === null) continue
    const payload = (row as { payload?: unknown }).payload
    if (typeof payload === 'object' && payload !== null && !Array.isArray(payload)) {
      out.push(payload)
    }
  }
  return out
}

/**
 * Everything in one store, for whoever is signed in.
 *
 * Throws if there is no project in this build, if the SQL has not been run,
 * or if the request does not come back. See the module note for why it must.
 */
export async function readAllFromCloud<T>(store: StoreName): Promise<T[]> {
  const supabase = await loadSupabase()
  if (supabase === null) throw new Error('not_configured')

  const records: unknown[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('grind_records')
      .select('payload')
      .eq('store', store)
      .range(from, from + PAGE - 1)
    if (error) throw failure(error)
    const page = payloadsOf(data)
    records.push(...page)
    if (!wantsAnotherPage(Array.isArray(data) ? data.length : 0)) break
  }
  return records as T[]
}

/**
 * Make the stored list match this one, and report what is actually there.
 *
 * The count comes from the database counting its own rows after the write,
 * not from the length of what was sent. That is the same discipline
 * `saveEntriesToDb` has locally and for the same reason: a store that accepts
 * a write and keeps nothing looks exactly like a store that worked, right up
 * until the next load.
 */
export async function replaceInCloud<T extends { id: string }>(
  store: StoreName,
  records: readonly T[],
): Promise<number> {
  const supabase = await loadSupabase()
  if (supabase === null) throw new Error('not_configured')

  const { data, error } = await supabase.rpc('grind_replace', {
    p_store: store,
    p_records: records,
  })
  if (error) throw failure(error)
  return typeof data === 'number' ? data : records.length
}

/** Add or correct one record, leaving the rest of the store alone. */
export async function putInCloud<T extends { id: string }>(
  store: StoreName,
  record: T,
): Promise<number> {
  const supabase = await loadSupabase()
  if (supabase === null) throw new Error('not_configured')

  const { data, error } = await supabase.rpc('grind_put', {
    p_store: store,
    p_record: record,
  })
  if (error) throw failure(error)
  return typeof data === 'number' ? data : 0
}

/**
 * Put a backup back: all four lists, or none of them.
 *
 * One call rather than four, because four would not be one transaction and a
 * restore that stops half way leaves last week's results beside this week's
 * schedule. `grind_restore` in 0006 does the whole lot inside one function
 * for exactly that reason, and `writeStores` in localDb.ts does the same
 * locally.
 *
 * Returns what each store ended up holding, counted by the database.
 */
export async function restoreInCloud(stores: {
  entries: readonly { id: string }[]
  schedule: readonly { id: string }[]
  library: readonly { id: string }[]
  bankrolls: readonly { id: string }[]
  ranges: readonly { id: string }[]
}): Promise<Record<StoreName, number>> {
  const supabase = await loadSupabase()
  if (supabase === null) throw new Error('not_configured')

  const { data, error } = await supabase.rpc('grind_restore', { p_stores: stores })
  if (error) throw failure(error)
  return countsOf(data)
}

/** The counts `grind_restore` hands back, as numbers, missing ones as zero. */
export function countsOf(data: unknown): Record<StoreName, number> {
  const row = typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {}
  const one = (name: StoreName): number => {
    const value = row[name]
    return typeof value === 'number' && Number.isFinite(value) ? value : 0
  }
  return {
    entries: one('entries'),
    schedule: one('schedule'),
    library: one('library'),
    bankrolls: one('bankrolls'),
    ranges: one('ranges'),
  }
}
