import { useMemo, useRef, useState } from 'react'
import { planImport, skipCounts, type ImportPlan, type SourceFile } from '../../lib/ggImport'
import type { SkipCode } from '../../lib/ggSummary'
import { CURRENCIES, RATES_TAKEN } from '../../lib/currency'
import { formatMoney } from '../../lib/formatNumber'
import { useT, type TranslateFn } from '../../lib/i18n'
import type { Entry } from '../../lib/tracker'

/**
 * Loading a folder of GG summaries into the log.
 *
 * Deliberately two steps. GG writes one file per tournament and a year of
 * play is a couple of thousand of them, so this is a bulk write into the one
 * store in the app that cannot be rebuilt — and a bulk write that happens the
 * instant you pick a folder is one you cannot look at before it lands. So the
 * batch is read, counted and shown, and nothing is added until the count has
 * been agreed to.
 *
 * The report is the feature as much as the parsing is. What it will not do is
 * repair anything silently: a day-one flight whose buy-in the final stage
 * charges again, a bounty event whose return GG does not split — each is
 * named and left alone, because every rule that would fix them is right most
 * of the time, and the wrong tenth of a bankroll history is not something you
 * find a year later.
 *
 * Yuan is the one thing it does convert, and only because the rate is on
 * screen and editable before anything lands. The log is kept in one currency
 * — every total, ROI and downswing on the Tracker and the Stats page adds its
 * rows together — so a ¥ row has to become a $ row somewhere, and the honest
 * place is here, in front of somebody who knows what month it was. The rate
 * defaults to this app's snapshot, which is right for recent play and wrong
 * for a year ago; each converted row records the rate it used in its note, so
 * a wrong one can be found later instead of being indistinguishable from a
 * cheap tournament.
 */

/** The symbol GG writes yuan in, and the only currency this converts. */
const YUAN = '¥'

/** The same input element serves both buttons; this is what it was opened for. */
type Mode = 'files' | 'folder'

/**
 * Why a file was left out, in words.
 *
 * Here rather than in `ggImport` because it is a sentence read by a person,
 * and every other sentence on this page goes through `t`. The importer hands
 * over a code and, for a currency, which one.
 */
function reasonOf(skip: { code: SkipCode; detail?: string }, t: TranslateFn): string {
  switch (skip.code) {
    case 'not-a-summary':
      return t('not a GG tournament summary')
    case 'no-buy-in':
      return t('no buy-in line to price it from')
    case 'no-date':
      return t('no start date to file it under')
    case 'duplicate':
      return t('already in the log')
    case 'currency':
      // The currency first, because it is the word that tells you what to do
      // about it, and it is the same word in both languages.
      return skip.detail
        ? `${skip.detail} — ${t('not in the log’s currency')}`
        : t('not in the log’s currency')
  }
}

export function GgImport({
  existing,
  onAdd,
}: {
  existing: readonly Entry[]
  onAdd: (entries: Entry[]) => void
}) {
  const t = useT()
  const input = useRef<HTMLInputElement>(null)
  const [mode, setMode] = useState<Mode>('files')
  const [files, setFiles] = useState<SourceFile[] | null>(null)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showSkipped, setShowSkipped] = useState(false)
  /**
   * Held as typed rather than as a number, so the box can be emptied.
   *
   * An empty box is a real state and not zero: it means "I do not know the
   * rate for this batch", and the yuan rows go back to being left out until
   * it is filled in. Parsing on every keystroke would turn a half-typed
   * "6." into 6 and convert a year of play at it.
   */
  const [rate, setRate] = useState(String(CURRENCIES.CNY.perUsd))

  /**
   * The plan, recomputed when the rate changes rather than once at read time.
   *
   * The files are what was picked; what they are worth depends on a number
   * that is still being typed, so the plan is derived and not stored.
   */
  const plan = useMemo<ImportPlan | null>(() => {
    if (!files) return null
    const perUsd = Number(rate)
    const rates: Record<string, number> =
      Number.isFinite(perUsd) && perUsd > 0 ? { [YUAN]: perUsd } : {}
    return planImport(files, existing, undefined, rates)
  }, [files, existing, rate])

  const open = (next: Mode) => {
    setMode(next)
    setFiles(null)
    setError(null)
    // After the mode has been applied to the element, or the first click
    // opens the picker the previous mode asked for.
    requestAnimationFrame(() => input.current?.click())
  }

  const read = async (list: FileList | null) => {
    if (!list || list.length === 0) return
    setReading(true)
    setError(null)
    try {
      const files: SourceFile[] = []
      for (const file of Array.from(list)) {
        // A folder pick hands over everything in it, screenshots included.
        if (!file.name.toLowerCase().endsWith('.txt')) continue
        files.push({ name: file.name, text: await file.text() })
      }
      if (files.length === 0) {
        setError(t('No .txt files in there. GG writes one per tournament.'))
        return
      }
      setFiles(files)
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setReading(false)
      // So picking the same folder again still fires a change.
      if (input.current) input.current.value = ''
    }
  }

  const confirm = () => {
    if (!plan) return
    onAdd(plan.entries)
    setFiles(null)
    setShowSkipped(false)
  }

  const button =
    'rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 disabled:opacity-50'

  return (
    <>
      <input
        ref={input}
        type="file"
        multiple
        accept=".txt,text/plain"
        className="hidden"
        onChange={(event) => void read(event.target.files)}
        // webkitdirectory is not in React's attribute types and is the only
        // way to offer a whole folder, which is how the files actually sit.
        {...(mode === 'folder' ? ({ webkitdirectory: '' } as Record<string, string>) : {})}
      />

      <button type="button" onClick={() => open('files')} disabled={reading} className={button}>
        {reading ? t('Reading…') : t('Import GG summaries')}
      </button>
      <button type="button" onClick={() => open('folder')} disabled={reading} className={button}>
        {t('Import a folder')}
      </button>

      {error && (
        <p className="w-full rounded-md border border-red-900/60 bg-red-950/30 p-3 text-xs text-red-300">
          {error}
        </p>
      )}

      {plan && (
        <Report
          plan={plan}
          onConfirm={confirm}
          onCancel={() => setFiles(null)}
          show={showSkipped}
          onShow={setShowSkipped}
          rate={rate}
          onRate={setRate}
        />
      )}
    </>
  )
}

function Report({
  plan,
  onConfirm,
  onCancel,
  show,
  onShow,
  rate,
  onRate,
}: {
  plan: ImportPlan
  onConfirm: () => void
  onCancel: () => void
  show: boolean
  onShow: (next: boolean) => void
  rate: string
  onRate: (next: string) => void
}) {
  const t = useT()
  const skips = skipCounts(plan)
  const converted = plan.conversions.find((one) => one.symbol === YUAN)
  // Shown whenever the batch holds yuan at all, converted or not: with the
  // box empty those rows are sitting in "left out", and the way to get them
  // in is the box, so taking it away would hide the fix.
  const heldForRate = plan.skipped.filter(
    (skip) => skip.code === 'currency' && skip.detail === YUAN,
  ).length
  const anyYuan = converted !== undefined || heldForRate > 0
  const cost = plan.entries.reduce((sum, entry) => sum + entry.buyIn + entry.fee, 0)
  const back = plan.entries.reduce((sum, entry) => sum + entry.cashed + entry.bounties, 0)

  return (
    <div className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-950/60 p-4 text-xs text-slate-300">
      <h3 className="text-sm font-semibold text-white">
        {t('{count} of {read} files are ready to add', {
          count: String(plan.entries.length),
          read: String(plan.read),
        })}
      </h3>

      {plan.entries.length > 0 && (
        <p className="mt-1 text-slate-400">
          {t('${cost} staked, ${back} back — a profit of ${profit}.', {
            cost: formatMoney(cost),
            back: formatMoney(back),
            profit: formatMoney(back - cost),
          })}
        </p>
      )}

      {skips.length > 0 && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => onShow(!show)}
            className="text-slate-400 underline decoration-dotted underline-offset-2 hover:text-slate-200"
          >
            {t('{count} left out', { count: String(plan.skipped.length) })}
          </button>
          <ul className="mt-1 space-y-0.5 text-slate-400">
            {skips.map((skip) => (
              <li key={`${skip.code}-${skip.detail ?? ''}`}>
                {skip.count} × {reasonOf(skip, t)}
              </li>
            ))}
          </ul>
          {show && (
            <ul className="mt-2 max-h-40 space-y-0.5 overflow-y-auto rounded border border-slate-800 bg-slate-900/60 p-2 text-[11px] text-slate-500">
              {plan.skipped.map((skip) => (
                <li key={`${skip.file}-${skip.code}`} className="truncate">
                  {skip.file} — {reasonOf(skip, t)}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {anyYuan && (
        <div className="mt-3 rounded-md border border-sky-900/50 bg-sky-950/20 p-3 text-sky-200/90">
          <label className="flex flex-wrap items-center gap-2">
            <span>{t('Yuan per dollar')}</span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.0001"
              value={rate}
              onChange={(event) => onRate(event.target.value)}
              aria-label={t('Yuan per dollar')}
              className="w-28 rounded border border-sky-800 bg-slate-900 px-2 py-1 text-right text-sky-100"
            />
          </label>
          <p className="mt-1">
            {converted
              ? t('{count} rows are in ¥ and will be converted at this rate.', {
                  count: String(converted.count),
                })
              : t('{count} rows are in ¥ and stay out until this has a rate in it.', {
                  count: String(heldForRate),
                })}
          </p>
          <p className="mt-1 text-sky-200/70">
            {t(
              'Starts at the rate this site carries, read {date}. That is right for recent play and wrong for a year ago, so set what you were actually charged — each converted row writes the rate it used into its note.',
              { date: RATES_TAKEN },
            )}
          </p>
        </div>
      )}

      {/* The three things the files cannot settle, said before they land. */}
      {(plan.bountyRows > 0 || plan.reEntryRows > 0 || plan.doubleCharges.length > 0) && (
        <ul className="mt-3 space-y-1 rounded-md border border-amber-900/50 bg-amber-950/20 p-3 text-amber-200/90">
          {plan.bountyRows > 0 && (
            <li>
              {t(
                '{count} bounty events: GG reports prize and bounty as one figure, so the whole return is logged as bounty. Profit and ROI are exact; ITM counts only non-bounty cashes.',
                { count: String(plan.bountyRows) },
              )}
            </li>
          )}
          {plan.reEntryRows > 0 && (
            <li>
              {t('{count} rows had re-entries, and are charged one buy-in per entry.', {
                count: String(plan.reEntryRows),
              })}
            </li>
          )}
          {plan.doubleCharges.length > 0 && (
            <li>
              {t(
                '{count} day-one flights advanced to a later stage that is also in this batch. GG reprints the buy-in on both, so those entries are counted twice — worth checking after the import.',
                { count: String(plan.doubleCharges.length) },
              )}
            </li>
          )}
        </ul>
      )}

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={onConfirm}
          disabled={plan.entries.length === 0}
          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-50"
        >
          {t('Add {count} results', { count: String(plan.entries.length) })}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
        >
          {t('Cancel')}
        </button>
      </div>
    </div>
  )
}
