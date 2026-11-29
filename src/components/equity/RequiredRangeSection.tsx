import { useMemo } from 'react'
import { useT } from '../../lib/i18n'
import { EQUITY_PRESET_RANGES } from '../../lib/predefinedRanges'
import {
  requiredRanges,
  type RangeRequirement,
  type VillainCellGrid,
} from '../../lib/requiredRange'

/**
 * The calling range, read backwards: which ranges is this hand a call against?
 *
 * Its sibling fixes villain's range and asks which hands clear the price.
 * This fixes the hand and asks which ranges do — the question you have when
 * somebody shoves and you are holding two cards you can see and facing a
 * player you cannot. You never learn their range, but you do not need to:
 * you need to know whether it is wider or tighter than the one named here.
 *
 * Named ranges rather than an exact boundary, because a range with a name is
 * something you can judge a player against while the hand is live. The price
 * drawn through the bars is what makes the list readable at a glance: what
 * reaches past the line is a call, and how far past it says how comfortable.
 *
 * Both halves read off one threshold and show the same verdict for the same
 * comparison, so the page cannot tell you two things at once.
 */
export function RequiredRangeSection({
  grid,
  thresholdPct,
  noBountyThresholdPct,
}: {
  grid: VillainCellGrid
  thresholdPct: number
  /** The threshold without bounties, so what the bounty buys is visible. */
  noBountyThresholdPct?: number
}) {
  const t = useT()

  const withBounty = useMemo(
    () => requiredRanges(grid, EQUITY_PRESET_RANGES, thresholdPct),
    [grid, thresholdPct],
  )
  const withoutBounty = useMemo(
    () =>
      noBountyThresholdPct !== undefined && noBountyThresholdPct > thresholdPct + 0.05
        ? requiredRanges(grid, EQUITY_PRESET_RANGES, noBountyThresholdPct)
        : null,
    [grid, noBountyThresholdPct, thresholdPct],
  )

  const { beaten, missed, cut, ranges } = withBounty
  /** The easiest range on the list, for the nothing-works case. */
  const weakest = ranges[ranges.length - 1]

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-white">
          {t('Ranges you can call against')}
        </h3>
        <p className="text-xs text-slate-500">
          {t('Your hand needs {pct}% to break even here', { pct: thresholdPct.toFixed(1) })}
        </p>
      </div>

      {beaten ? (
        <div className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-3">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-500">
              {t('Strongest range you beat')}
            </p>
            <p className="text-2xl font-bold text-emerald-400">{t(beaten.label)}</p>
            <p className="text-[11px] text-slate-500">
              {t('You hold {equity}% against it, and need {need}%', {
                equity: beaten.equityPct.toFixed(1),
                need: thresholdPct.toFixed(1),
              })}
            </p>
          </div>
          {missed && (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">
                {t('Strongest you do not')}
              </p>
              <p className="text-2xl font-bold text-slate-400">{t(missed.label)}</p>
              <p className="text-[11px] text-slate-500">
                {t('{equity}% there, {short} short', {
                  equity: missed.equityPct.toFixed(1),
                  short: (thresholdPct - missed.equityPct).toFixed(1),
                })}
              </p>
            </div>
          )}
          {cut && (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">
                {t('Or any opener at least')}
              </p>
              <p className="text-2xl font-bold text-emerald-400">{t(cut.label)}</p>
              <p className="text-[11px] text-slate-500">
                {t('Every top-X% range this wide or wider is a call')}
              </p>
            </div>
          )}
          {withoutBounty && (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">
                {t('Without the bounty')}
              </p>
              <p className="text-2xl font-bold text-amber-400">
                {withoutBounty.cut ? t(withoutBounty.cut.label) : t('No range is enough')}
              </p>
              <p className="text-[11px] text-slate-500">
                {t('The bounty drops what you need from {without}% to {with}%', {
                  without: noBountyThresholdPct!.toFixed(1),
                  with: thresholdPct.toFixed(1),
                })}
              </p>
            </div>
          )}
        </div>
      ) : (
        <p className="mt-3 rounded-md border border-slate-800 bg-slate-900/60 px-3 py-2.5 text-sm leading-relaxed text-slate-300">
          <span className="font-semibold text-slate-200">
            {t('No range here is loose enough.')}
          </span>{' '}
          {t(
            'Even against any two cards you hold {equity}%, and this price wants {need}%. Nothing villain could be shoving makes the call pay.',
            {
              equity: (weakest?.equityPct ?? 0).toFixed(1),
              need: thresholdPct.toFixed(1),
            },
          )}
        </p>
      )}

      <ul className="mt-4 space-y-1">
        {ranges.map((range) => (
          <RangeRow
            key={range.id}
            range={range}
            thresholdPct={thresholdPct}
            isCut={range.id === beaten?.id}
          />
        ))}
      </ul>

      <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
        {t(
          'Your equity against each of the 169 hands villain could hold, from {n} simulated boards; a range is the combo-weighted average of the hands in it, with your own two cards out of the deck. Assumes the pot is settled all-in on this street.',
          { n: grid.iterations.toLocaleString() },
        )}
      </p>
    </div>
  )
}

/**
 * One range, as a bar against the price.
 *
 * The threshold is drawn as a line through every bar rather than printed per
 * row, so which side of it a range falls on is the thing you see first — and
 * how far clear it is, which a tick and a cross cannot tell you.
 */
function RangeRow({
  range,
  thresholdPct,
  isCut,
}: {
  range: RangeRequirement
  thresholdPct: number
  isCut: boolean
}) {
  const t = useT()
  const call = range.verdict === 'call'

  return (
    <li
      title={t(range.description)}
      className={`flex cursor-help items-center gap-2 rounded px-1.5 py-1 text-[11px] ${
        isCut ? 'bg-emerald-950/40 ring-1 ring-inset ring-emerald-800/60' : ''
      }`}
    >
      <span className="w-8 shrink-0 text-right tabular-nums text-slate-600 sm:w-10">
        {range.widthPct.toFixed(0)}%
      </span>
      <span
        className={`w-20 shrink-0 truncate font-medium sm:w-32 ${call ? 'text-slate-200' : 'text-slate-500'}`}
      >
        {t(range.label)}
      </span>

      {/*
        The bar is the row. A phone has to give up a column before it gives up
        this, or the thing you are meant to read at a glance — which side of
        the price the range falls on — is gone and only the digits are left.
      */}
      <span className="relative h-3.5 min-w-[3rem] flex-1 overflow-hidden rounded-sm bg-slate-900">
        <span
          className={`absolute inset-y-0 left-0 ${call ? 'bg-emerald-700/80' : 'bg-slate-700/70'}`}
          style={{ width: `${Math.min(100, Math.max(0, range.equityPct))}%` }}
        />
        {/* The price. Everything reaching past it is a call. */}
        <span
          aria-hidden
          className="absolute inset-y-0 w-px bg-amber-400/90"
          style={{ left: `${Math.min(100, Math.max(0, thresholdPct))}%` }}
        />
      </span>

      <span
        className={`w-12 shrink-0 text-right font-semibold tabular-nums ${
          call ? 'text-emerald-400' : 'text-slate-500'
        }`}
      >
        {range.equityPct.toFixed(1)}%
      </span>
      <span
        className={`hidden w-7 shrink-0 text-right tabular-nums sm:block ${
          range.marginal ? 'text-slate-400' : 'text-slate-600'
        }`}
        title={
          range.marginal
            ? t('Too close to separate at this sample')
            : t('95% confidence half-width')
        }
      >
        ±{range.marginPct.toFixed(1)}
      </span>
    </li>
  )
}
