/**
 * The other way round: how loose does villain have to be for the call to work?
 *
 * The calling range answers "given this range, which hands can I call with".
 * At the table you often know your hand and not their range, and the question
 * is the inverse — this hand, this price, so what would they need to be
 * shoving for calling to show a profit? Answering it turns the unknown from a
 * guess into a comparison: you do not have to know their range, only whether
 * it is wider or tighter than the one named here.
 *
 * Villain's range is the thing being varied, so the simulation varies villain
 * and holds hero still. One pass deals a board, scores hero's hand once, and
 * then plays every one of the 169 villain hands against it. That gives hero's
 * equity against each hand separately, and the equity against any range is
 * the combo-weighted average of the hands in it — exactly, not approximately.
 * So every preset is read off one simulation, and adding a preset costs
 * nothing.
 *
 * Averaging rather than simulating each range also fixes the problem that
 * would otherwise sink this: a 2.6% range is 34 of 1,326 combos, so sampling
 * ranges directly would give the tightest ones — the interesting ones — a
 * fortieth of the sample, putting the widest error bars where they matter
 * most. Here every range is read off the same 169 well-sampled numbers.
 */

import { ALL_CELLS } from './matrix'
import { comboToHoleCards } from './board'
import { getCellComboKeys } from './combos'
import { cardToIndex } from './cards'
import { evaluate } from './handEvaluator'
import { mulberry32 } from './mttVariance'
import { cellKey } from '../types/poker'
import { cellWeight, type HoleCombo, type RangeCellStates } from './equityRange'
import { parsePredefinedRange, type PredefinedRange } from './predefinedRanges'

export interface VillainCellEquity {
  key: string
  label: string
  row: number
  col: number
  /**
   * Combos of this hand villain can still hold.
   *
   * Hero's own cards are gone from the deck, so holding an ace leaves three
   * combos of aces rather than six. Weighting by the nominal count instead
   * would have villain holding cards hero is looking at.
   */
  combos: number
  /** Hero's equity against this one hand. */
  equityPct: number
  /** 95% confidence half-width at the sample this cell actually got. */
  marginPct: number
}

export interface VillainCellGrid {
  cells: VillainCellEquity[]
  iterations: number
}

export interface RangeEquity {
  equityPct: number
  marginPct: number
  /** Combos of the range left once hero's cards are out of the deck. */
  combos: number
}

export type RangeVerdict = 'call' | 'fold'

export interface RangeRequirement {
  id: string
  label: string
  category: string
  description: string
  /** How wide the preset is as written, before hero's cards are removed. */
  widthPct: number
  /** Combos villain can actually hold from it. */
  combos: number
  equityPct: number
  marginPct: number
  verdict: RangeVerdict
  /** True when the threshold sits inside the error bars: a close spot. */
  marginal: boolean
}

export interface RequiredRangeResult {
  thresholdPct: number
  iterations: number
  /**
   * Every preset, hardest first.
   *
   * Ordered by how little equity it leaves hero rather than by how wide it
   * is, because width is not strength: a polarised 15% that has thrown away
   * its big pairs is a different animal from the top 15%, and a hand can do
   * much better against it. Sorted this way the list splits exactly once —
   * everything hero folds to, then everything hero beats — so where the line
   * falls is something you see rather than something that needs a footnote.
   */
  ranges: RangeRequirement[]
  /**
   * The strongest range hero still beats the price against: the first one
   * past the line, reading from the top. Null when hero beats nothing here.
   */
  beaten: RangeRequirement | null
  /**
   * The weakest range hero does not beat — the row directly above it. Null
   * when hero beats everything on the list.
   */
  missed: RangeRequirement | null
  /**
   * The tightest rung of the top-X% ladder that calls, with every looser rung
   * calling too. Null when even the loosest does not, or when the ladder is
   * not among the presets given.
   *
   * Width, not strength, and deliberately so: it is the answer you can say
   * out loud, since how wide somebody is opening is a thing you can judge
   * them against mid-hand and a named shape is not.
   */
  cut: RangeRequirement | null
}

export interface RequiredRangeOptions {
  iterations?: number
  seed?: number
}

const DEFAULT_ITERATIONS = 20_000
const TOTAL_COMBOS = 1326
const Z_95 = 1.96

interface CellPlan {
  cell: (typeof ALL_CELLS)[number]
  combos: HoleCombo[]
}

/** Every cell's combos as card indices, built once and reused across calls. */
const CELL_PLANS: CellPlan[] = ALL_CELLS.map((cell) => ({
  cell,
  combos: getCellComboKeys(cell).map((comboKey) => {
    const hole = comboToHoleCards(cell, comboKey)
    return [cardToIndex(hole[0]), cardToIndex(hole[1])] as HoleCombo
  }),
}))

/**
 * Hero's equity against each of the 169 hands villain could hold.
 *
 * Seeded, so the same hand always produces the same grid.
 */
export function heroVsCells(hero: HoleCombo, options: RequiredRangeOptions = {}): VillainCellGrid {
  const iterations = Math.max(1, Math.floor(options.iterations ?? DEFAULT_ITERATIONS))
  const random = mulberry32(options.seed ?? 1)

  const wins = new Float64Array(CELL_PLANS.length)
  const trials = new Float64Array(CELL_PLANS.length)

  const heroDead = new Uint8Array(52)
  heroDead[hero[0]] = 1
  heroDead[hero[1]] = 1

  /** Combos villain can hold at all, hero's cards being out of the deck. */
  const live: HoleCombo[][] = CELL_PLANS.map((plan) =>
    plan.combos.filter((combo) => heroDead[combo[0]] === 0 && heroDead[combo[1]] === 0),
  )

  // Reused across iterations so the hot loop allocates nothing.
  const onBoard = new Uint8Array(52)
  const board = new Array<number>(5)
  const seven = new Array<number>(7)

  for (let iteration = 0; iteration < iterations; iteration++) {
    // Rejection sampling beats shuffling 50 cards to take five.
    onBoard.fill(0)
    for (let i = 0; i < 5; i++) {
      let card = Math.floor(random() * 52)
      while (heroDead[card] === 1 || onBoard[card] === 1) {
        card = Math.floor(random() * 52)
      }
      onBoard[card] = 1
      board[i] = card
    }

    for (let i = 0; i < 5; i++) seven[i + 2] = board[i]
    seven[0] = hero[0]
    seven[1] = hero[1]
    const heroScore = evaluate(seven)

    for (let index = 0; index < CELL_PLANS.length; index++) {
      const combos = live[index]
      if (combos.length === 0) continue

      // Villain's cards are chosen without looking at the board, and the deal
      // is thrown away if the board turned out to need them. Picking a combo
      // that dodges the board instead would quietly deal villain boards that
      // never pair his own cards, which is a different game — the same trap
      // the calling range documents, with the seats swapped.
      const villain = combos[Math.floor(random() * combos.length)]
      if (onBoard[villain[0]] === 1 || onBoard[villain[1]] === 1) continue

      seven[0] = villain[0]
      seven[1] = villain[1]
      const villainScore = evaluate(seven)

      trials[index]++
      // Scored from hero's side: this is hero's equity against the hand.
      if (heroScore > villainScore) wins[index]++
      else if (heroScore === villainScore) wins[index] += 0.5
    }
  }

  const cells = CELL_PLANS.map((plan, index) => {
    const sample = trials[index]
    const equity = sample > 0 ? (wins[index] / sample) * 100 : 0
    const share = equity / 100
    const margin =
      sample > 0 ? Z_95 * Math.sqrt(Math.max(share * (1 - share), 0) / sample) * 100 : 100

    return {
      key: cellKey(plan.cell.row, plan.cell.col),
      label: plan.cell.label,
      row: plan.cell.row,
      col: plan.cell.col,
      combos: live[index].length,
      equityPct: equity,
      marginPct: sample > 0 ? margin : 100,
    }
  })

  return { cells, iterations }
}

/**
 * Hero's equity against a range, as the weighted average of the hands in it.
 *
 * Exact given the per-hand equities: a range is a distribution over hands, so
 * hero's equity against it is hero's equity against each hand weighted by how
 * often villain holds it. Nothing is re-simulated.
 *
 * The margin is the usual combination of the cells' own margins. It reads a
 * little tight, because the cells were scored on shared boards and so are not
 * quite independent, but a range averages over enough hands that its number
 * is far steadier than any single cell's either way.
 */
export function equityVsRange(grid: VillainCellGrid, states: RangeCellStates): RangeEquity {
  let weight = 0
  let weighted = 0

  for (const cell of grid.cells) {
    const frequency = cellWeight(states, cell.key)
    if (frequency === 0 || cell.combos === 0) continue
    const share = (cell.combos * frequency) / 100
    weight += share
    weighted += share * cell.equityPct
  }

  if (weight === 0) return { equityPct: 0, marginPct: 100, combos: 0 }

  let variance = 0
  for (const cell of grid.cells) {
    const frequency = cellWeight(states, cell.key)
    if (frequency === 0 || cell.combos === 0) continue
    const portion = (cell.combos * frequency) / 100 / weight
    variance += portion * portion * cell.marginPct * cell.marginPct
  }

  return {
    equityPct: weighted / weight,
    marginPct: Math.sqrt(variance),
    combos: Math.round(weight * 10) / 10,
  }
}

/** How wide a range is, as written, out of all 1,326 combos. */
export function rangeWidthPct(states: RangeCellStates): number {
  let total = 0
  for (const cell of ALL_CELLS) {
    total += (cell.combos * cellWeight(states, cellKey(cell.row, cell.col))) / 100
  }
  return (total / TOTAL_COMBOS) * 100
}

/**
 * Read every preset off the grid and find where the price stops being paid.
 *
 * The cut is taken off the top-X% ladder alone, and only where every looser
 * rung is a call too. Those rungs nest, so "at least this wide" means
 * something on them; said about a list that also holds polarised and
 * position-named ranges it would be a sentence with no content.
 */
export function requiredRanges(
  grid: VillainCellGrid,
  presets: readonly PredefinedRange[],
  thresholdPct: number,
  ladderCategory = 'Top %',
): RequiredRangeResult {
  const ranges: RangeRequirement[] = presets.map((preset) => {
    const states = parsePredefinedRange(preset) as RangeCellStates
    const { equityPct, marginPct, combos } = equityVsRange(grid, states)
    return {
      id: preset.id,
      label: preset.label,
      category: preset.category,
      description: preset.description,
      widthPct: rangeWidthPct(states),
      combos,
      equityPct,
      marginPct,
      verdict: (equityPct >= thresholdPct ? 'call' : 'fold') as RangeVerdict,
      marginal: Math.abs(equityPct - thresholdPct) <= marginPct,
    }
  })

  // Hardest first. A verdict is one equity against one threshold, so sorting
  // by equity puts every fold above every call with nothing interleaved: the
  // list has exactly one boundary, and that boundary is the answer.
  ranges.sort((a, b) => a.equityPct - b.equityPct || a.widthPct - b.widthPct)

  const beaten = ranges.find((range) => range.verdict === 'call') ?? null
  const missed = [...ranges].reverse().find((range) => range.verdict === 'fold') ?? null

  // The ladder is walked by width rather than in list order: its rungs nest,
  // so "at least this wide" only means anything along that axis.
  const ladder = ranges
    .filter((range) => range.category === ladderCategory)
    .sort((a, b) => b.widthPct - a.widthPct)
  let cut: RangeRequirement | null = null
  for (const rung of ladder) {
    if (rung.verdict !== 'call') break
    cut = rung
  }

  return { thresholdPct, iterations: grid.iterations, ranges, beaten, missed, cut }
}
