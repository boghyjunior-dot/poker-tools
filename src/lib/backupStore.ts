/**
 * The backup, against the account.
 *
 * Thin on purpose, like the rest of the storage layer: every decision worth
 * testing is in backup.ts, and what is left here is one read and one
 * transaction.
 *
 * It reads the account rather than this browser, which is the only answer
 * that still means anything now that the account is the store of record. A
 * backup of the local copy would be a backup of a cache: right most of the
 * time, and quietly a week old exactly when somebody needs it.
 */

import { readAllFromCloud, restoreInCloud } from './cloudDb'
import { keepLocalCopies } from './grindLocal'
import { counts, type BackupStores, type StoreKey } from './backup'
import { parseStored as parseEntries, type Entry } from './tracker'
import { parseStored as parseTournaments, type Tournament } from './schedule'
import { parseBankrolls, type SiteBankroll } from './siteBankrolls'
import { parseStoredRanges, type SavedRange } from './savedRanges'
import { parseStoredLibrary, type SavedTournament } from './tournamentLibrary'

/**
 * Everything the account holds, ready to be written out.
 *
 * Rows come back through their own parsers rather than straight off the wire,
 * so a backup cannot carry forward a shape this build would refuse to read. A
 * backup of rows nothing can load is not a backup.
 *
 * Throws, unlike the version that read this browser. It could afford to
 * shrug: a local read that failed meant a browser with no database, and an
 * empty file was an honest description of it. A network read that failed
 * means an account full of results nobody could reach, and writing an empty
 * file over somebody's only backup is precisely the thing a backup exists to
 * prevent.
 */
export async function readEverything(): Promise<BackupStores> {
  const [entries, schedule, library, bankrolls, ranges] = await Promise.all([
    readAllFromCloud<Entry>('entries'),
    readAllFromCloud<Tournament>('schedule'),
    readAllFromCloud<SavedTournament>('library'),
    readAllFromCloud<SiteBankroll>('bankrolls'),
    readAllFromCloud<SavedRange>('ranges'),
  ])
  return {
    entries: parseEntries(entries),
    schedule: parseTournaments(schedule),
    library: parseStoredLibrary(library),
    bankrolls: parseBankrolls(bankrolls),
    ranges: parseStoredRanges(ranges),
  }
}

/**
 * Put a backup back, all four stores or none of them.
 *
 * One call, because four would not be one transaction — see `grind_restore`
 * in supabase/migrations/0006_grind.sql. Then read the account again and
 * return what it actually kept, for the same reason the Tracker does after
 * every save: a store can accept a write and keep nothing, and "restored" on
 * screen over an empty account is the one lie this feature must not tell.
 */
export async function restoreEverything(
  stores: BackupStores,
): Promise<Record<StoreKey, number>> {
  await restoreInCloud({
    entries: stores.entries,
    schedule: stores.schedule,
    library: stores.library,
    bankrolls: stores.bankrolls,
    ranges: stores.ranges,
  })

  const kept = await readEverything()
  // The pages read this copy when the account cannot be reached, so a restore
  // has to reach it too, or the next flat battery shows last week. All four
  // in one transaction, for the same reason `grind_restore` is one function.
  keepLocalCopies(kept)

  return counts(kept)
}
