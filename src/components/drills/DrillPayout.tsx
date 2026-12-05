/**
 * What a finished round was worth in EV, said once.
 *
 * Every drill that pays shows this same line, so it lives here rather than
 * being written out again in each of them — and so a drill's own file
 * contains one import and one element rather than five sentences about a
 * currency it is not otherwise involved in.
 *
 * It is not gated on any feature flag, unlike the version of this that paid
 * into The Circuit. EV is the site's own currency now: it is earned on pages
 * that ship whether or not the game that spends it does, so a drill on the
 * live site pays and says so.
 *
 * It asks who is signed in because a round that came back unpaid means
 * two different things. Signed out, it is waiting in this browser for an
 * account to pay it into. Signed in, the site could not be reached — and
 * telling somebody already signed in to sign in is the one sentence here
 * that could be plainly wrong.
 *
 * No link. The balance is in the corner of this very page, which is a
 * shorter trip than any link, and there is no ledger page to send anybody to
 * yet — a link promising one would be the only broken thing on the screen.
 */

import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { formatEv } from '../../lib/ev'
import type { EvAward } from '../../lib/ev'

export function DrillPayout({
  outcome,
  className = 'mt-2',
}: {
  /** What the server said, or null while it is waiting to be told. */
  outcome: EvAward | null
  className?: string
}) {
  const t = useT()
  const { status } = useAuth()

  const words =
    outcome === null
      ? status === 'signed-in'
        ? t('Saved. It will be paid for in EV once the site can be reached.')
        : t('Saved. Sign in and this round will be paid for in EV.')
      : outcome.reason === 'too_fast'
        ? t('Too quick through the spots to be paid for.')
        : outcome.reason === 'daily_cap'
          ? t('That is all the EV this drill pays today.')
          : outcome.reason === 'source_off'
            ? t('This drill is not paying EV at the moment.')
            : outcome.awarded > 0
              ? outcome.reason === 'capped'
                ? t('+{paid} EV, which is the most this drill pays today.', {
                    paid: formatEv(outcome.awarded),
                  })
                : t('+{paid} EV.', { paid: formatEv(outcome.awarded) })
              : t('Worth no EV this time. Every spot cost you.')

  return <p className={`text-[11px] text-slate-500 ${className}`}>{words}</p>
}
