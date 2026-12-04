/**
 * Shove or fold, and what it is worth.
 *
 * Short-stacked tournament play collapses to one decision — all in or pass —
 * and that is the decision this answers, hand by hand, as chips rather than
 * as a chart somebody else solved at stack depths and antes that were not
 * yours. Everything here is chip EV, and stays chip EV: a bubble factor
 * multiplies the risk side of a number that has to be right first. The ICM
 * layer sits on top of this one in `icmPushFold.ts`, reading the same spots
 * and the same equities, so the two can be read against each other and the
 * difference between them is visible rather than baked in.
 *
 * Two things are modelled, and both are worth saying out loud.
 *
 * The first is that the hand ends heads-up. With several players behind, the
 * chance that two of them call is real and this treats the pot as hero
 * against whoever calls first. The probabilities are exact — they sum to one,
 * because "first caller" partitions the possibilities — but the money is
 * optimistic by whatever the overcalls would have cost. At the stack depths
 * push/fold is for, with one or two players behind, that gap is small; six
 * players behind and loose ranges is where it stops being small.
 *
 * The second is that blockers count. Holding an ace halves the aces an
 * opponent can wake up with, and at ten big blinds that is not a rounding
 * error — it is the reason A2o shoves where K9o does not. So every frequency
 * here is worked out with hero's own two cards already out of the deck.
 */

import { ALL_CELLS } from './matrix'
import { cellKey, type RankIndex } from '../types/poker'
import { POSITIONS, type Position } from './preflopCharts'
import {
  CELL_COUNT,
  TABLE_MARGIN_PCT,
  cellIndex,
  equityVsRange,
  rangeFrequency,
} from './preflopEquityTable'

const TOTAL_COMBOS = 1326

/**
 * One seat at the table, whether or not it still has a decision to make.
 *
 * Chip EV only needs the seats behind hero; prize equity needs all of them,
 * because what a stack is worth depends on every other stack in the
 * tournament. So the spot carries the whole table and the chip-EV engine
 * ignores most of it.
 */
export interface TableSeat {
  label: string
  /** Chips behind plus anything posted, in big blinds. */
  stack: number
  /** Blind and ante already in the middle, in big blinds. */
  posted: number
}

/** One opponent still to act, with the stack and the money already posted. */
export interface PushFoldOpponent {
  label: string
  /** Chips behind plus anything posted, in big blinds. */
  stack: number
  /** Blind and ante already in the middle, in big blinds. */
  posted: number
}

/** A shove spot: hero, the seats left to act, and the dead money. */
export interface PushFoldSpot {
  heroStack: number
  heroPosted: number
  /** Blinds and antes from seats that have folded or that never act. */
  deadChips: number
  /** Seats still to act, in the order they act. */
  opponents: PushFoldOpponent[]
  /**
   * Every seat dealt in, in acting order, for the layers that need to value
   * the table rather than just play the pot. Optional because a spot written
   * by hand to check some arithmetic is still a perfectly good spot, and
   * nothing in chip EV reads it.
   */
  seats?: TableSeat[]
  /** Where hero sits in `seats`. */
  heroIndex?: number
}

export type AnteMode = 'bb' | 'each' | 'none'

export interface SpotConfig {
  /** Seats dealt in, 2 to 8. */
  players: number
  heroPosition: Position
  heroStack: number
  /** Stack per seat in big blinds; a seat left out matches hero. */
  stacks?: Partial<Record<Position, number>>
  /** Total ante in the pot, in big blinds. */
  ante: number
  anteMode: AnteMode
}

/** The seats dealt in, shortest table taking the latest positions. */
export function activeSeats(players: number): Position[] {
  const count = Math.min(POSITIONS.length, Math.max(2, Math.floor(players)))
  return POSITIONS.slice(POSITIONS.length - count)
}

/** Seats hero can shove from: everybody except the big blind, who acts last. */
export function shovingSeats(players: number): Position[] {
  return activeSeats(players).filter((seat) => seat !== 'BB')
}

/** Blind posted by a seat, in big blinds. */
function blindFor(seat: Position): number {
  if (seat === 'SB') return 0.5
  if (seat === 'BB') return 1
  return 0
}

/**
 * Turn a table into a spot.
 *
 * Everyone before hero has folded, which is what push/fold means: their
 * antes stay in the middle as dead money and their blinds, if they posted
 * any, go with them. Everyone after hero is still live and gets to act in
 * order.
 */
export function buildSpot(config: SpotConfig): PushFoldSpot {
  const seats = activeSeats(config.players)
  const heroAt = seats.indexOf(config.heroPosition)
  if (heroAt === -1) throw new Error(`${config.heroPosition} is not dealt in at ${seats.length} seats`)
  if (config.heroPosition === 'BB') throw new Error('The big blind has nobody left to shove into')

  const ante = Math.max(0, config.ante)
  const anteFor = (seat: Position): number => {
    if (ante === 0 || config.anteMode === 'none') return 0
    if (config.anteMode === 'bb') return seat === 'BB' ? ante : 0
    return ante / seats.length
  }

  const stackFor = (seat: Position): number => {
    const named = config.stacks?.[seat]
    return named !== undefined && named > 0 ? named : config.heroStack
  }

  const postedFor = (seat: Position): number => blindFor(seat) + anteFor(seat)

  return {
    heroStack: config.heroStack,
    heroPosted: postedFor(config.heroPosition),
    deadChips: seats.slice(0, heroAt).reduce((sum, seat) => sum + postedFor(seat), 0),
    opponents: seats.slice(heroAt + 1).map((seat) => ({
      label: seat,
      stack: stackFor(seat),
      posted: postedFor(seat),
    })),
    seats: seats.map((seat) => ({
      label: seat,
      stack: stackFor(seat),
      posted: postedFor(seat),
    })),
    heroIndex: heroAt,
  }
}

/** Everything hero wins by shoving and getting through, in big blinds. */
export function foldOutGain(spot: PushFoldSpot): number {
  return spot.deadChips + spot.opponents.reduce((sum, opponent) => sum + opponent.posted, 0)
}

export interface ShoveEv {
  /** EV of shoving measured against folding, in big blinds. */
  evBb: number
  /** Chance every opponent folds, with hero's blockers counted. */
  foldOutPct: number
  /** Equity against whoever calls, averaged over who that turns out to be. */
  equityWhenCalledPct: number
  /** Chance somebody calls. */
  calledPct: number
  /** How much of `evBb` is the table's own accuracy rather than the spot. */
  evMarginBb: number
}

/**
 * What shoving one hand is worth.
 *
 * Folding is zero, so the sign is the decision and the size is how much the
 * decision is worth. Measuring it this way rather than as the change in stack
 * means a blind hero has already posted does not quietly make every shove
 * look better than passing.
 */
export function shoveEv(
  hero: number,
  spot: PushFoldSpot,
  callRanges: readonly Float64Array[],
): ShoveEv {
  const gain = foldOutGain(spot)
  let reachedPct = 1
  let ev = 0
  let calledWeight = 0
  let calledEquity = 0
  let margin = 0

  for (let seat = 0; seat < spot.opponents.length; seat++) {
    const opponent = spot.opponents[seat]
    const range = callRanges[seat]
    const calls = range ? rangeFrequency(hero, range) : 0

    // Hero is called by whoever acts first among the callers. Every later
    // seat is treated as folding, which is where the overcalls go missing.
    const firstCaller = reachedPct * calls
    if (firstCaller > 0) {
      const committed = Math.min(spot.heroStack, opponent.stack)
      const pot = 2 * committed + (gain - opponent.posted)
      const equity = equityVsRange(hero, range) / 100
      ev += firstCaller * (equity * pot - committed)
      calledWeight += firstCaller
      calledEquity += firstCaller * equity
      margin += firstCaller * pot * (TABLE_MARGIN_PCT / 100)
    }
    reachedPct *= 1 - calls
  }

  ev += reachedPct * gain

  return {
    evBb: ev + spot.heroPosted,
    foldOutPct: reachedPct * 100,
    equityWhenCalledPct: calledWeight > 0 ? (calledEquity / calledWeight) * 100 : 0,
    calledPct: (1 - reachedPct) * 100,
    evMarginBb: margin,
  }
}

export interface ShoveCell extends ShoveEv {
  key: string
  label: string
  row: number
  col: number
  index: number
  combos: number
  shove: boolean
  /** True when the table's accuracy cannot separate the hand from break-even. */
  marginal: boolean
}

export interface ShoveChart {
  cells: ShoveCell[]
  /** Combo-weighted share of all 1,326 hands that shove. */
  shovePct: number
  shoveCombos: number
  /** Combos the table cannot separate from break-even either way. */
  marginalCombos: number
  foldOutGain: number
  /** Best hand to fold and worst hand to shove, for the summary line. */
  bestFold: ShoveCell | null
  worstShove: ShoveCell | null
}

/** Every hand's shove EV, and the range that comes out of it. */
export function shoveChart(
  spot: PushFoldSpot,
  callRanges: readonly Float64Array[],
): ShoveChart {
  let shoveCombos = 0
  let marginalCombos = 0

  const cells: ShoveCell[] = ALL_CELLS.map((cell) => {
    const index = cellIndex(cell.row, cell.col)
    const ev = shoveEv(index, spot, callRanges)
    const shove = ev.evBb > 0
    const marginal = Math.abs(ev.evBb) <= ev.evMarginBb
    if (shove) shoveCombos += cell.combos
    if (marginal) marginalCombos += cell.combos
    return {
      ...ev,
      key: cellKey(cell.row as RankIndex, cell.col as RankIndex),
      label: cell.label,
      row: cell.row,
      col: cell.col,
      index,
      combos: cell.combos,
      shove,
      marginal,
    }
  })

  const byEv = [...cells].sort((a, b) => a.evBb - b.evBb)
  const worstShove = byEv.find((cell) => cell.shove) ?? null
  const bestFold = [...byEv].reverse().find((cell) => !cell.shove) ?? null

  return {
    cells,
    shovePct: (shoveCombos / TOTAL_COMBOS) * 100,
    shoveCombos,
    marginalCombos,
    foldOutGain: foldOutGain(spot),
    bestFold,
    worstShove,
  }
}

/** A hero facing one shove: what it costs to call and what is in the middle. */
export interface CallSpot {
  heroStack: number
  heroPosted: number
  /** The shover's total commitment, in big blinds. */
  shove: number
  /** Chips in the middle that are neither hero's nor the shover's. */
  deadChips: number
  /** Every seat dealt in, in acting order; see `PushFoldSpot.seats`. */
  seats?: TableSeat[]
  heroIndex?: number
  shoverIndex?: number
}

export interface CallPrice {
  /** Hero's total commitment if calling, in big blinds. */
  committed: number
  /** Chips hero still has to put in. */
  toCall: number
  /** The pot hero is playing for, once called. */
  pot: number
  /** Equity the call needs to break even. */
  requiredEquityPct: number
}

export function callPrice(spot: CallSpot): CallPrice {
  const committed = Math.min(spot.heroStack, spot.shove)
  const pot = 2 * committed + spot.deadChips
  const toCall = Math.max(0, committed - spot.heroPosted)
  return {
    committed,
    toCall,
    pot,
    requiredEquityPct: pot > 0 ? (toCall / pot) * 100 : 0,
  }
}

export interface CallSpotConfig {
  players: number
  heroPosition: Position
  /** Whoever shoved, which has to be a seat that acts before hero. */
  shoverPosition: Position
  heroStack: number
  shoverStack: number
  /** Stack per seat in big blinds; a seat left out matches hero. Only the
   * prize-equity layer reads the folded seats, but it needs them. */
  stacks?: Partial<Record<Position, number>>
  ante: number
  anteMode: AnteMode
}

/**
 * Turn a table into the spot hero faces when somebody has already shoved.
 *
 * Everyone but hero and the shover is folding, so every blind and ante they
 * posted is dead money in the pot — which is the whole reason the price is
 * worth working out rather than guessing. A big blind closing the action with
 * an ante and a folded small blind behind it is calling for a good deal less
 * than the raw stacks suggest.
 */
export function buildCallSpot(config: CallSpotConfig): CallSpot {
  const seats = activeSeats(config.players)
  const heroAt = seats.indexOf(config.heroPosition)
  const shoverAt = seats.indexOf(config.shoverPosition)
  if (heroAt === -1) throw new Error(`${config.heroPosition} is not dealt in at ${seats.length} seats`)
  if (shoverAt === -1) throw new Error(`${config.shoverPosition} is not dealt in at ${seats.length} seats`)
  if (shoverAt >= heroAt) throw new Error('The shover has to act before hero')

  const ante = Math.max(0, config.ante)
  const anteFor = (seat: Position): number => {
    if (ante === 0 || config.anteMode === 'none') return 0
    if (config.anteMode === 'bb') return seat === 'BB' ? ante : 0
    return ante / seats.length
  }
  const postedFor = (seat: Position): number => blindFor(seat) + anteFor(seat)

  const stackFor = (seat: Position): number => {
    if (seat === config.heroPosition) return config.heroStack
    if (seat === config.shoverPosition) return config.shoverStack
    const named = config.stacks?.[seat]
    return named !== undefined && named > 0 ? named : config.heroStack
  }

  return {
    heroStack: config.heroStack,
    heroPosted: postedFor(config.heroPosition),
    shove: config.shoverStack,
    deadChips: seats
      .filter((seat) => seat !== config.heroPosition && seat !== config.shoverPosition)
      .reduce((sum, seat) => sum + postedFor(seat), 0),
    seats: seats.map((seat) => ({
      label: seat,
      stack: stackFor(seat),
      posted: postedFor(seat),
    })),
    heroIndex: heroAt,
    shoverIndex: shoverAt,
  }
}

export interface CallCell {
  key: string
  label: string
  row: number
  col: number
  index: number
  combos: number
  equityPct: number
  /** EV of calling measured against folding, in big blinds. */
  evBb: number
  call: boolean
  marginal: boolean
}

export interface CallChart {
  cells: CallCell[]
  price: CallPrice
  callPct: number
  callCombos: number
  marginalCombos: number
}

/** Which hands call a shove, at the price the spot sets. */
export function callChart(spot: CallSpot, shoveRange: Float64Array): CallChart {
  const price = callPrice(spot)
  let callCombos = 0
  let marginalCombos = 0

  const cells: CallCell[] = ALL_CELLS.map((cell) => {
    const index = cellIndex(cell.row, cell.col)
    const equityPct = equityVsRange(index, shoveRange)
    const evBb = (equityPct / 100) * price.pot - price.committed + spot.heroPosted
    const call = equityPct >= price.requiredEquityPct
    const marginal = Math.abs(equityPct - price.requiredEquityPct) <= TABLE_MARGIN_PCT
    if (call) callCombos += cell.combos
    if (marginal) marginalCombos += cell.combos
    return {
      key: cellKey(cell.row as RankIndex, cell.col as RankIndex),
      label: cell.label,
      row: cell.row,
      col: cell.col,
      index,
      combos: cell.combos,
      equityPct,
      evBb,
      call,
      marginal,
    }
  })

  return {
    cells,
    price,
    callPct: (callCombos / TOTAL_COMBOS) * 100,
    callCombos,
    marginalCombos,
  }
}

/** How wide a flattened range is, as a share of all 1,326 combos. */
export function rangeWidthPct(range: Float64Array): number {
  let combos = 0
  for (const cell of ALL_CELLS) {
    combos += cell.combos * range[cellIndex(cell.row, cell.col)]
  }
  return (combos / TOTAL_COMBOS) * 100
}

export interface NashOptions {
  /** Rounds of fictitious play. The default settles well inside a percent. */
  rounds?: number
}

export interface NashResult {
  shoveRange: Float64Array
  callRange: Float64Array
  shovePct: number
  callPct: number
  rounds: number
  /** Biggest frequency still moving in the last round: how settled this is. */
  drift: number
}

/**
 * Solve the spot: the shoving range and the calling range that answer it.
 *
 * Push/fold with one player behind is a two-player zero-sum game — chips
 * only move between the two of them — so fictitious play converges to the
 * equilibrium. Each side best-responds to where the other has been on
 * average, with the step shrinking as 1/k, which is what stops the two
 * ranges chasing each other round in a circle forever.
 *
 * It needs the shipped equity table to be worth doing: a round is two best
 * responses, each 169 hands against 169 hands, and at table-lookup speed the
 * whole solve is a few million multiply-adds. Simulated per round instead, it
 * would be a minute of work for an answer nobody waits for.
 *
 * One opponent only, and that is a statement about the game rather than about
 * the implementation. With two players behind there is no single equilibrium
 * to report without saying how the seats behind coordinate. The ICM solver
 * next door stops at one opponent for the same reason, and not for want of
 * the money model.
 */
export function solveNash(spot: PushFoldSpot, options: NashOptions = {}): NashResult {
  if (spot.opponents.length !== 1) {
    throw new Error('Nash needs exactly one player behind')
  }

  const rounds = Math.max(1, Math.floor(options.rounds ?? 400))
  const opponent = spot.opponents[0]
  // Dead money from the caller's side is only what the folded seats left
  // behind. Hero's own blind is already inside the stack hero shoves, and
  // counting it again here would quietly sell the caller a cheaper price
  // than the one they are being offered.
  const price = callPrice({
    heroStack: opponent.stack,
    heroPosted: opponent.posted,
    shove: spot.heroStack,
    deadChips: spot.deadChips,
  })

  // Start from the extremes rather than from a guess: shove everything into a
  // caller who folds everything. Where it ends does not depend on this, but
  // starting somewhere plausible would make a bug look like convergence.
  const shoveRange = new Float64Array(CELL_COUNT).fill(1)
  const callRange = new Float64Array(CELL_COUNT)
  const nextShove = new Float64Array(CELL_COUNT)
  const nextCall = new Float64Array(CELL_COUNT)

  let drift = 0
  for (let round = 0; round < rounds; round++) {
    for (let hero = 0; hero < CELL_COUNT; hero++) {
      nextShove[hero] = shoveEv(hero, spot, [callRange]).evBb > 0 ? 1 : 0
      nextCall[hero] = equityVsRange(hero, shoveRange) >= price.requiredEquityPct ? 1 : 0
    }

    const step = 1 / (round + 2)
    drift = 0
    for (let hero = 0; hero < CELL_COUNT; hero++) {
      const shoveMove = step * (nextShove[hero] - shoveRange[hero])
      const callMove = step * (nextCall[hero] - callRange[hero])
      shoveRange[hero] += shoveMove
      callRange[hero] += callMove
      drift = Math.max(drift, Math.abs(shoveMove), Math.abs(callMove))
    }
  }

  return {
    shoveRange,
    callRange,
    shovePct: rangeWidthPct(shoveRange),
    callPct: rangeWidthPct(callRange),
    rounds,
    drift,
  }
}
