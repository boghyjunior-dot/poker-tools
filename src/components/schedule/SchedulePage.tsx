import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BackToMenu } from '../BackToMenu'
import { SiteSelect, SiteTag } from '../SiteTag'
import { siteOptions } from '../../lib/sites'
import { alarmTestReport, canPlayAlarm, startAlarm } from '../../lib/alarmSound'
import { entryFromTournament } from '../../lib/scheduleToTracker'
import { appendEntryToDb } from '../../lib/trackerStore'
import { canSave, SAVE_DELAY_MS } from '../../lib/persisted'
import { explainGrindError } from '../../lib/grindErrors'
import { Footer } from '../Footer'
import { formatMoney } from '../../lib/formatNumber'
import { useT } from '../../lib/i18n'
import { useNumberField } from '../../lib/numberField'
import {
  committed,
  committedBySite,
  MAX_LATE_REG_ALARM_MINUTES,
  dateSpan,
  dueAlarms,
  filterByDateRange,
  filterBySite,
  filterByWeekday,
  fromJson,
  formatCountdown,
  newTournamentId,
  parseScheduleText,
  sitesInUse,
  sortByUrgency,
  toJson,
  splitSkipped,
  viewTournament,
  weekdaysInUse,
  type TournamentPlan,
  type TournamentResult,
  type TournamentView,
  type Tournament,
} from '../../lib/schedule'
import { defaultSchedule, SCHEDULE_TEMPLATES } from '../../lib/scheduleTemplate'
import { loadScheduleFromDb, saveScheduleToDb } from '../../lib/scheduleStore'

const MINUTE = 60_000

function Panel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-slate-800 bg-slate-900/60 p-5 ${className}`}>
      {children}
    </section>
  )
}

const STATUS_STYLE = {
  scheduled: { chip: 'bg-slate-800 text-slate-300', row: 'border-slate-800' },
  lateReg: { chip: 'bg-amber-900/60 text-amber-300', row: 'border-amber-900/50' },
  closed: { chip: 'bg-slate-900 text-slate-600', row: 'border-slate-900' },
} as const

/** A clearable number cell in the schedule table. */
function NumberCell({
  label,
  value,
  onChange,
  className,
}: {
  label: string
  value: number
  onChange: (value: number) => void
  className: string
}) {
  const field = useNumberField(value, onChange)
  return <input type="number" aria-label={label} {...field} className={className} />
}

/**
 * "Fri" in whatever language the browser is set to.
 *
 * Taken off a real week rather than a list of names, so the day labels follow
 * the reader's locale for free. 7 January 2024 was a Sunday, which is day 0.
 */
function weekdayLabel(day: number): string {
  return new Date(2024, 0, 7 + day).toLocaleDateString([], { weekday: 'short' })
}

/** A small label above a row of filter controls. */
function FilterLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="mr-1 text-[10px] uppercase tracking-wider text-slate-500">{children}</span>
  )
}

/** The on/off pills the room and day filters are both made of. */
function Pill({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
        active ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
      }`}
    >
      {children}
    </button>
  )
}

const PLAN_BUTTON: Record<'on' | 'off', string> = {
  on: 'bg-indigo-600 text-white',
  off: 'bg-slate-800 text-slate-500 hover:bg-slate-700 hover:text-slate-300',
}

/**
 * What you have decided about a row, and the one thing to do about it next.
 *
 * Play and Skip are the whole decision, so they sit in the table where the
 * tick box used to. Everything that follows from playing — the last-chance
 * alarm, and busting out — appears only once you have said you are playing,
 * because offering them on three hundred rows you have not looked at is how a
 * schedule becomes unreadable.
 */
function PlanCell({
  view,
  onPlan,
  onMaxLateReg,
  onBust,
}: {
  view: TournamentView
  onPlan: (plan: TournamentPlan) => void
  onMaxLateReg: () => void
  onBust: () => void
}) {
  const t = useT()
  const playing = view.plan === 'playing'

  if (view.plan === 'busted') {
    return (
      <span className="whitespace-nowrap text-[11px] font-semibold text-slate-500">
        {t('Busted')}
      </span>
    )
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex gap-0.5">
        <button
          type="button"
          aria-pressed={playing}
          onClick={() => onPlan(playing ? 'watching' : 'playing')}
          title={t('Playing')}
          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${PLAN_BUTTON[playing ? 'on' : 'off']}`}
        >
          {t('Play')}
        </button>
        <button
          type="button"
          onClick={() => onPlan('skipped')}
          title={t('Skip')}
          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${PLAN_BUTTON.off}`}
        >
          {t('Skip')}
        </button>
      </div>
      {playing && (
        <div className="flex gap-0.5">
          <button
            type="button"
            onClick={onMaxLateReg}
            title={t('Alarm at the last minute you can still register')}
            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
              view.alarmMinutes === MAX_LATE_REG_ALARM_MINUTES
                ? 'bg-amber-700 text-white'
                : 'bg-slate-800 text-amber-300/70 hover:bg-slate-700'
            }`}
          >
            {t('Max reg')}
          </button>
          <button
            type="button"
            onClick={onBust}
            className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 hover:bg-slate-700 hover:text-slate-200"
          >
            {t('Bust')}
          </button>
        </div>
      )}
    </div>
  )
}

/**
 * What the tournament paid, asked once, on the way out.
 *
 * Every field is optional and blank means zero, because the common result is
 * a bust with nothing to type — and a form that insists on three numbers for
 * the outcome "I busted" is a form you stop filling in by the third
 * tournament of the night.
 */
function BustDialog({
  tournament,
  onCancel,
  onSave,
}: {
  tournament: Tournament | null
  onCancel: () => void
  onSave: (result: TournamentResult) => void
}) {
  const t = useT()
  const [cashed, setCashed] = useState('')
  const [bounties, setBounties] = useState('')
  const [position, setPosition] = useState('')

  if (!tournament) return null

  const number = (raw: string) => {
    const value = Number(raw)
    return Number.isFinite(value) && value > 0 ? value : 0
  }

  const save = () => {
    const place = Math.floor(number(position))
    onSave({
      cashed: number(cashed),
      bounties: number(bounties),
      position: place > 0 ? place : null,
    })
  }

  const field = (
    label: string,
    value: string,
    onChange: (next: string) => void,
    hint: string,
  ) => (
    <label className="block">
      <span className="mb-1 block text-[10px] uppercase tracking-wider text-slate-500">
        {t(label)}
      </span>
      <input
        type="number"
        min="0"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="0"
        className="w-full rounded-md border border-slate-700 bg-slate-950/60 px-2 py-1.5 text-sm tabular-nums text-slate-200 focus:border-indigo-600 focus:outline-none"
      />
      <span className="mt-0.5 block text-[10px] text-slate-600">{t(hint)}</span>
    </label>
  )

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/70 p-4 sm:items-center">
      <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-xl">
        <h2 className="text-sm font-semibold text-white">
          {t('How did it finish?')}
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">{tournament.name || t('Untitled')}</p>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {field('ITM', cashed, setCashed, 'What the finish paid')}
          {field('Bounties', bounties, setBounties, 'Heads collected')}
          {field('Position', position, setPosition, 'Where you went out')}
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
          {t('Leave anything blank that you did not get. This goes to the bankroll tracker as a {amount} entry.', {
            amount: `$${formatMoney(tournament.buyIn)}`,
          })}
        </p>

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
          >
            {t('Cancel')}
          </button>
          <button
            type="button"
            onClick={save}
            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-500"
          >
            {t('Log it')}
          </button>
        </div>
      </div>
    </div>
  )
}

function localInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function SchedulePage() {
  const t = useT()
  // Empty until the database answers. Nothing may be saved before then —
  // see the guard on the effect below.
  const [tournaments, setTournaments] = useState<Tournament[]>([])
  const [ready, setReady] = useState(false)
  const [dbError, setDbError] = useState<string | null>(null)
  // A ticking clock is what makes every countdown on the page live.
  const [now, setNow] = useState(() => Date.now())
  const [ringing, setRinging] = useState<Set<string>>(() => new Set())
  /** True while a test alarm is on screen, so the banner has something to show. */
  const [testing, setTesting] = useState(false)
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  )
  const [pasteOpen, setPasteOpen] = useState(false)
  const [pasteText, setPasteText] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const [pasteSite, setPasteSite] = useState('')
  /** The row whose bust form is open, if any. */
  const [busting, setBusting] = useState<string | null>(null)
  const [siteFilter, setSiteFilter] = useState<Set<string>>(() => new Set())
  const [dayFilter, setDayFilter] = useState<Set<number>>(() => new Set())
  const [fromDay, setFromDay] = useState('')
  const [toDay, setToDay] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Alarms are checked inside the tick rather than in an effect on the
  // countdowns: an effect that reacts to a clock updating once a second is a
  // render loop waiting to happen, and the ids already announced are bookkeeping
  // rather than something the page draws.
  const scheduleRef = useRef(tournaments)
  const firedRef = useRef<Set<string>>(new Set())
  /** Stops the ring that is going, if one is. */
  const alarmRef = useRef<(() => void) | null>(null)
  const translateRef = useRef(t)

  useEffect(() => {
    scheduleRef.current = tournaments
    translateRef.current = t
  }, [tournaments, t])

  useEffect(() => {
    const id = window.setInterval(() => {
      const tick = Date.now()
      setNow(tick)

      const current = scheduleRef.current.map((item) => viewTournament(item, tick))
      const due = dueAlarms(current, firedRef.current)
      if (due.length === 0) return

      for (const view of due) firedRef.current.add(view.id)
      setRinging((prev) => {
        const next = new Set(prev)
        for (const view of due) next.add(view.id)
        return next
      })

      // A second alarm landing on top of the first restarts the ring rather
      // than stacking two of them over each other.
      alarmRef.current?.()
      alarmRef.current = startAlarm()

      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        const translate = translateRef.current
        for (const view of due) {
          try {
            new Notification(translate('Late reg closing'), {
              body: translate('{name} — {time} left', {
                name: view.name,
                time: formatCountdown(view.msToLateRegClose),
              }),
              tag: view.id,
            })
          } catch {
            // Some browsers only allow notifications through a service
            // worker. The sound and the banner are already going, and one
            // throw must not take the rest of the due alarms with it.
          }
        }
      }
    }, 1000)
    return () => {
      window.clearInterval(id)
      // Leaving the page takes the sound with it; a tone outliving the tab
      // that started it has nothing left to tell anyone.
      alarmRef.current?.()
      alarmRef.current = null
    }
  }, [])

  // One read, on mount: the account, or whatever this browser still holds
  // from an older build, or the built-in cards on a first run.
  useEffect(() => {
    let cancelled = false
    loadScheduleFromDb()
      .then((plan) => {
        if (cancelled) return
        setTournaments(plan.records)
        // Not simply true: a page showing the copy this browser kept, because
        // the account could not be reached, must not then save from it.
        setReady(canSave(plan.source))
        if (plan.reason !== null && plan.reason !== undefined) setDbError(plan.reason)
        if (plan.writeBack) void saveScheduleToDb(plan.records)
      })
      .catch((error: unknown) => {
        // The page still works for this session; it just will not be kept,
        // and saying so beats letting you find out tomorrow. Deliberately
        // without opening the save path — see the note in the Tracker.
        if (cancelled) return
        setDbError(explainGrindError(error))
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Every change goes to the account, but not before the load has returned:
  // the first save would otherwise be the empty array above, written over
  // whatever was really there.
  //
  // Debounced, because a row on this page is edited by typing into it — a
  // name, a buy-in, a start time — and each of those keystrokes used to be a
  // free local write. See `SAVE_DELAY_MS`.
  useEffect(() => {
    if (!ready) return
    const timer = setTimeout(() => {
      saveScheduleToDb(tournaments)
        .then(() => setDbError(null))
        .catch((error: unknown) => setDbError(explainGrindError(error)))
    }, SAVE_DELAY_MS)
    return () => {
      clearTimeout(timer)
    }
  }, [tournaments, ready])

  const views = useMemo(
    () => sortByUrgency(tournaments.map((item) => viewTournament(item, now))),
    [tournaments, now],
  )

  const update = useCallback((id: string, patch: Partial<Tournament>) => {
    setTournaments((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }, [])

  /** Put the built-in cards back, for a schedule that has been emptied. */
  const loadCards = () => {
    const cards = defaultSchedule()
    setTournaments(cards)
    setNote(t('Loaded {n} tournaments.', { n: cards.length }))
  }

  const setPlan = (id: string, plan: TournamentPlan) => update(id, { plan })

  /**
   * Play it, and shout at the last moment you could still get in.
   *
   * One press rather than two, because marking a tournament and wanting to be
   * told before registration shuts are the same intention nine times in ten.
   */
  const markMaxLateReg = (id: string) =>
    update(id, { plan: 'playing', alarmMinutes: MAX_LATE_REG_ALARM_MINUTES })

  /**
   * Record the result and hand it to the Tracker.
   *
   * The entry is appended by reading storage rather than from anything held
   * here, so a Tracker tab open alongside is only ever behind, never
   * overwritten — it picks the row up next time it loads.
   */
  const bustOut = (id: string, result: TournamentResult) => {
    const tournament = tournaments.find((item) => item.id === id)
    if (!tournament) return
    update(id, { plan: 'busted', result })
    void appendEntryToDb(entryFromTournament(tournament, result))
    setBusting(null)
    setNote(
      t('{name} logged to the bankroll tracker.', {
        name: tournament.name.trim() || t('Untitled'),
      }),
    )
  }

  const addBlank = () => {
    const startsAt = new Date(Date.now() + 30 * MINUTE)
    startsAt.setSeconds(0, 0)
    setTournaments((prev) => [
      ...prev,
      {
        id: newTournamentId(),
        name: '',
        site: '',
        startsAt: startsAt.toISOString(),
        buyIn: 0,
        lateRegMinutes: 90,
        plan: 'playing' as const,
        alarmMinutes: 10,
      },
    ])
  }

  const applyPaste = () => {
    const { tournaments: parsed, errors } = parseScheduleText(pasteText, { site: pasteSite })
    if (parsed.length === 0) {
      setNote(errors[0] ?? t('Nothing to read.'))
      return
    }
    setTournaments((prev) => [...prev, ...parsed])
    setPasteOpen(false)
    setPasteText('')
    setNote(
      t('Added {n} tournaments{skipped}.', {
        n: parsed.length,
        skipped: errors.length > 0 ? t(' · skipped {n} lines', { n: errors.length }) : '',
      }),
    )
  }

  const askPermission = async () => {
    if (typeof Notification === 'undefined') return
    setPermission(await Notification.requestPermission())
  }

  /**
   * Fire the whole alarm on demand: sound, banner and notification.
   *
   * Not a beep button. What goes wrong with an alarm is never the code —
   * it is a muted tab, a notification permission nobody granted, or a volume
   * slider somebody moved, and all three are invisible until the one night
   * they matter. So this runs the real path and then says which parts of it
   * actually reached you.
   */
  const testAlarm = () => {
    setTesting(true)
    alarmRef.current?.()
    alarmRef.current = startAlarm()

    let notified = false
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification(t('Late reg closing'), {
          body: t('Test alarm — a real one names the tournament and the time left.'),
          tag: 'alarm-test',
        })
        notified = true
      } catch {
        // Some browsers only allow notifications through a service worker.
        // The report below says so rather than claiming one went out.
      }
    }

    setNote(t(alarmTestReport({ audible: canPlayAlarm(), notified, permission })))
  }

  // Looked up fresh each tick, so a banner that is still open keeps counting
  // down, and a tournament that closes drops out of it by itself.
  const ringingViews = views.filter((view) => ringing.has(view.id) && view.status !== 'closed')

  const silence = useCallback(() => {
    alarmRef.current?.()
    alarmRef.current = null
  }, [])

  // The banner can empty without anyone pressing Dismiss — late reg closes and
  // the row drops out of it. The sound follows the banner either way, because
  // a ring with nothing on screen to explain it is just a noise.
  const nothingRinging = ringingViews.length === 0 && !testing
  useEffect(() => {
    if (nothingRinging) silence()
  }, [nothingRinging, silence])

  const rooms = sitesInUse(tournaments)
  const days = weekdaysInUse(tournaments)
  const span = dateSpan(tournaments)
  const perSite = committedBySite(views)

  // Skipped rows come out before the filters, so the count beside the
  // disclosure is every tournament you have passed on, not just the ones
  // today's filters would have shown you.
  const { active, skipped } = splitSkipped(views)

  const shown = filterByDateRange(
    filterByWeekday(filterBySite(active, siteFilter), dayFilter),
    fromDay,
    toDay,
  )
  const filtered = siteFilter.size > 0 || dayFilter.size > 0 || fromDay !== '' || toDay !== ''

  const toggleIn = <T,>(set: (fn: (prev: Set<T>) => Set<T>) => void, value: T) =>
    set((prev) => {
      const next = new Set(prev)
      if (next.has(value)) next.delete(value)
      else next.add(value)
      return next
    })

  const clearFilters = () => {
    setSiteFilter(new Set())
    setDayFilter(new Set())
    setFromDay('')
    setToDay('')
  }

  const exportJson = () => {
    const blob = new Blob([toJson(tournaments)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `poker-schedule-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const importJson = async (file: File) => {
    const { tournaments: imported, error } = fromJson(await file.text())
    if (error) {
      setNote(t(error))
      return
    }
    setTournaments((prev) => [...prev, ...imported])
    setNote(t('Imported {n} tournaments.', { n: imported.length }))
  }

  const staked = committed(views)
  const live = views.filter((view) => view.status === 'lateReg' && view.plan === 'playing')

  return (
    <div className="min-h-screen px-4 py-6">
      <div className="mx-auto w-full max-w-5xl">
        <BackToMenu href="./grind.html" label="Grind" className="mb-3" />
        <h1 className="text-3xl font-bold text-white">{t('Schedule')}</h1>
        <p className="mb-6 max-w-2xl text-sm text-slate-400">
          {t(
            'What you are registered for, what is still open, and how long you have left to get in. Alarms fire while this tab is open.',
          )}
        </p>


        {(ringingViews.length > 0 || testing) && (
          <div className="mb-4 rounded-lg border border-amber-700 bg-amber-950/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-amber-200">{t('Late reg closing')}</p>
                <ul className="mt-1 space-y-0.5">
                  {testing && (
                    <li className="text-sm text-amber-100">
                      {t('Test alarm — a real one names the tournament and the time left.')}
                    </li>
                  )}
                  {ringingViews.map((view) => (
                    <li key={view.id} className="text-sm text-amber-100">
                      {view.name || t('Untitled')} —{' '}
                      <span className="font-semibold tabular-nums">
                        {formatCountdown(view.msToLateRegClose)}
                      </span>{' '}
                      {t('left')}
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRinging(new Set())
                  setTesting(false)
                  silence()
                }}
                className="rounded-md bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-amber-600"
              >
                {t('Dismiss')}
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-4">
          <Panel>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">
                    {t('Registered and open')}
                  </p>
                  <p className="text-2xl font-bold tabular-nums text-white">{live.length}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">
                    {t('Committed')}
                  </p>
                  <p className="text-2xl font-bold tabular-nums text-white">
                    ${formatMoney(staked)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">
                    {t('Local time')}
                  </p>
                  <p className="text-2xl font-bold tabular-nums text-white">
                    {new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={addBlank}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-500"
                >
                  {t('Add tournament')}
                </button>
                <button
                  type="button"
                  onClick={() => setPasteOpen((prev) => !prev)}
                  className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
                >
                  {t('Paste a lobby')}
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
                >
                  {t('Import JSON')}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(event) => {
                    const picked = event.target.files?.[0]
                    if (picked) void importJson(picked)
                    event.target.value = ''
                  }}
                />
                {tournaments.length > 0 && (
                  <button
                    type="button"
                    onClick={exportJson}
                    className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
                  >
                    {t('Export JSON')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={testAlarm}
                  className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
                >
                  {t('Test alarm')}
                </button>
                {permission !== 'granted' && permission !== 'unsupported' && (
                  <button
                    type="button"
                    onClick={() => void askPermission()}
                    className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
                  >
                    {t('Enable notifications')}
                  </button>
                )}
              </div>
            </div>

            {dbError && (
          <p className="mt-3 rounded-md border border-rose-900 bg-rose-950/40 px-3 py-2 text-xs text-rose-300">
            {t('Not saved: {reason}', { reason: dbError })}
          </p>
        )}
        {note && <p className="mt-3 text-xs text-slate-400">{note}</p>}

            <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
              {permission === 'unsupported'
                ? t('This browser has no notifications, so alarms sound twice and the banner stays until you dismiss it.')
                : permission === 'granted'
                  ? t('Alarms show a notification and sound twice; the banner stays until you dismiss it. They only fire while this tab is open.')
                  : t('Without notification permission, alarms still sound twice and show the banner on this page.')}
            </p>

            {pasteOpen && (
              <div className="mt-3 space-y-2 rounded-md border border-slate-800 bg-slate-950/40 p-3">
                <textarea
                  value={pasteText}
                  onChange={(event) => setPasteText(event.target.value)}
                  rows={5}
                  placeholder={'20:15  $22  Bounty Hunter  90m\n21:00 | $5.50 | Micro Millions | late 120'}
                  className="w-full rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-[11px] text-slate-500">{t('These lines are from')}</label>
                  <SiteSelect
                    ariaLabel={t('Room')}
                    value={pasteSite}
                    options={siteOptions(pasteSite)}
                    onChange={setPasteSite}
                    placeholder={t('Room')}
                    className="w-36"
                  />
                  <button
                    type="button"
                    onClick={applyPaste}
                    className="rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-500"
                  >
                    {t('Read the lines')}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  {t('One tournament per line: a start time, a buy-in with a currency symbol, a name, and the late-reg window.')}
                </p>
              </div>
            )}
          </Panel>

          {views.length > 0 && (
            <Panel>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                {rooms.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <FilterLabel>{t('Room')}</FilterLabel>
                    <Pill active={siteFilter.size === 0} onClick={() => setSiteFilter(new Set())}>
                      {t('All')}
                    </Pill>
                    {rooms.map((room) => (
                      <Pill
                        key={room}
                        active={siteFilter.has(room)}
                        onClick={() => toggleIn(setSiteFilter, room)}
                      >
                        <SiteTag site={room} />
                      </Pill>
                    ))}
                  </div>
                )}

                {days.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <FilterLabel>{t('Day')}</FilterLabel>
                    <Pill active={dayFilter.size === 0} onClick={() => setDayFilter(new Set())}>
                      {t('All')}
                    </Pill>
                    {days.map((day) => (
                      <Pill
                        key={day}
                        active={dayFilter.has(day)}
                        onClick={() => toggleIn(setDayFilter, day)}
                      >
                        {weekdayLabel(day)}
                      </Pill>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  <FilterLabel>{t('Dates')}</FilterLabel>
                  <input
                    type="date"
                    aria-label={t('From')}
                    value={fromDay}
                    min={span.first}
                    max={span.last}
                    onChange={(event) => setFromDay(event.target.value)}
                    className="rounded-md border border-slate-700 bg-slate-950/60 px-2 py-1 text-xs text-slate-200 [color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                  <span className="text-xs text-slate-600">–</span>
                  <input
                    type="date"
                    aria-label={t('To')}
                    value={toDay}
                    min={fromDay || span.first}
                    max={span.last}
                    onChange={(event) => setToDay(event.target.value)}
                    className="rounded-md border border-slate-700 bg-slate-950/60 px-2 py-1 text-xs text-slate-200 [color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                {filtered && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
                  >
                    {t('Clear filters')}
                  </button>
                )}
              </div>

              {(filtered || perSite.length > 1) && (
                <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-800 pt-3">
                  {filtered && (
                    <span className="text-xs text-slate-400">
                      {t('Showing {shown} of {total}.', {
                        shown: shown.length,
                        total: views.length,
                      })}
                    </span>
                  )}
                  {perSite.length > 1 && (
                    <div className="flex flex-wrap items-center gap-4">
                      <FilterLabel>{t('Committed by room')}</FilterLabel>
                      {perSite.map((row) => (
                        <span key={row.site} className="text-sm text-slate-300">
                          <SiteTag site={row.site} />{' '}
                          <span className="font-semibold tabular-nums text-white">
                            ${formatMoney(row.amount)}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Panel>
          )}

          {views.length === 0 ? (
            <Panel>
              <p className="text-sm text-slate-500">
                {t('Nothing scheduled yet. Add a tournament or paste a few lines from a lobby.')}
              </p>
              {/* The built-in cards seed themselves once and never again, so
                  an emptied schedule used to be a dead end. Offering them
                  here costs nothing on a schedule that has rows, and is the
                  one place someone looking for them would think to look. */}
              <button
                type="button"
                onClick={loadCards}
                className="mt-3 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-500"
              >
                {t('Load the built-in cards')}
              </button>
              <p className="mt-2 text-[11px] text-slate-600">
                {t('{cards} — {n} tournaments, on their next date.', {
                  cards: SCHEDULE_TEMPLATES.map((card) => t(card.label)).join(' · '),
                  n: SCHEDULE_TEMPLATES.reduce((sum, card) => sum + card.events.length, 0),
                })}
              </p>
            </Panel>
          ) : shown.length === 0 ? (
            <Panel>
              <p className="text-sm text-slate-500">
                {t('Nothing matches these filters.')}{' '}
                <button
                  type="button"
                  onClick={clearFilters}
                  className="font-semibold text-indigo-400 underline-offset-2 hover:underline"
                >
                  {t('Clear filters')}
                </button>
              </p>
            </Panel>
          ) : (
            <Panel className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-left text-[11px] uppercase tracking-wide text-slate-500">
                    <th className="pb-2 font-medium">{t('In')}</th>
                    <th className="pb-2 font-medium">{t('Tournament')}</th>
                    <th className="pb-2 font-medium">{t('Room')}</th>
                    <th className="pb-2 font-medium">{t('Starts')}</th>
                    <th className="pb-2 font-medium">{t('Buy-in')}</th>
                    <th className="pb-2 font-medium">{t('Late reg')}</th>
                    <th className="pb-2 font-medium">{t('Closes in')}</th>
                    <th className="pb-2 font-medium">{t('Alarm')}</th>
                    <th className="pb-2 font-medium" />
                  </tr>
                </thead>
                <tbody className="text-slate-300">
                  {shown.map((view) => {
                    const style = STATUS_STYLE[view.status]
                    const urgent = view.status === 'lateReg' && view.msToLateRegClose < 15 * MINUTE
                    return (
                      <tr key={view.id} className={`border-b last:border-0 ${style.row}`}>
                        <td className="py-2">
                          <PlanCell
                            view={view}
                            onPlan={(plan) => setPlan(view.id, plan)}
                            onMaxLateReg={() => markMaxLateReg(view.id)}
                            onBust={() => setBusting(view.id)}
                          />
                        </td>
                        <td className="py-2">
                          <input
                            aria-label={t('Tournament name')}
                            value={view.name}
                            onChange={(event) => update(view.id, { name: event.target.value })}
                            placeholder={t('Name')}
                            className="w-40 rounded border border-transparent bg-transparent px-1 py-0.5 text-sm text-white placeholder:text-slate-600 hover:border-slate-700 focus:border-indigo-600 focus:outline-none"
                          />
                          <span
                            className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${style.chip}`}
                          >
                            {view.status === 'scheduled'
                              ? t('Upcoming')
                              : view.status === 'lateReg'
                                ? t('Open')
                                : t('Closed')}
                          </span>
                        </td>
                        <td className="py-2">
                          <SiteSelect
                            ariaLabel={t('Room')}
                            value={view.site}
                            options={siteOptions(view.site)}
                            onChange={(site) => update(view.id, { site })}
                            className="w-28"
                          />
                        </td>
                        <td className="py-2">
                          <input
                            type="datetime-local"
                            aria-label={t('Start time')}
                            value={localInputValue(new Date(view.startsAt))}
                            onChange={(event) => {
                              const next = new Date(event.target.value)
                              if (!Number.isNaN(next.getTime())) {
                                update(view.id, { startsAt: next.toISOString() })
                              }
                            }}
                            className="rounded border border-slate-700 bg-slate-950/60 px-1.5 py-0.5 text-xs text-slate-200"
                          />
                        </td>
                        <td className="py-2">
                          <NumberCell
                            label={t('Buy-in')}
                            value={view.buyIn}
                            onChange={(buyIn) => update(view.id, { buyIn })}
                            className="w-16 rounded border border-slate-700 bg-slate-950/60 px-1.5 py-0.5 text-right text-xs tabular-nums text-slate-200"
                          />
                        </td>
                        <td className="py-2">
                          <NumberCell
                            label={t('Late reg minutes')}
                            value={view.lateRegMinutes}
                            onChange={(lateRegMinutes) => update(view.id, { lateRegMinutes })}
                            className="w-16 rounded border border-slate-700 bg-slate-950/60 px-1.5 py-0.5 text-right text-xs tabular-nums text-slate-200"
                          />
                          <span className="ml-1 text-[10px] text-slate-600">{t('min')}</span>
                        </td>
                        <td
                          className={`py-2 tabular-nums font-semibold ${
                            view.status === 'closed'
                              ? 'text-slate-600'
                              : urgent
                                ? 'text-red-400'
                                : view.status === 'lateReg'
                                  ? 'text-amber-300'
                                  : 'text-slate-300'
                          }`}
                        >
                          {formatCountdown(view.msToLateRegClose)}
                        </td>
                        <td className="py-2">
                          <input
                            type="number"
                            aria-label={t('Alarm minutes before close')}
                            value={view.alarmMinutes ?? ''}
                            placeholder={t('off')}
                            onChange={(event) => {
                              const raw = event.target.value
                              update(view.id, {
                                alarmMinutes: raw.trim() === '' ? null : Number(raw) || 0,
                              })
                              // Re-arm so an edited alarm can fire again.
                              firedRef.current.delete(view.id)
                            }}
                            className="w-14 rounded border border-slate-700 bg-slate-950/60 px-1.5 py-0.5 text-right text-xs tabular-nums text-slate-200"
                          />
                        </td>
                        <td className="py-2 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setTournaments((prev) => prev.filter((item) => item.id !== view.id))
                            }
                            aria-label={t('Remove')}
                            className="rounded px-2 text-slate-600 transition-colors hover:text-rose-400"
                          >
                            ×
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </Panel>
          )}

          {skipped.length > 0 && (
            <Panel>
              {/* Closed by default: the point of skipping is not to read it
                  again, and the point of keeping it is that you can. */}
              <details>
                <summary className="cursor-pointer text-sm font-medium text-slate-400 hover:text-slate-200">
                  {t('Skipped ({n})', { n: skipped.length })}
                </summary>
                <ul className="mt-3 space-y-1.5">
                  {skipped.map((view) => (
                    <li
                      key={view.id}
                      className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500"
                    >
                      <span className="tabular-nums text-slate-600">
                        {new Date(view.startsAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <span className="line-through">{view.name || t('Untitled')}</span>
                      <SiteTag site={view.site} />
                      <button
                        type="button"
                        onClick={() => setPlan(view.id, 'watching')}
                        className="ml-auto rounded-md border border-slate-700 px-2 py-0.5 text-[11px] font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
                      >
                        {t('Put it back')}
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            </Panel>
          )}
        </div>

        {busting !== null && (
          <BustDialog
            tournament={tournaments.find((item) => item.id === busting) ?? null}
            onCancel={() => setBusting(null)}
            onSave={(result) => bustOut(busting, result)}
          />
        )}

        <Footer />
      </div>
    </div>
  )
}
