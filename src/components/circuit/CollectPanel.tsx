/**
 * The till, and the button that empties it.
 *
 * The figure ticks upwards on screen, worked out from the rate and the time
 * since the last collection with the same arithmetic the database uses. That
 * is a convenience and nothing more: the amount actually paid is whatever
 * `circuit_collect` decides from its own clock, so winding the computer's
 * clock forward buys exactly nothing. A player who reads the ticker and then
 * collects gets what the ticker said because both sums are the same, not
 * because anybody asked the browser.
 *
 * When the cap is reached the panel says so rather than letting the number
 * sit there looking broken. That is the moment the game wants somebody back,
 * so it is the moment worth naming.
 */

import { useEffect, useState } from 'react'
import { useT } from '../../lib/i18n'
import { accrued, type CircuitState } from '../../lib/circuit'
import { formatEv } from '../../lib/ev'
import { BUTTON } from '../leaderboard/challengeStyles'
import { Bar } from './circuitMeters'

/** How long it has been, in milliseconds, since the till was last emptied. */
function sinceCollected(state: CircuitState, now: number): number {
  const at = Date.parse(state.lastCollectedAt)
  if (!Number.isFinite(at)) return 0
  return Math.max(0, now - at)
}

export function CollectPanel({
  state,
  busy,
  onCollect,
}: {
  state: CircuitState
  busy: boolean
  onCollect: () => void
}) {
  const t = useT()
  const [now, setNow] = useState(() => Date.now())

  // A second is as often as a figure in dollars can visibly change at these
  // rates, and it stops when there is nothing coming in.
  useEffect(() => {
    if (state.rate <= 0) return
    const timer = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)
    return () => {
      window.clearInterval(timer)
    }
  }, [state.rate])

  const elapsedMs = sinceCollected(state, now)
  const capMs = state.capHours * 3_600_000
  const pending = accrued(state.rate, elapsedMs, state.capHours)
  const full = capMs > 0 && elapsedMs >= capMs

  if (state.rate <= 0) {
    return (
      <div>
        <p className="text-sm leading-relaxed text-slate-400">
          {t(
            'You own nothing yet, so nothing is coming in. Buy something below and it will pay by the hour whether you are here or not.',
          )}
        </p>
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            {t('In the till')}
          </p>
          <p className="text-3xl font-bold tabular-nums text-emerald-300">
            {formatEv(pending)} <span className="text-base text-emerald-300/60">{t('EV')}</span>
          </p>
        </div>
        <button type="button" className={BUTTON} disabled={busy} onClick={onCollect}>
          {busy ? t('Collecting…') : t('Collect')}
        </button>
      </div>

      <div className="mt-3">
        <Bar fill={capMs > 0 ? elapsedMs / capMs : 0} className={full ? 'bg-amber-500' : 'bg-emerald-500'} />
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
          {full
            ? t(
                'Full. Your businesses hold {hours} hours of takings and no more, so nothing is being added until you collect.',
                { hours: String(Math.round(state.capHours)) },
              )
            : t('{rate} EV an hour, for up to {hours} hours away.', {
                rate: formatEv(state.rate),
                hours: String(Math.round(state.capHours)),
              })}
        </p>
      </div>
    </div>
  )
}
