/**
 * The copy of Grind that stays in this browser.
 *
 * It used to be the only copy. Now the account is the store of record and
 * this is two smaller jobs:
 *
 *   - the way up. Somebody who has been logging results here since before
 *     there were accounts should find them in their account the first time
 *     they sign in, not find an empty page. So the local lists are read once
 *     and handed up, and after that nothing reads them for that purpose
 *     again.
 *
 *   - the way to still see them. After every save the account confirms, what
 *     it confirmed is written here as well. That copy is never a source for a
 *     write — it is allowed to be behind — but when the account cannot be
 *     reached it is the difference between somebody looking at their results
 *     and somebody looking at a blank page with an error on it.
 *
 * Nothing here is ever the thing that gets saved, which is the whole of the
 * discipline: two copies of the same list, one of them stale, is how you lose
 * the newer one, and the newer one is always the account's.
 */

import {
  readAll,
  writeAll,
  writeOne,
  writeStores,
  indexedDbAvailable,
  type StoreName,
} from './localDb'
import { claimLocalCopy, localCopyIsMine, readOwner } from './grindOwner'
import { signedInUserId } from './auth'

/**
 * What this browser holds for one store, or nothing when it is not this
 * account's to read.
 *
 * Rows come back through the caller's own parser rather than straight off the
 * disk, because a record written by an older build is exactly as untrusted as
 * one from anywhere else — and these, by definition, were written by an older
 * build.
 *
 * Never throws. A browser with no database, a private window, a quota prompt
 * declined: all of them mean the same thing here, which is that there is
 * nothing in this browser to hand up or fall back on.
 */
export async function readLocalCopy<T>(
  store: StoreName,
  parse: (rows: unknown) => T[],
): Promise<T[]> {
  if (!localCopyIsMine(readOwner(), signedInUserId())) return []
  if (!indexedDbAvailable()) return []
  return parse(await readAll<T>(store).catch(() => []))
}

/**
 * Note that this account has seen a copy, so no other account reads it.
 *
 * Takes a count rather than the list, because the caller has often combined
 * two places by the time it knows there is anything at all. See
 * `grindOwner.ts` for what this prevents and what it deliberately does not.
 */
export function claimLocalCopyIfAny(count: number): void {
  const user = signedInUserId()
  if (count > 0 && user !== null) claimLocalCopy(user)
}

/**
 * Keep a copy of what the account has just confirmed.
 *
 * Deliberately not awaited and deliberately silent. This is a copy of
 * something already saved: a browser that will not keep it has lost nothing
 * that matters, and an error here would be an error about a success, which is
 * the most confusing thing an interface can say.
 */
export function keepLocalCopy<T extends { id: string }>(
  store: StoreName,
  records: readonly T[],
): void {
  const user = signedInUserId()
  if (user !== null) claimLocalCopy(user)
  if (!indexedDbAvailable()) return
  void writeAll(store, records).catch(() => {
    // See above. There is nothing to tell anybody.
  })
}

/**
 * Keep one record the account has just taken, without rewriting the rest.
 *
 * What the Schedule's bust-out needs: it writes a single result and has no
 * business deciding what else is in the log, so the copy is updated the same
 * way. Rewriting the whole store from a page that is not holding it is how
 * you lose the rows it never knew about.
 */
export function keepOneLocally<T extends { id: string }>(store: StoreName, record: T): void {
  const user = signedInUserId()
  if (user !== null) claimLocalCopy(user)
  if (!indexedDbAvailable()) return
  void writeOne(store, record).catch(() => {
    // Same as above: a copy that did not stick costs nothing.
  })
}

/**
 * Keep copies of several stores at once, or of none of them.
 *
 * For the restore, which is the one moment all four change together. Four
 * separate writes could leave last week's results beside this week's
 * schedule in the copy — the exact state `writeStores` exists to prevent, and
 * the exact state the account itself is protected from by `grind_restore`
 * being one function.
 */
export function keepLocalCopies(batch: {
  entries: readonly { id: string }[]
  schedule: readonly { id: string }[]
  library: readonly { id: string }[]
  bankrolls: readonly { id: string }[]
  ranges: readonly { id: string }[]
}): void {
  const user = signedInUserId()
  if (user !== null) claimLocalCopy(user)
  if (!indexedDbAvailable()) return
  void writeStores(batch).catch(() => {
    // Same as above.
  })
}
