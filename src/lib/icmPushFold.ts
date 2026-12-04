/**
 * Push/fold with the prize ladder counted: the same spots, valued in money.
 *
 * Chip EV answers "does this shove win chips", and near the money that is the
 * wrong question. Chips you win are worth less than chips you lose, so a
 * shove that gains chips on average can still lose money, and the gap is not
 * small — on a bubble it closes a range by twenty points or more. This layer
 * takes the spots and equities from `pushFold.ts` and prices every branch
 * through `icm.ts` instead of adding the chips up.
 *
 * Everything the chip layer assumes still applies, blockers and the
 * first-caller approximation included. Four more assumptions arrive with the
 * money, and all four are worth knowing:
 *
 * The table is the tournament. ICM needs every stack still in play, so the
 * seats dealt in are treated as the whole remaining field. At a final table
 * that is exactly true. Three tables out it is not, and the risk premium it
 * reports will read high, because the real field has hundreds of stacks
 * between hero and the pay jumps.
 *
 * Hero folding gives the blinds to the big blind. There is no cheap honest
 * answer to "what happens to the pot when hero passes" — the hand carries on
 * without hero and anyone left might win it. Heads-up, where hero folding is
 * the small blind passing, the big blind really does take it and this is
 * exact. Multiway it is an approximation, and it is the baseline every
 * decision is measured against, so it matters more than its size suggests.
 *
 * A chop is priced as half a win plus half a loss. The equity table stores
 * wins plus half the ties in one number and cannot separate them, and ICM is
 * not linear, so splitting the pot is worth very slightly less than this says.
 * Ties are rare enough that the error sits far below the table's own margin.
 *
 * The opponents' ranges are whatever you tell it they are. A calling range
 * that was worked out from chips is too wide for a bubble — the seat behind
 * has a risk premium too — so a chart drawn against one reads tighter than
 * the truth. The solver is the way out of that: it gives both sides their
 * premium at once.
 */

import { icmEquity } from './icm'
import { ALL_CELLS } from './matrix'
import { cellKey, type RankIndex } from '../types/poker'
import {
  CELL_COUNT,
  TABLE_MARGIN_PCT,
  cellIndex,
  equityVsRange,
  rangeFrequency,
} from './preflopEquityTable'
import {
  callPrice,
  foldOutGain,
  rangeWidthPct,
  type CallSpot,
  type NashOptions,
  type NashResult,
  type PushFoldSpot,
  type TableSeat,
} from './pushFold'

const TOTAL_COMBOS = 1326

interface Table {
  seats: TableSeat[]
  heroIndex: number
}

function tableOf(spot: { seats?: TableSeat[]; heroIndex?: number }): Table {
  const { seats, heroIndex } = spot
  if (!seats || heroIndex === undefined || heroIndex < 0 || heroIndex >= seats.length) {
    throw new Error('Prize equity needs the whole table: build the spot with buildSpot')
  }
  return { seats, heroIndex }
}

/** Every stack with its posted chips taken out, because those are in the pot. */
function behind(seats: readonly TableSeat[]): number[] {
  return seats.map((seat) => seat.stack - seat.posted)
}

function potOf(seats: readonly TableSeat[]): number {
  return seats.reduce((sum, seat) => sum + seat.posted, 0)
}

/**
 * Where the blinds go when hero passes.
 *
 * The big blind, who is always dealt in and is never hero in a shove spot.
 * Falling back to the last seat keeps a hand-built table from throwing.
 */
function bigBlindIndex(seats: readonly TableSeat[]): number {
  const at = seats.findIndex((seat) => seat.label === 'BB')
  return at === -1 ? seats.length - 1 : at
}

/**
 * The stacks every branch of a shove leaves behind.
 *
 * Worked out as chips rather than as equity, and valued afterwards, because
 * none of it depends on hero's cards: a spot has one set of outcomes and 169
 * hands share them. That is what keeps a 169-hand chart to a few dozen ICM
 * solves instead of a few hundred.
 */
export interface ShoveOutcomes {
  /** Hero passes. */
  heroFolds: number[]
  /** Hero shoves and nobody calls. */
  foldOut: number[]
  /** Seat `k` of `spot.opponents` calls and hero wins. */
  win: number[][]
  /** Seat `k` calls and hero loses. */
  lose: number[][]
}

export function shoveOutcomes(spot: PushFoldSpot): ShoveOutcomes {
  const { seats, heroIndex } = tableOf(spot)
  const base = behind(seats)
  const pot = potOf(seats)
  const gain = foldOutGain(spot)

  const heroFolds = [...base]
  heroFolds[bigBlindIndex(seats)] += pot

  const foldOut = [...base]
  foldOut[heroIndex] += pot

  const win: number[][] = []
  const lose: number[][] = []

  spot.opponents.forEach((opponent, k) => {
    // The opponents are the seats after hero, in order, so this is where the
    // caller sits at the table.
    const at = heroIndex + 1 + k
    const committed = Math.min(spot.heroStack, opponent.stack)
    const dead = gain - opponent.posted
    const prize = 2 * committed + dead

    const won = [...base]
    won[heroIndex] = spot.heroStack - committed + prize
    won[at] = opponent.stack - committed
    win.push(won)

    const lost = [...base]
    lost[heroIndex] = spot.heroStack - committed
    lost[at] = opponent.stack + committed + dead
    lose.push(lost)
  })

  return { heroFolds, foldOut, win, lose }
}

/** What each branch of a shove is worth to one player, as a share of the pool. */
export interface ShoveValues {
  fold: number
  foldOut: number
  win: number[]
  lose: number[]
}

/**
 * Price the branches for one player — hero unless told otherwise.
 *
 * Any seat can be asked, which is what makes a solve possible: the player
 * behind needs their own numbers to work out what they can call with, and
 * their numbers come from the very same outcomes.
 */
export function shoveValues(
  spot: PushFoldSpot,
  payouts: readonly number[],
  player?: number,
): ShoveValues {
  const { heroIndex } = tableOf(spot)
  const seat = player ?? heroIndex
  const outcomes = shoveOutcomes(spot)
  const value = (stacks: number[]) => icmEquity(stacks, payouts)[seat]

  return {
    fold: value(outcomes.heroFolds),
    foldOut: value(outcomes.foldOut),
    win: outcomes.win.map(value),
    lose: outcomes.lose.map(value),
  }
}

export interface IcmShoveEv {
  /** Prize equity shoving gains over folding, in points of the pool. */
  evPool: number
  foldOutPct: number
  equityWhenCalledPct: number
  calledPct: number
  /** How much of `evPool` is the equity table's own accuracy. */
  evMarginPool: number
}

/**
 * What shoving one hand is worth in money.
 *
 * The shape is the chip-EV formula with prize equity in place of chips, and
 * folding subtracted rather than assumed to be zero — under ICM passing is
 * worth something definite, and it is usually worth a lot.
 */
export function icmShoveEv(
  hero: number,
  spot: PushFoldSpot,
  callRanges: readonly Float64Array[],
  values: ShoveValues,
): IcmShoveEv {
  let reachedPct = 1
  let ev = 0
  let calledWeight = 0
  let calledEquity = 0
  let margin = 0

  for (let seat = 0; seat < spot.opponents.length; seat++) {
    const range = callRanges[seat]
    const calls = range ? rangeFrequency(hero, range) : 0
    const firstCaller = reachedPct * calls

    if (firstCaller > 0) {
      const equity = equityVsRange(hero, range) / 100
      const win = values.win[seat]
      const lose = values.lose[seat]
      ev += firstCaller * (equity * win + (1 - equity) * lose)
      calledWeight += firstCaller
      calledEquity += firstCaller * equity
      margin += firstCaller * Math.abs(win - lose) * (TABLE_MARGIN_PCT / 100)
    }

    reachedPct *= 1 - calls
  }

  ev += reachedPct * values.foldOut

  return {
    evPool: ev - values.fold,
    foldOutPct: reachedPct * 100,
    equityWhenCalledPct: calledWeight > 0 ? (calledEquity / calledWeight) * 100 : 0,
    calledPct: (1 - reachedPct) * 100,
    evMarginPool: margin,
  }
}

export interface IcmShoveCell extends IcmShoveEv {
  key: string
  label: string
  row: number
  col: number
  index: number
  combos: number
  shove: boolean
  marginal: boolean
}

export interface IcmShoveChart {
  cells: IcmShoveCell[]
  shovePct: number
  shoveCombos: number
  marginalCombos: number
  values: ShoveValues
  /** What hero gives up by folding, as a share of the pool: the baseline. */
  foldValue: number
  bestFold: IcmShoveCell | null
  worstShove: IcmShoveCell | null
}

/** Every hand's shove in money, and the range that comes out of it. */
export function icmShoveChart(
  spot: PushFoldSpot,
  callRanges: readonly Float64Array[],
  payouts: readonly number[],
): IcmShoveChart {
  const values = shoveValues(spot, payouts)
  let shoveCombos = 0
  let marginalCombos = 0

  const cells: IcmShoveCell[] = ALL_CELLS.map((cell) => {
    const index = cellIndex(cell.row, cell.col)
    const ev = icmShoveEv(index, spot, callRanges, values)
    const shove = ev.evPool > 0
    const marginal = Math.abs(ev.evPool) <= ev.evMarginPool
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

  const byEv = [...cells].sort((a, b) => a.evPool - b.evPool)

  return {
    cells,
    shovePct: (shoveCombos / TOTAL_COMBOS) * 100,
    shoveCombos,
    marginalCombos,
    values,
    foldValue: values.fold,
    worstShove: byEv.find((cell) => cell.shove) ?? null,
    bestFold: [...byEv].reverse().find((cell) => !cell.shove) ?? null,
  }
}

/** What calling a shove is worth, in money, before hero's cards are dealt. */
export interface CallValues {
  fold: number
  win: number
  lose: number
}

export function callValues(
  spot: CallSpot,
  payouts: readonly number[],
  player?: number,
): CallValues {
  const { seats, heroIndex } = tableOf(spot)
  const shoverIndex = spot.shoverIndex
  if (shoverIndex === undefined || shoverIndex < 0 || shoverIndex >= seats.length) {
    throw new Error('Prize equity needs to know who shoved: build the spot with buildCallSpot')
  }

  const seat = player ?? heroIndex
  const base = behind(seats)
  const pot = potOf(seats)
  const committed = Math.min(spot.heroStack, spot.shove)
  const prize = 2 * committed + spot.deadChips

  // Hero passes and the shove takes the blinds uncontested.
  const folded = [...base]
  folded[shoverIndex] += pot

  const won = [...base]
  won[heroIndex] = spot.heroStack - committed + prize
  won[shoverIndex] = seats[shoverIndex].stack - committed

  const lost = [...base]
  lost[heroIndex] = spot.heroStack - committed
  lost[shoverIndex] = seats[shoverIndex].stack + committed + spot.deadChips

  const value = (stacks: number[]) => icmEquity(stacks, payouts)[seat]
  return { fold: value(folded), win: value(won), lose: value(lost) }
}

export interface IcmCallPrice {
  /** The chip-EV break-even, for comparison. */
  chipRequiredEquityPct: number
  /** What the call needs once the ladder is counted. */
  requiredEquityPct: number
  /** The difference, in points of equity: the risk premium. */
  riskPremiumPct: number
  /**
   * The bubble factor: equity risked per chip against equity gained per
   * chip. One means chips and money agree, so the pot odds are the whole
   * story. Two means a chip lost costs twice what a chip won pays, which is
   * what a bubble feels like. Infinite means winning the pot pays nothing
   * at all, which is what sitting above a satellite seat feels like.
   *
   * Normalised against the chip price on purpose, so the number is the one
   * everybody quotes rather than a raw ratio that reads as 0.76 in a spot
   * where chips and money agree perfectly.
   */
  bubbleFactor: number
  values: CallValues
}

/**
 * The price of a call in equity rather than in chips.
 *
 * Calling is indifferent where `eq x win + (1 - eq) x lose = fold`, so the
 * equity it needs is `(fold - lose) / (win - lose)`. In chips that
 * rearranges to the pot odds everybody knows; in money the ladder pulls
 * `fold` up towards `win` and the answer climbs with it.
 */
export function icmCallPrice(spot: CallSpot, payouts: readonly number[]): IcmCallPrice {
  const price = callPrice(spot)
  const chip = price.requiredEquityPct
  const values = callValues(spot, payouts)
  const spread = values.win - values.lose

  // Nothing to play for: no payouts, or a structure where the hand cannot
  // change what hero takes home. Chips are then the only thing left to say.
  if (spread <= 0) {
    return {
      chipRequiredEquityPct: chip,
      requiredEquityPct: chip,
      riskPremiumPct: 0,
      bubbleFactor: 1,
      values,
    }
  }

  const required = Math.min(100, Math.max(0, ((values.fold - values.lose) / spread) * 100))

  // Chips hero risks against chips hero stands to win, both measured from
  // folding. The bubble factor is how much more the first costs in money
  // than the second pays.
  const risked = price.toCall
  const won = price.pot - price.toCall
  const costPerChip = risked > 0 ? (values.fold - values.lose) / risked : 0
  const payPerChip = won > 0 ? (values.win - values.fold) / won : 0

  return {
    chipRequiredEquityPct: chip,
    requiredEquityPct: required,
    riskPremiumPct: required - chip,
    bubbleFactor: payPerChip > 0 ? costPerChip / payPerChip : Number.POSITIVE_INFINITY,
    values,
  }
}

export interface IcmCallCell {
  key: string
  label: string
  row: number
  col: number
  index: number
  combos: number
  equityPct: number
  /** Prize equity calling gains over folding, in points of the pool. */
  evPool: number
  call: boolean
  marginal: boolean
}

export interface IcmCallChart {
  cells: IcmCallCell[]
  price: IcmCallPrice
  callPct: number
  callCombos: number
  marginalCombos: number
  /** How much narrower the money is than the chips, in points of range. */
  chipCallPct: number
}

/** Which hands call a shove once the ladder is priced in. */
export function icmCallChart(
  spot: CallSpot,
  shoveRange: Float64Array,
  payouts: readonly number[],
): IcmCallChart {
  const price = icmCallPrice(spot, payouts)
  const spread = price.values.win - price.values.lose
  let callCombos = 0
  let chipCombos = 0
  let marginalCombos = 0

  const cells: IcmCallCell[] = ALL_CELLS.map((cell) => {
    const index = cellIndex(cell.row, cell.col)
    const equityPct = equityVsRange(index, shoveRange)
    const equity = equityPct / 100
    const call = equityPct >= price.requiredEquityPct
    const marginal = Math.abs(equityPct - price.requiredEquityPct) <= TABLE_MARGIN_PCT
    if (call) callCombos += cell.combos
    if (equityPct >= price.chipRequiredEquityPct) chipCombos += cell.combos
    if (marginal) marginalCombos += cell.combos
    return {
      key: cellKey(cell.row as RankIndex, cell.col as RankIndex),
      label: cell.label,
      row: cell.row,
      col: cell.col,
      index,
      combos: cell.combos,
      equityPct,
      evPool: equity * spread + price.values.lose - price.values.fold,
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
    chipCallPct: (chipCombos / TOTAL_COMBOS) * 100,
  }
}

/**
 * Solve the spot in money: both sides with their own risk premium.
 *
 * This is the number people actually want from an ICM tool, and the reason
 * is the thing a one-sided chart cannot show. Hero tightens because busting
 * costs more than doubling pays. But the player behind tightens for the very
 * same reason, and a tighter caller is exactly what makes shoving wider
 * profitable again. The two pull in opposite directions and only a solve
 * says where they stop — which, near a bubble, is usually hero shoving
 * nearly as wide as in chips while the big blind calls far tighter.
 *
 * Iterated best response rather than a proof of convergence, and the
 * difference is honest: in chips, push/fold heads-up is zero-sum and
 * fictitious play is guaranteed. In money it is only zero-sum when the two
 * players are the whole tournament, because any stack sitting out gains
 * equity whenever either of them busts. With folded seats at the table the
 * game is merely close to zero-sum, so this iterates the same way and
 * reports its drift instead of claiming it has finished.
 */
export function icmNash(
  spot: PushFoldSpot,
  payouts: readonly number[],
  options: NashOptions = {},
): NashResult {
  if (spot.opponents.length !== 1) {
    throw new Error('Nash needs exactly one player behind')
  }

  const { heroIndex } = tableOf(spot)
  const callerIndex = heroIndex + 1
  const rounds = Math.max(1, Math.floor(options.rounds ?? 400))

  const heroValues = shoveValues(spot, payouts)
  const callerValues = shoveValues(spot, payouts, callerIndex)

  // Hero winning is the caller losing, so the caller's branches are the same
  // outcomes read from the other chair.
  const callerFold = callerValues.foldOut
  const callerWins = callerValues.lose[0]
  const callerLoses = callerValues.win[0]
  const callerSpread = callerWins - callerLoses
  const callerRequired = callerSpread > 0 ? ((callerFold - callerLoses) / callerSpread) * 100 : 100

  const shoveRange = new Float64Array(CELL_COUNT).fill(1)
  const callRange = new Float64Array(CELL_COUNT)
  const nextShove = new Float64Array(CELL_COUNT)
  const nextCall = new Float64Array(CELL_COUNT)

  let drift = 0
  for (let round = 0; round < rounds; round++) {
    for (let hero = 0; hero < CELL_COUNT; hero++) {
      nextShove[hero] = icmShoveEv(hero, spot, [callRange], heroValues).evPool > 0 ? 1 : 0
      nextCall[hero] = equityVsRange(hero, shoveRange) >= callerRequired ? 1 : 0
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
