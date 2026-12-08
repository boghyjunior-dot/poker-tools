/**
 * Take the account out, and put one back.
 *
 * On the front door rather than inside a tool, because it is not one tool's
 * data: a backup that saved the results and left the schedule and the
 * bankrolls behind would be the same half-measure the CSV export already is.
 *
 * It reads the account rather than this browser, now that the account is
 * where the four lists live. Which makes it a different thing than it was:
 * not the only copy any more, but still the only one that is neither in a
 * browser nor on somebody else's computer — and still the only way to carry a
 * results log somewhere this site is not.
 *
 * Restoring is the only destructive thing in Grind, so it is two steps
 * with the numbers on screen between them. The first step reads the file and
 * says what is in it against what is here; the second is the only button
 * that writes.
 */

import { useEffect, useRef, useState } from 'react'
import {
  STORE_KEYS,
  STORE_LABELS,
  backupFilename,
  backupToText,
  buildBackup,
  counts,
  emptyStores,
  localDay,
  readBackupText,
  totalRows,
  type Backup,
  type BackupStores,
  type StoreKey,
} from '../../lib/backup'
import { readEverything, restoreEverything } from '../../lib/backupStore'
import { explainGrindError } from '../../lib/grindErrors'
import { useT } from '../../lib/i18n'

/** The counts for one set of stores, as a row of small figures. */
function Counts({ stores }: { stores: BackupStores }) {
  const t = useT()
  const tally = counts(stores)
  return (
    <dl className="flex flex-wrap gap-x-5 gap-y-1">
      {STORE_KEYS.map((key: StoreKey) => (
        <div key={key} className="flex items-baseline gap-1.5">
          <dt className="text-[11px] text-slate-500">{t(STORE_LABELS[key])}</dt>
          <dd className="text-sm font-semibold tabular-nums text-slate-200">{tally[key]}</dd>
        </div>
      ))}
    </dl>
  )
}

export function BackupPanel() {
  const t = useT()
  const fileInput = useRef<HTMLInputElement>(null)

  /** What the account holds now. Null until it has answered. */
  const [here, setHere] = useState<BackupStores | null>(null)
  /**
   * Set when the account could not be read.
   *
   * Kept apart from "it holds nothing", because the two must not render the
   * same: offering to download a backup of an account nobody could read is
   * offering to write an empty file over somebody's only copy.
   */
  const [unread, setUnread] = useState(false)
  /** A file that has been read and is waiting to be accepted or dropped. */
  const [picked, setPicked] = useState<{ backup: Backup; name: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    readEverything()
      .then((stores) => {
        if (!cancelled) setHere(stores)
      })
      .catch((reason: unknown) => {
        if (cancelled) return
        setHere(emptyStores())
        setUnread(true)
        setError(explainGrindError(reason))
      })
    return () => {
      cancelled = true
    }
  }, [])

  const download = async () => {
    setError(null)
    setNote(null)
    try {
      const stores = await readEverything()
      setHere(stores)
      setUnread(false)
      const backup = buildBackup(stores)
      const name = backupFilename(backup.takenAt)
      const url = URL.createObjectURL(
        new Blob([backupToText(backup)], { type: 'application/json' }),
      )
      const link = document.createElement('a')
      link.href = url
      link.download = name
      link.click()
      URL.revokeObjectURL(url)
      setNote(t('{n} rows written to {name}.', { n: totalRows(stores), name }))
    } catch (reason: unknown) {
      setError(explainGrindError(reason))
    }
  }

  const read = async (file: File) => {
    setError(null)
    setNote(null)
    setPicked(null)
    const result = readBackupText(await file.text())
    if (!result.backup) {
      setError(t(result.error ?? 'That file could not be read.'))
      return
    }
    setPicked({ backup: result.backup, name: file.name })
  }

  const restore = async () => {
    if (!picked) return
    setBusy(true)
    setError(null)
    try {
      const kept = restoreCounts(await restoreEverything(picked.backup.stores))
      const wanted = totalRows(picked.backup.stores)
      setHere(picked.backup.stores)
      setPicked(null)
      setNote(
        kept === wanted
          ? t('Restored {n} rows from {name}.', { n: kept, name: picked.name })
          : t(
              'Restored {n} of {wanted} rows — your account refused the rest rather than storing them. Reload to see what is actually there.',
              { n: kept, wanted },
            ),
      )
    } catch (reason: unknown) {
      setError(explainGrindError(reason))
    } finally {
      setBusy(false)
    }
  }

  const empty = here !== null && !unread && totalRows(here) === 0

  return (
    <section className="mt-4 rounded-lg border border-slate-800 bg-slate-950/50 p-4">
      <h2 className="text-sm font-semibold text-slate-200">{t('Backup')}</h2>
      <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-slate-500">
        {t(
          'Everything here is kept against your account. This writes the lot — results, schedule, saved tournaments and bankrolls — to a single file you can keep somewhere of your own, and reads one back.',
        )}
      </p>

      {here && (
        <div className="mt-3 rounded-md border border-slate-800 bg-slate-900/60 px-3 py-2">
          <p className="text-[10px] uppercase tracking-wider text-slate-500">{t('In here now')}</p>
          <div className="mt-1">
            <Counts stores={here} />
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void download()}
          disabled={here === null || empty || unread}
          className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {t('Download backup')}
        </button>
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
        >
          {t('Restore from a file')}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void read(file)
            event.target.value = ''
          }}
        />
      </div>

      {empty && (
        <p className="mt-2 text-[11px] text-slate-600">
          {t('Nothing to back up yet — there is nothing in your account.')}
        </p>
      )}

      {picked && (
        <div className="mt-3 rounded-md border border-amber-900/60 bg-amber-950/30 p-3">
          <p className="text-xs font-semibold text-amber-200">
            {picked.backup.takenAt
              ? t('{name}, taken {date}', {
                  name: picked.name,
                  date: localDay(picked.backup.takenAt),
                })
              : picked.name}
          </p>
          <div className="mt-2">
            <Counts stores={picked.backup.stores} />
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-amber-300/90">
            {t(
              'Restoring replaces all four stores in your account with these. What is in there now is gone, so download a backup of it first if you have not.',
            )}{' '}
            {t(
              'Close any Schedule or Tracker tab you have open before you do: one still holding the old data writes it back the next time you change anything there.',
            )}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void restore()}
              disabled={busy}
              className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? t('Restoring…') : t('Replace everything')}
            </button>
            <button
              type="button"
              onClick={() => setPicked(null)}
              className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
            >
              {t('Cancel')}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="mt-3 rounded-md border border-rose-900 bg-rose-950/40 px-3 py-2 text-xs text-rose-300">
          {error}
        </p>
      )}
      {note && !error && <p className="mt-3 text-[11px] text-emerald-400">{note}</p>}
    </section>
  )
}

/** Every store's kept count added up, for the one number worth reporting. */
function restoreCounts(kept: Record<StoreKey, number>): number {
  return STORE_KEYS.reduce((sum, key) => sum + kept[key], 0)
}
