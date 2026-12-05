/**
 * Who is ahead on the circuit.
 *
 * Net worth rather than cash, so that somebody who has spent everything on
 * businesses is not shown as poorer than somebody sitting on their money —
 * spending it is the game.
 *
 * A player appears here under the name they chose for a leaderboard, and
 * nothing else: see the note on `circuit_board` in 0003. A player who has
 * never joined one has chosen no public name, so they are listed without it.
 * They are still on the board, because leaving them off would be a quieter
 * way of ranking people who have never used another feature.
 */

import { useT } from '../../lib/i18n'
import { RANK_NAMES, TOWN_COPY, type BoardRow, type TownId } from '../../lib/circuit'
import { formatEv } from '../../lib/ev'
import { avatarPublicUrl } from '../../lib/profiles'
import { Avatar } from '../leaderboard/Avatar'

export function BoardPanel({
  rows,
  baseUrl,
  me,
}: {
  rows: readonly BoardRow[]
  /** The project's URL, for avatar addresses. Null where there is none. */
  baseUrl: string | null
  /** The signed-in player, so their own row can be marked. */
  me: string | null
}) {
  const t = useT()

  if (rows.length === 0) {
    return <p className="mt-2 text-sm text-slate-500">{t('Nobody has played yet.')}</p>
  }

  return (
    <ol className="mt-3 flex flex-col gap-1.5">
      {rows.map((row, index) => {
        const town = TOWN_COPY[row.town as TownId]
        const name = row.name === '' ? t('A player') : row.name
        const avatar = avatarPublicUrl(baseUrl, row.avatarPath)
        const mine = me !== null && row.userId === me

        return (
          <li
            key={row.userId}
            className={`flex items-center gap-3 rounded-lg border px-3 py-2 ${
              mine ? 'border-indigo-700/70 bg-indigo-950/30' : 'border-slate-800 bg-slate-950/40'
            }`}
          >
            <span className="w-5 shrink-0 text-right text-xs tabular-nums text-slate-500">
              {index + 1}
            </span>
            <Avatar
              card={avatar !== undefined ? { name, description: '', avatar } : { name, description: '' }}
              size={28}
            />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-1.5">
                <span className="truncate text-sm font-semibold text-slate-200">{name}</span>
                {mine && (
                  <span className="rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                    {t('You')}
                  </span>
                )}
              </span>
              <span className="block truncate text-[11px] text-slate-500">
                {t(RANK_NAMES[row.rank] ?? RANK_NAMES[0])}
                {town !== undefined ? ` · ${t(town.name)}` : null}
                {row.quote !== '' ? ` · ${row.quote}` : null}
              </span>
            </span>
            <span className="shrink-0 text-sm font-semibold tabular-nums text-emerald-300">
              {formatEv(row.netWorth)}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
