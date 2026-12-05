/**
 * What a finished round was worth to The Circuit, said once.
 *
 * Every drill that pays shows this same line, so it lives here rather than
 * being written out again in each of them — and so that a drill's own file
 * contains one import and one element rather than five sentences about a
 * game it is not otherwise involved in.
 *
 * It renders nothing at all on a build where the game is held back. A page
 * that always ships should not advertise a page that does not, and the
 * matching check in `circuitEarn.ts` means there is nothing to report on
 * those builds anyway.
 */

import { useT } from '../../lib/i18n'
import { formatCash } from '../../lib/circuit'
import { FEATURE_CIRCUIT_ENABLED } from '../../lib/featureFlags'
import type { ReportOutcome } from '../../lib/circuitEarn'

export function DrillPayout({
  outcome,
  className = 'mt-2',
}: {
  /** What the game said, or null while it is waiting to be told. */
  outcome: ReportOutcome
  className?: string
}) {
  const t = useT()
  if (!FEATURE_CIRCUIT_ENABLED) return null

  const words =
    outcome === null
      ? t('Saved. Sign in on The Circuit and this round will be paid for.')
      : outcome.reason === 'too_fast'
        ? t('Too quick through the spots to be paid for on The Circuit.')
        : outcome.reason === 'daily_cap'
          ? t('That is all The Circuit pays out today.')
          : outcome.paid > 0
            ? t('+${paid} on The Circuit.', { paid: formatCash(outcome.paid) })
            : t('Worth nothing on The Circuit this time. Every spot cost you.')

  return (
    <p className={`text-[11px] text-slate-500 ${className}`}>
      {words}{' '}
      <a href="./circuit.html" className="text-indigo-400 underline-offset-2 hover:underline">
        {t('The Circuit')}
      </a>
    </p>
  )
}
