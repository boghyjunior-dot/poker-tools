/**
 * A preflop spot laid out as a table: who did what, for how much, with which
 * range and which bounty.
 *
 * The equity calculator takes a hero, some villains and a pot typed in by
 * hand. That is fine once you already know the pot, but the pot is the part
 * people get wrong — dead blinds get forgotten, antes get counted twice, and
 * the price ends up flattering the call. Here the seats are the input and the
 * pot is derived, so the price cannot disagree with the action.
 *
 * Hero has no action of their own. Hero is the seat being asked whether to
 * call, and the call is what it costs to match the largest bet from whatever
 * hero already has in — a blind, or an open that has just been raised.
 */

import {
  buildBountyBreakdown,
  requiredEquityPct,
  totalCapturableBountyChips,
  type BountyBreakdown,
} from './equityBounty'
import { formatMoney } from './formatNumber'
import type { RangeCellStates } from './equityRange'
import type { BoardCard } from '../types/poker'

export type TableSize = 6 | 8 | 9

export type Position =
  | 'UTG'
  | 'UTG+1'
  | 'UTG+2'
  | 'LJ'
  | 'HJ'
  | 'CO'
  | 'BTN'
  | 'SB'
  | 'BB'

/**
 * Seats in acting order, shortest table first.
 *
 * Short tables lose the earliest seats rather than the blinds, which is how a
 * table actually empties out.
 */
const SEATS_BY_SIZE: Record<TableSize, Position[]> = {
  6: ['LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'],
  8: ['UTG', 'UTG+1', 'LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'],
  9: ['UTG', 'UTG+1', 'UTG+2', 'LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'],
}

export function seatsForTable(size: TableSize): Position[] {
  return [...SEATS_BY_SIZE[size]]
}

/**
 * What a villain did. Hero has no action — see the module note.
 *
 * Folding does not take anything back. A seat that opened and then folded to
 * a re-raise leaves its open in the middle, and so does every seat that
 * called before someone shoved over the top: the chips are in the pot whether
 * or not the seat still is. That is why a fold carries a number like every
 * other action rather than being the absence of one.
 */
export type SeatAction = 'fold' | 'call' | 'raise' | 'shove'

export interface Seat {
  position: Position
  stack: number
  /** Bounty in tournament currency; only meaningful on villains. */
  bountyAmount: number
  action: SeatAction
  /**
   * Chips this seat has put in, when you know the number.
   *
   * null reads it off the action instead: a caller matches the bet, a shove
   * is the stack, a fold leaves its blind. Typing a number overrides that,
   * which is the only way to describe the spots the action alone cannot — a
   * seat that raised and then folded to a 3-bet has money in the middle that
   * no action name accounts for, and a limp-caller put in less than the raise
   * that came after them.
   */
  committed: number | null
  /** What a villain shoves, raises or calls with. Hero does not get one. */
  range: RangeCellStates
  /**
   * Hero's exact two cards, half-filled while the picker is open.
   *
   * Hero is a hand and villains are ranges on purpose: you always know your
   * own cards, and you never know theirs — a range for hero only invites
   * averaging over hands you are not actually holding.
   */
  hand?: [BoardCard | null, BoardCard | null] | null
  isHero: boolean
  /**
   * Whether this seat's action is a statement or just the default.
   *
   * A seat nobody has touched folds, because that is what a seat that has not
   * entered the pot does. But "folded" and "not yet spoken for" are different
   * things to read off a table, and only the difference makes a line out of a
   * set of actions: naming one seat's action settles every seat before it, and
   * this is what records that it has been settled.
   */
  acted: boolean
}

/**
 * The ante a structure charges each seat, as a share of the big blind.
 *
 * Ten per cent is the common default. An eight-handed table at 12.5% puts
 * exactly one big blind of antes in the middle. Twenty is the turbo and
 * hyper structure, where the dead money alone is worth opening for: eight
 * seats put in 1.6 big blinds before anybody has a hand.
 */
export const ANTE_OPTIONS = [0.1, 0.125, 0.2] as const
export type AntePct = (typeof ANTE_OPTIONS)[number]

/**
 * One number describes the level.
 *
 * The small blind is half the big blind and the ante is a share of it, so
 * asking for either separately only invites a level that could not exist.
 */
export interface Blinds {
  bigBlind: number
  antePct: number
}

/** Half the big blind, rounded to a whole chip the way a structure would. */
export function smallBlindOf(bigBlind: number): number {
  if (!Number.isFinite(bigBlind) || bigBlind <= 0) return 0
  return Math.round(bigBlind / 2)
}

/** What each seat antes, in chips. */
export function anteOf(blinds: Blinds): number {
  if (!Number.isFinite(blinds.bigBlind) || blinds.bigBlind <= 0) return 0
  if (!Number.isFinite(blinds.antePct) || blinds.antePct <= 0) return 0
  return Math.round(blinds.bigBlind * blinds.antePct)
}

export interface SeatView extends Seat {
  /** Chips this seat has put in, ante and dead blinds included. */
  contribution: number
  /** The part of that which was bet rather than forced — what sits in front. */
  inFront: number
  /** Ante this seat posted. Dead money: it buys no part of the current bet. */
  ante: number
  /** Blind this seat posted, which does count toward the bet. */
  blind: number
  /** Still in the hand and able to win it. */
  isActive: boolean
}

export interface SpotDerived {
  seats: SeatView[]
  hero: SeatView | null
  activeVillains: SeatView[]
  /** Largest amount any one seat has committed. */
  currentBet: number
  /** Everything in the middle before hero decides. */
  potBeforeCall: number
  heroCallAmount: number
  /** The pot hero is playing for, their own call included. */
  finalPot: number
  /** Chips that reached the middle from seats that folded. */
  deadChips: number
  /** Equity a call needs on pot odds alone. */
  requiredEquityPct: number
  /** The same threshold once bounties hero can actually win are counted. */
  requiredEquityWithBountyPct: number
  capturableBountyChips: number
  /**
   * The same money in big blinds, which is the unit a bounty is worth judging
   * in: "$2.50" means nothing at the table until you know it is six blinds.
   */
  capturableBountyBB: number
  /** Face value, in buy-in currency, of the bounties hero can actually win. */
  capturableBountyAmount: number
  bountyBreakdown: BountyBreakdown[]
  /** "3.2 : 1" — the price, the way it gets said out loud. */
  potOdds: string
  /** Things that stop the spot being calculable, in the order found. */
  problems: string[]
}

export function newSeat(position: Position, stack: number, bountyAmount = 0): Seat {
  return {
    position,
    stack,
    bountyAmount,
    action: 'fold',
    committed: null,
    range: {},
    hand: null,
    isHero: false,
    acted: false,
  }
}

/**
 * Empty the table of action, and of nothing else.
 *
 * The table is two things wearing one shape: a lineup — who is sitting there,
 * how deep, carrying what bounty — and a hand played out on it. Setting a new
 * hand up with the same lineup should not mean typing the stacks back in, so
 * this clears only the second: actions, the chips they put in, and the record
 * of having spoken. Stacks, bounties, ranges, hero's cards and which seat is
 * hero all survive, because none of them is something a seat did.
 */
export function clearActions(seats: Seat[]): Seat[] {
  return seats.map((seat) => ({
    ...seat,
    action: 'fold' as const,
    committed: null,
    acted: false,
  }))
}

/**
 * Move hero one seat round the table, chips and all.
 *
 * Two different things could be meant by "change my position", and they are
 * not the same spot. Handing hero the next seat and leaving the money where
 * it sits gives hero that seat's stack, which is somebody else's tournament:
 * the whole point of asking the question from the button instead of the big
 * blind is usually to ask it with the stack you actually have. So the player
 * moves rather than the badge. Hero carries their stack, their bounty, their
 * cards and whatever range they were given; the seat they land on carries
 * its own player's things back the other way. Nobody's chips are created or
 * lost, and every seat not involved is untouched.
 *
 * What does not travel is the action. An action belongs to a seat and not to
 * the player in it — preflop runs round the table once, so a shove from the
 * cutoff is not a shove from the big blind, and the big blind cannot have
 * open-raised into a pot the cutoff has not reached yet. Both seats involved
 * therefore come out unspoken for, which is what handing a seat over already
 * does elsewhere on this table. Everyone else keeps what they did.
 *
 * `step` is seats in acting order: +1 is the next seat to act, -1 the one
 * before. It wraps, because a table is a ring.
 */
export function moveHero(seats: readonly Seat[], step: number): Seat[] {
  const from = seats.findIndex((seat) => seat.isHero)
  // No hero, one seat, or standing still: nothing to move.
  if (from === -1 || seats.length < 2) return [...seats]
  const shift = Math.trunc(step) % seats.length
  if (shift === 0) return [...seats]

  const count = seats.length
  const to = (from + shift + count) % count

  // Nobody changes chairs: the button moves.
  //
  // This used to swap hero with whoever sat in the destination, which is two
  // players standing up and trading places. It moved chips across the felt —
  // the twenty-five thousand you had put in the big blind turned up on the
  // button — and because the table draws hero at the bottom, the swap also
  // spun every other card to a new spot on screen. Stepping one seat
  // redrew the whole table.
  //
  // A real table does not work that way. Everybody keeps their chair, their
  // chips and their bounty, and the button goes round, which gives everyone
  // a new position. So every player shifts by the same step: hero lands on
  // `to` still holding their own stack, and because the rotation moves the
  // hero anchor by exactly that step too, every card stays exactly where it
  // was on the felt. Only the position over each one changes.
  //
  // The action stays with the position rather than the player. "Button opens
  // and it is on me" is the spot being studied, and it should survive hero
  // walking round to ask it from one seat later.
  return seats.map((seat, index) => {
    const player = seats[(index - shift + count) % count]
    const moved: Seat = {
      ...seat,
      stack: player.stack,
      bountyAmount: player.bountyAmount,
      hand: player.hand ?? null,
      range: player.range,
      isHero: index === to,
    }
    // The seat hero leaves and the seat hero takes both start clean: hero
    // never carries a villain's open, and never leaves one behind.
    if (index === to || index === from) {
      return { ...moved, action: 'fold' as const, committed: null, acted: false }
    }
    return moved
  })
}

/**
 * Settle every seat that acts before this one.
 *
 * Preflop runs round the table once, so naming a seat's action says something
 * about everyone in front of it too: they are done, and since they put nothing
 * in, they folded. Seats already spoken for keep what they were given — an
 * open that this seat is now raising over is the point of the line, not a
 * leftover to tidy away. Seats behind are still to act and are left alone.
 *
 * `seats` is in acting order, so "before" is simply a lower index.
 */
export function settleSeatsBefore(seats: Seat[], index: number): Seat[] {
  return seats.map((seat, i) =>
    i < index && !seat.acted && !seat.isHero
      ? { ...seat, action: 'fold' as const, committed: null, acted: true }
      : seat,
  )
}

/**
 * What a seat puts up before anyone acts, split by what it buys.
 *
 * An ante is dead money: it goes to the middle and buys no part of the current
 * bet, so a big blind facing a raise still owes the raise less their blind
 * alone. Folding the ante into the blind would quietly discount every call
 * hero makes from the big blind, which is the most common spot there is.
 */
function forcedBets(position: Position, blinds: Blinds): { ante: number; blind: number } {
  const ante = anteOf(blinds)
  let blind = 0
  if (position === 'SB') blind = smallBlindOf(blinds.bigBlind)
  if (position === 'BB') blind = Math.max(0, blinds.bigBlind)
  return { ante, blind }
}

/**
 * The part of a seat's chips that counts toward matching the bet.
 *
 * Capped by what is left of the stack after the ante, because the ante has
 * already left it.
 */
function betPartOf(seat: Seat, ante: number, blind: number, currentBet: number): number {
  const room = Math.max(0, Math.max(0, seat.stack) - ante)
  const typed = seat.committed
  // A seat can never have less in than the blind it was forced to post.
  const atLeastBlind = (value: number) => Math.min(Math.max(value, blind), room)

  switch (seat.action) {
    case 'shove':
      return room
    case 'fold':
      // Chips put in before folding stay in the middle; the blind is the floor.
      return atLeastBlind(typed ?? blind)
    case 'raise':
      return atLeastBlind(typed ?? blind)
    case 'call':
      // A caller matches the bet it was facing — the largest one behind it in
      // the order — and not whatever the bet later becomes. Someone shoving
      // over the top does not reach back and take more off a seat that has
      // already called. A typed number says the exact figure instead, which is
      // what a limp-call needs.
      return atLeastBlind(typed ?? currentBet)
  }
}

/**
 * What hero already has in front of them.
 *
 * The blind by default, or whatever they typed — an open, a limp, a 3-bet.
 * Hero never "calls" in this model, so there is nothing here that tracks the
 * largest bet: hero's chips are the ones already committed, and the call is
 * priced from them.
 */
function heroBetPart(seat: Seat, ante: number, blind: number): number {
  const room = Math.max(0, Math.max(0, seat.stack) - ante)
  return Math.min(Math.max(seat.committed ?? blind, blind), room)
}

function formatOdds(reward: number, risk: number): string {
  if (risk <= 0 || !Number.isFinite(reward / risk)) return '—'
  return `${(reward / risk).toFixed(1)} : 1`
}

/**
 * Work the whole spot out from the seats.
 *
 * `buyIn` and `startingStack` are only needed to price bounties in chips; pass
 * zero for either and the bounty columns simply come out empty.
 */
export function deriveSpot(
  seats: Seat[],
  blinds: Blinds,
  buyIn: number,
  startingStack: number,
): SpotDerived {
  const problems: string[] = []

  const forced = seats.map((seat) => forcedBets(seat.position, blinds))

  // One pass round the table in acting order, carrying the bet as it stood at
  // each seat's turn. That running figure is what a caller matches: priced
  // against the final bet instead, a seat that called an open would have its
  // chips quietly dragged up by a shove three seats later, which is money it
  // never put in. A limped pot leaves the bet at the big blind.
  let facing = Math.max(0, blinds.bigBlind)
  let liveBet = Math.max(0, blinds.bigBlind)
  const betParts = seats.map((seat, index) => {
    const { ante, blind } = forced[index]
    const part = seat.isHero
      ? heroBetPart(seat, ante, blind)
      : betPartOf(seat, ante, blind, facing)

    // Everything on the table when the next seat speaks, folded or not: a seat
    // that opened and gave it up later was still the bet the seats behind it
    // had to answer at the time, and folding cannot reach forward and make
    // their calls smaller after the fact.
    facing = Math.max(facing, part)

    // What hero has to match is a different figure: only chips still being
    // asked for. A seat that folded left its money in the pot, but nobody is
    // owed it, so it is dead rather than a bet.
    const live = seat.isHero ? seat.committed !== null : seat.action !== 'fold'
    if (live) liveBet = Math.max(liveBet, part)

    return part
  })

  const currentBet = liveBet

  const views: SeatView[] = seats.map((seat, index) => {
    const { ante, blind } = forced[index]
    const betPart = betParts[index]
    return {
      ...seat,
      ante: Math.min(ante, Math.max(0, seat.stack)),
      blind,
      contribution: Math.min(ante, Math.max(0, seat.stack)) + betPart,
      inFront: betPart,
      isActive: seat.isHero || seat.action !== 'fold',
    }
  })

  const heroes = views.filter((seat) => seat.isHero)
  if (heroes.length === 0) problems.push('Pick which seat is yours.')
  if (heroes.length > 1) problems.push('Only one seat can be yours.')
  const hero = heroes.length === 1 ? heroes[0] : null

  const activeVillains = views.filter((seat) => !seat.isHero && seat.action !== 'fold')
  if (hero && activeVillains.length === 0) {
    problems.push('Nobody is in the hand with you — give a seat an action other than fold.')
  }

  const potBeforeCall = views.reduce((sum, seat) => sum + seat.contribution, 0)
  const deadChips = views
    .filter((seat) => !seat.isHero && seat.action === 'fold')
    .reduce((sum, seat) => sum + seat.contribution, 0)

  // What it costs to match the bet, from whatever hero already has in. The
  // ante is gone and buys nothing; the open does count, which is what makes
  // facing a 3-bet cost the difference rather than the whole raise.
  const heroCallAmount = hero
    ? Math.max(
        0,
        Math.min(currentBet, Math.max(0, Math.max(0, hero.stack) - hero.ante)) - hero.inFront,
      )
    : 0
  const finalPot = potBeforeCall + heroCallAmount

  if (hero && heroCallAmount === 0 && activeVillains.length > 0) {
    // Nothing to call has two quite different causes, and a reader who is
    // told the wrong one goes looking in the wrong place. Being all in
    // already is the one people arrive at by accident — a seat handed its
    // own shove — and is fixed on hero's own seat rather than the villains'.
    const heroRoom = Math.max(0, Math.max(0, hero.stack) - hero.ante)
    problems.push(
      hero.inFront >= heroRoom
        ? 'You are already all in, so there is nothing left to call.'
        : 'There is nothing to call — no seat has bet more than you have posted.',
    )
  }

  const bountyBreakdown = hero
    ? buildBountyBreakdown(
        buyIn,
        startingStack,
        hero.stack,
        activeVillains.map((seat) => ({ stack: seat.stack, bountyAmount: seat.bountyAmount })),
      )
    : []
  const capturableBountyChips = totalCapturableBountyChips(bountyBreakdown)
  // Only bounties on players hero covers: the rest are not hero's to win.
  const capturableBountyAmount = bountyBreakdown
    .filter((row) => row.covered)
    .reduce((sum, row) => sum + row.bountyAmount, 0)

  return {
    seats: views,
    hero,
    activeVillains,
    currentBet,
    potBeforeCall,
    heroCallAmount,
    finalPot,
    deadChips,
    requiredEquityPct: requiredEquityPct(heroCallAmount, finalPot),
    requiredEquityWithBountyPct: requiredEquityPct(
      heroCallAmount,
      finalPot,
      capturableBountyChips,
    ),
    capturableBountyChips,
    capturableBountyBB:
      blinds.bigBlind > 0 ? capturableBountyChips / blinds.bigBlind : 0,
    capturableBountyAmount,
    bountyBreakdown,
    potOdds: formatOdds(finalPot - heroCallAmount, heroCallAmount),
    problems,
  }
}

/** How amounts are shown: raw chips, or multiples of the big blind. */
export type AmountView = 'chips' | 'bb'

/**
 * One amount, in the chosen view.
 *
 * Big blinds keep one decimal until they are large enough that the fraction
 * stops meaning anything — nobody talks about a 112.4 BB stack, but the
 * difference between 8 BB and 8.5 BB is a different shove chart.
 */
export function formatAmount(chips: number, bigBlind: number, view: AmountView): string {
  if (view === 'bb' && bigBlind > 0) {
    const bb = chips / bigBlind
    const text =
      Math.abs(bb) >= 100 ? Math.round(bb).toLocaleString('en-US') : bb.toFixed(1).replace(/\.0$/, '')
    return `${text} BB`
  }
  return formatMoney(chips)
}

/**
 * The bounty a PKO seat starts with, read off the listed buy-in.
 *
 * A listed buy-in like 10.80 carries the 8% fee on top of the money that
 * plays (10.80 = 10 + 8%), and the starting bounty is a quarter of that net:
 * half the net funds the bounty pool, and half of a player's bounty is the
 * cash half a captor is actually paid. So 10.80 → 2.50, not 2.48 — the fee
 * comes off by division because it was added on top, not carved out.
 *
 * Only a default: rooms vary, and every seat's bounty stays editable.
 */
export function defaultBounty(listedBuyIn: number): number {
  if (!Number.isFinite(listedBuyIn) || listedBuyIn <= 0) return 0
  return Math.round((listedBuyIn / 1.08 / 4) * 100) / 100
}

/**
 * A chip amount at a new blind level, keeping the depth it had.
 *
 * Depth is what a stack actually means — 10 BB plays the same whatever the
 * chips say — so raising the level scales the chips rather than quietly
 * shortening everyone. Returns the amount untouched when either level is
 * missing, which is what a half-typed blind looks like.
 */
export function rescaleToBlind(chips: number, fromBigBlind: number, toBigBlind: number): number {
  if (!Number.isFinite(chips)) return 0
  if (!Number.isFinite(fromBigBlind) || fromBigBlind <= 0) return chips
  if (!Number.isFinite(toBigBlind) || toBigBlind <= 0) return chips
  return Math.round(chips * (toBigBlind / fromBigBlind))
}
