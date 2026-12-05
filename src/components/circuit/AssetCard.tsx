/**
 * One thing to buy, with what it costs and what it would add.
 *
 * The price shown is the page's own working, from the catalogue the database
 * sent. It can be stale — a rebalance is a migration, and a tab left open
 * overnight would not have seen it — so the button is a request, not a
 * decision. If the figure here and the figure there disagree, the purchase is
 * refused and the page reloads what is true.
 *
 * What it would add is shown next to what it costs on purpose. The whole shop
 * is a judgement about which of six things is worth the money, and that is
 * impossible to make from a price alone.
 */

import { useT } from '../../lib/i18n'
import { formatEv } from '../../lib/ev'
import {
  ASSET_COPY,
  TOWN_COPY,
  costOf,
  incomeOf,
  type AssetRow,
  type TownId,
} from '../../lib/circuit'
import { QUIET_BUTTON } from '../leaderboard/challengeStyles'

export function AssetCard({
  asset,
  level,
  balance,
  reachable,
  busy,
  onBuy,
}: {
  asset: AssetRow
  /** How many levels are already held. 0 for something never bought. */
  level: number
  /** The EV wallet, which is what a purchase is paid out of. */
  balance: number
  /** False when the asset is in a town the player has not got to yet. */
  reachable: boolean
  busy: boolean
  onBuy: () => void
}) {
  const t = useT()
  const copy = ASSET_COPY[asset.assetId]
  const name = copy?.name ?? asset.assetId
  const maxed = level >= asset.maxLevel
  const cost = costOf(asset, level)
  const now = incomeOf(asset, level)
  const next = incomeOf(asset, level + 1)
  const affordable = balance >= cost
  const town = TOWN_COPY[asset.town as TownId]

  return (
    <div
      className={`rounded-lg border p-4 transition-colors ${
        reachable ? 'border-slate-800 bg-slate-950/40' : 'border-slate-900 bg-slate-950/20'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-sm font-semibold ${reachable ? 'text-white' : 'text-slate-500'}`}>
            {t(name)}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
            {copy !== undefined ? t(copy.blurb) : null}
          </p>
        </div>
        {level > 0 && (
          <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-300">
            {t('Level {level}', { level: String(level) })}
          </span>
        )}
      </div>

      {copy?.perk !== undefined && (
        <p className="mt-2 text-[11px] leading-relaxed text-sky-300/80">{t(copy.perk)}</p>
      )}

      <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs">
        <div>
          <dt className="inline text-slate-500">{t('Pays')} </dt>
          <dd className="inline tabular-nums text-slate-300">
            {formatEv(now)}
            {!maxed && <span className="text-emerald-400"> → {formatEv(next)}</span>}
            <span className="text-slate-600"> {t('EV/hour')}</span>
          </dd>
        </div>
        {!maxed && (
          <div>
            <dt className="inline text-slate-500">{t('Costs')} </dt>
            <dd
              className={`inline tabular-nums ${affordable ? 'text-slate-300' : 'text-slate-500'}`}
            >
              {formatEv(cost)}
              <span className="text-slate-600"> {t('EV')}</span>
            </dd>
          </div>
        )}
      </dl>

      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-[11px] text-slate-600">
          {!reachable && town !== undefined
            ? t('In {town}. You have not got there yet.', { town: t(town.name) })
            : maxed
              ? t('As big as it goes.')
              : null}
        </p>
        {!maxed && (
          <button
            type="button"
            className={QUIET_BUTTON}
            disabled={busy || !reachable || !affordable}
            onClick={onBuy}
          >
            {level === 0 ? t('Buy') : t('Upgrade')}
          </button>
        )}
      </div>
    </div>
  )
}
