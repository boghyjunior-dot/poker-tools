import { describe, expect, it } from 'vitest'
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  LEGACY_BACKUP_FORMATS,
  STORE_KEYS,
  backupFilename,
  backupToText,
  buildBackup,
  counts,
  emptyStores,
  isBackupFormat,
  localDay,
  parseBackup,
  readBackupText,
  totalRows,
  type BackupStores,
} from './backup'

const entry = (over: Record<string, unknown> = {}) => ({
  id: 'e1',
  date: '2026-11-20',
  name: 'Bounty Hunters',
  site: 'GGPoker',
  buyIn: 21.6,
  fee: 0,
  cashed: 0,
  bounties: 12,
  ...over,
})

const tournament = (over: Record<string, unknown> = {}) => ({
  id: 't1',
  name: 'Daily Main',
  site: 'GGPoker',
  startsAt: '2026-11-20T18:00:00.000Z',
  buyIn: 54,
  lateRegMinutes: 90,
  plan: 'playing',
  ...over,
})

const full = (): BackupStores => {
  const read = parseBackup({
    format: BACKUP_FORMAT,
    version: 1,
    takenAt: '2026-11-27T10:00:00.000Z',
    stores: {
      entries: [entry(), entry({ id: 'e2' })],
      schedule: [tournament()],
      library: [{ id: 'lib-1', name: 'Bounty Hunters', site: 'GGPoker', buyIn: 21.6, played: 2 }],
      bankrolls: [{ id: 'GGPoker', amount: 500 }],
    },
  })
  if (!read.backup) throw new Error(read.error ?? 'fixture did not parse')
  return read.backup.stores
}

describe('building a backup', () => {
  it('stamps it with the format and the version', () => {
    const backup = buildBackup(emptyStores(), '2026-11-27T10:00:00.000Z')
    expect(backup.format).toBe(BACKUP_FORMAT)
    expect(backup.version).toBe(BACKUP_VERSION)
    expect(backup.takenAt).toBe('2026-11-27T10:00:00.000Z')
  })

  it('counts each store separately', () => {
    expect(counts(full())).toEqual({ entries: 2, schedule: 1, library: 1, bankrolls: 1, ranges: 0 })
  })

  it('adds the stores up for the one number on the button', () => {
    expect(totalRows(full())).toBe(5)
    expect(totalRows(emptyStores())).toBe(0)
  })

  it('names the file for the day it was taken', () => {
    const noon = new Date(2026, 10, 27, 12, 0, 0).toISOString()
    expect(backupFilename(noon)).toBe('grind-2026-11-27.json')
  })

  it('names it for the day where you are, not the day in Greenwich', () => {
    // One in the morning east of Greenwich is still yesterday in UTC, and a
    // file stamped yesterday disagrees with the calendar on the wall. The
    // filename assertion only means something where the two differ.
    const oneAm = new Date(2026, 10, 27, 1, 0, 0).toISOString()
    expect(localDay(oneAm)).toBe('2026-11-27')
    if (oneAm.slice(0, 10) !== '2026-11-27') {
      expect(backupFilename(oneAm)).toBe('grind-2026-11-27.json')
      expect(backupFilename(oneAm)).not.toContain(oneAm.slice(0, 10))
    }
  })

  it('falls back to today rather than writing a broken filename', () => {
    expect(backupFilename('nonsense')).toMatch(/^grind-\d{4}-\d{2}-\d{2}\.json$/)
    expect(localDay('nonsense')).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('writes something a person could read', () => {
    const text = backupToText(buildBackup(full()))
    expect(text).toContain('\n  "format"')
    expect(text.endsWith('\n')).toBe(true)
  })
})

describe('the round trip', () => {
  it('brings every row back', () => {
    const before = full()
    const read = readBackupText(backupToText(buildBackup(before)))
    expect(read.error).toBeNull()
    expect(read.backup?.stores).toEqual(before)
  })

  it('keeps an empty database empty rather than inventing rows', () => {
    const read = readBackupText(backupToText(buildBackup(emptyStores())))
    expect(read.backup?.stores).toEqual(emptyStores())
  })

  it('survives a backup that has been through a text editor', () => {
    const text = backupToText(buildBackup(full())).replace('"version": 1', '"version":  1')
    expect(readBackupText(text).error).toBeNull()
  })
})

describe('backups from before the rename', () => {
  // Grind was Snap Cash while it ran as its own local app. A backup taken
  // then is the only way those results reach this one, so these tests are
  // what stands between a rename and somebody losing a year of them.
  const legacy = (stores: BackupStores) => ({
    ...buildBackup(stores),
    format: 'snap-cash-backup',
  })

  it('still knows the old marker by name', () => {
    expect(LEGACY_BACKUP_FORMATS).toContain('snap-cash-backup')
    expect(isBackupFormat('snap-cash-backup')).toBe(true)
    expect(isBackupFormat(BACKUP_FORMAT)).toBe(true)
  })

  it('restores a Snap Cash backup with every row intact', () => {
    const before = full()
    const read = parseBackup(legacy(before))
    expect(read.error).toBeNull()
    expect(read.backup?.stores).toEqual(before)
  })

  it('reads one that has been through a file, not just an object', () => {
    const read = readBackupText(JSON.stringify(legacy(full()), null, 2))
    expect(read.error).toBeNull()
    expect(read.backup?.stores.entries).toHaveLength(full().entries.length)
  })

  it('hands it back under the current marker, so the next backup is a new one', () => {
    expect(parseBackup(legacy(full())).backup?.format).toBe(BACKUP_FORMAT)
  })

  it('writes the new marker and never the old one', () => {
    expect(buildBackup(full()).format).toBe('grind-backup')
    expect(backupToText(buildBackup(full()))).not.toContain('snap-cash')
  })

  it('does not take a near miss for an old backup', () => {
    for (const format of ['snap-cash', 'Snap-Cash-Backup', 'snap-cash-backup ', '', 42, null]) {
      expect(isBackupFormat(format)).toBe(false)
      expect(parseBackup({ format, version: 1, stores: {} }).backup).toBeNull()
    }
  })
})

describe('refusing a file', () => {
  it('turns down something that is not JSON at all', () => {
    const read = readBackupText('not json {{{')
    expect(read.backup).toBeNull()
    expect(read.error).toContain('JSON')
  })

  it('turns down JSON that is not an object', () => {
    expect(parseBackup([1, 2, 3]).backup).toBeNull()
    expect(parseBackup('a string').backup).toBeNull()
    expect(parseBackup(null).backup).toBeNull()
  })

  it('turns down another tool’s JSON, however plausible', () => {
    // The shape is right and the rows would even parse. Without the marker
    // it is somebody else's file, and restoring it would replace a results
    // log with a guess.
    const read = parseBackup({ version: 1, stores: { entries: [entry()] } })
    expect(read.backup).toBeNull()
    expect(read.error).toContain('Grind')
  })

  it('turns down a backup from a newer version', () => {
    const read = parseBackup({
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION + 1,
      stores: { entries: [] },
    })
    expect(read.backup).toBeNull()
    expect(read.error).toContain('newer')
  })

  it('turns down one that does not say what version it is', () => {
    expect(parseBackup({ format: BACKUP_FORMAT, stores: {} }).error).toContain('version')
  })
})

describe('reading a damaged backup', () => {
  it('drops rows that are not results and keeps the ones that are', () => {
    const read = parseBackup({
      format: BACKUP_FORMAT,
      version: 1,
      stores: { entries: [entry(), { id: 'bad' }, 'nonsense', null, entry({ id: 'e3' })] },
    })
    expect(read.backup?.stores.entries.map((row) => row.id)).toEqual(['e1', 'e3'])
  })

  it('reads a missing store as empty rather than refusing the file', () => {
    // An older backup has no library in it. That is not damage, it is a
    // backup from before there was one, and it should still restore.
    const read = parseBackup({
      format: BACKUP_FORMAT,
      version: 1,
      stores: { entries: [entry()] },
    })
    expect(read.error).toBeNull()
    expect(counts(read.backup!.stores)).toEqual({
      entries: 1,
      schedule: 0,
      library: 0,
      bankrolls: 0,
      ranges: 0,
    })
  })

  it('reads stores that are not arrays as empty', () => {
    const read = parseBackup({
      format: BACKUP_FORMAT,
      version: 1,
      stores: { entries: { nope: true }, schedule: 7 },
    })
    expect(read.error).toBeNull()
    expect(totalRows(read.backup!.stores)).toBe(0)
  })

  it('reads a missing stores block as an empty database', () => {
    const read = parseBackup({ format: BACKUP_FORMAT, version: 1 })
    expect(read.error).toBeNull()
    expect(totalRows(read.backup!.stores)).toBe(0)
  })

  it('does not mind a missing timestamp', () => {
    const read = parseBackup({ format: BACKUP_FORMAT, version: 1, stores: {} })
    expect(read.backup?.takenAt).toBe('')
  })

  it('ignores anything else somebody added to the file', () => {
    const read = parseBackup({
      format: BACKUP_FORMAT,
      version: 1,
      stores: { entries: [entry()], somethingElse: [1, 2] },
      note: 'hello',
    })
    expect(read.error).toBeNull()
    expect(Object.keys(read.backup!.stores).sort()).toEqual([...STORE_KEYS].sort())
  })
})
