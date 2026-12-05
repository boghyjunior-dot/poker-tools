/**
 * The EV balance, next to the account control on every page.
 *
 * Here rather than on the pages that pay, because a currency you can only
 * see where you earned it is a score. Seeing the same number in the same
 * place on every page is most of what makes it a balance.
 *
 * Signed out it renders nothing, which is a decision rather than an
 * oversight: a zero shown to somebody with no account reads as a balance of
 * nothing rather than as an invitation, and the sign-in badge is already an
 * inch away. A round played while signed out is queued by `evStore`, so
 * nothing is lost by staying quiet here.
 *
 * No cleanup flag in the effect below, unlike the usual pattern in this
 * suite: `refreshWallet` writes to a module store rather than to this
 * component's state, so a reply arriving after an unmount updates the store
 * and this component is simply no longer listening.
 */

import { useEffect, useSyncExternalStore } from 'react'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { formatEv } from '../../lib/ev'
import {
  forgetWallet,
  refreshWallet,
  serverWalletSnapshot,
  subscribeToWallet,
  walletSnapshot,
} from '../../lib/evWallet'

export function EvBadge({ className = '' }: { className?: string }) {
  const { status } = useAuth()
  const t = useT()
  const wallet = useSyncExternalStore(subscribeToWallet, walletSnapshot, serverWalletSnapshot)
  const signedIn = status === 'signed-in'

  useEffect(() => {
    if (!signedIn) {
      forgetWallet()
      return
    }
    // A balance that cannot be read is left unread: the badge stays empty
    // rather than showing a zero nobody has.
    void refreshWallet().catch(() => {})
  }, [signedIn])

  if (!signedIn || wallet === null) return null

  return (
    <span
      className={`inline-flex items-baseline gap-1 rounded-full border border-slate-800 bg-slate-900/60 px-3 py-1.5 text-xs ${className}`}
      title={t('EV, earned by playing the drills well. It is not money and cannot be withdrawn.')}
    >
      <span className="font-semibold text-slate-100">{formatEv(wallet.balance)}</span>
      <span className="text-slate-500">{t('EV')}</span>
    </span>
  )
}
