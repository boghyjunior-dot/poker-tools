/**
 * One copy of the balance, shared by whatever is showing it.
 *
 * The badge in the corner and a drill that has just paid out are on
 * different pages of the component tree and must not disagree, so the number
 * lives here rather than in either of them. A drill reports what the server
 * said and the badge hears about it; neither asks the other anything.
 *
 * This is a store rather than context on purpose. The corner is mounted by
 * `mount.tsx`, outside every page's own tree, so a provider wrapping a page
 * could not reach it — and wrapping the whole of `mount.tsx` in a provider
 * for a number most pages never show would make every page pay for it.
 *
 * Nothing here decides an amount. `awardEv` returns what the database paid
 * and that figure is what gets stored; `refresh` asks again. Where this and
 * the server disagree, this one is stale and the next call fixes it.
 */

import { awardEv, loadWallet } from './evStore'
import type { EvAward, EvClaim, EvWallet } from './ev'

let wallet: EvWallet | null = null
let listeners: (() => void)[] = []

function announce(): void {
  for (const listener of listeners) listener()
}

export function subscribeToWallet(listener: () => void): () => void {
  listeners = [...listeners, listener]
  return () => {
    listeners = listeners.filter((entry) => entry !== listener)
  }
}

/** Null until a balance has been read, which is not the same as zero. */
export function walletSnapshot(): EvWallet | null {
  return wallet
}

/** Rendered on a server there is no balance to read, and no one to read it. */
export function serverWalletSnapshot(): EvWallet | null {
  return null
}

/** Ask the database, and tell everybody showing the number. */
export async function refreshWallet(): Promise<void> {
  const next = await loadWallet()
  // A balance that could not be read leaves the last known one alone, and
  // leaves it unread if there was none. Replacing it with a zero would be
  // the one wrong number worth avoiding.
  if (next === null) return
  wallet = next
  announce()
}

/**
 * Take the balance from what an award just returned.
 *
 * `ev_award` hands back the balance it left behind, so a drill that has just
 * paid out already knows the new number and the badge need not ask for it.
 * A refused round still carries a balance, which is why this does not check
 * whether anything was paid.
 */
export function noteAward(award: EvAward | null): void {
  if (award === null) return
  const earnedBefore = wallet?.lifetimeEarned ?? 0
  wallet = {
    balance: award.balance,
    lifetimeEarned: earnedBefore + award.awarded,
    lifetimeSpent: wallet?.lifetimeSpent ?? 0,
  }
  announce()
}

/** For a sign-out: the number belongs to the account, not to the tab. */
export function forgetWallet(): void {
  wallet = null
  announce()
}

/**
 * A finished round: paid for, and the badge told about it.
 *
 * The one call a drill makes. Awarding without announcing would leave the
 * corner of the page showing a balance that is one round out of date, and
 * every drill doing both by hand would be three chances to forget the
 * second half.
 */
export async function reportRound(claim: EvClaim): Promise<EvAward | null> {
  const award = await awardEv(claim)
  noteAward(award)
  return award
}
