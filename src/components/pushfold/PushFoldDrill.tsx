import { useRef, useState } from 'react'
import { useT, type TranslateFn } from '../../lib/i18n'
import { lossFromShove, sessionFrom } from '../../lib/drillEv'
import { reportRound } from '../../lib/evWallet'
import type { EvAward } from '../../lib/ev'
import { DrillPayout } from '../drills/DrillPayout'
import { PlayingCard } from '../PlayingCard'
import { DrillTable } from './DrillTable'
import { activeSeats, type AnteMode } from '../../lib/pushFold'
import { callingPresetFor, presetLabelFor } from '../../lib/pushFoldRanges'
import {
  DRILL_SIZE,
  answeredCount,
  cardsOf,
  clearStoredRun,
  currentHand,
  gradeRun,
  isFinished,
  readStoredRun,
  recordAnswer,
  startRun,
  storeRun,
  summarise,
  tableSpotOrNull,
  verdictFor,
  type DrillAnswer,
  type DrillHand,
  type DrillResult,
  type DrillRun,
  type DrillSpot,
} from '../../lib/pushFoldDrill'

/** What the depth bands the summary comes back with are called on screen. */
const STACK_BAND_LABELS: Record<string, string> = {
  upTo6: 'Up to 6bb',
  '7to10': '7 to 10bb',
  '11to15': '11 to 15bb',
  over15: 'Over 15bb',
}

function Stat({ label, value, tone = 'text-white' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-md border border-slate-800 bg-slate-950/60 px-3 py-2">
      <p className="text-[10px] uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`text-lg font-bold tabular-nums ${tone}`}>{value}</p>
    </div>
  )
}

/** The ante, said the way it would be said at the table. */
function anteLine(ante: number, mode: AnteMode, t: TranslateFn): string {
  if (ante <= 0 || mode === 'none') return t('None')
  if (mode === 'bb') return t('{ante}bb, big blind', { ante })
  return t('{ante}bb, all seats', { ante })
}

/** The spot in one line, for the summary and the list of misses. */
function spotLine(spot: DrillSpot, t: TranslateFn): string {
  const ante = spot.ante > 0 && spot.anteMode !== 'none' ? t(', ante') : ''
  return t('{seat}, {stack}bb, {players}-handed{ante}', {
    seat: spot.heroPosition,
    stack: spot.heroStack,
    players: spot.players,
    ante,
  })
}

/** Who is left to act, and what this assumes they call with. */
function callersBehind(spot: DrillSpot): { seat: string; range: string }[] {
  const seats = activeSeats(spot.players)
  return seats.slice(seats.indexOf(spot.heroPosition) + 1).map((seat) => ({
    seat,
    range: presetLabelFor(callingPresetFor(seat)),
  }))
}

/** Signed big blinds, with a real minus sign rather than a hyphen. */
function bb(value: number): string {
  return `${value < 0 ? '−' : ''}${Math.abs(value).toFixed(2)}`
}

function Verdict({ result }: { result: DrillResult }) {
  const t = useT()
  const verdict = verdictFor(result.hand)
  const right = result.correct

  return (
    <div
      className={`mt-4 rounded-md border px-3 py-3 ${
        right ? 'border-emerald-800 bg-emerald-950/40' : 'border-rose-900 bg-rose-950/30'
      }`}
    >
      <p className={`text-sm font-bold ${right ? 'text-emerald-300' : 'text-rose-300'}`}>
        {right ? t('Right') : t('Wrong')}
      </p>
      <p className="mt-1 text-sm text-slate-200">
        {result.chart === 'push'
          ? t('The chart shoves {hand} here, for {ev}bb.', {
              hand: result.hand.hand,
              ev: bb(result.evBb),
            })
          : t('The chart folds {hand} here: shoving it is worth {ev}bb.', {
              hand: result.hand.hand,
              ev: bb(result.evBb),
            })}
      </p>
      {verdict && (
        <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
          {t(
            'Everybody folds {foldOut}% of the time. When you are called you have {equity}% against the caller.',
            {
              foldOut: verdict.foldOutPct.toFixed(0),
              equity: verdict.equityWhenCalledPct.toFixed(1),
            },
          )}
        </p>
      )}
    </div>
  )
}

/** The score, and where the mistakes are. */
function Summary({
  run,
  earned,
  onRestart,
}: {
  run: DrillRun
  earned: EvAward | null
  onRestart: () => void
}) {
  const t = useT()
  const summary = summarise(run)

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
        <h2 className="mb-3 text-sm font-semibold text-white">{t('How it went')}</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label={t('Right')} value={`${summary.correct}`} tone="text-emerald-300" />
          <Stat label={t('Wrong')} value={`${summary.wrong}`} tone="text-rose-300" />
          <Stat label={t('Answered')} value={`${summary.answered} / ${summary.total}`} />
          <Stat label={t('Score')} value={`${summary.pct.toFixed(0)}%`} />
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
          {t(
            '{edge} of the {answered} spots came from the handful of hands nearest the line in their own spot, which is where the money is and where the mistakes are.',
            { edge: summary.edgeAsked, answered: summary.answered },
          )}
        </p>
        <DrillPayout outcome={earned} className="mt-3" />
        <button
          type="button"
          onClick={onRestart}
          className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
        >
          {t('Another {count} hands', { count: summary.total })}
        </button>
      </section>

      <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
        <h2 className="mb-3 text-sm font-semibold text-white">{t('By stack depth')}</h2>
        <div className="flex flex-col gap-1.5">
          {summary.byStack.map((row) => (
            <div key={row.key} className="flex items-baseline justify-between gap-3 text-xs">
              <span className="text-slate-300">{t(STACK_BAND_LABELS[row.key] ?? row.key)}</span>
              <span className="tabular-nums text-slate-400">
                {t('{correct} of {asked}', { correct: row.correct, asked: row.asked })}
              </span>
            </div>
          ))}
        </div>

        <h2 className="mb-3 mt-4 text-sm font-semibold text-white">{t('By seat')}</h2>
        <div className="flex flex-col gap-1.5">
          {summary.byPosition.map((row) => (
            <div key={row.key} className="flex items-baseline justify-between gap-3 text-xs">
              <span className="text-slate-300">{row.key}</span>
              <span className="tabular-nums text-slate-400">
                {t('{correct} of {asked}', { correct: row.correct, asked: row.asked })}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
        <h2 className="mb-1 text-sm font-semibold text-white">{t('What you got wrong')}</h2>
        {summary.misses.length === 0 ? (
          <p className="text-sm text-slate-400">{t('Nothing. Every one of them was right.')}</p>
        ) : (
          <>
            <p className="mb-3 text-[11px] leading-relaxed text-slate-500">
              {t('In the order you were asked, with what shoving was worth in each one.')}
            </p>
            <div className="flex flex-col gap-1.5">
              {summary.misses.map((miss, index) => (
                <div
                  key={`${miss.hand.hand}-${index}`}
                  className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-slate-800/60 pb-1.5 text-xs last:border-0"
                >
                  <span className="font-semibold text-slate-200">{miss.hand.hand}</span>
                  <span className="text-slate-500">{spotLine(miss.hand.spot, t)}</span>
                  <span className="tabular-nums text-slate-400">
                    {miss.chart === 'push'
                      ? t('push, {ev}bb', { ev: bb(miss.evBb) })
                      : t('fold, {ev}bb', { ev: bb(miss.evBb) })}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  )
}

/**
 * A round of spots, one at a time.
 *
 * Everything that decides anything is in `pushFoldDrill.ts`: the draw, the
 * marking and the run itself. This holds which question is on screen and
 * whether the answer has been given yet, which is all the state a drill
 * needs that is not the drill.
 *
 * The run is written to the browser after every answer, so closing the page
 * six hands in does not throw six hands away. What is not kept is the
 * verdict on screen — come back and you are asked the next question, not
 * shown the last answer again.
 */
export function PushFoldDrill() {
  const t = useT()
  const [run, setRun] = useState<DrillRun>(() => readStoredRun() ?? startRun())
  // Null while a question is open; the answer given once it has been.
  const [said, setSaid] = useState<DrillAnswer | null>(null)
  const [earned, setEarned] = useState<EvAward | null>(null)

  /**
   * This sitting, for The Circuit.
   *
   * A run survives a closed tab, so the thing worth paying for is not the
   * run — it is the spots answered since the page was opened. Paying for the
   * whole run would mean a resumed one claiming a hundred decisions and five
   * minutes, which the server would rightly refuse as impossibly quick. So
   * the sitting starts where the stored run left off.
   */
  const sitting = useRef<{ from: number; startedAt: number } | null>(null)
  sitting.current ??= { from: answeredCount(run), startedAt: Date.now() }

  const asked = answeredCount(run)
  const hand: DrillHand | null = said === null ? currentHand(run) : (run.hands[asked - 1] ?? null)
  const result: DrillResult | null =
    said !== null && hand
      ? (() => {
          const verdict = verdictFor(hand)
          if (!verdict) return null
          const chart: DrillAnswer = verdict.shove ? 'push' : 'fold'
          return { hand, said, chart, evBb: verdict.evBb, correct: said === chart }
        })()
      : null

  const answer = (choice: DrillAnswer) => {
    if (said !== null || !hand) return
    const next = recordAnswer(run, choice)
    setRun(next)
    setSaid(choice)
    storeRun(next)

    if (isFinished(next)) {
      const since = sitting.current?.from ?? 0
      // Every answer priced at what the chart says passing on it was worth.
      // No constant and no conversion: `evBb` is already big blinds.
      const losses = gradeRun(next)
        .slice(since)
        .map((graded) => {
          const verdict = verdictFor(graded.hand)
          if (verdict === null) return 0
          return lossFromShove({
            evBb: verdict.evBb,
            evMarginBb: verdict.marginBb,
            shoved: graded.said === 'push',
          })
        })
      const session = sessionFrom(losses)
      void reportRound({
        source: 'pushfold',
        items: session.hands,
        edge: session.edge,
        playedMs: Date.now() - (sitting.current?.startedAt ?? Date.now()),
      }).then(setEarned)
    }
  }

  const onwards = () => setSaid(null)

  const restart = () => {
    clearStoredRun()
    const fresh = startRun()
    setRun(fresh)
    setSaid(null)
    setEarned(null)
    sitting.current = { from: 0, startedAt: Date.now() }
    storeRun(fresh)
  }

  if (said === null && isFinished(run)) {
    return <Summary run={run} earned={earned} onRestart={restart} />
  }

  if (!hand) {
    return (
      <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
        <p className="text-sm text-slate-400">{t('Nothing to drill.')}</p>
        <button
          type="button"
          onClick={restart}
          className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
        >
          {t('Start again')}
        </button>
      </section>
    )
  }

  const number = said === null ? asked + 1 : asked
  const score = summarise(run)
  const callers = callersBehind(hand.spot)
  const cards = cardsOf(hand)
  const table = tableSpotOrNull(hand.spot)

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">
            {t('Hand {n} of {total}', { n: number, total: run.hands.length })}
          </h2>
          <p className="text-xs text-slate-500">
            {t('{right} right · {wrong} wrong', { right: score.correct, wrong: score.wrong })}
          </p>
        </div>

        <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-500 transition-[width]"
            style={{ width: `${(asked / Math.max(1, run.hands.length)) * 100}%` }}
          />
        </div>

        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="shrink-0">
            <span className="mb-1 block text-[10px] uppercase tracking-wider text-slate-500">
              {t('Your hand')}
            </span>
            <div className="flex items-end gap-2">
              <div className="flex gap-1">
                {cards?.map((card, slot) => (
                  <PlayingCard key={slot} card={card} size="lg" variant="board" />
                ))}
              </div>
              <span className="text-xl font-bold tracking-wide text-slate-300">{hand.hand}</span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {t('Everyone before you has folded. It is on you.')}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {t('Ante')}: {anteLine(hand.spot.ante, hand.spot.anteMode, t)}
            </p>
          </div>

          {table && (
            <div className="min-w-0 flex-1">
              <DrillTable spot={table} />
            </div>
          )}
        </div>

        <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
          {t('Everybody has your stack. Behind you:')}{' '}
          {callers.map((caller) => `${caller.seat} ${caller.range}`).join(' · ')}
        </p>

        {said === null ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => answer('push')}
              className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-600"
            >
              {t('Push')}
            </button>
            <button
              type="button"
              onClick={() => answer('fold')}
              className="rounded-lg bg-rose-800 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-700"
            >
              {t('Fold')}
            </button>
          </div>
        ) : (
          <>
            {result && <Verdict result={result} />}
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={onwards}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
              >
                {isFinished(run) ? t('See how it went') : t('Next hand')}
              </button>
            </div>
          </>
        )}
      </section>

      <p className="text-[11px] leading-relaxed text-slate-500">
        {t(
          'Every answer comes from the same engine the chart runs, against the same ranges, so a hand marked wrong here is a hand the chart folds. A round is {total} hands drawn from every stack depth and table size the tool covers, leaning on the hands nearest the line — and it is kept as you go, so you can come back to it.',
          { total: DRILL_SIZE },
        )}
      </p>
    </div>
  )
}
