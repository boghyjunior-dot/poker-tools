/**
 * The whole database, in one file you can keep somewhere else.
 *
 * Grind holds the only copy of things nobody can reconstruct. A schedule
 * can be remade in an evening and the cards can be loaded again, but no one
 * remembers what two hundred tournaments paid. That copy lives in one
 * browser's IndexedDB, keyed to one origin, and it goes the moment site data
 * is cleared, the profile is replaced or the machine is.
 *
 * Keyed to one origin is also why this file is the only way to move house:
 * a database made at localhost does not exist at snapper.poker, and one made
 * on a laptop does not exist on a phone. Out here, in there.
 *
 * The Tracker could already write a CSV, but a CSV is a report and not a
 * backup: it loses the schedule and the bankrolls entirely, and nothing reads
 * it back in, so the only thing you could do with it after the fact is retype
 * it. This is the round trip — everything out, everything in.
 *
 * The file is JSON, and deliberately plain: a format marker, a version, the
 * day it was taken, and the four stores under their own names. Somebody
 * opening it in a text editor in two years should be able to see what it is
 * and pull a number out of it by hand.
 */

import { localDay } from './localDay'
import { parseStored as parseEntries, type Entry } from './tracker'
import { parseStored as parseTournaments, type Tournament } from './schedule'
import { parseBankrolls, type SiteBankroll } from './siteBankrolls'
import { parseStoredRanges, type SavedRange } from './savedRanges'
import { parseStoredLibrary, type SavedTournament } from './tournamentLibrary'

/** What the file says it is, so another JSON file cannot be mistaken for one. */
export const BACKUP_FORMAT = 'grind-backup'

/**
 * Markers this build still reads, though it no longer writes them.
 *
 * Grind was called Snap Cash while it ran as a separate local app, and every
 * backup taken then says so in its first line. Those files are the only way
 * anybody's results get from the old app to this one, so refusing them over
 * a name would turn a rename into data loss. The contents are identical;
 * only the label changed.
 */
export const LEGACY_BACKUP_FORMATS: readonly string[] = ['snap-cash-backup']

/** Whether a file's marker is one of ours, current or inherited. */
export function isBackupFormat(format: unknown): boolean {
  return format === BACKUP_FORMAT || LEGACY_BACKUP_FORMATS.includes(format as string)
}

/**
 * Raise this only when an old file would be read wrongly rather than just
 * incompletely. A store added later is missing from an old backup, and
 * missing reads as empty, which is already the right answer.
 */
export const BACKUP_VERSION = 1

/** The stores, in the order the panel counts them out. */
export const STORE_LABELS = {
  entries: 'Results',
  schedule: 'Schedule',
  library: 'Saved tournaments',
  bankrolls: 'Bankrolls',
  ranges: 'Saved ranges',
} as const

export type StoreKey = keyof typeof STORE_LABELS

export interface BackupStores {
  entries: Entry[]
  schedule: Tournament[]
  library: SavedTournament[]
  bankrolls: SiteBankroll[]
  ranges: SavedRange[]
}

export interface Backup {
  format: string
  version: number
  /** ISO timestamp. Shown when restoring, so you know which one you picked. */
  takenAt: string
  stores: BackupStores
}

export const STORE_KEYS: readonly StoreKey[] = [
  'entries',
  'schedule',
  'library',
  'bankrolls',
  'ranges',
]

export function emptyStores(): BackupStores {
  return { entries: [], schedule: [], library: [], bankrolls: [], ranges: [] }
}

export function buildBackup(
  stores: BackupStores,
  takenAt: string = new Date().toISOString(),
): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, takenAt, stores }
}

/** How many rows are in each store, for the before-and-after on screen. */
export function counts(stores: BackupStores): Record<StoreKey, number> {
  return {
    entries: stores.entries.length,
    schedule: stores.schedule.length,
    library: stores.library.length,
    bankrolls: stores.bankrolls.length,
    ranges: stores.ranges.length,
  }
}

export function totalRows(stores: BackupStores): number {
  return STORE_KEYS.reduce((sum, key) => sum + stores[key].length, 0)
}

/**
 * takenAt is a UTC instant, which is the right thing to store and the wrong
 * thing to show — see localDay, which the filename and the panel both go
 * through.
 */
export { localDay }

/**
 * A name that sorts by date and says what it came from.
 *
 * Day resolution: two backups on one day overwriting each other in a
 * downloads folder is a browser's problem to solve, and it solves it by
 * adding a number, which is better than a filename nobody can read.
 */
export function backupFilename(takenAt: string = new Date().toISOString()): string {
  return `grind-${localDay(takenAt)}.json`
}

export interface BackupRead {
  backup: Backup | null
  /** Why it was refused, ready to show. Null when it was not. */
  error: string | null
}

/**
 * Read a file back, trusting none of it.
 *
 * Every row goes through the same parser the app uses on its own database,
 * because a backup is exactly as untrusted as anything else that arrives from
 * outside the running page — it may have been hand-edited, written by an
 * older build, or be some other tool's JSON entirely.
 *
 * The three refusals are the ones where carrying on would be worse than
 * stopping: something that is not an object at all, something that does not
 * claim to be one of these, and something from a future version, which may
 * mean things this build would quietly drop on the floor.
 */
export function parseBackup(raw: unknown): BackupRead {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { backup: null, error: 'That file is not a Grind backup.' }
  }

  const record = raw as Record<string, unknown>
  if (!isBackupFormat(record.format)) {
    return {
      backup: null,
      error: 'That file is not a Grind backup — it has no Grind marker in it.',
    }
  }

  const version = Number(record.version)
  if (!Number.isFinite(version) || version < 1) {
    return { backup: null, error: 'That backup does not say which version it is.' }
  }
  if (version > BACKUP_VERSION) {
    return {
      backup: null,
      error:
        'That backup was written by a newer version of Grind, so this one would drop part of it. Update first.',
    }
  }

  const held =
    typeof record.stores === 'object' && record.stores !== null && !Array.isArray(record.stores)
      ? (record.stores as Record<string, unknown>)
      : {}

  return {
    backup: {
      format: BACKUP_FORMAT,
      version,
      takenAt: typeof record.takenAt === 'string' ? record.takenAt : '',
      stores: {
        entries: parseEntries(held.entries),
        schedule: parseTournaments(held.schedule),
        library: parseStoredLibrary(held.library),
        bankrolls: parseBankrolls(held.bankrolls),
        // Absent from every backup written before ranges existed, which
        // parses to an empty list rather than an error: an old backup is
        // still a good backup of what it holds.
        ranges: parseStoredRanges(held.ranges),
      },
    },
    error: null,
  }
}

/** Text in, backup out, with a bad file reported rather than thrown. */
export function readBackupText(text: string): BackupRead {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { backup: null, error: 'That file is not readable as JSON.' }
  }
  return parseBackup(raw)
}

/** The file's contents, indented, because a backup is also a thing people read. */
export function backupToText(backup: Backup): string {
  return `${JSON.stringify(backup, null, 2)}\n`
}
