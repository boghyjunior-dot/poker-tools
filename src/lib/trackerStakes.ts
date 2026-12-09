/**
 * What the log says you can sit down for, room by room.
 *
 * The Bankroll tool already answers this, but it asks you to type in your
 * roll, your ROI and your fee — three numbers the results log already knows,
 * and two of which nobody can honestly estimate about themselves. So this
 * feeds the same Kelly maths from the log instead, and the only things left
 * to assume are facts about the tournaments rather than about you.
 *
 * Per room, because money is not one pile: $40 on Coin Poker will not buy a
 * seat on GG, so a single recommendation off the combined roll would be the
 * one number you can never act on. The edge, though, stays pooled — ROI cut
 * five ways is five samples that each say nothing, and how well you play is
 * not a property of the cashier you play behind.
 */

import { entryCost, type EntryView } from './tracker'
import {
  growthRate,
  kellyFraction,
  outcomesFor,
  zeroGrowthFraction,
  type Outcome,
} from './kelly'
import { siteRolls, type SiteBankroll } from './siteBankrolls'

/** The tournaments being sized for, which the log does not record. */
export interface FieldAssumption {
  /** Runners in the sort of event this roll is for. */
  fieldSize: number
  /** Share of the field that gets paid, as a percentage. */
  paidPct: number
}

/**
 * A thousand runners paying the top 15%.
 *
 * The same starting point the Bankroll tool uses, so the two pages do not
 * quietly disagree, and roughly the shape of the online schedule these logs
 * come from.
 */
export const TYPICAL_FIELD: FieldAssumption = { fieldSize: 1000, paidPct: 15 }

/** One room's account, and the seat it supports. */
export interface RoomStake {
  /** The room, or the combined row's own label. */
  site: string
  /** What should be on that account now. */
  bankroll: number
  /** Growth-maximising buy-in. Too big to be sane, which is the point of it. */
  full: number
  /** Half Kelly: most of the growth, far less of the swing. */
  half: number
  /** Quarter Kelly, for an ROI you do not fully trust. */
  quarter: number
  /** Where growth stops. Above this the roll does not compound at all. */
  ceiling: number
  /** How many of the quarter-Kelly seat the account covers. */
  buyInsDeep: number
}

export interface StakeAdvice {
  /** One row per room that has money on it. */
  rooms: RoomStake[]
  /** Every balance added up, which assumes money can be moved between rooms. */
  combined: RoomStake
  /** ROI the log measured, pooled over every room. */
  roiPct: number
  /** Fee as a share of the buy-in, measured the same way. */
  feePct: number
  /** Tournaments behind the ROI. */
  count: number
  /** False when the log shows no edge, in which case Kelly stakes nothing. */
  hasEdge: boolean
  /** The Kelly share of a roll per entry, before any bankroll is applied. */
  fraction: number
}

/** The combined row's label, kept here so the page and the CSV agree. */
export const COMBINED = 'All rooms'

/**
 * Fee as a percentage of the buy-in, over the whole log.
 *
 * Measured rather than assumed because it moves the answer: the fee is part
 * of what every entry costs and therefore part of the bet, and GG's is
 * nothing like the 8% the Bankroll tool starts from.
 */
export function feePctOf(views: readonly EntryView[]): number {
  let buyIn = 0
  let fee = 0
  for (const view of views) {
    buyIn += Math.max(0, view.buyIn)
    fee += Math.max(0, view.fee)
  }
  return buyIn > 0 ? (fee / buyIn) * 100 : 0
}

/** ROI over the whole log, as a percentage of what was staked. */
export function roiPctOf(views: readonly EntryView[]): number {
  let staked = 0
  let profit = 0
  for (const view of views) {
    staked += entryCost(view)
    profit += view.profit
  }
  return staked > 0 ? (profit / staked) * 100 : 0
}

/**
 * Round a buy-in down, never up.
 *
 * The same rule the Bankroll and Kelly panels use, and for the same reason:
 * rounding 21.7 up to 22 names a seat the roll does not support, and a
 * recommendation that overshoots its own maths is worse than none.
 */
function floorBuyIn(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0
  if (value < 10) return Math.floor(value * 100) / 100
  return Math.floor(value)
}

function stakeFor(
  site: string,
  bankroll: number,
  fractions: { full: number; ceiling: number },
  feeMultiplier: number,
): RoomStake {
  const seat = (fraction: number) => floorBuyIn((bankroll * fraction) / feeMultiplier)
  const quarter = seat(fractions.full / 4)
  return {
    site,
    bankroll,
    full: seat(fractions.full),
    half: seat(fractions.full / 2),
    quarter,
    ceiling: seat(fractions.ceiling),
    buyInsDeep: quarter > 0 ? bankroll / (quarter * feeMultiplier) : 0,
  }
}

/**
 * The seat each room's balance supports, from the log's own edge.
 *
 * Rooms are taken from the balances rather than the results, so a room you
 * keep money on but have not played yet still gets an answer, and a room you
 * have emptied does not pretend to.
 */
export function adviseStakes(
  views: readonly EntryView[],
  rolls: readonly SiteBankroll[],
  field: FieldAssumption = TYPICAL_FIELD,
): StakeAdvice {
  const roiPct = roiPctOf(views)
  const feePct = feePctOf(views)
  const feeMultiplier = 1 + feePct / 100

  const { outcomes } = outcomesFor({
    bankroll: 0,
    roiPct,
    fieldSize: Math.max(2, Math.floor(field.fieldSize)),
    itmPct: Math.min(100, Math.max(0.01, field.paidPct)),
    feePct,
  })

  // The Kelly share of a roll does not depend on the size of the roll, so it
  // is solved once here and then read against each room's balance. Doing it
  // per room would be the same answer at more cost, and would invite the two
  // rows to disagree by rounding.
  const full = kellyFraction(outcomes)
  const fractions = { full, ceiling: zeroGrowthFraction(outcomes, full) }

  const accounts = siteRolls([...views], rolls)
  const rooms = accounts
    .filter((account) => account.balance > 0)
    .map((account) => stakeFor(account.site, account.balance, fractions, feeMultiplier))

  const total = accounts.reduce((sum, account) => sum + Math.max(0, account.balance), 0)

  return {
    rooms,
    combined: stakeFor(COMBINED, total, fractions, feeMultiplier),
    roiPct,
    feePct,
    count: views.length,
    hasEdge: full > 0,
    fraction: full,
  }
}

/**
 * Growth per tournament at a seat the player names, for checking a stake
 * against the log rather than against a rule of thumb.
 */
export function growthAt(
  outcomes: readonly Outcome[],
  bankroll: number,
  feePct: number,
  buyIn: number,
): number {
  if (!(bankroll > 0) || !(buyIn > 0)) return 0
  return growthRate(outcomes, (buyIn * (1 + Math.max(0, feePct) / 100)) / bankroll)
}
