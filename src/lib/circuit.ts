/**
 * The Circuit: what the game is, in numbers the page can show.
 *
 * The database owns the game. Every price, every income, every unlock and
 * every dollar paid out is decided in
 * `supabase/migrations/0003_circuit.sql`, because a browser cannot be trusted
 * with a number it benefits from. So what is this file for?
 *
 * Two things. It parses what comes back, because a row having the right
 * TypeScript type is a claim rather than a fact — the same reason
 * `challenges.ts` parses. And it repeats the arithmetic, so the page can put
 * a price on a button, or tick a counter upwards between round trips, without
 * asking first. Where the two disagree the database wins and the page was
 * wrong, which is the right way round: the worst that happens is a button
 * quoting a price that turns out to be stale, and the purchase is refused.
 *
 * The money is EV, the site's own currency, and it is not money. It cannot
 * be bought, cashed out or moved between
 * accounts, and the page says so.
 */

import { PERFECT_EDGE } from './drillEv'

/** The towns, in the order they come. Mirrors the seed in 0003. */
export const TOWN_ORDER = [
  'bucharest',
  'vienna',
  'rozvadov',
  'barcelona',
  'montecarlo',
  'vegas',
] as const

export type TownId = (typeof TOWN_ORDER)[number]

/** What a town is called, and what playing there feels like. */
export const TOWN_COPY: Record<TownId, { name: string; venue: string; blurb: string }> = {
  bucharest: {
    name: 'Bucharest',
    venue: 'the home game',
    blurb: 'Eight people, one kitchen table, and a rake nobody admits to.',
  },
  vienna: {
    name: 'Vienna',
    venue: 'Montesino',
    blurb: 'The first room where the stakes are somebody else idea of small.',
  },
  rozvadov: {
    name: 'Rozvadov',
    venue: 'King Resort',
    blurb: 'A border town that is almost entirely poker, and knows it.',
  },
  barcelona: {
    name: 'Barcelona',
    venue: 'the EPT',
    blurb: 'A festival, a beach, and a field that will not end.',
  },
  montecarlo: {
    name: 'Monte Carlo',
    venue: 'the Super High Roller',
    blurb: 'Where the buy-ins stop being a number and start being a statement.',
  },
  vegas: {
    name: 'Las Vegas',
    venue: 'the WSOP',
    blurb: 'Six weeks, a hundred bracelets, and the only summer that counts.',
  },
}

/** What each business is called. Prices are not here on purpose. */
export const ASSET_COPY: Record<string, { name: string; blurb: string; perk?: string }> = {
  'home-game-rake': {
    name: 'Rake share in the home game',
    blurb: 'A cut of every pot, in exchange for bringing the cards.',
  },
  'snack-table': {
    name: 'Snack table',
    blurb: 'Nobody leaves a game they can eat at.',
  },
  'dealer-school': {
    name: 'Dealer school',
    blurb: 'Teach the room to deal and the room runs without you.',
    perk: 'The game keeps paying an hour longer while you are away, per level.',
  },
  'staking-a-reg': {
    name: 'Staking a local reg',
    blurb: 'Half of somebody good, for half of what they make.',
    perk: 'Pays well on average and never the same twice.',
  },
  'montesino-float': {
    name: 'Montesino cash-game float',
    blurb: 'Money in the room, working whether you are in your seat or not.',
  },
  'satellite-mill': {
    name: 'Satellite mill',
    blurb: 'Sell seats to the thing everyone wants to be in.',
    perk: 'Holds your form up when you have been away, per level.',
  },

  // Rozvadov.
  'border-hotel': {
    name: 'Rooms above the card room',
    blurb: 'Nobody drives home from a border town at four in the morning.',
  },
  'rake-desk': {
    name: 'A rake desk of your own',
    blurb: 'One table in the corner, counted by somebody you trust.',
    perk: 'The desk keeps paying an hour longer while you are away, per level.',
  },
  'munich-bus': {
    name: 'The bus from Munich',
    blurb: 'Fill it and the game is good. Do not fill it and you drove a bus.',
    perk: 'Pays differently every week.',
  },

  // Barcelona.
  'beach-bar': {
    name: 'Beach bar',
    blurb: 'The festival ends at two. This does not.',
  },
  'ept-stable': {
    name: 'A stable at the EPT',
    blurb: 'Six players, six pieces, and one of them runs good.',
    perk: 'Swings hard enough to notice.',
  },
  'hospitality-suite': {
    name: 'Hospitality suite',
    blurb: 'Where the players you staked tell you how unlucky they were.',
    perk: 'Keeps your form from falling as far, per level.',
  },

  // Monte Carlo.
  'high-roller-piece': {
    name: 'A piece of a high roller',
    blurb: 'Ten percent of somebody playing for more than you have.',
    perk: 'The swingiest thing you can own.',
  },
  'yacht-game': {
    name: 'The game on the boat',
    blurb: 'No name on the door, because there is no door.',
  },
  'junket-desk': {
    name: 'Junket desk',
    blurb: 'Bring the players who do not read the structure sheet.',
    perk: 'Runs an hour longer unattended, per level.',
  },

  // Las Vegas.
  'series-stable': {
    name: 'Summer stable',
    blurb: 'Forty players, sixty events, one spreadsheet nobody enjoys.',
    perk: 'Pays differently every week.',
  },
  'bracelet-book': {
    name: 'Bracelet book',
    blurb: 'Take the other side of everybody who fancies their chances.',
  },
  'the-room': {
    name: 'The room itself',
    blurb: 'Not a seat in the game. The game.',
    perk: 'Holds your form up no matter how long you have been away, per level.',
  },
}

/** 0 to 4, as the database stores it. */
export const RANK_NAMES = ['Rail', 'Reg', 'Crusher', 'Pro', 'Governor'] as const

export type Rank = 0 | 1 | 2 | 3 | 4

/** What each rank asked for. Mirrors `private.circuit_rank` in 0003. */
export const RANK_REQUIREMENTS: readonly { earned: number; hands: number }[] = [
  { earned: 0, hands: 0 },
  { earned: 2_000, hands: 2_000 },
  { earned: 25_000, hands: 10_000 },
  { earned: 250_000, hands: 40_000 },
  { earned: 2_000_000, hands: 120_000 },
]

/** The lowest form can fall to with nothing bought to hold it up. */
export const FORM_FLOOR = 0.25

/** The most recent play can be worth. */
export const FORM_CEILING = 1.5

/** Hours of unattended income before the till is full. */
export const BASE_CAP_HOURS = 8

// ------------------------------------------------------------------ shapes --

export interface TownRow {
  town: string
  sort: number
  bbValue: number
  unlockNetWorth: number
  gateEdge: number
  gateSessions: number
}

export interface AssetRow {
  assetId: string
  town: string
  baseCost: number
  baseIncome: number
  maxLevel: number
  costStep: number
  incomeStep: number
  capHoursPerLevel: number
  formFloorPerLevel: number
  volatility: number
  sort: number
}

export interface Holding {
  assetId: string
  level: number
  spent: number
}

/** Everything `circuit_state()` says, in one object. */
export interface CircuitState {
  /** The EV wallet, which is the only purse this game has. */
  balance: number
  lifetimeEarned: number
  lifetimeHands: number
  town: string
  rank: number
  bbValue: number
  /** What the businesses pay an hour, before form and rank. */
  income: number
  form: number
  rankBonus: number
  /** What they actually pay an hour, all multipliers applied. */
  rate: number
  capHours: number
  /** Sitting in the till right now. */
  pending: number
  netWorth: number
  rollingEdge: number
  lastCollectedAt: string
  holdings: Holding[]
}

export interface BoardRow {
  userId: string
  /** The name they chose for a leaderboard, or '' if they never chose one. */
  name: string
  netWorth: number
  town: string
  rank: number
  quote: string
  avatarPath: string
}

/** What a finished round of a drill reports. */
export interface RecordedSession {
  paid: number
  /** '' when it counted, otherwise why it did not. */
  reason: string
}

// ----------------------------------------------------------------- parsing --

/**
 * A number, whatever the database sent.
 *
 * Postgres `numeric` arrives as a string, which matters more here than
 * anywhere else in the suite: every column in this game is money.
 */
function number(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0
  if (typeof value === 'string') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : 0
  }
  return 0
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function row(raw: unknown): Record<string, unknown> | null {
  if (typeof raw !== 'object' || raw === null) return null
  return raw as Record<string, unknown>
}

export function parseTown(raw: unknown): TownRow | null {
  const value = row(raw)
  if (value === null || text(value.town) === '') return null
  return {
    town: text(value.town),
    sort: number(value.sort),
    bbValue: number(value.bb_value),
    unlockNetWorth: number(value.unlock_net_worth),
    gateEdge: number(value.gate_edge),
    gateSessions: number(value.gate_sessions),
  }
}

export function parseAsset(raw: unknown): AssetRow | null {
  const value = row(raw)
  if (value === null || text(value.asset_id) === '') return null
  return {
    assetId: text(value.asset_id),
    town: text(value.town),
    baseCost: number(value.base_cost),
    baseIncome: number(value.base_income),
    // A nonsense ceiling would let the page offer a level that cannot be
    // bought, so a missing one reads as the single level it must have.
    maxLevel: Math.max(1, Math.round(number(value.max_level))),
    costStep: Math.max(1, number(value.cost_step)),
    incomeStep: Math.max(1, number(value.income_step)),
    capHoursPerLevel: number(value.cap_hours_per_level),
    formFloorPerLevel: number(value.form_floor_per_level),
    volatility: number(value.volatility),
    sort: number(value.sort),
  }
}

export function parseHolding(raw: unknown): Holding | null {
  const value = row(raw)
  if (value === null) return null
  const assetId = text(value.assetId !== undefined ? value.assetId : value.asset_id)
  if (assetId === '') return null
  return {
    assetId,
    level: Math.max(0, Math.round(number(value.level))),
    spent: number(value.spent),
  }
}

export function parseState(raw: unknown): CircuitState | null {
  const value = row(raw)
  if (value === null) return null
  const holdings = Array.isArray(value.holdings)
    ? value.holdings.map(parseHolding).filter((held): held is Holding => held !== null)
    : []
  return {
    balance: number(value.balance),
    lifetimeEarned: number(value.lifetime_earned),
    lifetimeHands: number(value.lifetime_hands),
    town: text(value.town) === '' ? 'bucharest' : text(value.town),
    rank: Math.max(0, Math.min(4, Math.round(number(value.rank)))),
    bbValue: number(value.bb_value),
    income: number(value.income),
    form: number(value.form),
    rankBonus: number(value.rank_bonus),
    rate: number(value.rate),
    capHours: number(value.cap_hours),
    pending: number(value.pending),
    netWorth: number(value.net_worth),
    rollingEdge: number(value.rolling_edge),
    lastCollectedAt: text(value.last_collected_at),
    holdings,
  }
}

export function parseBoardRow(raw: unknown): BoardRow | null {
  const value = row(raw)
  if (value === null || text(value.user_id) === '') return null
  return {
    userId: text(value.user_id),
    name: text(value.name),
    netWorth: number(value.net_worth),
    town: text(value.town),
    rank: Math.max(0, Math.min(4, Math.round(number(value.rank)))),
    quote: text(value.quote),
    avatarPath: text(value.avatar_path),
  }
}

export function parseRecorded(raw: unknown): RecordedSession {
  const value = row(Array.isArray(raw) ? raw[0] : raw)
  if (value === null) return { paid: 0, reason: 'unknown' }
  return { paid: number(value.paid), reason: text(value.reason) }
}

// ----------------------------------------------------------- the same maths --

/**
 * What the next level of an asset costs.
 *
 * `owned` is how many levels are already held, so 0 is the first purchase and
 * it costs the base price. Mirrors `circuit_buy` in 0003.
 */
export function costOf(asset: AssetRow, owned: number): number {
  const level = Math.max(0, Math.floor(owned))
  return round2(asset.baseCost * Math.pow(asset.costStep, level))
}

/** What a level of an asset pays an hour. */
export function incomeOf(asset: AssetRow, level: number): number {
  if (level <= 0) return 0
  return asset.baseIncome * Math.pow(asset.incomeStep, level - 1)
}

/** What a whole board pays an hour, before form and rank. */
export function incomeRate(
  holdings: readonly Holding[],
  assets: readonly AssetRow[],
): number {
  const byId = new Map(assets.map((asset) => [asset.assetId, asset]))
  let total = 0
  for (const held of holdings) {
    const asset = byId.get(held.assetId)
    if (asset) total += incomeOf(asset, held.level)
  }
  return total
}

/**
 * Form, from a rolling win rate.
 *
 * Mirrors `private.circuit_form`. The floor is the one thing a player can buy
 * their way out of, which is what the satellite mill is for.
 */
export function formMultiplier(rollingEdge: number, floor = FORM_FLOOR): number {
  const raw = Number.isFinite(rollingEdge) ? rollingEdge / PERFECT_EDGE : 0
  return Math.min(FORM_CEILING, Math.max(floor, raw))
}

/** The floor a board holds form up to. */
export function formFloor(
  holdings: readonly Holding[],
  assets: readonly AssetRow[],
): number {
  const byId = new Map(assets.map((asset) => [asset.assetId, asset]))
  let bonus = 0
  for (const held of holdings) {
    const asset = byId.get(held.assetId)
    if (asset) bonus += asset.formFloorPerLevel * held.level
  }
  return Math.min(0.6, FORM_FLOOR + bonus)
}

/** How long the drip runs unattended. Mirrors `private.circuit_cap_hours`. */
export function capHours(
  holdings: readonly Holding[],
  assets: readonly AssetRow[],
  rank: number,
): number {
  const byId = new Map(assets.map((asset) => [asset.assetId, asset]))
  let bonus = 0
  for (const held of holdings) {
    const asset = byId.get(held.assetId)
    if (asset) bonus += asset.capHoursPerLevel * held.level
  }
  return BASE_CAP_HOURS + Math.max(0, rank) + bonus
}

/**
 * What has accrued since a moment, capped.
 *
 * Used to tick the till upwards on screen between round trips. The database
 * works the same sum out again when the money is actually collected, from its
 * own clock, so a fast browser clock buys nothing.
 */
export function accrued(rate: number, sinceMs: number, hours: number): number {
  if (!Number.isFinite(rate) || rate <= 0) return 0
  if (!Number.isFinite(sinceMs) || sinceMs <= 0) return 0
  const capped = Math.min(sinceMs, Math.max(0, hours) * 3_600_000)
  return round2(rate * (capped / 3_600_000))
}

/** What a session at a town is worth. Mirrors `circuit_record`. */
export function payoutFor(edge: number, hands: number, bbValue: number): number {
  if (!Number.isFinite(edge) || !Number.isFinite(hands) || !Number.isFinite(bbValue)) return 0
  const held = Math.min(PERFECT_EDGE, Math.max(0, edge))
  return round2((held / 100) * Math.max(0, hands) * Math.max(0, bbValue))
}

/** Which rank a player has earned. Mirrors `private.circuit_rank`. */
export function rankFor(lifetimeEarned: number, lifetimeHands: number): Rank {
  for (let rank = RANK_REQUIREMENTS.length - 1; rank > 0; rank--) {
    const need = RANK_REQUIREMENTS[rank]
    if (lifetimeEarned >= need.earned && lifetimeHands >= need.hands) return rank as Rank
  }
  return 0
}

/** Net worth: the wallet plus everything spent out of it on the board. */
export function netWorth(balance: number, holdings: readonly Holding[]): number {
  let total = Number.isFinite(balance) ? balance : 0
  for (const held of holdings) total += Number.isFinite(held.spent) ? held.spent : 0
  return round2(total)
}

/**
 * Whether a town will let a player in, and what is missing if not.
 *
 * Both gates are reported rather than just the first, because "you need
 * another nine hundred dollars" and "you need to be playing better than this"
 * are different problems and a player hitting both should be told so.
 */
export interface TownGate {
  open: boolean
  needsNetWorth: number
  needsEdge: number
}

export function townGate(
  town: TownRow,
  here: TownRow | undefined,
  worth: number,
  rollingEdge: number,
): TownGate {
  // Going back is always allowed: see `circuit_travel`.
  if (here !== undefined && town.sort <= here.sort) {
    return { open: true, needsNetWorth: 0, needsEdge: 0 }
  }
  const needsNetWorth = Math.max(0, round2(town.unlockNetWorth - worth))
  const needsEdge =
    town.gateSessions > 0 ? Math.max(0, round2(town.gateEdge - rollingEdge)) : 0
  return { open: needsNetWorth === 0 && needsEdge === 0, needsNetWorth, needsEdge }
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

/** The holdings, by asset, so a shop row can find its own level. */
export function levelsByAsset(holdings: readonly Holding[]): Map<string, number> {
  return new Map(holdings.map((held) => [held.assetId, held.level]))
}
