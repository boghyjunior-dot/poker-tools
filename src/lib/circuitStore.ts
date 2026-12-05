/**
 * The database calls behind The Circuit, and nothing else.
 *
 * Thin, like `challengeStore.ts` and `profileStore.ts`, and for a sharper
 * version of the same reason. This file ships to the browser, so it is the
 * one part of the game a player can rewrite. It therefore decides nothing:
 * it asks, and reports what the database said. Every price, every payout and
 * every unlock is in `supabase/migrations/0003_circuit.sql`.
 *
 * Note that there is no insert and no update anywhere below. There cannot be
 * — 0003 grants neither, to anybody — so the only way anything moves is one
 * of the five functions. That is the whole design, not an accident of style.
 *
 * Reading the board never fails a page, the way `loadProfiles` does not: a
 * leaderboard panel that refuses to draw is worse than an empty one. Reading
 * your own game does fail, loudly, because a game showing somebody a blank
 * where their money should be would invite them to earn it again.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { loadSupabase } from './supabase'
import { failureWith, type ApiError } from './supabaseError'
import { parseRows } from './challenges'
import {
  parseAsset,
  parseBoardRow,
  parseRecorded,
  parseState,
  parseTown,
  type AssetRow,
  type BoardRow,
  type CircuitState,
  type RecordedSession,
  type TownRow,
} from './circuit'

const TOWN_COLUMNS = 'town, sort, bb_value, unlock_net_worth, gate_edge, gate_sessions'

const ASSET_COLUMNS =
  'asset_id, town, base_cost, base_income, max_level, cost_step, income_step, ' +
  'cap_hours_per_level, form_floor_per_level, volatility, sort'

async function client(): Promise<SupabaseClient> {
  const supabase = await loadSupabase()
  if (supabase === null) throw new Error('not_configured')
  return supabase
}

function failure(error: ApiError): Error {
  return failureWith(error, 'no_circuit_tables')
}

/** The towns and the catalogue: the part of the game that is the same for everybody. */
export interface CircuitWorld {
  towns: TownRow[]
  assets: AssetRow[]
}

/**
 * The world.
 *
 * Both tables in one call each, because they are small, fixed and read by
 * everybody — and because the page cannot draw a shop without them, this
 * throws rather than returning an empty board that looks like a game with
 * nothing in it.
 */
export async function loadWorld(): Promise<CircuitWorld> {
  const supabase = await client()

  const towns = await supabase
    .from('circuit_towns')
    .select(TOWN_COLUMNS)
    .order('sort', { ascending: true })
  if (towns.error) throw failure(towns.error)

  const assets = await supabase
    .from('circuit_catalogue')
    .select(ASSET_COLUMNS)
    .order('sort', { ascending: true })
  if (assets.error) throw failure(assets.error)

  return {
    towns: parseRows(towns.data, parseTown),
    assets: parseRows(assets.data, parseAsset),
  }
}

/**
 * This player's game, as the database has it.
 *
 * Creates it on the way if they have never played: `circuit_state` is also
 * how a game begins, so there is no separate sign-up and no moment where a
 * player exists in one table and not the other.
 */
export async function loadState(): Promise<CircuitState> {
  const supabase = await client()
  const { data, error } = await supabase.rpc('circuit_state')
  if (error) throw failure(error)
  const state = parseState(Array.isArray(data) ? data[0] : data)
  if (state === null) throw new Error('not_set_up')
  return state
}

/**
 * Report a finished round, and be paid for it.
 *
 * The reason comes back rather than being thrown, because a refused session
 * is still a session: see the note on `circuit_record` in 0003.
 */
export async function recordSession(session: {
  drill: string
  hands: number
  edge: number
  playedMs: number
}): Promise<RecordedSession> {
  const supabase = await client()
  const { data, error } = await supabase.rpc('circuit_record', {
    p_drill: session.drill,
    p_hands: Math.round(session.hands),
    p_edge: session.edge,
    p_played_ms: Math.round(session.playedMs),
  })
  if (error) throw failure(error)
  return parseRecorded(data)
}

/** Sweep up what the businesses have made. Returns the amount. */
export async function collect(): Promise<number> {
  const supabase = await client()
  const { data, error } = await supabase.rpc('circuit_collect')
  if (error) throw failure(error)
  return typeof data === 'number' ? data : Number(data ?? 0)
}

/** Buy a business, or its next level. Returns the level now held. */
export async function buy(assetId: string): Promise<number> {
  const supabase = await client()
  const { data, error } = await supabase.rpc('circuit_buy', { p_asset: assetId })
  if (error) throw failure(error)
  return typeof data === 'number' ? data : Number(data ?? 0)
}

/** Move to a town. Returns where the player now is. */
export async function travel(town: string): Promise<string> {
  const supabase = await client()
  const { data, error } = await supabase.rpc('circuit_travel', { p_town: town })
  if (error) throw failure(error)
  if (typeof data !== 'string') throw new Error('unknown')
  return data
}

/**
 * The richest players, for the board.
 *
 * Swallows everything. A panel of other people's net worth is the least
 * important thing on any page it appears on, and it is not worth a blank
 * screen.
 */
export async function loadBoard(limit = 25): Promise<BoardRow[]> {
  try {
    const supabase = await client()
    const { data, error } = await supabase.rpc('circuit_board', { p_limit: limit })
    if (error) return []
    return parseRows(data, parseBoardRow)
  } catch {
    return []
  }
}
