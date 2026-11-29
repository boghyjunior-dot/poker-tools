/**
 * The tournaments you play, in the database.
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

import { readAll, writeAll, indexedDbAvailable } from './localDb'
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
  const fromDatabase = indexedDbAvailable()
    ? parseStoredLibrary(await readAll<SavedTournament>('library').catch(() => []))
    : []

  const plan = planLoad<SavedTournament>({
    fromDatabase,
    // Nothing to migrate: this list has never lived in localStorage.
    fromLegacy: [],
    seed: () => libraryFromEntries(entries),
    seeded: seeded(),
  })

  if (plan.source === 'seeded') markSeeded()
  return plan
}

/** Replace the stored library, and report what the database kept. */
export async function saveLibraryToDb(library: readonly SavedTournament[]): Promise<number> {
  if (!indexedDbAvailable()) throw new Error('This browser has no database to save to.')
  await writeAll('library', library)
  const stored = await readAll<SavedTournament>('library')
  return stored.length
}
