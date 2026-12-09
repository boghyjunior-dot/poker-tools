import { useEffect, useMemo, useState } from 'react'
import { BackToMenu } from '../BackToMenu'
import {
  loadBankrollsFromDb,
  loadEntriesFromDb,
  saveBankrollsToDb,
  saveEntriesToDb,
} from '../../lib/trackerStore'
import { canSave, SAVE_DELAY_MS, type LoadSource } from '../../lib/persisted'
import { explainGrindError } from '../../lib/grindErrors'
import {
  applyFilter,
  clampPage,
  isFiltering,
  NO_FILTER,
  pageCount,
  pageOf,
  pageRange,
  sitesIn,
  type PlaceFilter,
  type ResultFilter,
} from '../../lib/trackerFilter'
import { SiteSelect, SiteTag } from '../SiteTag'
import { StakesPanel } from './StakesPanel'
import { siteOptions, UNKNOWN_SITE } from '../../lib/sites'
import { loadLibraryFromDb, saveLibraryToDb } from '../../lib/libraryStore'
import {
  recordPlay,
  removeSaved,
  sortLibrary,
  tournamentKey,
  type SavedTournament,
} from '../../lib/tournamentLibrary'
import {
  amountFor,
  bankrollFields,
  setAmount,
  siteRolls,
  startingTotal,
  underwater,
  type SiteBankroll,
} from '../../lib/siteBankrolls'
import { Footer } from '../Footer'
import { GgImport } from './GgImport'
import { formatMoney } from '../../lib/formatNumber'
import { localDay } from '../../lib/localDay'
import { useT } from '../../lib/i18n'
import {
  buildViews,
  confidenceFromCount,
  CONFIDENCE_NOTE,
  newEntryId,
  summarise,
  toCsv,
  type Entry,
  type EntryView,
} from '../../lib/tracker'

function Panel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-slate-800 bg-slate-900/60 p-5 ${className}`}>
      {children}
    </section>
  )
}


/** One labelled control in the filter row. */
function Narrow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] uppercase tracking-wide text-slate-500">{label}</span>
      {children}
    </label>
  )
}

const NARROW_INPUT =
  'rounded-lg border border-slate-700 bg-slate-950/60 px-2 py-1.5 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none'

/**
 * The controls that decide which rows the table is cut from.
 *
 * Everything here is the same shape as the log itself: the rooms offered are
 * the rooms played rather than every room the site knows, so a dropdown can
 * never offer a filter that returns nothing. The count line is the one piece
 * of feedback that matters — with a few thousand rows nobody can tell by
 * looking whether a filter did anything.
 */
function ResultFilters({
  filter,
  onChange,
  rooms,
  total,
  found,
}: {
  filter: ResultFilter
  onChange: (change: Partial<ResultFilter>) => void
  rooms: readonly string[]
  total: number
  found: number
}) {
  const t = useT()
  const on = isFiltering(filter)

  const places: { value: PlaceFilter; label: string }[] = [
    { value: 'any', label: t('Anywhere') },
    { value: 'ft', label: t('Final table') },
    { value: 'itm', label: t('In the money') },
    { value: 'other', label: t('No cash') },
    { value: 'unknown', label: t('Bounty, cannot tell') },
  ]

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <Narrow label={t('From')}>
          <input
            type="date"
            value={filter.from}
            onChange={(event) => onChange({ from: event.target.value })}
            className={NARROW_INPUT}
          />
        </Narrow>
        <Narrow label={t('To')}>
          <input
            type="date"
            value={filter.to}
            onChange={(event) => onChange({ to: event.target.value })}
            className={NARROW_INPUT}
          />
        </Narrow>
        <Narrow label={t('Room')}>
          <select
            value={filter.site}
            onChange={(event) => onChange({ site: event.target.value })}
            className={NARROW_INPUT}
          >
            <option value="">{t('Every room')}</option>
            {rooms.map((room) => (
              <option key={room} value={room}>
                {room}
              </option>
            ))}
          </select>
        </Narrow>
        <Narrow label={t('Buy-in from')}>
          <input
            type="number"
            min="0"
            inputMode="decimal"
            placeholder={t('any')}
            value={filter.minCost}
            onChange={(event) => onChange({ minCost: event.target.value })}
            className={`${NARROW_INPUT} w-24 text-right`}
          />
        </Narrow>
        <Narrow label={t('Buy-in to')}>
          <input
            type="number"
            min="0"
            inputMode="decimal"
            placeholder={t('any')}
            value={filter.maxCost}
            onChange={(event) => onChange({ maxCost: event.target.value })}
            className={`${NARROW_INPUT} w-24 text-right`}
          />
        </Narrow>
        <Narrow label={t('Finished')}>
          <select
            value={filter.place}
            onChange={(event) => onChange({ place: event.target.value as PlaceFilter })}
            className={NARROW_INPUT}
          >
            {places.map((place) => (
              <option key={place.value} value={place.value}>
                {place.label}
              </option>
            ))}
          </select>
        </Narrow>
        {on && (
          <button
            type="button"
            onClick={() => onChange(NO_FILTER)}
            className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
          >
            {t('Clear filters')}
          </button>
        )}
      </div>

      <p className="mt-3 text-xs text-slate-500">
        {on
          ? t('{found} of {total} results', {
              found: formatMoney(found),
              total: formatMoney(total),
            })
          : t('{total} results', { total: formatMoney(total) })}
      </p>
    </div>
  )
}

/**
 * Previous and next, with where you are.
 *
 * Hidden entirely on a log that fits on one page: a pager under fourteen rows
 * is furniture. The row numbers are shown rather than only the page number,
 * because "51–100 of 4,182" says how much is behind you and "page 2" does
 * not.
 */
function Pager({
  first,
  last,
  total,
  page,
  pages,
  onPage,
}: {
  first: number
  last: number
  total: number
  page: number
  pages: number
  onPage: (next: number) => void
}) {
  const t = useT()
  if (pages <= 1) return null

  const button =
    'rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-slate-800'

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
      <p className="text-xs text-slate-500">
        {t('Showing {first}–{last} of {total}', {
          first: formatMoney(first),
          last: formatMoney(last),
          total: formatMoney(total),
        })}
      </p>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onPage(page - 1)} disabled={page <= 1} className={button}>
          {t('Previous')}
        </button>
        <span className="text-xs tabular-nums text-slate-400">
          {t('{page} of {pages}', { page: String(page), pages: String(pages) })}
        </span>
        <button
          type="button"
          onClick={() => onPage(page + 1)}
          disabled={page >= pages}
          className={button}
        >
          {t('Next')}
        </button>
      </div>
    </div>
  )
}

function Stat({
  label,
  value,
  sub,
  tone,
}: {
  label: string
  value: string
  sub?: string
  tone?: 'good' | 'bad'
}) {
  const colour = tone === 'good' ? 'text-emerald-400' : tone === 'bad' ? 'text-red-400' : 'text-white'
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2.5">
      <p className="text-[10px] uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`mt-0.5 text-lg font-semibold tabular-nums ${colour}`}>{value}</p>
      {sub && <p className="text-[11px] text-slate-500">{sub}</p>}
    </div>
  )
}

const CHART_W = 640
const CHART_H = 160
const PAD = { left: 8, right: 8, top: 10, bottom: 10 }

/** The running bankroll as a line, with break-even marked. */
function BalanceChart({ views, start }: { views: EntryView[]; start: number }) {
  const t = useT()
  if (views.length < 2) return null

  const balances = [start, ...views.map((view) => view.balance)]
  const min = Math.min(...balances)
  const max = Math.max(...balances)
  const span = max - min || 1

  const x = (index: number) =>
    PAD.left + (index / (balances.length - 1)) * (CHART_W - PAD.left - PAD.right)
  const y = (value: number) =>
    CHART_H - PAD.bottom - ((value - min) / span) * (CHART_H - PAD.top - PAD.bottom)

  const line = balances.map((value, index) => `${index === 0 ? 'M' : 'L'} ${x(index)} ${y(value)}`).join(' ')
  const area = `${line} L ${x(balances.length - 1)} ${CHART_H - PAD.bottom} L ${x(0)} ${CHART_H - PAD.bottom} Z`
  const up = balances[balances.length - 1] >= start

  return (
    <svg
      viewBox={`0 0 ${CHART_W} ${CHART_H}`}
      className="h-auto w-full"
      role="img"
      aria-label={t('Bankroll over time')}
    >
      {start >= min && start <= max && (
        <line
          x1={PAD.left}
          x2={CHART_W - PAD.right}
          y1={y(start)}
          y2={y(start)}
          stroke="#334155"
          strokeDasharray="4 4"
        />
      )}
      <path d={area} fill={up ? '#22c55e18' : '#ef444418'} />
      <path d={line} fill="none" stroke={up ? '#22c55e' : '#ef4444'} strokeWidth="2" />
    </svg>
  )
}

/**
 * Where you are, not where Greenwich is.
 *
 * Poker is played at night, so the box opening on yesterday is not a rare
 * edge — past midnight it is every result you log.
 */
const today = () => localDay()

export function TrackerPage() {
  const t = useT()
  // Empty until the database answers. Nothing saves before then — see the
  // guard on the effect below.
  const [entries, setEntries] = useState<Entry[]>([])
  const [ready, setReady] = useState(false)
  /** Set when the database refuses, so the page can stop pretending. */
  const [dbError, setDbError] = useState<string | null>(null)
  /** Set when the database keeps fewer rows than it was handed. */
  const [mismatch, setMismatch] = useState<{ sent: number; stored: number } | null>(null)
  /** What the database actually holds, read back after each save. */
  const [storage, setStorage] = useState<{ kind: LoadSource | 'saved'; count: number } | null>(
    null,
  )
  /**
   * What is in each room's box, as typed.
   *
   * Text rather than numbers because a half-typed "21." is not a number yet,
   * and parsing on every keystroke eats the decimal point as you reach for it.
   */
  const [startText, setStartText] = useState<Record<string, string>>({})
  /** False until the stored bankrolls have been read — same guard as the log. */
  const [rollsReady, setRollsReady] = useState(false)
  /** Set when the migrated single bankroll is still sitting unsplit. */
  const [movedStart, setMovedStart] = useState(false)

  /**
   * The tournaments you play, for picking rather than retyping.
   *
   * Loaded after the log, because an empty list is seeded out of it.
   */
  const [library, setLibrary] = useState<SavedTournament[]>([])
  const [libraryReady, setLibraryReady] = useState(false)

  const [draft, setDraft] = useState({
    date: today(),
    name: '',
    site: '',
    buyIn: '',
    cashed: '',
    bounties: '',
    position: '',
  })

  // One read on mount: the database, or the localStorage log moved across
  // from before this app had one.
  useEffect(() => {
    let cancelled = false
    loadEntriesFromDb()
      .then((plan) => {
        if (cancelled) return
        setEntries(plan.records)
        // Not simply true. A page showing the copy this browser kept, because
        // the account could not be reached, must not save from it — that
        // would replace a list nobody could read with a guess at it.
        setReady(canSave(plan.source))
        setStorage({ kind: plan.source, count: plan.records.length })
        if (plan.reason !== null && plan.reason !== undefined) setDbError(plan.reason)
        if (plan.writeBack) void saveEntriesToDb(plan.records)
        // Needs the log, so it waits for it rather than racing it.
        return loadLibraryFromDb(plan.records).then((saved) => {
          if (cancelled) return
          setLibrary(saved.records)
          setLibraryReady(canSave(saved.source))
        })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        // Deliberately not `setReady(true)`. A load that threw tells us
        // nothing about what is in the account, and the one thing that must
        // not happen next is this page saving the empty list it started with.
        setDbError(explainGrindError(error))
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Not before the load has returned: the first save would otherwise be the
  // empty array above, written over a year of results.
  useEffect(() => {
    if (!ready) return
    saveEntriesToDb(entries)
      .then((stored) => {
        setDbError(null)
        // The count the account gives back, not the one we hoped for: a store
        // that accepts a write and keeps nothing says so right here.
        setStorage({ kind: 'saved', count: stored })
        setMismatch(stored === entries.length ? null : { sent: entries.length, stored })
      })
      .catch((error: unknown) => setDbError(explainGrindError(error)))
  }, [entries, ready])

  // Not before the load, for the same reason as the log above.
  useEffect(() => {
    if (!libraryReady) return
    saveLibraryToDb(library).catch((error: unknown) => setDbError(explainGrindError(error)))
  }, [library, libraryReady])

  // The bankrolls, read once, same order as the log: read, then allow saving.
  useEffect(() => {
    let cancelled = false
    loadBankrollsFromDb()
      .then((plan) => {
        if (cancelled) return
        setStartText(
          Object.fromEntries(plan.records.map((roll) => [roll.id, String(roll.amount)])),
        )
        setMovedStart(plan.source === 'migrated')
        setRollsReady(canSave(plan.source))
        if (plan.writeBack) void saveBankrollsToDb(plan.records)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        // Same reasoning as the log above: no save after a load that failed.
        setDbError(explainGrindError(error))
      })
    return () => {
      cancelled = true
    }
  }, [])

  const rolls = useMemo<SiteBankroll[]>(() => {
    let out: SiteBankroll[] = []
    for (const [site, value] of Object.entries(startText)) {
      out = setAmount(out, site, Math.max(0, Number(value) || 0))
    }
    return out
  }, [startText])

  // Debounced, unlike the log: these are typed into rather than chosen, and
  // every keystroke used to be a free local write. See `SAVE_DELAY_MS`.
  useEffect(() => {
    if (!rollsReady) return
    const timer = setTimeout(() => {
      saveBankrollsToDb(rolls).catch((error: unknown) => setDbError(explainGrindError(error)))
    }, SAVE_DELAY_MS)
    return () => {
      clearTimeout(timer)
    }
  }, [rolls, rollsReady])

  const startingBankroll = startingTotal(rolls)
  const views = useMemo(() => buildViews(entries, startingBankroll), [entries, startingBankroll])

  const [filter, setFilter] = useState<ResultFilter>(NO_FILTER)
  const [page, setPage] = useState(1)
  /**
   * Newest first, then filtered, then cut into pages.
   *
   * The order is the reversal the table always did; what changed is that it
   * happens once here rather than building a few thousand rows of JSX. The
   * running bankroll is still worked out across the whole log in
   * `buildViews`, so a filtered row shows the balance it actually left you
   * on, not a balance recomputed from the rows that survived the filter.
   */
  const found = useMemo(() => applyFilter([...views].reverse(), filter), [views, filter])
  const pages = pageCount(found.length)
  // Derived rather than corrected in an effect: a narrower filter can leave
  // `page` past the end, and the row to show is a question with an answer
  // right now, not a state to fix up after a render.
  const onPage = clampPage(page, found.length)
  const rows = useMemo(() => pageOf(found, onPage), [found, onPage])
  const shown = pageRange(found.length, onPage)
  const roomsPlayed = useMemo(() => sitesIn(views), [views])

  const narrow = (change: Partial<ResultFilter>) => {
    setFilter((prev) => ({ ...prev, ...change }))
    // Any change to what is being looked for starts at its first page: the
    // page number belonged to the old list.
    setPage(1)
  }
  const rooms = useMemo(() => bankrollFields(entries, rolls), [entries, rolls])
  const accounts = useMemo(() => siteRolls(entries, rolls), [entries, rolls])
  const overdrawn = useMemo(() => underwater(accounts), [accounts])
  const byRoom = useMemo(
    () => new Map(accounts.map((account) => [account.site, account])),
    [accounts],
  )
  const totals = useMemo(() => summarise(views), [views])
  const confidence = confidenceFromCount(totals.count)

  const num = (value: string) => Math.max(0, Number(value) || 0)

  const add = () => {
    if (draft.buyIn.trim() === '' && draft.cashed.trim() === '') {
      // It used to return without a word, which reads exactly like a result
      // that was logged and then lost.
      setDbError(t('Give it a buy-in or a cash amount, so there is a result to log.'))
      return
    }
    setDbError(null)
    const entry: Entry = {
      id: newEntryId(),
      date: draft.date || today(),
      name: draft.name.trim() || t('Untitled'),
      site: draft.site.trim(),
      buyIn: num(draft.buyIn),
      fee: 0,
      cashed: num(draft.cashed),
      bounties: num(draft.bounties),
      position: num(draft.position) > 0 ? Math.floor(num(draft.position)) : undefined,
    }
    setEntries((prev) => [...prev, entry])
    // Logging it is the strongest evidence it belongs in the list, so the
    // list learns from the log rather than having to be kept beside it.
    // Untitled is not a tournament, so it is not remembered as one.
    if (entry.name !== t('Untitled')) setLibrary((prev) => recordPlay(prev, entry))
    setDraft((prev) => ({ ...prev, name: '', buyIn: '', cashed: '', bounties: '', position: '' }))
  }

  /**
   * Put a saved tournament into the boxes.
   *
   * Name, room and price only. The result fields are the part you are
   * actually here to type, and clearing them because you picked the wrong
   * chip first would be the tool undoing your work.
   */
  const fill = (saved: SavedTournament) =>
    setDraft((prev) => ({
      ...prev,
      name: saved.name,
      site: saved.site,
      buyIn: saved.buyIn > 0 ? String(saved.buyIn) : prev.buyIn,
    }))

  /** Whether the boxes currently hold this one, so the chip can show it. */
  const picked = (saved: SavedTournament) =>
    draft.name.trim() !== '' &&
    tournamentKey(draft.name, draft.site) === tournamentKey(saved.name, saved.site)

  /**
   * Rows arriving in bulk, from a folder of GG summaries.
   *
   * Appended rather than merged: the importer has already decided what is new
   * by tournament number, and the saving effect below writes the log the same
   * way it does for a row typed by hand.
   */
  const addMany = (added: Entry[]) => {
    if (added.length === 0) return
    setDbError(null)
    setEntries((prev) => [...prev, ...added])
  }

  const exportCsv = () => {
    const blob = new Blob([toCsv(views)], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `poker-results-${today()}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const field = (key: keyof typeof draft, label: string, placeholder = '') => (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] uppercase tracking-wider text-slate-500">{label}</span>
      <input
        value={draft[key]}
        onChange={(event) => setDraft((prev) => ({ ...prev, [key]: event.target.value }))}
        onKeyDown={(event) => {
          if (event.key === 'Enter') add()
        }}
        placeholder={placeholder}
        type={key === 'date' ? 'date' : key === 'name' || key === 'site' ? 'text' : 'number'}
        className="w-full rounded-md border border-slate-700 bg-slate-950/60 px-2 py-1.5 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
      />
    </label>
  )

  return (
    <div className="min-h-screen px-4 py-6">
      <div className="mx-auto w-full max-w-5xl">
        <BackToMenu href="./grind.html" label="Grind" className="mb-3" />
        <h1 className="text-3xl font-bold text-white">{t('Bankroll Tracker')}</h1>
        <p className="mb-6 max-w-2xl text-sm text-slate-400">
          {t(
            'Log every tournament and the numbers follow: profit, ROI, ITM and the worst run your roll has been through. This is where the ROI the other tools ask for should come from.',
          )}
        </p>


        <div className="flex flex-col gap-4">
          <Panel>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <Stat
                label={t('Bankroll')}
                value={`$${formatMoney(startingBankroll + totals.profit)}`}
                sub={
                  rolls.length > 1
                    ? t('from ${amount} across {n} rooms', {
                        amount: formatMoney(startingBankroll),
                        n: rolls.length,
                      })
                    : t('from ${amount}', { amount: formatMoney(startingBankroll) })
                }
                tone={totals.profit >= 0 ? 'good' : 'bad'}
              />
              <Stat
                label={t('Profit')}
                value={`${totals.profit >= 0 ? '+' : '-'}$${formatMoney(Math.abs(totals.profit))}`}
                tone={totals.profit >= 0 ? 'good' : 'bad'}
              />
              <Stat
                label={t('ROI')}
                value={`${totals.roiPct >= 0 ? '+' : ''}${totals.roiPct.toFixed(1)}%`}
                sub={t('on ${amount} staked', { amount: formatMoney(totals.staked) })}
                tone={totals.roiPct >= 0 ? 'good' : 'bad'}
              />
              <Stat
                label={t('ITM')}
                value={totals.itmKnown > 0 ? `${totals.itmPct.toFixed(1)}%` : '—'}
                sub={
                  // Over the rows that can answer it, and saying so when that
                  // is not the whole log: a bare "6.9%" over a schedule of
                  // PKOs is a figure the room itself contradicts.
                  totals.itmKnown === totals.count
                    ? t('{n} of {total}', { n: totals.itmCount, total: totals.count })
                    : t('{n} of {known} judged · {rest} bounty', {
                        n: totals.itmCount,
                        known: totals.itmKnown,
                        rest: totals.count - totals.itmKnown,
                      })
                }
              />
              <Stat
                label={t('Worst downswing')}
                value={`$${formatMoney(totals.worstDrawdown)}`}
                sub={t('peak to trough')}
              />
              <Stat
                label={t('Average buy-in')}
                value={`$${formatMoney(totals.averageBuyIn)}`}
                sub={t('best ${amount}', { amount: formatMoney(Math.max(0, totals.bestResult)) })}
              />
            </div>

            {totals.itmKnown < totals.count && (
              <p className="mt-3 rounded-md border border-amber-900/60 bg-amber-950/20 p-3 text-xs text-amber-200/90">
                {t(
                  '{rest} of these were bounty events, and GG reports prize and bounty as a single figure — so there is no way to tell a cash from a pile of knockouts. They are left out of the ITM rate entirely, top and bottom, which is why it reads over {known} tournaments rather than {total}. Profit and ROI use all {total}: those are exact.',
                  {
                    rest: formatMoney(totals.count - totals.itmKnown),
                    known: formatMoney(totals.itmKnown),
                    total: formatMoney(totals.count),
                  },
                )}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {totals.count > 0 && (
                <button
                  type="button"
                  onClick={exportCsv}
                  className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
                >
                  {t('Export CSV')}
                </button>
              )}
              <GgImport existing={entries} onAdd={addMany} />
            </div>

            {totals.count > 0 && (
              <p
                className={`mt-3 rounded-md border p-3 text-xs ${
                  confidence === 'noise'
                    ? 'border-red-900/60 bg-red-950/30 text-red-300'
                    : confidence === 'thin'
                      ? 'border-amber-900/60 bg-amber-950/30 text-amber-300'
                      : 'border-slate-800 bg-slate-950/40 text-slate-400'
                }`}
              >
                {t(CONFIDENCE_NOTE[confidence])}
              </p>
            )}
          </Panel>

          <Panel>
            <h2 className="text-sm font-semibold text-white">{t('Money by room')}</h2>
            <p className="mt-0.5 max-w-2xl text-xs text-slate-500">
              {t(
                'Each room is its own account, and $40 on one of them will not buy a seat on another. Put what you keep in each one here; everything above is the lot added together.',
              )}
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-left text-[11px] uppercase tracking-wide text-slate-500">
                    <th className="pb-2 font-medium">{t('Room')}</th>
                    <th className="pb-2 font-medium">{t('Started with')}</th>
                    <th className="pb-2 text-right font-medium">{t('Played')}</th>
                    <th className="pb-2 text-right font-medium">{t('Profit')}</th>
                    <th className="pb-2 text-right font-medium">{t('On the account')}</th>
                  </tr>
                </thead>
                <tbody className="text-slate-300">
                  {rooms.map((room) => {
                    const account = byRoom.get(room)
                    const played = account?.count ?? 0
                    const funded = amountFor(rolls, room) > 0
                    return (
                      <tr key={room} className="border-b border-slate-800/60 last:border-0">
                        <td className="py-2">
                          {room === UNKNOWN_SITE ? (
                            <span className="text-slate-400">{t(room)}</span>
                          ) : (
                            <SiteTag site={room} />
                          )}
                        </td>
                        <td className="py-2">
                          <label className="flex items-center gap-1">
                            <span className="text-slate-600">$</span>
                            <input
                              type="number"
                              inputMode="decimal"
                              aria-label={t('Starting bankroll on {room}', { room })}
                              value={startText[room] ?? ''}
                              placeholder="0"
                              onChange={(event) =>
                                setStartText((prev) => ({ ...prev, [room]: event.target.value }))
                              }
                              className="w-24 rounded-md border border-slate-700 bg-slate-950/60 px-2 py-1 text-sm tabular-nums text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                            />
                          </label>
                        </td>
                        <td className="py-2 text-right tabular-nums text-slate-500">
                          {played || '—'}
                        </td>
                        <td
                          className={`py-2 text-right font-semibold tabular-nums ${
                            played === 0
                              ? 'text-slate-600'
                              : (account?.profit ?? 0) >= 0
                                ? 'text-emerald-400'
                                : 'text-red-400'
                          }`}
                        >
                          {played === 0
                            ? '—'
                            : `${(account?.profit ?? 0) >= 0 ? '+' : '-'}$${formatMoney(
                                Math.abs(account?.profit ?? 0),
                              )}`}
                        </td>
                        <td
                          className={`py-2 text-right font-semibold tabular-nums ${
                            (account?.balance ?? 0) < 0 ? 'text-rose-400' : 'text-white'
                          }`}
                        >
                          {played === 0 && !funded
                            ? '—'
                            : `${(account?.balance ?? 0) < 0 ? '-' : ''}$${formatMoney(
                                Math.abs(account?.balance ?? 0),
                              )}`}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {movedStart && (
              <p className="mt-3 rounded-md border border-amber-900/60 bg-amber-950/30 px-3 py-2 text-xs text-amber-300">
                {t(
                  'Your old starting bankroll had no room attached, so it is sitting under “No room” rather than being guessed at. Move it to the rooms you actually keep it on — the total does not change.',
                )}
              </p>
            )}

            {overdrawn.length > 0 && (
              <p className="mt-3 rounded-md border border-rose-900/60 bg-rose-950/30 px-3 py-2 text-xs text-rose-300">
                {t(
                  'More has been staked on {rooms} than was ever on the account, so money arrived there that this log does not know about — a deposit, a transfer in from another room, or results tagged with the wrong one. The combined total hides this completely.',
                  { rooms: overdrawn.map((account) => account.site).join(', ') },
                )}
              </p>
            )}
          </Panel>

          <StakesPanel views={views} rolls={rolls} />

          {views.length >= 2 && (
            <Panel>
              <h2 className="mb-2 text-sm font-semibold text-white">{t('Bankroll over time')}</h2>
              <BalanceChart views={views} start={startingBankroll} />
            </Panel>
          )}

          <Panel>
            <h2 className="mb-1 text-sm font-semibold text-white">{t('Log a tournament')}</h2>
            {library.length > 0 && (
              <div className="mb-3">
                <p className="text-[10px] uppercase tracking-wider text-slate-500">
                  {t('The ones you play')}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {sortLibrary(library).map((saved) => (
                    <span
                      key={saved.id}
                      className={`inline-flex items-center overflow-hidden rounded-full border text-xs transition-colors ${
                        picked(saved)
                          ? 'border-indigo-500 bg-indigo-950/60 text-indigo-200'
                          : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => fill(saved)}
                        title={t('{played} logged, last on {date}', {
                          played: saved.played,
                          date: saved.lastPlayed ?? '—',
                        })}
                        className="py-1 pl-2.5 pr-1.5 font-medium"
                      >
                        {saved.name}
                        {saved.buyIn > 0 && (
                          <span className="ml-1.5 tabular-nums text-slate-500">
                            ${formatMoney(saved.buyIn)}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setLibrary((prev) => removeSaved(prev, saved.id))}
                        aria-label={t('Forget {name}', { name: saved.name })}
                        title={t('Forget {name}', { name: saved.name })}
                        className="py-1 pl-0.5 pr-2 text-slate-600 transition-colors hover:text-rose-400"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {field('date', t('Date'))}
              {field('name', t('Name'), t('Nightly'))}
              <label className="flex flex-col gap-1">
                <span className="text-[10px] uppercase tracking-wider text-slate-500">
                  {t('Site')}
                </span>
                <SiteSelect
                  ariaLabel={t('Site')}
                  value={draft.site}
                  options={siteOptions(draft.site)}
                  onChange={(site) => setDraft((prev) => ({ ...prev, site }))}
                  className="w-full py-1.5"
                />
              </label>
              {field('buyIn', t('Buy-in'), '0')}
              {field('cashed', t('Cashed'), '0')}
              {field('bounties', t('Bounties'), '0')}
              {field('position', t('Place'), '—')}
            </div>
            {dbError && (
              <p className="mt-3 rounded-md border border-rose-900 bg-rose-950/40 px-3 py-2 text-xs text-rose-300">
                {dbError}
              </p>
            )}
            {mismatch && (
              <p className="mt-3 rounded-md border border-rose-900 bg-rose-950/40 px-3 py-2 text-xs text-rose-300">
                {t(
                  'Saved {sent} results but your account reports {stored}. Something was refused rather than stored — reload to see what is actually there before adding more.',
                  mismatch,
                )}
              </p>
            )}
            {storage && !dbError && !mismatch && (
              <p className="mt-3 text-[11px] text-slate-600">
                {storage.kind === 'saved'
                  ? t('{n} saved in your account', { n: storage.count })
                  : storage.kind === 'account'
                    ? t('{n} in your account', { n: storage.count })
                    : storage.kind === 'migrated'
                      ? t('{n} moved up out of this browser into your account', {
                          n: storage.count,
                        })
                      : storage.kind === 'offline'
                        ? t(
                            'Showing the copy this browser kept. Nothing will save until your account can be reached again.',
                          )
                        : t('Nothing stored yet.')}
              </p>
            )}
            <button
              type="button"
              onClick={add}
              className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
            >
              {t('Add result')}
            </button>
          </Panel>

          {views.length > 0 && (
            <Panel>
              <ResultFilters
                filter={filter}
                onChange={narrow}
                rooms={roomsPlayed}
                total={views.length}
                found={found.length}
              />
            </Panel>
          )}

          {views.length > 0 && found.length === 0 && (
            <Panel>
              <p className="text-sm text-slate-400">
                {t('No result matches that. Widen it, or clear the filters.')}
              </p>
            </Panel>
          )}

          {found.length > 0 && (
            <Panel className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-left text-[11px] uppercase tracking-wide text-slate-500">
                    <th className="pb-2 font-medium">{t('Date')}</th>
                    <th className="pb-2 font-medium">{t('Tournament')}</th>
                    <th className="pb-2 font-medium">{t('Cost')}</th>
                    <th className="pb-2 font-medium">{t('Back')}</th>
                    <th className="pb-2 font-medium">{t('Place')}</th>
                    <th className="pb-2 font-medium">{t('Profit')}</th>
                    <th className="pb-2 font-medium">{t('Bankroll')}</th>
                    <th className="pb-2 font-medium" />
                  </tr>
                </thead>
                <tbody className="text-slate-300">
                  {rows.map((view) => (
                    <tr key={view.id} className="border-b border-slate-800/60 last:border-0">
                      <td className="py-2 tabular-nums text-slate-500">{view.date}</td>
                      <td className="py-2 text-white">
                        {view.name}
                        <SiteTag site={view.site} className="ml-2" />
                      </td>
                      <td className="py-2 tabular-nums">${formatMoney(view.cost)}</td>
                      <td className="py-2 tabular-nums">
                        ${formatMoney(view.cashed + view.bounties)}
                      </td>
                      <td className="py-2 tabular-nums text-slate-500">
                        {view.position ?? '—'}
                      </td>
                      <td
                        className={`py-2 tabular-nums font-semibold ${
                          view.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {view.profit >= 0 ? '+' : '-'}${formatMoney(Math.abs(view.profit))}
                      </td>
                      <td className="py-2 tabular-nums text-slate-400">
                        ${formatMoney(view.balance)}
                      </td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => setEntries((prev) => prev.filter((e) => e.id !== view.id))}
                          aria-label={t('Remove')}
                          className="rounded px-2 text-slate-600 transition-colors hover:text-rose-400"
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <Pager
                first={shown.first}
                last={shown.last}
                total={found.length}
                page={onPage}
                pages={pages}
                onPage={setPage}
              />
            </Panel>
          )}
        </div>

        <Footer />
      </div>
    </div>
  )
}
