/**
 * The database calls behind EV, and nothing else.
 *
 * Thin on purpose, like `circuitStore.ts`: this file ships to the browser,
 * so it is the part a player can rewrite. It therefore decides no amount. It
 * says what a round claimed — how many hands, how far off they were, how
 * long it took — and reports what `ev_award` paid for it. Every rate and
 * every cap is in `supabase/migrations/0004_ev.sql`.
 *
 * There is no insert and no update below, and there cannot be: 0004 grants
 * neither to anybody. The two functions are the only way a balance moves.
 *
 * There is deliberately no spend here. Taking EV off a balance happens
 * inside whichever function hands something over for it, so there is no
 * call a page can make that costs a player something and gives nothing
 * back.
 *
 * Reading a wallet never throws. A badge that refuses to draw is worse than
 * one that shows nothing, and a player who cannot see their balance for a
 * moment has lost nothing — unlike `loadGame` in the Circuit, where a blank
 * where the money should be would invite somebody to earn it twice.
 */

import { loadSupabase, authIsConfigured } from './supabase'
import { failureWith, type ApiError } from './supabaseError'
import {
  isEvSource,
  parseAward,
  parseRate,
  parseWallet,
  type EvAward,
  type EvClaim,
  type EvRate,
  type EvSource,
  type EvWallet,
} from './ev'

const RATE_COLUMNS = 'source, mode, unit, daily_cap, min_ms_per_item, max_items, enabled'

function failure(error: ApiError): Error {
  return failureWith(error, 'no_ev_tables')
}

/**
 * What every source pays. Public, so a signed-out visitor can be told what a
 * round would have been worth.
 */
export async function loadRates(): Promise<EvRate[]> {
  const supabase = await loadSupabase()
  if (supabase === null) return []
  const { data, error } = await supabase.from('ev_rates').select(RATE_COLUMNS)
  if (error) return []
  if (!Array.isArray(data)) return []
  const rates: EvRate[] = []
  for (const row of data) {
    const rate = parseRate(row)
    if (rate !== null) rates.push(rate)
  }
  return rates
}

/**
 * The signed-in player's balance, or null when it could not be read.
 *
 * Null rather than zero, and the difference matters: on a project where
 * 0004 has not been run, or with the network down, a zero would be a
 * balance somebody has not got shown in place of one they have. The badge
 * draws nothing until there is a real number.
 */
export async function loadWallet(): Promise<EvWallet | null> {
  if (!authIsConfigured()) return null
  const supabase = await loadSupabase()
  if (supabase === null) return null
  const { data, error } = await supabase.rpc('ev_wallet')
  if (error) return null
  return parseWallet(Array.isArray(data) ? data[0] : data)
}

/** One round, priced by the server. Throws, so the queue can keep it. */
async function sendClaim(claim: EvClaim): Promise<EvAward> {
  const supabase = await loadSupabase()
  if (supabase === null) throw new Error('not_set_up')
  const { data, error } = await supabase.rpc('ev_award', {
    p_source: claim.source,
    p_items: Math.round(claim.items),
    p_edge: claim.edge ?? 0,
    p_correct: Math.round(claim.correct ?? 0),
    p_played_ms: Math.round(claim.playedMs),
  })
  if (error) throw failure(error)
  const award = parseAward(Array.isArray(data) ? data[0] : data)
  if (award === null) throw new Error('unknown')
  return award
}

// ---------------------------------------------------------------------------
// Rounds finished while signed out.
// ---------------------------------------------------------------------------

export const QUEUE_KEY = 'poker-tools:ev:queue'

/**
 * How many rounds the queue holds.
 *
 * A backlog, not an archive. Twenty is already more than any daily cap will
 * pay for, so a longer one could only store rounds destined to be refused.
 */
export const QUEUE_LIMIT = 20

function finite(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

/**
 * A stored queue, as a queue.
 *
 * Anything stored can be edited by hand, so this reads it the way the suite
 * reads every other stored document: what parses is kept, what does not is
 * dropped without comment. Editing it is pointless rather than profitable —
 * the server prices the round, not the file.
 */
export function parseQueue(raw: unknown): EvClaim[] {
  let value: unknown = raw
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw)
    } catch {
      return []
    }
  }
  if (!Array.isArray(value)) return []
  const claims: EvClaim[] = []
  for (const entry of value) {
    if (typeof entry !== 'object' || entry === null) continue
    const row = entry as Record<string, unknown>
    if (typeof row.source !== 'string' || !isEvSource(row.source)) continue
    claims.push({
      source: row.source,
      items: Math.max(0, Math.round(finite(row.items))),
      edge: Math.max(0, finite(row.edge)),
      correct: Math.max(0, Math.round(finite(row.correct))),
      playedMs: Math.max(0, Math.round(finite(row.playedMs))),
    })
  }
  return claims.slice(-QUEUE_LIMIT)
}

/**
 * The queue with one more round on the end, oldest dropped if it is full.
 *
 * Oldest rather than newest, because the round somebody has just finished is
 * the one they are watching for.
 */
export function withClaim(queue: readonly EvClaim[], claim: EvClaim): EvClaim[] {
  return [...queue, claim].slice(-QUEUE_LIMIT)
}

function readQueue(): EvClaim[] {
  try {
    return parseQueue(window.localStorage.getItem(QUEUE_KEY))
  } catch {
    return []
  }
}

function writeQueue(queue: readonly EvClaim[]): void {
  try {
    if (queue.length === 0) window.localStorage.removeItem(QUEUE_KEY)
    else window.localStorage.setItem(QUEUE_KEY, JSON.stringify(queue))
  } catch {
    // A browser with storage turned off still gets to drill. It just does
    // not get paid for a round it finished while signed out.
  }
}

/**
 * Send everything waiting, oldest first.
 *
 * Stops at the first failure and leaves the rest where they are: if one
 * round cannot be sent the next almost certainly cannot either, and emptying
 * the queue into a wall would lose it.
 *
 * Returns what the last round sent was paid, so the drill that has just
 * finished can say so. The earlier ones were finished before anybody was
 * watching.
 */
export async function flushClaims(): Promise<EvAward | null> {
  if (!authIsConfigured()) return null

  let queue = readQueue()
  if (queue.length === 0) return null

  let last: EvAward | null = null
  while (queue.length > 0) {
    try {
      last = await sendClaim(queue[0])
    } catch {
      writeQueue(queue)
      return null
    }
    queue = queue.slice(1)
    writeQueue(queue)
  }
  return last
}

/**
 * A finished round.
 *
 * Written down first and sent second, so a round survives the tab closing
 * between the two. Never rejects: a drill calling this is telling the site
 * something, not asking it for anything.
 */
export async function awardEv(claim: EvClaim): Promise<EvAward | null> {
  if (claim.items <= 0) return null
  if (!authIsConfigured()) return null
  try {
    writeQueue(withClaim(readQueue(), claim))
  } catch {
    // Carry on and try to send it anyway.
  }
  try {
    return await flushClaims()
  } catch {
    return null
  }
}

export type { EvSource }
