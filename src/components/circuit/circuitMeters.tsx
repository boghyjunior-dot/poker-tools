/**
 * The small readouts The Circuit draws more than once.
 *
 * A figure with a word under it, a bar, and the rank ladder. Grouped the way
 * `challengeUi.tsx` groups its pieces: none of them knows what the game is,
 * they just draw a number in the one house style so that eight panels do not
 * each invent their own.
 */

import { useT } from '../../lib/i18n'
import { FORM_CEILING, RANK_NAMES, RANK_REQUIREMENTS } from '../../lib/circuit'
import { formatEv } from '../../lib/ev'
import { formatMoney } from '../../lib/formatNumber'

/** One figure, labelled. */
export function Stat({
  label,
  value,
  hint,
  tone = 'plain',
}: {
  label: string
  value: string
  hint?: string
  tone?: 'plain' | 'money' | 'quiet'
}) {
  const t = useT()
  const colour =
    tone === 'money' ? 'text-emerald-300' : tone === 'quiet' ? 'text-slate-400' : 'text-white'
  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{t(label)}</p>
      <p className={`text-lg font-semibold tabular-nums ${colour}`}>{value}</p>
      {hint !== undefined && <p className="text-[11px] leading-relaxed text-slate-600">{hint}</p>}
    </div>
  )
}

/** A bar, filled to a share of itself. */
export function Bar({
  fill,
  className = 'bg-indigo-500',
}: {
  /** 0 to 1. Anything outside is held at the edge rather than drawn over it. */
  fill: number
  className?: string
}) {
  const held = Math.max(0, Math.min(1, Number.isFinite(fill) ? fill : 0))
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
      <div
        className={`h-full rounded-full transition-[width] duration-500 ${className}`}
        style={{ width: `${held * 100}%` }}
      />
    </div>
  )
}

/**
 * Form: what recent drilling is doing to the income.
 *
 * The number people need is the multiplier, because that is what their money
 * is multiplied by — but the thing they can change is the win rate, so both
 * are here, and the bar is the multiplier against its ceiling.
 */
export function FormMeter({
  form,
  rollingEdge,
}: {
  form: number
  rollingEdge: number
}) {
  const t = useT()
  const cold = form < 0.6
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
          {t('Form')}
        </p>
        <p
          className={`text-sm font-semibold tabular-nums ${cold ? 'text-amber-300' : 'text-emerald-300'}`}
        >
          ×{form.toFixed(2)}
        </p>
      </div>
      <Bar fill={form / FORM_CEILING} className={cold ? 'bg-amber-500' : 'bg-emerald-500'} />
      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
        {t('Your last ten paid sessions ran at {edge} bb/100.', {
          edge: rollingEdge.toFixed(1),
        })}{' '}
        {cold
          ? t('Everything you own is paying at this rate until you drill again.')
          : t('That is what your businesses are paying on.')}
      </p>
    </div>
  )
}

/**
 * The rank ladder, with the next rung priced.
 *
 * Both halves of the next requirement are shown, because a rank needs the
 * money *and* the hands and somebody sitting on one of the two deserves to
 * know which.
 */
export function RankTrack({
  rank,
  lifetimeEarned,
  lifetimeHands,
}: {
  rank: number
  lifetimeEarned: number
  lifetimeHands: number
}) {
  const t = useT()
  const next = RANK_REQUIREMENTS[rank + 1]

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5">
        {RANK_NAMES.map((name, index) => (
          <span
            key={name}
            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
              index === rank
                ? 'bg-indigo-600 text-white'
                : index < rank
                  ? 'bg-slate-800 text-slate-400'
                  : 'bg-slate-900 text-slate-600'
            }`}
          >
            {t(name)}
          </span>
        ))}
      </div>

      {next === undefined ? (
        <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
          {t('There is no rank above this one. Everything you own pays a quarter more for it.')}
        </p>
      ) : (
        <>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <div>
              <p className="text-[11px] text-slate-500">{t('Earned')}</p>
              <p className="text-xs tabular-nums text-slate-300">
                {formatEv(lifetimeEarned)} / {formatMoney(next.earned)}
              </p>
              <Bar fill={lifetimeEarned / next.earned} />
            </div>
            <div>
              <p className="text-[11px] text-slate-500">{t('Hands')}</p>
              <p className="text-xs tabular-nums text-slate-300">
                {formatMoney(lifetimeHands)} / {formatMoney(next.hands)}
              </p>
              <Bar fill={lifetimeHands / next.hands} />
            </div>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            {t('{rank} is worth another five per cent on everything, and an hour more away.', {
              rank: t(RANK_NAMES[rank + 1]),
            })}
          </p>
        </>
      )}
    </div>
  )
}
