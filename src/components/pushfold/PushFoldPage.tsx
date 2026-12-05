import { useState } from 'react'
import { ALL_CELLS } from '../../lib/matrix'
import { cellKey, type RankIndex } from '../../types/poker'
import { POSITIONS, type Position } from '../../lib/preflopCharts'
import { EQUITY_PRESET_CATEGORIES, EQUITY_PRESET_RANGES } from '../../lib/predefinedRanges'
import {
  callingPresetFor,
  presetStates,
  shovingPresetFor,
} from '../../lib/pushFoldRanges'
import { countRangeCombosFromStates, type RangeCellStates } from '../../lib/equityRange'
import {
  TABLE_BOARDS,
  TABLE_MARGIN_PCT,
  cellIndex,
  flattenRange,
} from '../../lib/preflopEquityTable'
import {
  activeSeats,
  buildCallSpot,
  buildSpot,
  callChart,
  shoveChart,
  shovingSeats,
  solveNash,
  type AnteMode,
  type CallChart,
  type ShoveChart,
} from '../../lib/pushFold'
import { PAYOUT_STRUCTURES, parsePayouts, payoutStructure, prizePool } from '../../lib/icm'
import {
  icmCallChart,
  icmNash,
  icmShoveChart,
  type IcmCallChart,
  type IcmShoveChart,
} from '../../lib/icmPushFold'
import { FEATURE_REVIEW_PUBLISHED, REVIEW_VARIABLE } from '../../lib/featureFlags'
import { useT, type TranslateFn } from '../../lib/i18n'
import { BackToMenu } from '../BackToMenu'
import { Footer } from '../Footer'
import { LocalOnlyBanner } from '../LocalOnlyBanner'
import { RangeDialog } from '../equity/RangeDialog'
import { DecisionGrid, DecisionLegend, type DecisionCell } from './DecisionGrid'
import { DRILL_SIZE } from '../../lib/pushFoldDrill'
import { PushFoldDrill } from './PushFoldDrill'

type Tab = 'shove' | 'call'

/**
 * Whether the page is a chart to read or a drill to answer.
 *
 * The chart is the tool and stays the way in: it is what the page is for.
 * The drill is the same spots with the answer withheld until you have given
 * yours, which is the only way to find out whether you would have got them
 * right away from the chart.
 */
type View = 'chart' | 'drill'

/**
 * Whether a chart is counting chips or counting money.
 *
 * Kept as a mode rather than a separate page because the question is the
 * same question — shove or fold, call or fold — and the whole point is to see
 * the same spot answered both ways. Switching is how you find out whether a
 * spot is one where it matters.
 */
type Mode = 'chips' | 'icm'

/** Payouts to start from: the single-table structure most people know. */
const DEFAULT_PAYOUTS = '50/30/20'

const TOTAL_COMBOS = 1326

/** Which of a seat's two ranges is being read or edited. */
type RangeKind = 'call' | 'shove'

/**
 * What a seat is holding, kept per position so resizing the table is safe.
 *
 * Two ranges, because a seat has two of them and they are not the same
 * range. What the big blind calls a shove with and what the big blind shoves
 * are different questions with different answers, and holding one range per
 * seat meant editing the first silently answered the second.
 */
interface SeatState {
  stack: string
  call: RangeCellStates
  shove: RangeCellStates
}

/**
 * What every seat starts out holding.
 *
 * The ranges themselves — who calls a shove with what, and who shoves what —
 * live in `pushFoldRanges.ts`, because the drill is scored against the same
 * opponents and two copies of "what the big blind calls with" would drift
 * apart the first time either was touched. All editable here, which is the
 * point of the page.
 */
function initialSeats(): Record<Position, SeatState> {
  const seats = {} as Record<Position, SeatState>
  for (const position of POSITIONS) {
    seats[position] = {
      stack: '',
      call: presetStates(callingPresetFor(position)),
      shove: presetStates(shovingPresetFor(position)),
    }
  }
  return seats
}

function setCellWeight(
  states: RangeCellStates,
  row: RankIndex,
  col: RankIndex,
  weight: number,
): RangeCellStates {
  const key = cellKey(row, col)
  const next = { ...states }
  if (weight <= 0) delete next[key]
  else next[key] = weight
  return next
}

/** A solved range back into something the grid and the presets understand. */
function statesFromFlat(flat: Float64Array): RangeCellStates {
  const states: RangeCellStates = {}
  for (const cell of ALL_CELLS) {
    // Rounded to whole percent: a solved frequency of 37.4 is not more true
    // than 37, and the grid has room to print one of them.
    const weight = Math.round(flat[cellIndex(cell.row, cell.col)] * 100)
    if (weight > 0) states[cellKey(cell.row as RankIndex, cell.col as RankIndex)] = weight
  }
  return states
}

function parseStack(raw: string, fallback: number): number {
  const normalised = raw.trim().replace(',', '.')
  if (normalised === '') return fallback
  const value = Number(normalised)
  return Number.isFinite(value) && value > 0 ? value : fallback
}

function parseAnte(raw: string): number {
  const normalised = raw.trim().replace(',', '.')
  if (normalised === '') return 0
  const value = Number(normalised)
  return Number.isFinite(value) && value >= 0 ? value : 0
}

/** Signed big blinds, with a real minus sign rather than a hyphen. */
function bb(value: number, places = 2): string {
  return `${value < 0 ? '−' : ''}${Math.abs(value).toFixed(places)}`
}

function widthPct(states: RangeCellStates): string {
  return ((countRangeCombosFromStates(states) / TOTAL_COMBOS) * 100).toFixed(1)
}

const FIELD =
  'rounded-md border border-slate-700 bg-slate-950/60 px-2.5 py-1.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50'

function Panel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-slate-800 bg-slate-900/60 p-4 ${className}`}>
      {children}
    </section>
  )
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div>
      <div className="mt-0.5 text-lg font-semibold text-white">{value}</div>
      {hint && <div className="mt-0.5 text-[11px] leading-snug text-slate-500">{hint}</div>}
    </div>
  )
}

function Labelled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-slate-300">{label}</span>
      {children}
    </label>
  )
}

/** Null rather than a throw, for inputs that do not describe a spot yet. */
function tryBuild<T>(build: () => T): T | null {
  try {
    return build()
  } catch {
    return null
  }
}

/** How far from break-even a hand is, bucketed for the shading. */
function shadeFor(magnitude: number, scale: number): 0 | 1 | 2 | 3 {
  const share = scale > 0 ? magnitude / scale : 0
  if (share >= 0.5) return 3
  if (share >= 0.2) return 2
  if (share >= 0.05) return 1
  return 0
}

/** The shove chart as cells the grid can draw. */
function shoveDecisionCells(chart: ShoveChart, t: TranslateFn): DecisionCell[] {
  const scale = Math.max(...chart.cells.map((cell) => Math.abs(cell.evBb)), 0.01)
  return chart.cells.map((cell) => ({
    key: cell.key,
    label: cell.label,
    row: cell.row,
    col: cell.col,
    on: cell.shove,
    marginal: cell.marginal,
    shade: shadeFor(Math.abs(cell.evBb), scale),
    value: bb(cell.evBb, Math.abs(cell.evBb) >= 10 ? 0 : 1),
    title: t(
      '{hand}: shoving beats folding by {ev}bb. Everybody folds {fold}% of the time; when called, {equity}% equity.',
      {
        hand: cell.label,
        ev: bb(cell.evBb),
        fold: cell.foldOutPct.toFixed(1),
        equity: cell.equityWhenCalledPct.toFixed(1),
      },
    ),
  }))
}

/** The money version of the shove chart. */
function icmShoveDecisionCells(chart: IcmShoveChart, t: TranslateFn): DecisionCell[] {
  const scale = Math.max(...chart.cells.map((cell) => Math.abs(cell.evPool)), 0.001)
  return chart.cells.map((cell) => ({
    key: cell.key,
    label: cell.label,
    row: cell.row,
    col: cell.col,
    on: cell.shove,
    marginal: cell.marginal,
    shade: shadeFor(Math.abs(cell.evPool), scale),
    value: bb(cell.evPool, Math.abs(cell.evPool) >= 10 ? 1 : 2),
    title: t(
      '{hand}: shoving is worth {ev} points of the prize pool more than folding. Everybody folds {fold}% of the time; when called, {equity}% equity.',
      {
        hand: cell.label,
        ev: bb(cell.evPool),
        fold: cell.foldOutPct.toFixed(1),
        equity: cell.equityWhenCalledPct.toFixed(1),
      },
    ),
  }))
}

/** The money version of the calling chart. */
function icmCallDecisionCells(chart: IcmCallChart, t: TranslateFn): DecisionCell[] {
  const needed = chart.price.requiredEquityPct
  const scale = Math.max(...chart.cells.map((cell) => Math.abs(cell.equityPct - needed)), 0.01)
  return chart.cells.map((cell) => ({
    key: cell.key,
    label: cell.label,
    row: cell.row,
    col: cell.col,
    on: cell.call,
    marginal: cell.marginal,
    shade: shadeFor(Math.abs(cell.equityPct - needed), scale),
    value: `${cell.equityPct.toFixed(0)}%`,
    title: t(
      '{hand}: {equity}% against the shove. The money asks for {needed}%, the chips for {chips}%.',
      {
        hand: cell.label,
        equity: cell.equityPct.toFixed(1),
        needed: needed.toFixed(1),
        chips: chart.price.chipRequiredEquityPct.toFixed(1),
      },
    ),
  }))
}

/**
 * A bubble factor, or a mark for one that has run off the end.
 *
 * Above a satellite seat the arithmetic produces numbers in the thousands —
 * winning the pot is worth almost nothing, so the ratio divides by almost
 * nothing — and five digits in a small box say less than a sign that the
 * scale has stopped meaning anything. Past a hundred the answer is the same
 * whatever the digits are: there is no hand worth calling with.
 */
function bubbleFactorLabel(value: number): string {
  if (!Number.isFinite(value)) return '∞'
  return value >= 100 ? '> 99' : value.toFixed(2)
}

/** The calling chart as cells the grid can draw. */
function callDecisionCells(defence: CallChart, t: TranslateFn): DecisionCell[] {
  const needed = defence.price.requiredEquityPct
  const scale = Math.max(...defence.cells.map((cell) => Math.abs(cell.equityPct - needed)), 0.01)
  return defence.cells.map((cell) => ({
    key: cell.key,
    label: cell.label,
    row: cell.row,
    col: cell.col,
    on: cell.call,
    marginal: cell.marginal,
    shade: shadeFor(Math.abs(cell.equityPct - needed), scale),
    value: `${cell.equityPct.toFixed(0)}%`,
    title: t(
      '{hand}: {equity}% against the shove, needing {needed}%. Calling beats folding by {ev}bb.',
      {
        hand: cell.label,
        equity: cell.equityPct.toFixed(1),
        needed: needed.toFixed(1),
        ev: bb(cell.evBb),
      },
    ),
  }))
}

export function PushFoldPage() {
  const t = useT()
  const [view, setView] = useState<View>('chart')
  const [tab, setTab] = useState<Tab>('shove')
  const [mode, setMode] = useState<Mode>('chips')
  const [payoutText, setPayoutText] = useState(DEFAULT_PAYOUTS)
  const [players, setPlayers] = useState(2)
  const [heroStack, setHeroStack] = useState('10')
  const [ante, setAnte] = useState('0')
  const [anteMode, setAnteMode] = useState<AnteMode>('none')
  const [seats, setSeats] = useState<Record<Position, SeatState>>(initialSeats)
  const [selected, setSelected] = useState<string | null>(null)
  const [editing, setEditing] = useState<{
    position: Position
    kind: RangeKind
  } | null>(null)
  const [nashNote, setNashNote] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [heroSeat, setHeroSeat] = useState<Position>('SB')
  const [shoverSeat, setShoverSeat] = useState<Position>('SB')
  const [callerSeat, setCallerSeat] = useState<Position>('BB')

  const table = activeSeats(players)
  const canShoveFrom = shovingSeats(players)

  // Resizing the table can leave a seat selected that is no longer dealt in,
  // so the seats in play are resolved from the table rather than trusted.
  const hero = canShoveFrom.includes(heroSeat) ? heroSeat : canShoveFrom[canShoveFrom.length - 1]
  const caller = table.slice(1).includes(callerSeat) ? callerSeat : table[table.length - 1]
  const shoverCandidates = table.slice(0, table.indexOf(caller))
  const shover = shoverCandidates.includes(shoverSeat)
    ? shoverSeat
    : shoverCandidates[shoverCandidates.length - 1]

  const stack = parseStack(heroStack, 10)
  const anteBb = parseAnte(ante)

  const setSeat = (position: Position, update: Partial<SeatState>) => {
    setSeats((current) => ({
      ...current,
      [position]: { ...current[position], ...update },
    }))
  }

  // Worked out on every render rather than memoised. The whole chart is a few
  // hundred thousand lookups into a table that is already in memory — well
  // under a millisecond — and memoising it meant handing the React Compiler a
  // dependency it cannot prove is never mutated, which costs the optimisation
  // it would otherwise make across the whole page.
  const stacks = Object.fromEntries(
    POSITIONS.map((position) => [position, parseStack(seats[position].stack, stack)]),
  ) as Partial<Record<Position, number>>

  const spot = tryBuild(() =>
    buildSpot({
      players,
      heroPosition: hero,
      heroStack: stack,
      stacks,
      ante: anteBb,
      anteMode,
    }),
  )

  const chart: ShoveChart | null = spot
    ? shoveChart(
        spot,
        spot.opponents.map((seat) => flattenRange(seats[seat.label as Position].call)),
      )
    : null

  const callSpot = tryBuild(() =>
    buildCallSpot({
      players,
      heroPosition: caller,
      shoverPosition: shover,
      heroStack: parseStack(seats[caller].stack, stack),
      shoverStack: parseStack(seats[shover].stack, stack),
      ante: anteBb,
      anteMode,
    }),
  )

  const defence: CallChart | null = callSpot
    ? callChart(callSpot, flattenRange(seats[shover].shove))
    : null

  const icm = mode === 'icm'
  const payouts = parsePayouts(payoutText)
  const paidPlaces = Math.min(payouts.length, players)

  const icmChart: IcmShoveChart | null =
    icm && spot && payouts.length > 0
      ? tryBuild(() =>
          icmShoveChart(
            spot,
            spot.opponents.map((seat) => flattenRange(seats[seat.label as Position].call)),
            payouts,
          ),
        )
      : null

  const icmDefence: IcmCallChart | null =
    icm && callSpot && payouts.length > 0
      ? tryBuild(() => icmCallChart(callSpot, flattenRange(seats[shover].shove), payouts))
      : null

  // Two players and two prizes make prize money a straight line in chips, so
  // there is genuinely nothing for ICM to do. Saying so beats showing a
  // premium of zero and letting it look broken.
  const poolLabel = prizePool(payouts.slice(0, paidPlaces)).toLocaleString(undefined, {
    maximumFractionDigits: 2,
  })
  const flatLadder = icm && paidPlaces >= players && players === 2

  const shoveCells = icmChart
    ? icmShoveDecisionCells(icmChart, t)
    : chart
      ? shoveDecisionCells(chart, t)
      : []
  const callCells = icmDefence
    ? icmCallDecisionCells(icmDefence, t)
    : defence
      ? callDecisionCells(defence, t)
      : []

  const selectedShove = chart?.cells.find((cell) => cell.key === selected) ?? null
  const selectedCall = defence?.cells.find((cell) => cell.key === selected) ?? null
  const selectedIcmShove = icmChart?.cells.find((cell) => cell.key === selected) ?? null
  const selectedIcmCall = icmDefence?.cells.find((cell) => cell.key === selected) ?? null

  const solve = () => {
    if (!spot) return
    setError(null)
    try {
      const nash = icm ? icmNash(spot, payouts) : solveNash(spot)
      const opponent = spot.opponents[0].label as Position
      setSeat(opponent, { call: statesFromFlat(nash.callRange) })
      setNashNote(
        icm
          ? t(
              'Solved in money: {seat} shoves {shove}% and {caller} calls {call}%. Both sides have their own risk premium, which is why the shove can be wider than the chip answer while the call is much tighter — a caller who has more to lose is what pays for the extra shoves.',
              {
                seat: hero,
                caller: opponent,
                shove: nash.shovePct.toFixed(1),
                call: nash.callPct.toFixed(1),
              },
            )
          : t(
              'Solved: {seat} shoves {shove}% and {caller} calls {call}%. The calling range on the left is now the solved one. The chart below is the best answer to that range, so it reads a shade wider than {shove}% — the hands a solve plays only part of the time are exactly the ones sitting on break-even.',
              {
                seat: hero,
                caller: opponent,
                shove: nash.shovePct.toFixed(1),
                call: nash.callPct.toFixed(1),
              },
            ),
      )
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem))
    }
  }

  const presetPicker = (position: Position, kind: RangeKind) => (
    <select
      aria-label={t('Load a preset range')}
      value=""
      onChange={(event) => {
        if (!event.target.value) return
        setSeat(position, { [kind]: presetStates(event.target.value) })
        setNashNote(null)
      }}
      className={`${FIELD} w-full`}
    >
      <option value="">{t('Load a preset…')}</option>
      {EQUITY_PRESET_CATEGORIES.map((category) => (
        <optgroup key={category} label={category}>
          {EQUITY_PRESET_RANGES.filter((range) => range.category === category).map((range) => (
            <option key={range.id} value={range.id}>
              {range.label}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  )

  const shortestStack = spot
    ? Math.min(spot.heroStack, ...spot.opponents.map((opponent) => opponent.stack))
    : stack

  // Chip EV only ever asks about the seats in the hand. Prize equity asks
  // about all of them, so the seats that have no input of their own on this
  // tab need one before the money means anything.
  const unpricedSeats = (
    tab === 'shove'
      ? table.filter((seat) => seat !== hero && !spot?.opponents.some((o) => o.label === seat))
      : table.filter((seat) => seat !== caller && seat !== shover)
  ).filter(() => icm)

  return (
    <div className="min-h-screen px-4 py-6">
      <div className="mx-auto w-full max-w-5xl">
        <BackToMenu href="./home.html" className="mb-3" />
        <h1 className="text-3xl font-bold text-white">{t('Push or Fold')}</h1>
        <p className="mb-6 max-w-2xl text-sm text-slate-400">
          {t(
            'Short-stacked, the hand is one decision. This puts a number on it: every starting hand, against the ranges you think are behind you, in chips or in prize money.',
          )}
        </p>

        <LocalOnlyBanner published={FEATURE_REVIEW_PUBLISHED} variable={REVIEW_VARIABLE} />

        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900/60 p-1">
            {(['chart', 'drill'] as View[]).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setView(option)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  view === option
                    ? 'bg-slate-200 text-slate-900'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {option === 'chart' ? t('The chart') : t('Drill me')}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-500">
            {view === 'chart'
              ? t('Every hand, worked out, with the answer on screen.')
              : t('{total} spots, one at a time, with the answer withheld until you have given yours.', {
                  total: DRILL_SIZE,
                })}
          </p>
        </div>

        {view === 'chart' ? (
          <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900/60 p-1">
              {(['shove', 'call'] as Tab[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => {
                    setTab(option)
                    setSelected(null)
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    tab === option
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {option === 'shove' ? t('I am shoving') : t('I am facing a shove')}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900/60 p-1">
              {(['chips', 'icm'] as Mode[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => {
                    setMode(option)
                    setNashNote(null)
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    mode === option
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {option === 'chips' ? t('Chip EV') : t('Prize money')}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
            {/* A grid item is as wide as its widest child unless told otherwise,
                and the 13x13 is wider than a phone. Without this the chart
                stretches the column and takes the whole page sideways with it,
                instead of scrolling inside its own panel. */}
            <div className="flex min-w-0 flex-col gap-4">
              <Panel>
                <h2 className="mb-3 text-sm font-semibold text-white">{t('The table')}</h2>
                <div className="grid grid-cols-2 gap-3">
                  <Labelled label={t('Players')}>
                    <select
                      value={players}
                      onChange={(event) => {
                        setPlayers(Number(event.target.value))
                        setNashNote(null)
                      }}
                      className={FIELD}
                    >
                      {[2, 3, 4, 5, 6, 7, 8].map((count) => (
                        <option key={count} value={count}>
                          {count}
                        </option>
                      ))}
                    </select>
                  </Labelled>
                  <Labelled label={t('Stack (bb)')}>
                    <input
                      type="number"
                      min="0.5"
                      step="0.5"
                      value={heroStack}
                      onChange={(event) => {
                        setHeroStack(event.target.value)
                        setNashNote(null)
                      }}
                      className={FIELD}
                    />
                  </Labelled>
                  <Labelled label={t('Ante (bb)')}>
                    <input
                      type="number"
                      min="0"
                      step="0.25"
                      value={ante}
                      onChange={(event) => {
                        setAnte(event.target.value)
                        setNashNote(null)
                      }}
                      className={FIELD}
                    />
                  </Labelled>
                  <Labelled label={t('Ante posted by')}>
                    <select
                      value={anteMode}
                      onChange={(event) => {
                        setAnteMode(event.target.value as AnteMode)
                        setNashNote(null)
                      }}
                      className={FIELD}
                    >
                      <option value="none">{t('No ante')}</option>
                      <option value="bb">{t('Big blind')}</option>
                      <option value="each">{t('Every seat')}</option>
                    </select>
                  </Labelled>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                  {t('Every seat has your stack unless you give it one of its own.')}
                </p>
              </Panel>

              {icm && (
                <Panel>
                  <h2 className="mb-3 text-sm font-semibold text-white">{t('The money')}</h2>
                  <Labelled label={t('Payout structure')}>
                    <select
                      value=""
                      onChange={(event) => {
                        const structure = payoutStructure(event.target.value)
                        if (!structure) return
                        setPayoutText(structure.payouts.join('/'))
                        setNashNote(null)
                      }}
                      className={`${FIELD} w-full`}
                    >
                      <option value="">{t('Load a structure…')}</option>
                      {PAYOUT_STRUCTURES.map((structure) => (
                        <option key={structure.id} value={structure.id}>
                          {t(structure.label)}
                        </option>
                      ))}
                    </select>
                  </Labelled>
                  <div className="mt-3">
                    <Labelled label={t('What each place pays')}>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={payoutText}
                        onChange={(event) => {
                          setPayoutText(event.target.value)
                          setNashNote(null)
                        }}
                        className={`${FIELD} w-full`}
                      />
                    </Labelled>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                    {payouts.length === 0
                      ? t('Best place first, separated by slashes, spaces or commas.')
                      : payouts.length > players
                        ? t(
                            '{typed} places typed but only {players} seats dealt in, so the first {places} of them are in play: a pool of {pool}.',
                            {
                              typed: payouts.length,
                              players,
                              places: paidPlaces,
                              pool: poolLabel,
                            },
                          )
                        : t(
                            '{places} of {players} paid, a pool of {pool}. Any units will do — percentages, buy-ins or cash — so long as they are all the same.',
                            { places: paidPlaces, players, pool: poolLabel },
                          )}
                  </p>

                  {flatLadder && (
                    <p className="mt-3 rounded-lg border border-amber-900/60 bg-amber-950/30 px-3 py-2 text-[11px] leading-relaxed text-amber-200">
                      {t(
                        'Two players and two prizes make prize money a straight line in chips, so there is nothing here for ICM to bend and every premium below is zero. That is the right answer, not a broken one: heads-up for the title, chips are the money. Deal a third stack in to see a premium appear.',
                      )}
                    </p>
                  )}

                  {unpricedSeats.length > 0 && (
                    <>
                      <h3 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {t('The stacks not in the hand')}
                      </h3>
                      <div className="grid grid-cols-3 gap-2">
                        {unpricedSeats.map((seat) => (
                          <Labelled key={seat} label={seat}>
                            <input
                              type="number"
                              min="0.5"
                              step="0.5"
                              placeholder={heroStack}
                              value={seats[seat].stack}
                              onChange={(event) => setSeat(seat, { stack: event.target.value })}
                              className={`${FIELD} w-full`}
                            />
                          </Labelled>
                        ))}
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                        {t(
                          'They have folded, but what they hold still decides what every finish is worth, so the money changes with them.',
                        )}
                      </p>
                    </>
                  )}
                </Panel>
              )}

              {tab === 'shove' ? (
                <Panel>
                  <h2 className="mb-3 text-sm font-semibold text-white">{t('Hero')}</h2>
                  <Labelled label={t('Shoving from')}>
                    <select
                      value={hero}
                      onChange={(event) => {
                        setHeroSeat(event.target.value as Position)
                        setNashNote(null)
                      }}
                      className={FIELD}
                    >
                      {canShoveFrom.map((seat) => (
                        <option key={seat} value={seat}>
                          {seat}
                        </option>
                      ))}
                    </select>
                  </Labelled>

                  <h3 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {t('Who is behind, and what they call with')}
                  </h3>
                  <div className="flex flex-col gap-2">
                    {spot?.opponents.map((opponent) => {
                      const position = opponent.label as Position
                      return (
                        <div
                          key={position}
                          className="rounded-lg border border-slate-800 bg-slate-950/40 p-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-white">{position}</span>
                            <span className="text-[11px] text-slate-500">
                              {t('calls {pct}%', {
                                pct: widthPct(seats[position].call),
                              })}
                            </span>
                          </div>
                          <div className="mt-2 flex items-end gap-2">
                            <Labelled label={t('Stack')}>
                              <input
                                type="number"
                                min="0.5"
                                step="0.5"
                                placeholder={heroStack}
                                value={seats[position].stack}
                                onChange={(event) => setSeat(position, { stack: event.target.value })}
                                className={`${FIELD} w-20`}
                              />
                            </Labelled>
                            <button
                              type="button"
                              onClick={() => setEditing({ position, kind: 'call' })}
                              className="rounded-md border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
                            >
                              {t('Edit range')}
                            </button>
                          </div>
                          <div className="mt-2">{presetPicker(position, 'call')}</div>
                        </div>
                      )
                    })}
                  </div>

                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={solve}
                      disabled={!spot || spot.opponents.length !== 1}
                      className="w-full rounded-md border border-indigo-500 bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:border-slate-700 disabled:bg-slate-800 disabled:text-slate-500"
                    >
                      {t('Solve this spot')}
                    </button>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                      {spot && spot.opponents.length === 1
                        ? icm
                          ? t(
                              'Finds the pair of ranges neither player can improve on in prize money, with both sides paying their own risk premium.',
                            )
                          : t(
                              'Finds the pair of ranges neither player can improve on, and loads the solved calling range above.',
                            )
                        : t(
                            'One player behind only. With more than one there is no single solved answer without saying how the seats behind coordinate, and prize money does not settle that either.',
                          )}
                    </p>
                  </div>
                </Panel>
              ) : (
                <Panel>
                  <h2 className="mb-3 text-sm font-semibold text-white">{t('The shove')}</h2>
                  <div className="grid grid-cols-2 gap-3">
                    <Labelled label={t('You are in')}>
                      <select
                        value={caller}
                        onChange={(event) => setCallerSeat(event.target.value as Position)}
                        className={FIELD}
                      >
                        {table.slice(1).map((seat) => (
                          <option key={seat} value={seat}>
                            {seat}
                          </option>
                        ))}
                      </select>
                    </Labelled>
                    <Labelled label={t('Shove from')}>
                      <select
                        value={shover}
                        onChange={(event) => setShoverSeat(event.target.value as Position)}
                        className={FIELD}
                      >
                        {shoverCandidates.map((seat) => (
                          <option key={seat} value={seat}>
                            {seat}
                          </option>
                        ))}
                      </select>
                    </Labelled>
                    <Labelled label={t('Your stack (bb)')}>
                      <input
                        type="number"
                        min="0.5"
                        step="0.5"
                        placeholder={heroStack}
                        value={seats[caller].stack}
                        onChange={(event) => setSeat(caller, { stack: event.target.value })}
                        className={FIELD}
                      />
                    </Labelled>
                    <Labelled label={t('Their stack (bb)')}>
                      <input
                        type="number"
                        min="0.5"
                        step="0.5"
                        placeholder={heroStack}
                        value={seats[shover].stack}
                        onChange={(event) => setSeat(shover, { stack: event.target.value })}
                        className={FIELD}
                      />
                    </Labelled>
                  </div>

                  <h3 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {t('What {seat} is shoving', { seat: shover })}
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditing({ position: shover, kind: 'shove' })}
                      className="rounded-md border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
                    >
                      {t('Edit range')}
                    </button>
                    <span className="text-[11px] text-slate-500">
                      {t('{pct}% of hands', {
                        pct: widthPct(seats[shover].shove),
                      })}
                    </span>
                  </div>
                  <div className="mt-2">{presetPicker(shover, 'shove')}</div>
                </Panel>
              )}
            </div>

            <div className="flex min-w-0 flex-col gap-4">
              {error && (
                <p className="rounded-lg border border-red-900/60 bg-red-950/30 px-4 py-3 text-xs text-red-300">
                  {error}
                </p>
              )}
              {nashNote && tab === 'shove' && (
                <p className="rounded-lg border border-indigo-900/60 bg-indigo-950/30 px-4 py-3 text-xs leading-relaxed text-indigo-200">
                  {nashNote}
                </p>
              )}

              {tab === 'shove' && chart && spot && (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <Stat
                      label={t('Shove')}
                      value={`${(icmChart ?? chart).shovePct.toFixed(1)}%`}
                      hint={
                        icmChart
                          ? t('chips would shove {pct}%', {
                              pct: chart.shovePct.toFixed(1),
                            })
                          : t('{combos} combos', { combos: chart.shoveCombos })
                      }
                    />
                    {icmChart ? (
                      <Stat
                        label={t('Folding is worth')}
                        value={icmChart.foldValue.toFixed(2)}
                        hint={t('of the prize pool, as it stands')}
                      />
                    ) : (
                      <Stat
                        label={t('In the middle')}
                        value={`${chart.foldOutGain.toFixed(2)}bb`}
                        hint={t('what getting through wins')}
                      />
                    )}
                    <Stat
                      label={t('Risking')}
                      value={`${shortestStack.toFixed(1)}bb`}
                      hint={t('shortest stack in the hand')}
                    />
                    <Stat
                      label={t('Thinnest shove')}
                      value={(icmChart ?? chart).worstShove?.label ?? '—'}
                      hint={
                        (icmChart ?? chart).bestFold
                          ? t('best fold {hand}', {
                              hand: (icmChart ?? chart).bestFold!.label,
                            })
                          : t('every hand shoves')
                      }
                    />
                  </div>

                  <Panel>
                    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="text-sm font-semibold text-white">
                        {t('{seat} shoving {stack}bb', {
                          seat: hero,
                          stack: spot.heroStack,
                        })}
                      </h2>
                      <DecisionLegend onLabel={t('shove')} offLabel={t('fold')} />
                    </div>
                    <DecisionGrid cells={shoveCells} selected={selected} onSelect={setSelected} />
                    <p className="mt-2 text-[10px] text-slate-500">
                      {icmChart
                        ? t(
                            'Each cell shows what shoving gains over folding, in points of the prize pool.',
                          )
                        : t('Each cell shows the EV of shoving, in big blinds, against folding.')}
                    </p>
                  </Panel>

                  {icmChart && selectedIcmShove && (
                    <Panel>
                      <h2 className="mb-3 text-sm font-semibold text-white">
                        {t('{hand} in detail', { hand: selectedIcmShove.label })}
                      </h2>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <Stat
                          label={t('Shove EV')}
                          value={bb(selectedIcmShove.evPool)}
                          hint={t('points of the pool')}
                        />
                        <Stat
                          label={t('Everybody folds')}
                          value={`${selectedIcmShove.foldOutPct.toFixed(1)}%`}
                        />
                        <Stat
                          label={t('Called')}
                          value={`${selectedIcmShove.calledPct.toFixed(1)}%`}
                        />
                        <Stat
                          label={t('Equity when called')}
                          value={`${selectedIcmShove.equityWhenCalledPct.toFixed(1)}%`}
                        />
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-slate-400">
                        {selectedIcmShove.marginal
                          ? t(
                              'Too close to call: {ev} points is inside what the equity table itself can resolve, so as far as these numbers can tell this hand is break-even.',
                              { ev: bb(selectedIcmShove.evPool) },
                            )
                          : selectedIcmShove.shove
                            ? t(
                                'Shove. Folding is worth {fold} of the pool and shoving is worth {total}, so it gains {ev}.',
                                {
                                  fold: icmChart.foldValue.toFixed(2),
                                  total: (icmChart.foldValue + selectedIcmShove.evPool).toFixed(2),
                                  ev: bb(selectedIcmShove.evPool),
                                },
                              )
                            : t(
                                'Fold. Shoving gives up {ev} points of the pool, whatever it does to your stack.',
                                { ev: bb(Math.abs(selectedIcmShove.evPool)) },
                              )}
                      </p>
                      {selectedShove && (
                        <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                          {selectedShove.shove === selectedIcmShove.shove
                            ? t('Chips agree: {ev}bb.', {
                                ev: bb(selectedShove.evBb),
                              })
                            : selectedShove.shove
                              ? t(
                                  'Chips disagree — they shove it, for {ev}bb. This is a hand the prize ladder takes away from you.',
                                  { ev: bb(selectedShove.evBb) },
                                )
                              : t(
                                  'Chips disagree — they fold it, at {ev}bb. The pay jumps make it a shove anyway.',
                                  { ev: bb(selectedShove.evBb) },
                                )}
                        </p>
                      )}
                    </Panel>
                  )}

                  {!icmChart && selectedShove && (
                    <Panel>
                      <h2 className="mb-3 text-sm font-semibold text-white">
                        {t('{hand} in detail', { hand: selectedShove.label })}
                      </h2>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <Stat label={t('Shove EV')} value={`${bb(selectedShove.evBb)}bb`} />
                        <Stat
                          label={t('Everybody folds')}
                          value={`${selectedShove.foldOutPct.toFixed(1)}%`}
                        />
                        <Stat label={t('Called')} value={`${selectedShove.calledPct.toFixed(1)}%`} />
                        <Stat
                          label={t('Equity when called')}
                          value={`${selectedShove.equityWhenCalledPct.toFixed(1)}%`}
                        />
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-slate-400">
                        {selectedShove.marginal
                          ? t(
                              'Too close to call: {ev}bb is inside what the equity table itself can resolve, so as far as these numbers can tell this hand is break-even.',
                              { ev: bb(selectedShove.evBb) },
                            )
                          : selectedShove.shove
                            ? t(
                                'Shove. It beats folding by {ev}bb, and it gets through uncalled {fold}% of the time.',
                                {
                                  ev: bb(selectedShove.evBb),
                                  fold: selectedShove.foldOutPct.toFixed(0),
                                },
                              )
                            : t('Fold. Shoving costs {ev}bb against passing.', {
                                ev: bb(Math.abs(selectedShove.evBb)),
                              })}
                      </p>
                    </Panel>
                  )}
                </>
              )}

              {tab === 'call' && defence && callSpot && (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <Stat
                      label={t('Call')}
                      value={`${(icmDefence ?? defence).callPct.toFixed(1)}%`}
                      hint={
                        icmDefence
                          ? t('chips would call {pct}%', {
                              pct: icmDefence.chipCallPct.toFixed(1),
                            })
                          : t('{combos} combos', { combos: defence.callCombos })
                      }
                    />
                    <Stat
                      label={t('Equity needed')}
                      value={`${(icmDefence?.price ?? defence.price).requiredEquityPct.toFixed(1)}%`}
                      hint={
                        icmDefence
                          ? icmDefence.price.riskPremiumPct >= 0
                            ? t('{premium} points more than the chips ask', {
                                premium: icmDefence.price.riskPremiumPct.toFixed(1),
                              })
                            : t('{premium} points less than the chips ask', {
                                premium: Math.abs(icmDefence.price.riskPremiumPct).toFixed(1),
                              })
                          : undefined
                      }
                    />
                    {icmDefence ? (
                      <Stat
                        label={t('Bubble factor')}
                        value={bubbleFactorLabel(icmDefence.price.bubbleFactor)}
                        hint={t('equity risked per equity won')}
                      />
                    ) : (
                      <Stat
                        label={t('To call')}
                        value={`${defence.price.toCall.toFixed(2)}bb`}
                        hint={t('into {pot}bb', {
                          pot: defence.price.pot.toFixed(2),
                        })}
                      />
                    )}
                    <Stat
                      label={icmDefence ? t('To call') : t('Already in')}
                      value={
                        icmDefence
                          ? `${defence.price.toCall.toFixed(2)}bb`
                          : `${callSpot.heroPosted.toFixed(2)}bb`
                      }
                      hint={
                        icmDefence
                          ? t('into {pot}bb', {
                              pot: defence.price.pot.toFixed(2),
                            })
                          : t('blind and ante')
                      }
                    />
                  </div>

                  <Panel>
                    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="text-sm font-semibold text-white">
                        {t('{caller} against {shover} shoving {shove}bb', {
                          caller,
                          shover,
                          shove: callSpot.shove,
                        })}
                      </h2>
                      <DecisionLegend onLabel={t('call')} offLabel={t('fold')} />
                    </div>
                    <DecisionGrid cells={callCells} selected={selected} onSelect={setSelected} />
                    <p className="mt-2 text-[10px] text-slate-500">
                      {icmDefence
                        ? t(
                            'Each cell shows equity against the shoving range. The money asks for {needed}% where the chips ask for {chips}%.',
                            {
                              needed: icmDefence.price.requiredEquityPct.toFixed(1),
                              chips: icmDefence.price.chipRequiredEquityPct.toFixed(1),
                            },
                          )
                        : t('Each cell shows equity against the shoving range.')}
                    </p>
                  </Panel>

                  {icmDefence && selectedIcmCall && (
                    <Panel>
                      <h2 className="mb-3 text-sm font-semibold text-white">
                        {t('{hand} in detail', { hand: selectedIcmCall.label })}
                      </h2>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <Stat
                          label={t('Equity')}
                          value={`${selectedIcmCall.equityPct.toFixed(1)}%`}
                        />
                        <Stat
                          label={t('Needed')}
                          value={`${icmDefence.price.requiredEquityPct.toFixed(1)}%`}
                          hint={t('chips: {pct}%', {
                            pct: icmDefence.price.chipRequiredEquityPct.toFixed(1),
                          })}
                        />
                        <Stat
                          label={t('Call EV')}
                          value={bb(selectedIcmCall.evPool)}
                          hint={t('points of the pool')}
                        />
                        <Stat
                          label={t('Margin')}
                          value={`${bb(
                            selectedIcmCall.equityPct - icmDefence.price.requiredEquityPct,
                            1,
                          )}%`}
                        />
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-slate-400">
                        {selectedIcmCall.marginal
                          ? t(
                              'Too close to call: {equity}% against a price of {needed}% is inside what the equity table itself can resolve, so this hand is break-even as far as these numbers can tell.',
                              {
                                equity: selectedIcmCall.equityPct.toFixed(1),
                                needed: icmDefence.price.requiredEquityPct.toFixed(1),
                              },
                            )
                          : selectedIcmCall.call
                            ? t('Call. It clears the price the ladder sets, not just the pot odds.')
                            : selectedIcmCall.equityPct >= icmDefence.price.chipRequiredEquityPct
                              ? t(
                                  'Fold. The pot odds are there — {equity}% against {chips}% — but the money wants {needed}%, and busting costs more than the pot pays.',
                                  {
                                    equity: selectedIcmCall.equityPct.toFixed(1),
                                    chips: icmDefence.price.chipRequiredEquityPct.toFixed(1),
                                    needed: icmDefence.price.requiredEquityPct.toFixed(1),
                                  },
                                )
                              : t('Fold. It is short of the price in chips, let alone in money.')}
                      </p>
                    </Panel>
                  )}

                  {!icmDefence && selectedCall && (
                    <Panel>
                      <h2 className="mb-3 text-sm font-semibold text-white">
                        {t('{hand} in detail', { hand: selectedCall.label })}
                      </h2>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <Stat label={t('Equity')} value={`${selectedCall.equityPct.toFixed(1)}%`} />
                        <Stat
                          label={t('Needed')}
                          value={`${defence.price.requiredEquityPct.toFixed(1)}%`}
                        />
                        <Stat label={t('Call EV')} value={`${bb(selectedCall.evBb)}bb`} />
                        <Stat
                          label={t('Margin')}
                          value={`${bb(selectedCall.equityPct - defence.price.requiredEquityPct, 1)}%`}
                        />
                      </div>
                    </Panel>
                  )}
                </>
              )}

              <Panel>
                <h2 className="mb-2 text-sm font-semibold text-white">{t('What this assumes')}</h2>
                <ul className="flex flex-col gap-2 text-xs leading-relaxed text-slate-400">
                  {icm ? (
                    <>
                      <li>
                        {t(
                          'The table is the tournament. ICM values every stack still in play, so the seats dealt in are treated as the whole field left. At a final table that is exactly true; three tables out it is not, and the premium will read high.',
                        )}
                      </li>
                      <li>
                        {t(
                          'Folding gives the blinds to the big blind. The hand carries on without you and anybody left might win it, so this is the one honest shortcut in here. Heads-up it is exact; multiway it is the baseline everything else is measured against.',
                        )}
                      </li>
                      <li>
                        {t(
                          'Malmuth–Harville, the model every tournament tool uses: your chance of winning is your share of the chips, and each place after that is the same question asked again. It knows nothing about position, skill or the blinds going up.',
                        )}
                      </li>
                      <li>
                        {t(
                          'The ranges behind you are whatever you say they are, and a range worked out from chips is too wide for a bubble — the seat behind has a premium too. Solve the spot instead of charting it and both sides get one.',
                        )}
                      </li>
                    </>
                  ) : (
                    <li>
                      {t(
                        'Chips, not prize money. Near a bubble or a pay jump this shoves wider than you should — switch to prize money to see by how much.',
                      )}
                    </li>
                  )}
                  <li>
                    {t(
                      'The hand ends heads-up. With more than one player behind, whoever calls first gets the pot to themselves — overcalls are not costed, so a loose table reads a little better here than it plays.',
                    )}
                  </li>
                  <li>
                    {t(
                      'Blockers count. Every frequency on this page is worked out with your own two cards already out of the deck.',
                    )}
                  </li>
                  <li>
                    {t(
                      'Equities come from a table of all 169 hands against each other, built from {boards} boards and accurate to ±{margin}%. Hands inside that margin are ringed rather than decided.',
                      {
                        boards: TABLE_BOARDS.toLocaleString(),
                        margin: TABLE_MARGIN_PCT.toFixed(2),
                      },
                    )}
                  </li>
                </ul>
              </Panel>
            </div>
          </div>
          </>
        ) : (
          <PushFoldDrill />
        )}

        <RangeDialog
          seat={
            editing
              ? {
                  position: editing.position,
                  action: editing.kind === 'call' ? t('calls a shove with') : t('shoves'),
                }
              : null
          }
          range={editing ? seats[editing.position][editing.kind] : {}}
          presetPicker={editing ? presetPicker(editing.position, editing.kind) : null}
          onSetWeight={(row, col, weight) => {
            if (!editing) return
            setSeat(editing.position, {
              [editing.kind]: setCellWeight(
                seats[editing.position][editing.kind],
                row,
                col,
                weight,
              ),
            })
            setNashNote(null)
          }}
          onClear={() => {
            if (!editing) return
            setSeat(editing.position, { [editing.kind]: {} })
            setNashNote(null)
          }}
          onClose={() => setEditing(null)}
        />

        <Footer />
      </div>
    </div>
  )
}
