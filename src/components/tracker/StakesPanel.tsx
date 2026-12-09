import { useMemo, useState } from 'react'
import { formatMoney } from '../../lib/formatNumber'
import { useT } from '../../lib/i18n'
import type { EntryView } from '../../lib/tracker'
import type { SiteBankroll } from '../../lib/siteBankrolls'
import {
  adviseStakes,
  COMBINED,
  TYPICAL_FIELD,
  type RoomStake,
} from '../../lib/trackerStakes'

/**
 * What the log says you can sit down for.
 *
 * The Bankroll tool asks for a roll, an ROI and a fee. Two of those are
 * things no player can honestly estimate about themselves, and all three are
 * already in the log, so this panel fills them in and leaves only the
 * tournament shape to assume.
 *
 * Quarter Kelly leads rather than full Kelly, which is not timidity. Full
 * Kelly is the fastest-growing stake only if the ROI it is handed is exactly
 * right; measured over a few thousand tournaments it is a figure with a
 * confidence interval several points wide, and staking as though the top of
 * that range were true is how a winning player goes broke. A quarter keeps
 * most of the growth and survives being wrong.
 */
export function StakesPanel({
  views,
  rolls,
}: {
  views: readonly EntryView[]
  rolls: readonly SiteBankroll[]
}) {
  const t = useT()
  // Held as typed text, like every other box on the site: an empty field
  // means "not decided", and parsing on the way in would turn a half-typed
  // "1" into a one-runner tournament.
  const [fieldSize, setFieldSize] = useState(String(TYPICAL_FIELD.fieldSize))
  const [paidPct, setPaidPct] = useState(String(TYPICAL_FIELD.paidPct))

  const field = useMemo(() => {
    const runners = Number(fieldSize)
    const paid = Number(paidPct)
    return {
      fieldSize: Number.isFinite(runners) && runners >= 2 ? runners : TYPICAL_FIELD.fieldSize,
      paidPct: Number.isFinite(paid) && paid > 0 && paid <= 100 ? paid : TYPICAL_FIELD.paidPct,
    }
  }, [fieldSize, paidPct])

  const advice = useMemo(() => adviseStakes(views, rolls, field), [views, rolls, field])

  if (views.length === 0) return null

  const input =
    'w-24 rounded-lg border border-slate-700 bg-slate-950/60 px-2 py-1.5 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none'

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
      <h2 className="text-sm font-semibold text-white">{t('What you can play')}</h2>
      <p className="mt-0.5 max-w-2xl text-xs text-slate-500">
        {t(
          'Kelly sizing from your own numbers: the roll on each account, and the {roi} ROI this log measures over {count} tournaments at a {fee} fee. Per room, because a seat has to be paid for out of the account you are sitting at.',
          {
            roi: `${advice.roiPct >= 0 ? '+' : ''}${advice.roiPct.toFixed(1)}%`,
            count: formatMoney(advice.count),
            fee: `${advice.feePct.toFixed(1)}%`,
          },
        )}
      </p>

      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] uppercase tracking-wide text-slate-500">
            {t('Runners')}
          </span>
          <input
            type="number"
            min="2"
            value={fieldSize}
            onChange={(event) => setFieldSize(event.target.value)}
            className={input}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] uppercase tracking-wide text-slate-500">
            {t('Paid places %')}
          </span>
          <input
            type="number"
            min="0.01"
            max="100"
            value={paidPct}
            onChange={(event) => setPaidPct(event.target.value)}
            className={input}
          />
        </label>
        <p className="max-w-sm text-[11px] text-slate-600">
          {t(
            'The log records neither, so these are the one assumption here. A bigger field swings harder and Kelly answers with a smaller seat.',
          )}
        </p>
      </div>

      {!advice.hasEdge ? (
        <p className="mt-4 rounded-md border border-amber-900/60 bg-amber-950/20 p-3 text-xs text-amber-200/90">
          {t(
            'This log is not showing a profit, so Kelly stakes nothing: at a negative edge every size loses money and the slowest way to lose it is not to play. That is a verdict on the sample, not on you — {count} tournaments at this ROI is still well inside a normal downswing.',
            { count: formatMoney(advice.count) },
          )}
        </p>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-left text-[11px] uppercase tracking-wide text-slate-500">
                  <th className="pb-2 font-medium">{t('Room')}</th>
                  <th className="pb-2 text-right font-medium">{t('On the account')}</th>
                  <th className="pb-2 text-right font-medium">{t('Quarter Kelly')}</th>
                  <th className="pb-2 text-right font-medium">{t('Half Kelly')}</th>
                  <th className="pb-2 text-right font-medium">{t('Full Kelly')}</th>
                  <th className="pb-2 text-right font-medium">{t('Growth stops')}</th>
                </tr>
              </thead>
              <tbody className="text-slate-300">
                {advice.rooms.map((room) => (
                  <StakeRow key={room.site} room={room} />
                ))}
                <StakeRow room={advice.combined} combined />
              </tbody>
            </table>
          </div>

          <p className="mt-3 text-[11px] text-slate-600">
            {t(
              'Quarter Kelly is the column to read. Full Kelly is the fastest-growing seat only if that ROI is exactly right, and measured over {count} tournaments it is a range several points wide — staking the top of it is how a winning player goes broke. Past "growth stops" the roll does not compound at all, however long you play.',
              { count: formatMoney(advice.count) },
            )}
          </p>
        </>
      )}
    </section>
  )
}

function StakeRow({ room, combined = false }: { room: RoomStake; combined?: boolean }) {
  const t = useT()
  return (
    <tr
      className={
        combined
          ? 'border-t border-slate-700 text-slate-200'
          : 'border-b border-slate-800/60'
      }
    >
      <td className={`py-2 ${combined ? 'font-semibold text-white' : 'text-white'}`}>
        {room.site === COMBINED ? t('All rooms') : room.site}
        {combined && (
          <span className="ml-2 text-[11px] font-normal text-slate-500">
            {t('if it were one account')}
          </span>
        )}
      </td>
      <td className="py-2 text-right tabular-nums text-slate-400">
        ${formatMoney(room.bankroll)}
      </td>
      <td className="py-2 text-right font-semibold tabular-nums text-emerald-400">
        ${formatMoney(room.quarter)}
      </td>
      <td className="py-2 text-right tabular-nums">${formatMoney(room.half)}</td>
      <td className="py-2 text-right tabular-nums text-slate-400">
        ${formatMoney(room.full)}
      </td>
      <td className="py-2 text-right tabular-nums text-slate-600">
        ${formatMoney(room.ceiling)}
      </td>
    </tr>
  )
}
