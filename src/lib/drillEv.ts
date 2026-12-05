/**
 * What a drill decision was worth, in big blinds.
 *
 * Every drill on the site grades you — right or wrong, three points or one —
 * and then throws the number away. None of them says what a mistake cost,
 * which is the only unit poker actually settles in. This module is the
 * missing step: it takes what a drill already worked out and prices the
 * decision, so a sitting can be reported as a win rate the way a real
 * session is.
 *
 * Nothing here invents poker maths. The equity drill already knows the
 * equity and the price, Push or Fold already returns the EV of shoving
 * against folding, and MDF Practice already knows how far the fold frequency
 * missed its target. All this does is read those, agree on a unit, and
 * divide.
 *
 * There is exactly one number in here that is a judgement rather than a
 * derivation, `POT_BB`, and it is named so it can be argued with.
 */

/**
 * What a flawless session is worth, in bb/100.
 *
 * A player who makes the right decision every time earns this; every big
 * blind of mistake comes off it. Ten is the figure a strong online reg talks
 * about at small stakes, which makes the number mean something to the person
 * reading it rather than being a score out of a hundred.
 */
export const PERFECT_EDGE = 10

/**
 * How many hands one drill decision stands for.
 *
 * A drill is nothing but hard decisions. Real poker is mostly folding
 * preflop and three streets that play themselves, and the rate everybody
 * quotes — bb/100 — is spread over all of it. Pricing drill decisions as if
 * each were a hand would say a good player loses forty bb/100, because it
 * would be counting only the spots that cost anything.
 *
 * Four is the rough share of hands that reach a decision worth thinking
 * about. It is the knob that sets how forgiving the whole thing is: raise it
 * and mistakes matter less.
 */
export const DECISION_WEIGHT = 4

/**
 * What a pot is worth, in big blinds.
 *
 * Two of the three drills price a mistake as a share of a pot and no more
 * than that: the equity drill deals in chips with no blind level attached
 * (`pot: 3000`), and MDF Practice has no pot at all, only a bet size as a
 * fraction of one. A share of a pot cannot become bb/100 without someone
 * saying how big the pot was, so this says it: ten big blinds, a single
 * raised pot by the flop.
 *
 * Push or Fold needs none of this. It works in big blinds already, so its
 * EV is used as it stands.
 */
export const POT_BB = 10

/**
 * The least time a decision can have taken and still be believed, in
 * milliseconds.
 *
 * Mirrored by the database, which is where it is enforced. It lives here too
 * so a drill can tell a player their round was too quick to pay rather than
 * sending it off to be refused.
 */
export const MIN_MS_PER_DECISION = 1500

/** A share of a pot, as big blinds. */
function potsToBb(pots: number): number {
  if (!Number.isFinite(pots) || pots <= 0) return 0
  return pots * POT_BB
}

/**
 * What a call-or-fold answer in the equity drill cost.
 *
 * The EV of calling, against folding, is
 *
 *     ev = equity/100 * (pot + call) - call
 *
 * and the price the drill quotes is `needed = call / (pot + call) * 100`, so
 * that whole expression over the final pot comes out as
 *
 *     ev / (pot + call) = (equity - needed) / 100
 *
 * — the equity gap, in pots, with the chips cancelled. Which is why this
 * takes no pot: it does not need one. The gap *is* the cost of being on the
 * wrong side of it.
 *
 * A spot the simulation cannot call confidently costs nothing either way.
 * Marking a coin flip wrong and charging for it would be charging for the
 * sample size.
 */
export function lossFromEquityCall(answer: {
  /** Hero's share at showdown, as the solver reported it. */
  equity: number
  /** What the price demands, as the solver reported it. */
  needed: number
  /** Whether the equity clears the price. */
  enough: boolean
  /** Whether the two are inside the margin of error. */
  tooClose: boolean
  /** What the player said. */
  said: boolean
}): number {
  if (answer.tooClose) return 0
  if (answer.said === answer.enough) return 0
  const gap = Math.abs(answer.equity - answer.needed)
  if (!Number.isFinite(gap)) return 0
  return potsToBb(gap / 100)
}

/**
 * What a shove-or-fold answer cost.
 *
 * The honest one: `evBb` is already the EV of shoving measured against
 * folding, in big blinds, so the cost of picking the worse side is that
 * figure and nothing else — no pot, no conversion, no judgement.
 *
 * `evMarginBb` is how much of the EV is the table's own accuracy rather than
 * the spot, so a decision inside it is not a decision the tool can mark.
 */
export function lossFromShove(answer: {
  /** EV of shoving against folding, in big blinds. */
  evBb: number
  /** How much of that is the table's accuracy. */
  evMarginBb: number
  /** What the player did. */
  shoved: boolean
}): number {
  const { evBb, evMarginBb, shoved } = answer
  if (!Number.isFinite(evBb)) return 0
  const margin = Number.isFinite(evMarginBb) ? Math.abs(evMarginBb) : 0
  if (Math.abs(evBb) <= margin) return 0
  const shoveIsBetter = evBb > 0
  if (shoved === shoveIsBetter) return 0
  return Math.abs(evBb)
}

/**
 * What one street of MDF Practice cost.
 *
 * Minimum defence says fold any more than the target and the bettor can bluff
 * with anything, winning the pot outright: every point of overfold hands them
 * that share of it. Defending too much is the mirror — the extra calls pay
 * off a range that was mostly value — and costs about the same per point. So
 * the sign of the miss does not matter, only its size, which is what the
 * practice page already grades.
 */
export function lossFromFoldFrequency(deltaPct: number): number {
  if (!Number.isFinite(deltaPct)) return 0
  return potsToBb(Math.abs(deltaPct) / 100)
}

/** A sitting at a drill, as a win rate. */
export interface DrillSession {
  /** How many decisions were graded. */
  decisions: number
  /** Those decisions, restated as hands: see `DECISION_WEIGHT`. */
  hands: number
  /** What the mistakes cost, in bb/100. */
  evLossPer100: number
  /** What is left of a flawless session, in bb/100. Never below zero. */
  edge: number
}

/**
 * Add a sitting up.
 *
 * The floor at zero is deliberate. A session can be bad enough to be worth
 * nothing, and no session is ever worth less than nothing: a game that took
 * money off a player for studying badly would teach them to stop studying.
 */
export function sessionFrom(lossesBb: readonly number[]): DrillSession {
  const decisions = lossesBb.length
  const hands = decisions * DECISION_WEIGHT
  if (hands <= 0) return { decisions: 0, hands: 0, evLossPer100: 0, edge: 0 }

  let total = 0
  for (const loss of lossesBb) {
    if (Number.isFinite(loss) && loss > 0) total += loss
  }

  const evLossPer100 = (total / hands) * 100
  const edge = Math.min(PERFECT_EDGE, Math.max(0, PERFECT_EDGE - evLossPer100))
  return { decisions, hands, evLossPer100, edge }
}

/**
 * Whether a round went by too fast to have been played.
 *
 * Not a judgement about the player: a round that finished in no time was
 * either a script or a page left running, and either way there is nothing to
 * pay for.
 */
export function tooFast(decisions: number, playedMs: number): boolean {
  if (decisions <= 0) return true
  if (!Number.isFinite(playedMs)) return true
  return playedMs < decisions * MIN_MS_PER_DECISION
}
