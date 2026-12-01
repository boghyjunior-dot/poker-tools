import { buildPayouts, solveSkill } from './mttVariance'

/**
 * Kelly stake sizing for MTTs.
 *
 * The risk-of-ruin tiers in `bankroll.ts` answer "what keeps me from going
 * broke?". This answers a different question: "what size grows the roll
 * fastest?" They are not the same question and they do not always give the
 * same answer, which is exactly why both are worth showing — a size can be
 * perfectly safe and still be too small to be worth playing, and a size can
 * be survivable and still shrink your roll in the long run.
 *
 * Kelly maximises the expected logarithm of the bankroll, which is the size
 * that wins a geometric race: you are compounding one roll rather than
 * averaging over many lives, and the arithmetic mean is the wrong average for
 * that. Everything below is just that maximisation carried out over the
 * payout distribution the variance tool already uses.
 *
 * No simulation. The placement distribution in that model is closed-form — a
 * player of skill s finishes in the top k/N with probability (k/N)^(1/(1+s)) —
 * so the whole outcome distribution of one tournament is a list of 150-odd
 * probabilities and payouts, and the Kelly fraction is a one-dimensional
 * root-find over it. That makes it exact and instant, where the ruin tiers
 * have to be sampled.
 */

export interface KellyConfig {
  bankroll: number
  roiPct: number
  fieldSize: number
  itmPct: number
  /** Fee as a percentage of the buy-in, e.g. 8 for a $100 + $8. */
  feePct: number
}

/**
 * One possible result of one tournament, as a return on the money staked.
 *
 * `r` is net and per unit of entry cost: -1 is the whole stake gone, which is
 * what most tournaments are, and +165 is a win. Measuring against the entry
 * cost rather than the buy-in is what makes the fee part of the bet instead
 * of a footnote to it.
 */
export interface Outcome {
  p: number
  r: number
}

/**
 * The exact outcome distribution of one tournament, as returns on the stake.
 *
 * Every paid place is its own outcome, plus one lump for not cashing. The
 * probabilities come off the same skill-tilted placement curve the variance
 * tool uses, so a player who enters a 20% ROI here gets a distribution whose
 * mean really is 20%: that is the invariant the tests check, and it is what
 * lets this module be trusted next to the other one.
 */
export function outcomesFor(config: KellyConfig): {
  outcomes: Outcome[]
  skill: number
  paidPlaces: number
  itmProbability: number
} {
  const fieldSize = Math.max(2, Math.floor(config.fieldSize))
  const cost = 1 + Math.max(0, config.feePct) / 100
  // One buy-in is the unit, so the prize pool is simply the field size.
  const payouts = buildPayouts(fieldSize, config.itmPct, fieldSize)
  const skill = solveSkill(payouts, fieldSize, cost, config.roiPct)
  const exponent = 1 / (1 + skill)

  const outcomes: Outcome[] = []
  let cdf = 0
  for (let place = 1; place <= payouts.length; place += 1) {
    const reached = Math.pow(place / fieldSize, exponent)
    outcomes.push({ p: reached - cdf, r: payouts[place - 1] / cost - 1 })
    cdf = reached
  }
  // Not cashing is one outcome however many ways there are to do it.
  if (cdf < 1) outcomes.push({ p: 1 - cdf, r: -1 })

  return { outcomes, skill, paidPlaces: payouts.length, itmProbability: cdf }
}

/**
 * Expected log growth per tournament at a stake of `fraction` of the roll.
 *
 * This is the number Kelly maximises and the number that decides whether a
 * stake grows a roll at all. Returns -Infinity for a stake that could wipe
 * the roll out completely, because a single zero ends the compounding and no
 * amount of later edge recovers from it.
 */
export function growthRate(outcomes: readonly Outcome[], fraction: number): number {
  if (!Number.isFinite(fraction) || fraction <= 0) return 0
  let total = 0
  for (const outcome of outcomes) {
    if (outcome.p <= 0) continue
    const left = 1 + fraction * outcome.r
    if (left <= 0) return -Infinity
    total += outcome.p * Math.log(left)
  }
  return total
}

/** The derivative of the above, which is what the root-find actually needs. */
function growthSlope(outcomes: readonly Outcome[], fraction: number): number {
  let total = 0
  for (const outcome of outcomes) {
    if (outcome.p <= 0) continue
    const left = 1 + fraction * outcome.r
    if (left <= 0) return -Infinity
    total += (outcome.p * outcome.r) / left
  }
  return total
}

/**
 * The largest stake worth considering: anything above it could take the roll
 * to zero or past it.
 *
 * Capped at the whole bankroll as well, because this tool is for a player
 * staking their own money and a fraction above 1 is advice to borrow.
 */
function ceilingFor(outcomes: readonly Outcome[]): number {
  let worst = 0
  for (const outcome of outcomes) {
    if (outcome.p > 0 && -outcome.r > worst) worst = -outcome.r
  }
  const solvent = worst > 0 ? 1 / worst : 1
  return Math.min(1, solvent) * (1 - 1e-9)
}

/**
 * The Kelly fraction: the share of the roll, per entry, that grows it fastest.
 *
 * Zero when there is no edge. That is not a failure to find an answer, it is
 * the answer — a player who is not beating the rake has no optimal stake,
 * because every stake loses and the one that loses slowest is none at all.
 */
export function kellyFraction(outcomes: readonly Outcome[]): number {
  if (growthSlope(outcomes, 0) <= 0) return 0

  const ceiling = ceilingFor(outcomes)
  if (growthSlope(outcomes, ceiling) > 0) return ceiling

  // The slope falls monotonically — log is concave — so plain bisection is
  // both correct and quick enough that nothing here needs caching.
  let low = 0
  let high = ceiling
  for (let i = 0; i < 200; i += 1) {
    const mid = (low + high) / 2
    if (growthSlope(outcomes, mid) > 0) low = mid
    else high = mid
  }
  return (low + high) / 2
}

/**
 * The stake at which growth hits zero: the point where a winning player's
 * roll stops compounding.
 *
 * The most useful number on the page, and the one no buy-in chart shows.
 * Above it you are still a winner by EV and still unlikely to go broke over a
 * few hundred tournaments, and your roll will sit where it is for ever
 * anyway, because the losses are taking a bigger bite out of a smaller roll
 * than the wins are putting back.
 *
 * Returns the ceiling if growth never crosses zero inside it.
 */
export function zeroGrowthFraction(outcomes: readonly Outcome[], kelly: number): number {
  if (kelly <= 0) return 0
  const ceiling = ceilingFor(outcomes)
  if (growthRate(outcomes, ceiling) > 0) return ceiling

  let low = kelly
  let high = ceiling
  for (let i = 0; i < 200; i += 1) {
    const mid = (low + high) / 2
    if (growthRate(outcomes, mid) > 0) low = mid
    else high = mid
  }
  return (low + high) / 2
}

/**
 * The stake past `from` whose growth is `target`, for drawing the far side of
 * the curve. Falls back to the ceiling if the curve never gets there.
 */
function fractionLosingAt(
  outcomes: readonly Outcome[],
  from: number,
  target: number,
): number {
  const ceiling = ceilingFor(outcomes)
  if (from <= 0) return ceiling
  if (growthRate(outcomes, ceiling) > target) return ceiling

  let low = from
  let high = ceiling
  for (let i = 0; i < 120; i += 1) {
    const mid = (low + high) / 2
    if (growthRate(outcomes, mid) > target) low = mid
    else high = mid
  }
  return (low + high) / 2
}

export interface KellyStake {
  /** Share of the bankroll this stakes on one entry, fee included. */
  fraction: number
  /** The buy-in that stake pays for. */
  buyIn: number
  /** What that entry costs once the fee is on. */
  entryCost: number
  /** The same stake read the way players say it. */
  buyInsDeep: number
  /** Expected log growth of the roll per tournament. */
  growth: number
  /** What share of the full-Kelly growth rate this keeps. */
  growthShare: number
  /** Tournaments to double the roll at this stake, or null if it never does. */
  doubling: number | null
}

export interface KellyResult {
  /** The growth-maximising stake. */
  full: KellyStake
  /** Half of it: most of the growth for much less of the swing. */
  half: KellyStake
  /** A quarter of it, for a player who does not trust their ROI estimate. */
  quarter: KellyStake
  /** Where growth reaches zero. Above this the roll stops compounding. */
  zeroGrowth: KellyStake
  /** Growth against buy-in, for drawing the curve. */
  curve: { buyIn: number; fraction: number; growth: number }[]
  outcomes: Outcome[]
  skill: number
  paidPlaces: number
  itmProbability: number
  /** False when there is no edge, in which case every stake above is zero. */
  hasEdge: boolean
}

/** How many points the growth curve is drawn with. */
const CURVE_POINTS = 72

/**
 * Growth rates below this are the root-find's own rounding error.
 *
 * A tenth of a trillionth of the roll per tournament is not a slow winner,
 * it is a zero that arrived by bisection.
 */
const GROWTH_NOISE = 1e-12

/**
 * Round a buy-in down, never up — the same rule the tier cards use.
 *
 * Quoting 21.9 as 22 would name a buy-in that is already past the optimum,
 * and the whole point of the panel is the size that is not.
 */
function floorBuyIn(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0
  if (value < 10) return Math.floor(value * 100) / 100
  return Math.floor(value)
}

export function analyzeKelly(config: KellyConfig): KellyResult {
  const { outcomes, skill, paidPlaces, itmProbability } = outcomesFor(config)
  const bankroll = Math.max(0, config.bankroll)
  const feeMultiplier = 1 + Math.max(0, config.feePct) / 100

  const full = kellyFraction(outcomes)
  const peak = growthRate(outcomes, full)

  const stake = (fraction: number): KellyStake => {
    const raw = growthRate(outcomes, fraction)
    // The bisection lands on the zero crossing to within float noise, which
    // divides into a doubling time of ten quadrillion tournaments. Snapped,
    // because that is the arithmetic's residue and not a fact about poker.
    const growth = Number.isFinite(raw) && Math.abs(raw) < GROWTH_NOISE ? 0 : raw
    const buyIn = floorBuyIn((bankroll * fraction) / feeMultiplier)
    return {
      fraction,
      buyIn,
      // The cost of the buy-in that is actually quoted, not of the exact
      // fraction: a card reading "$21, or $23.65 an entry" would be wrong
      // about one of its own two numbers.
      entryCost: buyIn * feeMultiplier,
      buyInsDeep: fraction > 0 ? feeMultiplier / fraction : 0,
      growth,
      growthShare: peak > 0 && Number.isFinite(growth) ? growth / peak : 0,
      doubling: growth > 0 ? Math.ceil(Math.LN2 / growth) : null,
    }
  }

  const zero = zeroGrowthFraction(outcomes, full)

  // Drawn out to where the loss is as deep as the peak is high, which puts
  // the whole shape on one symmetric scale and makes the point the panel is
  // making without a word: the climb to the optimum is gentle and the far
  // side of it is a cliff.
  const span = full > 0 ? fractionLosingAt(outcomes, zero, -peak) : 0
  const curve: KellyResult['curve'] = []
  for (let i = 0; i <= CURVE_POINTS; i += 1) {
    const fraction = (span * i) / CURVE_POINTS
    curve.push({
      fraction,
      buyIn: (bankroll * fraction) / feeMultiplier,
      growth: growthRate(outcomes, fraction),
    })
  }

  return {
    full: stake(full),
    half: stake(full / 2),
    quarter: stake(full / 4),
    zeroGrowth: stake(zero),
    curve,
    outcomes,
    skill,
    paidPlaces,
    itmProbability,
    hasEdge: full > 0,
  }
}

/**
 * Growth per tournament at a buy-in the player names rather than one Kelly
 * picked, so the buy-in table can carry the same verdict as the panel.
 */
export function growthAtBuyIn(
  outcomes: readonly Outcome[],
  bankroll: number,
  feePct: number,
  buyIn: number,
): number {
  if (!(bankroll > 0) || !(buyIn > 0)) return 0
  const fraction = (buyIn * (1 + Math.max(0, feePct) / 100)) / bankroll
  return growthRate(outcomes, fraction)
}
