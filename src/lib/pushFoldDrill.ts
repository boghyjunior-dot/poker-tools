/**
 * Push or fold, a hundred times, with nothing on screen to read the answer
 * off.
 *
 * The chart next door tells you what every hand is worth. That is the right
 * tool for studying a spot and the wrong one for finding out whether you
 * would have got it right at the table, where the chart is not open. So a
 * drill is one hand, one stack, one seat and one question, and the number
 * arrives after you have committed to an answer.
 *
 * Nothing here decides anything. Every verdict comes from `shoveEv` in
 * `pushFold.ts` — the same engine, the same equity table and the same
 * opponents as the chart — so a hand the drill marks wrong is a hand the
 * chart folds, and the two can never come to disagree.
 *
 * What this module does own is which spots you are asked. A hand drawn
 * uniformly is an easy fold: at ten big blinds most of the matrix is not
 * close to the line, and being told that 72o folds ninety times teaches
 * nothing. So the draw is stratified over the stack depths and table sizes
 * the tool supports, and within each spot it leans hard on the hands sitting
 * nearest the break-even point — which are exactly the hands people get
 * wrong.
 *
 * A round is ten of them rather than a hundred. Nothing was taken out: every
 * depth, table size, seat and ante shape is still in the pool and still
 * drawn from. What changed is how much you are asked to sit through before
 * the score comes back, because a hundred-hand run is a twenty-minute
 * commitment that mostly gets abandoned half way, and a score you never see
 * teaches nothing at all. Ten is a coffee's worth, and the pool is big
 * enough that two rounds are never the same questions.
 */

import { pick, type Weighted } from './seededRandom'
import { RANKS, SUITS, type BoardCard, type RankIndex, type SuitId } from '../types/poker'
import { POSITIONS, type Position } from './preflopCharts'
import {
  buildSpot,
  shoveChart,
  shoveEv,
  shovingSeats,
  type AnteMode,
  type PushFoldSpot,
  type ShoveCell,
} from './pushFold'
import { callingRangeFor, cellIndexOf } from './pushFoldRanges'

/** A round: ten hands, which is what the page offers and what a run is. */
export const DRILL_SIZE = 10

/**
 * The depths a run covers.
 *
 * Push/fold is a short-stack decision, so this stops at twenty big blinds —
 * past that a shove stops being the only thing you could do. The four and
 * five big blind rungs are in because the lesson there is real, even though
 * it is "almost everything shoves": knowing that is as much a part of
 * playing a short stack as knowing where the line is at twelve.
 */
export const DRILL_STACKS: readonly number[] = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 17, 20]

/**
 * The table sizes a run covers, biggest first.
 *
 * The order matters, because a round does not always divide evenly between
 * them and the ones at the front of the list get the leftover. The big
 * tables want it: eight-handed has seven seats to cover and heads-up has
 * one, so dealing them the same number of hands asks about under the gun
 * once in a blue moon and about the small blind constantly.
 */
export const DRILL_TABLES: readonly number[] = [8, 6, 4, 3, 2]

/**
 * How the ante falls, when there is one.
 *
 * An ante moves the line more than anything else on the page — it is dead
 * money that pays for a shove — so a drill that never posts one leaves out
 * most of what makes a spot close. Both shapes put one big blind in the
 * middle; they differ in who paid it, which is what changes the price for
 * the seat closing the action.
 */
export const DRILL_ANTES: readonly Weighted<{ ante: number; anteMode: AnteMode }>[] = [
  { value: { ante: 0, anteMode: 'none' }, weight: 5 },
  { value: { ante: 1, anteMode: 'bb' }, weight: 3 },
  { value: { ante: 1, anteMode: 'each' }, weight: 2 },
]

/** How many of the closest-to-the-line hands count as the edge of a spot. */
export const EDGE_CELLS = 24

/** How often a hand is drawn from that edge rather than from the rest. */
export const EDGE_SHARE = 0.72

/** The table a question is asked about. */
export interface DrillSpot {
  players: number
  heroPosition: Position
  /** Hero's stack in big blinds; every other seat matches it. */
  heroStack: number
  /** Total ante in the pot, in big blinds. */
  ante: number
  anteMode: AnteMode
}

/** Which band of the chart a hand was drawn from, for the summary to report. */
export type DrillBand = 'edge' | 'clear'

/** One question: a spot, and the hand you are holding in it. */
export interface DrillHand {
  spot: DrillSpot
  /** The hand, written the way the matrix writes it: `A5s`, `KK`, `T9o`. */
  hand: string
  band: DrillBand
  /**
   * The suits to draw it in, high card first.
   *
   * A picture, not a fact: push/fold is answered per cell, so which two
   * spades A5s turns out to be changes nothing about the EV. It is dealt all
   * the same, because being shown two cards is how you are asked the
   * question at a table, and `A♠5♠` is read faster than `A5s`. Optional, so a
   * spot written by hand is still a spot — it gets {@link defaultSuits}.
   */
  suits?: [SuitId, SuitId]
}

export type DrillAnswer = 'push' | 'fold'

/** A run: the questions, and the answers given so far. */
export interface DrillRun {
  size: number
  hands: DrillHand[]
  said: DrillAnswer[]
}

const ANTE_MODES: readonly AnteMode[] = ['bb', 'each', 'none']

const SUIT_IDS: readonly SuitId[] = SUITS.map((suit) => suit.id)

/** The two ranks and whether they share a suit, from `A5s`, `KK` or `T9o`. */
export function readHand(label: string): { high: RankIndex; low: RankIndex; suited: boolean } | null {
  if (label.length < 2 || label.length > 3) return null
  const high = RANKS.indexOf(label[0] as (typeof RANKS)[number])
  const low = RANKS.indexOf(label[1] as (typeof RANKS)[number])
  if (high < 0 || low < 0 || high > low) return null
  const pair = high === low
  const tail = label.slice(2)
  if (pair ? tail !== '' : tail !== 's' && tail !== 'o') return null
  return { high: high as RankIndex, low: low as RankIndex, suited: tail === 's' }
}

/** Suits for a hand nobody dealt: the same two every time, and legal. */
export function defaultSuits(label: string): [SuitId, SuitId] {
  return readHand(label)?.suited ? ['s', 's'] : ['s', 'h']
}

/** Whether a pair of suits could be that hand: suited matches, the rest do not. */
export function suitsFit(label: string, suits: readonly SuitId[]): boolean {
  const read = readHand(label)
  if (!read || suits.length !== 2) return false
  if (!suits.every((suit) => SUIT_IDS.includes(suit))) return false
  return read.suited ? suits[0] === suits[1] : suits[0] !== suits[1]
}

/** Deal a hand its suits: one for the high card, then one the shape allows. */
export function dealSuits(label: string, random: () => number): [SuitId, SuitId] {
  const read = readHand(label)
  if (!read) return ['s', 'h']
  const first = SUIT_IDS[Math.min(SUIT_IDS.length - 1, Math.floor(random() * SUIT_IDS.length))]
  if (read.suited) return [first, first]
  const others = SUIT_IDS.filter((suit) => suit !== first)
  return [first, others[Math.min(others.length - 1, Math.floor(random() * others.length))]]
}

/** The question as two real cards, for a page that draws them. */
export function cardsOf(hand: DrillHand): [BoardCard, BoardCard] | null {
  const read = readHand(hand.hand)
  if (!read) return null
  const suits = hand.suits && suitsFit(hand.hand, hand.suits) ? hand.suits : defaultSuits(hand.hand)
  return [
    { rank: read.high, suit: suits[0] },
    { rank: read.low, suit: suits[1] },
  ]
}

/** The spot as the EV engine wants it. */
export function tableSpot(spot: DrillSpot): PushFoldSpot {
  return buildSpot({
    players: spot.players,
    heroPosition: spot.heroPosition,
    heroStack: spot.heroStack,
    ante: spot.ante,
    anteMode: spot.anteMode,
  })
}

/** The same, for a caller that would rather have nothing than an exception. */
export function tableSpotOrNull(spot: DrillSpot): PushFoldSpot | null {
  try {
    return tableSpot(spot)
  } catch {
    return null
  }
}

/** What the seats behind hero call a shove with. */
export function callRangesFor(spot: PushFoldSpot): Float64Array[] {
  return spot.opponents.map((opponent) => callingRangeFor(opponent.label as Position))
}

export interface DrillVerdict {
  /** What the chart does with the hand. */
  shove: boolean
  /** What shoving is worth against folding, in big blinds. */
  evBb: number
  /** How much of that is the equity table's own accuracy. */
  marginBb: number
  /** True when the table cannot separate the hand from break-even. */
  marginal: boolean
  foldOutPct: number
  equityWhenCalledPct: number
  calledPct: number
}

/** What the chart says about one question. */
export function verdictFor(hand: DrillHand): DrillVerdict | null {
  const index = cellIndexOf(hand.hand)
  const spot = tableSpotOrNull(hand.spot)
  if (index === null || !spot) return null
  const ev = shoveEv(index, spot, callRangesFor(spot))
  return {
    shove: ev.evBb > 0,
    evBb: ev.evBb,
    marginBb: ev.evMarginBb,
    marginal: Math.abs(ev.evBb) <= ev.evMarginBb,
    foldOutPct: ev.foldOutPct,
    equityWhenCalledPct: ev.equityWhenCalledPct,
    calledPct: ev.calledPct,
  }
}

/**
 * Which hand to ask about in a spot.
 *
 * Hands the equity table cannot separate from break-even are dropped
 * outright: marking somebody wrong for an answer the numbers themselves
 * cannot settle is not a question, it is a coin flip with a score attached.
 * What is left is sorted by how close it is to the line, and the draw comes
 * from the near end most of the time. The rest of the matrix is still in
 * there — a run with no obvious hands in it would be its own kind of
 * dishonest, because obvious hands are most of what you are dealt.
 *
 * Cells rather than combos: this asks about a hand, not about how often it
 * is dealt, and weighting by combos would turn a drill into twelve offsuit
 * questions for every pair.
 */
export function chooseCell(
  cells: readonly ShoveCell[],
  random: () => number,
): { hand: string; band: DrillBand } | null {
  const decided = cells.filter((cell) => !cell.marginal)
  if (decided.length === 0) return null

  const byCloseness = [...decided].sort((a, b) => Math.abs(a.evBb) - Math.abs(b.evBb))
  const edge = byCloseness.slice(0, EDGE_CELLS)
  const rest = byCloseness.slice(EDGE_CELLS)

  const takeEdge = rest.length === 0 || random() < EDGE_SHARE
  const pool = takeEdge ? edge : rest
  const cell = pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))]
  return { hand: cell.label, band: takeEdge ? 'edge' : 'clear' }
}

/** A copy, shuffled. Fisher-Yates, off the run's own random. */
function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const held = out[i]
    out[i] = out[j]
    out[j] = held
  }
  return out
}

/**
 * How many of a round each table size gets, biggest first taking the
 * remainder.
 *
 * Ten over five sizes is two each, which is the case that matters. The
 * remainder goes to the front of the list because {@link DRILL_TABLES} is
 * ordered biggest first and the big tables have the most seats to cover.
 */
export function tableShare(size: number, tables: readonly number[] = DRILL_TABLES): number[] {
  const wanted = Math.max(0, Math.floor(size))
  const base = Math.floor(wanted / tables.length)
  const extra = wanted % tables.length
  return tables.map((_, index) => base + (index < extra ? 1 : 0))
}

/**
 * Deal a round.
 *
 * Every table size appears in every round, and the depths inside each are
 * drawn without replacement, so a round cannot come out all heads-up, all
 * twelve big blinds or all small blind. That is the part worth protecting:
 * ten hands is few enough that an unlucky uniform draw really could ask the
 * same question ten times, and a round of ten identical spots is the version
 * of this that would teach nothing.
 *
 * What a round cannot do is cover everything — there are thirteen depths and
 * only ten questions, which is the trade a short round makes. Nothing is
 * taken out of the pool to achieve it: the depths left out of this round are
 * the ones most likely to come up in the next, because each round reshuffles
 * from the full list rather than continuing where the last one stopped.
 *
 * The seat walks rather than rolls, from a random offset. Rolling it buried
 * the early positions — the small blind is a seat at every table size and
 * under the gun is a seat at one, so uniform draws asked about UTG roughly
 * once in a hundred.
 */
export function dealDrill(size: number = DRILL_SIZE, random: () => number = Math.random): DrillHand[] {
  const wanted = Math.max(0, Math.floor(size))
  const hands: DrillHand[] = []
  const seatOffset = Math.floor(random() * POSITIONS.length)
  const share = tableShare(wanted)

  for (let index = 0; index < DRILL_TABLES.length; index++) {
    const players = DRILL_TABLES[index]
    const seats = shovingSeats(players)
    let depths = shuffled(DRILL_STACKS, random)
    let taken = 0

    // Twice round the depth list before giving up on a table size. A spot
    // where every hand sits inside the equity table's own margin has no
    // question in it, and at four big blinds heads-up there are a few.
    for (let attempt = 0; taken < share[index] && attempt < DRILL_STACKS.length * 2; attempt++) {
      if (depths.length === 0) depths = shuffled(DRILL_STACKS, random)
      const heroStack = depths.pop() as number
      const heroPosition = seats[(hands.length + seatOffset) % seats.length]
      const { ante, anteMode } = pick(random, DRILL_ANTES)

      const spot: DrillSpot = { players, heroPosition, heroStack, ante, anteMode }
      const table = tableSpot(spot)
      const chosen = chooseCell(shoveChart(table, callRangesFor(table)).cells, random)
      if (!chosen) continue

      hands.push({
        spot,
        hand: chosen.hand,
        band: chosen.band,
        suits: dealSuits(chosen.hand, random),
      })
      taken += 1
    }
  }

  // So the table sizes are not asked in the order they were dealt.
  return shuffled(hands, random)
}

/** A fresh run, dealt and unanswered. */
export function startRun(random: () => number = Math.random, size: number = DRILL_SIZE): DrillRun {
  const hands = dealDrill(size, random)
  return { size: hands.length, hands, said: [] }
}

/** How many questions have been answered. */
export function answeredCount(run: DrillRun): number {
  return Math.min(run.said.length, run.hands.length)
}

/** The question on the table, or null once the run is over. */
export function currentHand(run: DrillRun): DrillHand | null {
  return run.hands[answeredCount(run)] ?? null
}

export function isFinished(run: DrillRun): boolean {
  return answeredCount(run) >= run.hands.length
}

/** The run with one more answer in it. The run itself is never mutated. */
export function recordAnswer(run: DrillRun, said: DrillAnswer): DrillRun {
  if (isFinished(run)) return run
  return { ...run, said: [...run.said, said] }
}

export interface DrillResult {
  hand: DrillHand
  said: DrillAnswer
  /** What the chart does with it. */
  chart: DrillAnswer
  evBb: number
  correct: boolean
}

/** Mark one answer. */
export function gradeAnswer(hand: DrillHand, said: DrillAnswer): DrillResult | null {
  const verdict = verdictFor(hand)
  if (!verdict) return null
  const chart: DrillAnswer = verdict.shove ? 'push' : 'fold'
  return { hand, said, chart, evBb: verdict.evBb, correct: said === chart }
}

/** Mark every answer given so far, in the order they were given. */
export function gradeRun(run: DrillRun): DrillResult[] {
  const results: DrillResult[] = []
  for (let i = 0; i < answeredCount(run); i++) {
    const graded = gradeAnswer(run.hands[i], run.said[i])
    if (graded) results.push(graded)
  }
  return results
}

/** The depth bands the summary reports, so a pattern has somewhere to show. */
export const STACK_BANDS: readonly { id: string; upTo: number }[] = [
  { id: 'upTo6', upTo: 6 },
  { id: '7to10', upTo: 10 },
  { id: '11to15', upTo: 15 },
  { id: 'over15', upTo: Infinity },
]

/** Which band a stack falls in. */
export function stackBandOf(stack: number): string {
  return (STACK_BANDS.find((band) => stack <= band.upTo) ?? STACK_BANDS[STACK_BANDS.length - 1]).id
}

export interface DrillTally {
  key: string
  asked: number
  correct: number
}

export interface DrillSummary {
  total: number
  answered: number
  correct: number
  wrong: number
  /** Share right, 0–100, of what has been answered. */
  pct: number
  /** The ones that were got wrong, in the order they were asked. */
  misses: DrillResult[]
  /** Right and asked by depth band, in band order. */
  byStack: DrillTally[]
  /** Right and asked by seat, in seat order. */
  byPosition: DrillTally[]
  /** How many of the answered questions came from the edge of the chart. */
  edgeAsked: number
}

function tally(results: readonly DrillResult[], keys: readonly string[], keyOf: (result: DrillResult) => string): DrillTally[] {
  const counts = new Map<string, DrillTally>(keys.map((key) => [key, { key, asked: 0, correct: 0 }]))
  for (const result of results) {
    const row = counts.get(keyOf(result))
    if (!row) continue
    row.asked += 1
    if (result.correct) row.correct += 1
  }
  return keys.map((key) => counts.get(key)!).filter((row) => row.asked > 0)
}

/** The score, and where the mistakes are. */
export function summarise(run: DrillRun): DrillSummary {
  const results = gradeRun(run)
  const correct = results.filter((result) => result.correct).length
  return {
    total: run.hands.length,
    answered: results.length,
    correct,
    wrong: results.length - correct,
    pct: results.length > 0 ? (correct / results.length) * 100 : 0,
    misses: results.filter((result) => !result.correct),
    byStack: tally(
      results,
      STACK_BANDS.map((band) => band.id),
      (result) => stackBandOf(result.hand.spot.heroStack),
    ),
    byPosition: tally(results, POSITIONS, (result) => result.hand.spot.heroPosition),
    edgeAsked: results.filter((result) => result.hand.band === 'edge').length,
  }
}

/** Where an unfinished run is kept, so a reload does not throw it away. */
export const DRILL_STORAGE_KEY = 'poker-tools:pushfold-drill'

interface StoredRun {
  version: 1
  size: number
  hands: DrillHand[]
  said: DrillAnswer[]
}

export function encodeRun(run: DrillRun): string {
  const stored: StoredRun = { version: 1, size: run.size, hands: run.hands, said: run.said }
  return JSON.stringify(stored)
}

function asSpot(raw: unknown): DrillSpot | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  const players = record.players
  const heroPosition = record.heroPosition
  const heroStack = record.heroStack
  const ante = record.ante
  const anteMode = record.anteMode
  if (typeof players !== 'number' || !Number.isInteger(players) || players < 2 || players > POSITIONS.length) {
    return null
  }
  if (typeof heroPosition !== 'string' || !shovingSeats(players).includes(heroPosition as Position)) {
    return null
  }
  if (typeof heroStack !== 'number' || !Number.isFinite(heroStack) || heroStack <= 0) return null
  if (typeof ante !== 'number' || !Number.isFinite(ante) || ante < 0) return null
  if (typeof anteMode !== 'string' || !ANTE_MODES.includes(anteMode as AnteMode)) return null
  return {
    players,
    heroPosition: heroPosition as Position,
    heroStack,
    ante,
    anteMode: anteMode as AnteMode,
  }
}

function asHand(raw: unknown): DrillHand | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  const spot = asSpot(record.spot)
  if (!spot) return null
  if (typeof record.hand !== 'string' || cellIndexOf(record.hand) === null) return null
  const band = record.band === 'clear' ? 'clear' : record.band === 'edge' ? 'edge' : null
  if (!band) return null
  // Suits are a picture rather than part of the question, so a stored hand
  // that has none, or has two the shape does not allow, is dealt a fresh pair
  // instead of sinking the run it belongs to.
  const stored = record.suits
  const suits: [SuitId, SuitId] =
    Array.isArray(stored) && suitsFit(record.hand, stored as SuitId[])
      ? [stored[0] as SuitId, stored[1] as SuitId]
      : defaultSuits(record.hand)
  return { spot, hand: record.hand, band, suits }
}

/**
 * A stored run back into a run, or nothing.
 *
 * Nothing is read on trust. A run is a hundred spots that will be fed to the
 * EV engine, and a stored seat that is not dealt in at its own table size
 * would throw there instead of here — so every field is checked, and
 * anything that does not survive the check is a run that never existed.
 */
export function decodeRun(text: string): DrillRun | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return null
  }
  if (!parsed || typeof parsed !== 'object') return null
  const record = parsed as Record<string, unknown>
  if (record.version !== 1) return null
  if (!Array.isArray(record.hands) || !Array.isArray(record.said)) return null

  const hands: DrillHand[] = []
  for (const raw of record.hands) {
    const hand = asHand(raw)
    if (!hand) return null
    hands.push(hand)
  }
  if (hands.length === 0) return null

  const said: DrillAnswer[] = []
  for (const raw of record.said) {
    if (raw !== 'push' && raw !== 'fold') return null
    said.push(raw)
  }
  if (said.length > hands.length) return null

  return { size: hands.length, hands, said }
}

/** The run left behind by the last visit, if there is one. */
export function readStoredRun(): DrillRun | null {
  if (typeof localStorage === 'undefined') return null
  try {
    const raw = localStorage.getItem(DRILL_STORAGE_KEY)
    return raw ? decodeRun(raw) : null
  } catch {
    return null
  }
}

export function storeRun(run: DrillRun): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(DRILL_STORAGE_KEY, encodeRun(run))
  } catch {
    // Private browsing or a full quota: the run still works, it just will not
    // survive the reload.
  }
}

export function clearStoredRun(): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.removeItem(DRILL_STORAGE_KEY)
  } catch {
    // Nothing to do: there was nothing to clear.
  }
}
