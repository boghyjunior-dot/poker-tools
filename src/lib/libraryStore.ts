/**
 * The tournaments you play, in the account.
 *
 * Same shape as the other two stores, with one difference: it has a seed.
 * Nobody should have to type in thirty tournaments they have already logged
 * a hundred results for, so the first load reads the list out of the history
 * that is already there.
 *
 * Once. The flag matters more than it looks — without it, deleting every
 * saved tournament would hand them all back on the next reload, and a list
 * you cannot empty is not a list you own. Logging a result still puts one
 * back, which is the library learning rather than the library ignoring you.
 */

import { replaceInCloud } from './cloudDb'
import { readFromAccount } from './grindAccount'
import { claimLocalCopyIfAny, keepLocalCopy, readLocalCopy } from './grindLocal'
import { planLoad, type LoadPlan } from './persisted'
import {
  libraryFromEntries,
  parseStoredLibrary,
  type SavedTournament,
} from './tournamentLibrary'
import type { Entry } from './tracker'

export const LIBRARY_SEEDED_KEY = 'poker-tools:library-seeded'

function seeded(): boolean {
  if (typeof localStorage === 'undefined') return false
  try {
    return localStorage.getItem(LIBRARY_SEEDED_KEY) !== null
  } catch {
    return false
  }
}

function markSeeded(): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(LIBRARY_SEEDED_KEY, '1')
  } catch {
    // Private mode. The list is rebuilt from the log next time, which is the
    // mild failure rather than the bad one.
  }
}

/**
 * What the Tracker's quick-pick list should open with.
 *
 * Handed the log it has just loaded, because the seed is built from it and
 * reading the results twice to do that would be reading them twice.
 */
export async function loadLibraryFromDb(
  entries: readonly Entry[],
): Promise<LoadPlan<SavedTournament>> {
  const inBrowser = await readLocalCopy<SavedTournament>('library', parseStoredLibrary)
  claimLocalCopyIfAny(inBrowser.length)

  const account = await readFromAccount<SavedTournament>('library', parseStoredLibrary)

  const plan = planLoad<SavedTournament>({
    fromAccount: account.records,
    // This list has never lived in localStorage, so the browser's only copy
    // is the IndexedDB one above.
    fromBrowser: inBrowser,
    offline: inBrowser,
    seed: () => libraryFromEntries(entries),
    seeded: seeded(),
  })

  if (plan.source === 'seeded') markSeeded()
  return { ...plan, reason: account.reason }
}

/** Replace the stored library, and report what the account kept. */
export async function saveLibraryToDb(library: readonly SavedTournament[]): Promise<number> {
  const stored = await replaceInCloud('library', library)
  keepLocalCopy('library', library)
  return stored
}
