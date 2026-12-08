/**
 * Whose the copy in this browser is.
 *
 * Grind's four lists used to live in IndexedDB and now live in an account.
 * The local copy is still read once, so that somebody who has been keeping
 * results here since before there were accounts finds them in their account
 * the first time they sign in rather than finding an empty page. It is not
 * written again afterwards — two copies of the same list, one of them stale,
 * is how you lose the newer one, and that is the same decision the schedule
 * made about localStorage when it moved into IndexedDB.
 *
 * Reading it once is almost harmless. Almost, because of one case: two
 * accounts in one browser. If a browser's local copy were offered to whoever
 * signed in next, the second person would be handed the first person's
 * results — not a sync bug, a disclosure. So the first signed-in account to
 * see a non-empty local copy writes its id beside it, and from then on no
 * other account reads it.
 *
 * What this is not: a lock, or a claim on the data. The copy is still in that
 * person's own browser and they can still take it out through the backup
 * panel. The id is a note saying which account already has it, and the only
 * thing it prevents is handing it to somebody else by accident.
 */

/** Alongside every other key this site keeps, so one clear removes all of it. */
export const GRIND_OWNER_KEY = 'poker-tools:grind-owner'

/**
 * Whether the local copy may be read for this account.
 *
 * Unclaimed means nobody has signed in here yet and the copy predates
 * accounts, which is the case worth migrating. Claimed by somebody else is
 * the case worth refusing. Pure, so the rule can be tested without a
 * browser — which is the only reason it is a function rather than two lines
 * inside the store.
 *
 * `user` null is a page running without accounts at all, where "this
 * browser's data" is the whole story and there is nobody to withhold it from.
 */
export function localCopyIsMine(owner: string | null, user: string | null): boolean {
  if (user === null) return true
  if (owner === null || owner === '') return true
  return owner === user
}

/** The account already associated with this browser's copy, if any. */
export function readOwner(): string | null {
  if (typeof localStorage === 'undefined') return null
  try {
    const stored = localStorage.getItem(GRIND_OWNER_KEY)
    return stored === null || stored.trim() === '' ? null : stored
  } catch {
    // Private mode. Nothing has been claimed because nothing is kept.
    return null
  }
}

/**
 * Note that this account has seen the local copy.
 *
 * Called the moment a signed-in account reads a non-empty one, not after the
 * upload succeeds. That is deliberate and it is the safe direction to be
 * wrong in: claiming it and failing to upload means this account tries again
 * next time, while uploading and failing to claim would leave the copy open
 * to the next account that signs in.
 */
export function claimLocalCopy(user: string): void {
  if (typeof localStorage === 'undefined' || user === '') return
  try {
    localStorage.setItem(GRIND_OWNER_KEY, user)
  } catch {
    // Nothing to do. The hand-up still works; it just is not remembered,
    // which on a browser that keeps nothing is true of the copy as well.
  }
}
