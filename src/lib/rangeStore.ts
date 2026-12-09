/**
 * Saved ranges, in the account.
 *
 * Same shape as the results log's store, and the same reasoning applies with
 * one twist: a range is quick to rebuild but hard to rebuild *exactly*, and a
 * range that has quietly changed is worse than one that is missing. You would
 * go on using it, and every number it feeds would be a little wrong.
 *
 * So the account is where they live, the browser keeps a copy for the next
 * flat battery, and the copy is only ever written after the account has
 * confirmed what it kept.
 */

import { replaceInCloud } from './cloudDb'
import { readFromAccount } from './grindAccount'
import { claimLocalCopyIfAny, keepLocalCopy, readLocalCopy } from './grindLocal'
import { planLoad, type LoadPlan } from './persisted'
import { parseStoredRanges, type SavedRange } from './savedRanges'

/** What a range picker should open with, and whether the account owes a write. */
export async function loadRangesFromDb(): Promise<LoadPlan<SavedRange>> {
  const inBrowser = await readLocalCopy<SavedRange>('ranges', parseStoredRanges)
  claimLocalCopyIfAny(inBrowser.length)

  const account = await readFromAccount<SavedRange>('ranges', parseStoredRanges)

  // No seed. The built-in ranges are a separate list and always available;
  // an empty saved list means somebody has not built one yet, and planting
  // a starter range under their name would be putting words in their mouth.
  return {
    ...planLoad<SavedRange>({
      fromAccount: account.records,
      fromBrowser: inBrowser,
      offline: inBrowser,
    }),
    reason: account.reason,
  }
}

/**
 * Save the list, then report what is actually stored.
 *
 * The count comes back from the database counting its own rows, for the
 * reason the Tracker does the same: a store can accept a write and keep
 * nothing, and that is indistinguishable from a working save until the next
 * reload. Throws if it cannot save at all.
 */
export async function saveRangesToDb(ranges: readonly SavedRange[]): Promise<number> {
  const stored = await replaceInCloud('ranges', ranges)
  // Only once the account has taken it: a copy of something that did not
  // save is worse than no copy, because it looks like it did.
  keepLocalCopy('ranges', ranges)
  return stored
}
