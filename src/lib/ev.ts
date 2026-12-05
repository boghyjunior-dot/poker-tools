/**
 * EV: what the site pays you for playing it well.
 *
 * Every drill and quiz here grades you and then forgets. EV is the number
 * that survives the round: a wallet that goes up when you play well and down
 * when you spend it, earned anywhere on the site rather than inside any one
 * page.
 *
 * It is not money and cannot become money. Nothing converts it, pays it out
 * or moves it between accounts — not because that is unimplemented, but
 * because `0004_ev.sql` has no function that could. A balance goes up by
 * playing and down by spending, and that is all it does.
 *
 * The unit is a big blind of edge earned. A hundred hands of a drill played
 * at ten big blinds per hundred is ten EV, which is why the number means
 * something when you read it rather than being a score out of a hundred.
 *
 * The server owns every amount. `ev_rates` in the database says what a
 * source pays and what it is capped at, and `ev_award` does the arithmetic;
 * this file repeats it only so a page can say what a round was worth without
 * waiting for a round trip. Where the two disagree the database is right and
 * the page was quoting a stale rate — the same arrangement, and for the same
 * reason, as `circuit.ts`.
 */

/** The sources that pay, matching the seeded rows in 0004. */
export const EV_SOURCES = ['equity', 'pushfold', 'practice', 'quiz'] as const

export type EvSource = (typeof EV_SOURCES)[number]

export function isEvSource(value: string): value is EvSource {
  return (EV_SOURCES as readonly string[]).includes(value)
}

/**
 * How a source is priced.
 *
 * 'edge' is for a drill that knows what a mistake cost, in bb/100. 'count'
 * is for a quiz that only knows right from wrong.
 */
export type EvMode = 'edge' | 'count'

export interface EvRate {
  source: string
  mode: EvMode
  unit: number
  dailyCap: number
  minMsPerItem: number
  maxItems: number
  enabled: boolean
}

export interface EvWallet {
  balance: number
  lifetimeEarned: number
  lifetimeSpent: number
}

export const EMPTY_WALLET: EvWallet = { balance: 0, lifetimeEarned: 0, lifetimeSpent: 0 }

/**
 * Why a round paid what it did.
 *
 * '' went through. 'capped' also paid, just less than the round earned. The
 * rest paid nothing, and the page says which so the answer is never a silent
 * zero.
 */
export type EvReason = '' | 'capped' | 'empty' | 'too_fast' | 'daily_cap' | 'source_off'

export interface EvAward {
  awarded: number
  balance: number
  reason: EvReason
}

/** What one round claims. The server decides what it is worth. */
export interface EvClaim {
  source: EvSource
  /** Hands for an edge source, questions for a count one. */
  items: number
  /** bb/100 for an edge source. Ignored by a count one. */
  edge?: number
  /** How many were right, for a count source. Ignored by an edge one. */
  correct?: number
  /** How long the round took, which is what rules out a held-down key. */
  playedMs: number
}

/** Postgres `numeric` arrives as a string, and every column here is money. */
function numberFrom(raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null
  if (typeof raw === 'string' && raw.trim() !== '') {
    const parsed = Number(raw)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

export function parseWallet(raw: unknown): EvWallet | null {
  if (raw === null || typeof raw !== 'object') return null
  const row = raw as Record<string, unknown>
  const balance = numberFrom(row.balance)
  if (balance === null) return null
  return {
    balance,
    lifetimeEarned: numberFrom(row.lifetime_earned) ?? 0,
    lifetimeSpent: numberFrom(row.lifetime_spent) ?? 0,
  }
}

export function parseRate(raw: unknown): EvRate | null {
  if (raw === null || typeof raw !== 'object') return null
  const row = raw as Record<string, unknown>
  const source = typeof row.source === 'string' ? row.source : ''
  const mode = row.mode === 'edge' || row.mode === 'count' ? row.mode : null
  const unit = numberFrom(row.unit)
  if (source === '' || mode === null || unit === null) return null
  return {
    source,
    mode,
    unit,
    dailyCap: numberFrom(row.daily_cap) ?? 0,
    minMsPerItem: numberFrom(row.min_ms_per_item) ?? 0,
    maxItems: numberFrom(row.max_items) ?? 0,
    enabled: row.enabled !== false,
  }
}

export function parseAward(raw: unknown): EvAward | null {
  if (raw === null || typeof raw !== 'object') return null
  const row = raw as Record<string, unknown>
  const awarded = numberFrom(row.awarded)
  const balance = numberFrom(row.balance)
  if (awarded === null || balance === null) return null
  const reason = typeof row.reason === 'string' ? row.reason : ''
  return { awarded, balance, reason: isEvReason(reason) ? reason : '' }
}

function isEvReason(value: string): value is EvReason {
  return ['', 'capped', 'empty', 'too_fast', 'daily_cap', 'source_off'].includes(value)
}

/**
 * What a round is worth, before the server is asked.
 *
 * The same arithmetic as `ev_award`, and deliberately without the daily cap:
 * the page does not know what the rest of the day has already paid, and a
 * quote that guessed at it would be wrong more often than the plain figure.
 */
export function quotedAward(rate: EvRate, claim: EvClaim): number {
  if (!rate.enabled) return 0
  const items = Math.min(rate.maxItems, Math.max(0, Math.trunc(claim.items)))
  if (items === 0) return 0
  if (claim.playedMs < items * rate.minMsPerItem) return 0
  if (rate.mode === 'edge') {
    const edge = Math.max(0, claim.edge ?? 0)
    return round2((edge / 100) * items * rate.unit)
  }
  const correct = Math.min(items, Math.max(0, Math.trunc(claim.correct ?? 0)))
  return round2(correct * rate.unit)
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * EV as it is written on the page.
 *
 * Whole numbers stay whole, because "12 EV" is what somebody would say out
 * loud and "12.00 EV" is what a spreadsheet would. Below ten it keeps two
 * decimals, where the difference between 0.4 and 0.04 is the whole point.
 */
export function formatEv(value: number): string {
  if (!Number.isFinite(value)) return '0'
  const rounded = round2(value)
  if (Number.isInteger(rounded)) {
    return rounded.toLocaleString('en-US', { maximumFractionDigits: 0 })
  }
  if (Math.abs(rounded) < 10) return rounded.toFixed(2)
  return rounded.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/** Can this be afforded, in the page's opinion? The server still decides. */
export function canAfford(wallet: EvWallet, price: number): boolean {
  return wallet.balance >= round2(price)
}
