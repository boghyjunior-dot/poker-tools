/**
 * Moving a list into an account without losing it on the way.
 *
 * Three things make this worth a module of its own rather than a few lines in
 * each page.
 *
 * The first is the migration, which has now happened twice. Everything was in
 * localStorage; then it was in IndexedDB; now it is in the account, because a
 * browser's own storage is one device deep and goes the moment site data is
 * cleared. Read the account, see nothing, and write the current state back,
 * and you have replaced a year of results with the empty array the page was
 * holding while it waited. The order has to be: read everywhere, decide, and
 * only then let anything save.
 *
 * The second is that the read is now asynchronous and the save is not. A page
 * that saves whatever it is holding, on mount, writes `[]` over the store
 * before the load it is waiting for has returned. That is not a hypothetical
 * — it is the same shape as the bug that emptied the schedule once already,
 * and the guard against it is the `ready` flag below being false until there
 * is something real to save.
 *
 * The third arrived with the account: the read can now fail rather than
 * merely come back empty, and those two are nothing alike. An account that
 * holds nothing is somebody's first evening. An account that could not be
 * read is somebody's four hundred tournaments, behind a dropped connection —
 * and the one thing that must not happen next is a save. So a failed read is
 * its own outcome, `offline`, which shows the browser's copy and refuses to
 * write anything at all.
 */

export type LoadSource =
  /** The account's own rows: the store of record, and the normal case. */
  | 'account'
  /** Moved up out of this browser, where Grind used to keep everything. */
  | 'migrated'
  | 'seeded'
  | 'empty'
  /** The account could not be read. Showing a copy, saving nothing. */
  | 'offline'

export interface LoadPlan<T> {
  /** What the page should hold. */
  records: T[]
  /** Whether that needs writing to the account, because it came from elsewhere. */
  writeBack: boolean
  /** Where it came from, for the page to say so and for tests to pin. */
  source: LoadSource
  /**
   * Why the account could not be read, when `source` is `offline`.
   *
   * Set by the stores rather than by `planLoad`, which never sees an error —
   * it is handed a null and that is all it needs to know. The page wants the
   * reason, though: "could not reach your account" and "the SQL in
   * supabase/migrations has not been run against this project" are different
   * things to be told, and the second one is the likeliest.
   */
  reason?: string | null
}

/**
 * Decide what a list should start as.
 *
 * The account wins whenever it has anything, because it is the store of
 * record the moment it holds a row — a copy left behind in this browser by an
 * older build must never overwrite newer work done on another device.
 */
export function planLoad<T>(options: {
  /**
   * What the account holds, or null when it could not be read at all.
   *
   * Null rather than an empty array, and the distinction is the whole reason
   * this parameter is shaped like this: see the module note.
   */
  fromAccount: readonly T[] | null
  /** What this browser still holds, for moving up once. */
  fromBrowser: readonly T[]
  /**
   * The copy kept in this browser of what the account last confirmed.
   *
   * Read only when the account could not be, and never written back from:
   * it is a copy, so it is allowed to be behind, and a plan built on it says
   * so by being `offline`.
   */
  offline?: readonly T[]
  /** Built only when everything is empty and nothing has been seeded yet. */
  seed?: () => T[]
  /** Whether the seed has already been offered once and declined or cleared. */
  seeded?: boolean
}): LoadPlan<T> {
  const { fromAccount, fromBrowser, offline = [], seed, seeded = false } = options

  if (fromAccount === null) {
    return { records: [...offline], writeBack: false, source: 'offline' }
  }
  if (fromAccount.length > 0) {
    return { records: [...fromAccount], writeBack: false, source: 'account' }
  }
  if (fromBrowser.length > 0) {
    return { records: [...fromBrowser], writeBack: true, source: 'migrated' }
  }
  if (seed && !seeded) {
    return { records: seed(), writeBack: true, source: 'seeded' }
  }
  return { records: [], writeBack: false, source: 'empty' }
}

/**
 * How long to wait before sending a list that is still being typed.
 *
 * Nothing needed this while the store was in this browser: a write cost a
 * millisecond and firing one per keystroke was free. Each one is now a
 * request, and typing "2500" into a bankroll box would send four — three of
 * them describing a number nobody meant. Half a second is long enough to
 * finish a figure and short enough that nobody closes the tab inside it.
 */
export const SAVE_DELAY_MS = 500

/**
 * Whether a change is safe to write.
 *
 * `ready` is false until the load has finished, which is the first guard: a
 * save that fires before then is the page's empty starting state, not
 * anything the person did.
 */
export function shouldPersist(ready: boolean): boolean {
  return ready
}

/**
 * Whether a plan may be saved from at all.
 *
 * The second guard, and the one the account introduced. A page that loaded
 * `offline` is showing a copy of somebody's list without having been able to
 * reach the real one; saving from it would replace what it could not read
 * with what it guessed. So it shows the numbers and the page stays read-only
 * until a reload gets through.
 */
export function canSave(source: LoadSource): boolean {
  return source !== 'offline'
}
