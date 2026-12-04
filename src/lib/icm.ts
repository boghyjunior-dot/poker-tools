/**
 * What a stack is worth in prize money, rather than in chips.
 *
 * Chips you win are worth less than chips you lose, because the prize ladder
 * is flatter than the chip ladder: doubling up does not double what you take
 * home, but busting takes all of it. Every push/fold chart that ignores this
 * shoves too wide near the money, and the closer the pay jumps the worse it
 * gets.
 *
 * The model is Malmuth–Harville, the one every tournament tool uses: the
 * chance of finishing first is your share of the chips, and each place after
 * that is the same question asked again of whoever is left. It is a model,
 * not a law — it knows nothing about position, skill, or the blinds about to
 * go up, and it slightly overrates short stacks for it. It is still far
 * closer to the truth than counting chips.
 */

/**
 * Chance that each player takes each place, as `places[player][place]`.
 *
 * Worked out over subsets rather than by walking every finishing order: the
 * only thing that matters about the players already paid is which ones they
 * were, not what order they went in, so 40,320 orderings of eight players
 * collapse to 256 subsets.
 */
function placeProbabilities(stacks: readonly number[], places: number): number[][] {
  const players = stacks.length
  const total = stacks.reduce((sum, stack) => sum + stack, 0)
  const subsets = 1 << players

  const result = Array.from({ length: players }, () => new Array<number>(places).fill(0))
  if (total <= 0) return result

  // reached[mask] — chance the first players paid are exactly this set.
  const reached = new Float64Array(subsets)
  const chipsIn = new Float64Array(subsets)
  reached[0] = 1

  for (let mask = 0; mask < subsets; mask++) {
    let chips = 0
    for (let player = 0; player < players; player++) {
      if (mask & (1 << player)) chips += stacks[player]
    }
    chipsIn[mask] = chips
  }

  for (let mask = 0; mask < subsets; mask++) {
    const chance = reached[mask]
    if (chance === 0) continue

    // How many places this subset has already accounted for is its size, so
    // the next player to be paid takes the place after it.
    let taken = 0
    for (let player = 0; player < players; player++) if (mask & (1 << player)) taken++
    if (taken >= places) continue

    const left = total - chipsIn[mask]
    if (left <= 0) continue

    for (let player = 0; player < players; player++) {
      if (mask & (1 << player)) continue
      const share = stacks[player] / left
      if (share === 0) continue
      result[player][taken] += chance * share
      reached[mask | (1 << player)] += chance * share
    }
  }

  return result
}

/**
 * Each player's share of the prize pool, in whatever units the payouts use.
 *
 * Payouts are listed best first and may be shorter than the field; everyone
 * past the end of the list gets nothing, which is what makes a bubble a
 * bubble.
 *
 * A stack of nothing is a player who has already busted, and they are taken
 * out of the race rather than given no chance in it. The difference matters:
 * busting puts you in the lowest place still going, and at a final table
 * that place is usually paid. Leaving them in with zero chips would quietly
 * lose that prize altogether — and "what is hero worth after busting" is the
 * exact question every chart on this site asks.
 */
export function icmEquity(stacks: readonly number[], payouts: readonly number[]): number[] {
  const equity = stacks.map(() => 0)
  if (payouts.length === 0) return equity

  const live: number[] = []
  const busted: number[] = []
  stacks.forEach((stack, player) => (stack > 0 ? live : busted).push(player))

  // Whoever is out finishes below everyone still playing, and shares what is
  // left of the ladder. Several at once is a dead heat with no way to break
  // it, so they split.
  if (busted.length > 0) {
    // Only the places this table actually has. A payout list longer than the
    // field names prizes nobody can finish in, and sweeping those into the
    // busted stacks pays out money the table was never playing for — which
    // makes busting look like cashing and inverts every chart built on it.
    const leftovers = payouts
      .slice(live.length, stacks.length)
      .reduce((sum, prize) => sum + prize, 0)
    const share = leftovers / busted.length
    for (const player of busted) equity[player] = share
  }

  if (live.length === 0) return equity

  const livePayouts = payouts.slice(0, live.length)
  const places = Math.min(livePayouts.length, live.length)
  if (places === 0) return equity

  const probabilities = placeProbabilities(
    live.map((player) => stacks[player]),
    places,
  )
  live.forEach((player, index) => {
    equity[player] = probabilities[index].reduce(
      (sum, chance, place) => sum + chance * livePayouts[place],
      0,
    )
  })

  return equity
}

/** One player's share, when the others' are not wanted. */
export function icmEquityFor(
  stacks: readonly number[],
  payouts: readonly number[],
  player: number,
): number {
  return icmEquity(stacks, payouts)[player]
}

/** Everything the places pay, added up. */
export function prizePool(payouts: readonly number[]): number {
  return payouts.reduce((sum, prize) => sum + prize, 0)
}

export interface PayoutStructure {
  id: string
  label: string
  /** What each place pays, as a percentage of the pool, best first. */
  payouts: number[]
  description: string
}

/**
 * The shapes a final table actually pays.
 *
 * Percentages of the pool, so they can be read against any buy-in, and they
 * add to a hundred. The satellite is the interesting one: every seat pays the
 * same, so chips above what it takes to win one are worth nothing at all, and
 * the chart that comes out of it looks like no chip-EV chart ever does.
 */
export const PAYOUT_STRUCTURES: PayoutStructure[] = [
  {
    id: 'winner-takes-all',
    label: 'Winner takes all',
    payouts: [100],
    description: 'One prize. ICM and chips agree, which makes it the useful baseline.',
  },
  {
    id: 'heads-up',
    label: 'Heads-up, 65/35',
    payouts: [65, 35],
    description: 'The last two places of a typical tournament.',
  },
  {
    id: 'sng-3',
    label: 'Three-handed, 50/30/20',
    payouts: [50, 30, 20],
    description: 'The classic single-table payout.',
  },
  {
    id: 'ft-6',
    label: 'Six-handed final table',
    payouts: [32, 21, 15, 12, 11, 9],
    description: 'A typical MTT final six, where the jumps start to bite.',
  },
  {
    id: 'ft-9',
    label: 'Nine-handed final table',
    payouts: [28, 18, 13, 10, 8, 7, 6, 5, 5],
    description: 'A full final table, flat enough that busting early is expensive.',
  },
  {
    id: 'bubble',
    label: 'On the bubble',
    payouts: [40, 25, 18, 17],
    description: 'Four paid at a table of more: the shortest stack has everything to lose.',
  },
  {
    id: 'satellite',
    label: 'Satellite, seats only',
    payouts: [25, 25, 25, 25],
    description: 'Every seat the same. Chips above the seat are worth nothing.',
  },
]

export function payoutStructure(id: string): PayoutStructure | undefined {
  return PAYOUT_STRUCTURES.find((structure) => structure.id === id)
}

/** Read a typed payout list: numbers separated by anything that is not one. */
export function parsePayouts(raw: string): number[] {
  return raw
    .split(/[^\d.,]+/)
    .map((part) => Number(part.trim().replace(',', '.')))
    .filter((value) => Number.isFinite(value) && value > 0)
}
