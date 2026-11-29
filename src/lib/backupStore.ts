/**
 * The backup, against the database.
 *
 * Thin on purpose, like the rest of the storage layer: every decision worth
 * testing is in backup.ts, and what is left here is four reads and one
 * transaction.
 */

import { readAll, writeStores, indexedDbAvailable } from './localDb'
import { counts, emptyStores, type BackupStores, type StoreKey } from './backup'
import { parseStored as parseEntries, type Entry } from './tracker'
import { parseStored as parseTournaments, type Tournament } from './schedule'
import { parseBankrolls, type SiteBankroll } from './siteBankrolls'
import { parseStoredLibrary, type SavedTournament } from './tournamentLibrary'

/**
 * Everything the database holds, ready to be written out.
 *
 * Rows come back through their own parsers rather than straight off the
 * disk, so a backup cannot carry forward a shape this build would refuse to
 * read. A backup of rows nothing can load is not a backup.
 */
export async function readEverything(): Promise<BackupStores> {
  if (!indexedDbAvailable()) return emptyStores()
  const [entries, schedule, library, bankrolls] = await Promise.all([
    readAll<Entry>('entries').catch(() => []),
    readAll<Tournament>('schedule').catch(() => []),
    readAll<SavedTournament>('library').catch(() => []),
    readAll<SiteBankroll>('bankrolls').catch(() => []),
  ])
  return {
    entries: parseEntries(entries),
    schedule: parseTournaments(schedule),
    library: parseStoredLibrary(library),
    bankrolls: parseBankrolls(bankrolls),
  }
}

/**
 * Put a backup back, all four stores or none of them.
 *
 * Then read the database again and return what it actually kept, for the
 * same reason the Tracker does after every save: a browser can accept a
 * write and keep nothing, and "restored" on screen over an empty database is
 * the one lie this feature must not tell.
 */
export async function restoreEverything(
  stores: BackupStores,
): Promise<Record<StoreKey, number>> {
  if (!indexedDbAvailable()) throw new Error('This browser has no database to restore into.')
  await writeStores({
    entries: stores.entries,
    schedule: stores.schedule,
    library: stores.library,
    bankrolls: stores.bankrolls,
  })
  return counts(await readEverything())
}
