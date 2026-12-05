/**
 * The road from never having played to beating tournaments over a real sample.
 *
 * The rungs are what you understand, not what you play. Stakes make a bad
 * ladder: people move up on a heater and down on a downswing without their
 * game changing either way, and a player can grind micro for a decade while
 * genuinely understanding a great deal. Knowledge only moves one direction, so
 * it is the honest axis.
 *
 * It ends at a winning regular rather than at mastery, because that is the
 * finish line people actually mean: an edge over the field, a sample long
 * enough to prove it, and a schedule and a roll that let you keep playing it.
 * There is plenty of game above that. None of it is needed to get there.
 *
 * The shape is tournament-specific on purpose. A cash ladder teaches deep
 * preflop, then boards, then frequencies, and leaves short stacks and ICM as
 * footnotes. A tournament spends most of its life under 25 big blinds and all
 * of its money at the bubble and the final table, so push-or-fold arrives
 * third here, long before anybody has planned a river.
 *
 * Money and volume still appear, because a concept is not learned until it has
 * survived a sample — but they sit under the idea rather than above it.
 */

export interface StageTool {
  href: string
  label: string
}

export interface RoadmapStage {
  id: string
  /** Position on the road, 1-indexed. */
  step: number
  name: string
  tagline: string
  /** The one idea this stage is about — the road's sub-label. */
  concept: string
  /** What you can now explain, out loud, without notes. */
  skills: string[]
  /** The test for owning the stage, phrased as understanding rather than results. */
  proof: string
  /** What you cannot yet see from here. The most useful line on the page. */
  blindSpot: string
  /** Volume it takes before the idea is actually internalised. */
  volume: string
  /** Study hours per week the stage expects. */
  study: string
  /** Typical time spent here by someone who gets through it. */
  months: string
  /** Where this level of understanding usually shows up, if you are playing. */
  stakes: string
  /** The roll that level of play usually needs. Context, not the milestone. */
  bankroll: string
  /** What actually happens to most people here. */
  reality: string
  /** Tools in this suite that do the work of this stage. */
  tools: StageTool[]
  /** Accent colour, as a hex so the SVG and the cards agree. */
  color: string
}

export const STAGES: RoadmapStage[] = [
  {
    id: 'rules',
    step: 1,
    name: 'The mechanics',
    tagline: 'You know what beats what, whose turn it is, and what the clock is doing.',
    concept: 'How the game runs',
    skills: [
      'Hand rankings without stopping to think',
      'The seat names, and why acting last is worth something',
      'Blinds, antes and the clock: why a tournament will not let you wait',
      'Pot odds as a fraction you can actually work out',
    ],
    proof: 'You can explain why the button is the best seat without saying "because it is".',
    blindSpot:
      'You do not yet know that most of a tournament hand is decided before the flop, so you are still thinking about five cards rather than about a range and a stack size.',
    volume: '~50 hands played slowly, out loud',
    study: '2–3 h/week',
    months: '2–4 weeks',
    stakes: 'Play money · freerolls',
    bankroll: '$0',
    reality:
      'The cheapest stage and the one people rush. Every hour here saves ten later, because everything above it is built on this.',
    tools: [{ href: 'quiz.html', label: 'Quiz Me' }],
    color: '#64748b',
  },
  {
    id: 'preflop',
    step: 2,
    name: 'Preflop by the chart',
    tagline: 'You open, fold and three-bet by seat rather than by feel.',
    concept: 'What to play, and from where',
    skills: [
      'An opening range for every seat, and the reason it differs',
      'Why a hand that is fine on the button is a fold from under the gun',
      'Three-bet or flat, and what you do when it comes back at you',
      'Combos: why AK is 16 hands and AA is only 6',
    ],
    proof: 'You can write out your opening range from any seat and defend each edge of it.',
    blindSpot:
      'Your chart assumes a stack you will rarely have. A tournament spends most of its life between 10 and 25 big blinds, where the ranges you just learned stop being the right ones.',
    volume: '20–50 tournaments with a chart open',
    study: '3–5 h/week',
    months: '1–3 months',
    stakes: '$0.10 – $1',
    bankroll: '$50 – $150',
    reality:
      'Most players learn ranges here and then abandon them the first time a disciplined session gets boring. Finishing this stage is mostly a test of patience.',
    tools: [
      { href: 'charts.html', label: 'Preflop Charts' },
      { href: 'quiz.html', label: 'Quiz Me' },
    ],
    color: '#0ea5e9',
  },
  {
    id: 'shortstack',
    step: 3,
    name: 'Short stacks and the clock',
    tagline: 'You can play 8 to 20 big blinds without guessing.',
    concept: 'When the hand is one decision',
    skills: [
      'Shove and call ranges by stack depth, seat and table size',
      'What an ante does to every one of those ranges',
      'Re-shoving over an open, and why that range is wider than an opening one',
      'Why the same hand is a shove at 12bb and a fold at 25bb',
    ],
    proof:
      'Dealt a hand at 11 big blinds in the cutoff, you can say push or fold and roughly what the shove is worth.',
    blindSpot:
      'Short-stack play is a closed problem with an answer you can look up. Deeper, the hand has three more streets in it, and you have never had to plan one.',
    volume: '5,000 push-or-fold spots, drilled rather than guessed',
    study: '4–6 h/week',
    months: '1–3 months',
    stakes: '$1 – $3',
    bankroll: '$150 – $400',
    reality:
      'The stage that pays back fastest in tournaments, and the one beginners skip because it looks like a lookup table rather than poker.',
    tools: [
      { href: 'pushfold.html', label: 'Push or Fold' },
      { href: 'charts.html', label: 'Preflop Charts' },
    ],
    color: '#06b6d4',
  },
  {
    id: 'boards',
    step: 4,
    name: 'Boards and equity',
    tagline: 'You can say what a flop did to both ranges, not just to your hand.',
    concept: 'Whose board is it?',
    skills: [
      'Reading a texture for who it favours and why',
      'Equity as a number you can estimate, then check',
      'C-betting because the board earns it, not out of habit',
      'Which draws are worth continuing with and which only look like it',
    ],
    proof: 'Shown a flop and two ranges, you can name who it favours and roughly by how much.',
    blindSpot:
      'You can read one street. The turn and the river still arrive as surprises rather than as branches you planned for while betting the flop.',
    volume: '100–200 tournaments, reviewed afterwards',
    study: '5–8 h/week',
    months: '4–8 months',
    stakes: '$2 – $5',
    bankroll: '$400 – $1,200',
    reality:
      'The first real filter, and where most self-taught players stall — reading a board well is much harder than memorising a chart.',
    tools: [
      { href: 'equity.html', label: 'Equity Calculator' },
      { href: 'leakfinder.html', label: 'Leak Finder' },
    ],
    color: '#22c55e',
  },
  {
    id: 'frequencies',
    step: 5,
    name: 'Frequencies and defence',
    tagline: 'You defend by number, and choose a river before you bet the turn.',
    concept: 'How often, not just what',
    skills: [
      'Minimum defence frequency, and when it stops applying',
      'Choosing a river before you bet the turn',
      'Blockers: why the hand you hold changes what they can have',
      'Balancing a line, and knowing when balance is a waste of effort',
    ],
    proof: 'You can say what fraction of your range continues against a bet, and why that number.',
    blindSpot:
      'Everything you know still assumes a chip is worth a chip. In a tournament that stops being true exactly when the pots get big.',
    volume: '300+ tournaments, with the leaks tracked',
    study: '8–12 h/week',
    months: '6–12 months',
    stakes: '$5 – $22',
    bankroll: '$1,500 – $4,000',
    reality:
      'Where most serious players top out, and there is nothing wrong with that. This is already more than most people at your table understand.',
    tools: [
      { href: 'mdf.html', label: 'MDF Range Tool' },
      { href: 'practice.html', label: 'MDF Practice' },
      { href: 'leakfinder.html', label: 'Leak Finder' },
    ],
    color: '#eab308',
  },
  {
    id: 'icm',
    step: 6,
    name: 'Chips are not money',
    tagline: 'You know when a clear chip-EV call becomes a clear fold.',
    concept: 'What a chip is worth',
    skills: [
      'ICM on the bubble, on pay jumps and at a final table',
      'Why folding a strong hand can be right with a short stack behind you',
      'Bounties, and what they do to a calling range',
      'Reading a payout structure before you register',
    ],
    proof: 'You can explain to somebody else why a clear chip-EV call can be a clear ICM fold.',
    blindSpot:
      'You play the big spots well now and still cannot say whether you are a winning player, because you have never had a sample long enough to answer it.',
    volume: '500+ tournaments, including deep runs',
    study: '10–15 h/week',
    months: '6–12 months',
    stakes: '$11 – $55',
    bankroll: '$5,000 – $15,000',
    reality:
      'The point where your opponents study too. Understanding stops being rare, and the edge moves to whoever still applies it while tired.',
    tools: [
      { href: 'bounty.html', label: 'Mystery Bounty' },
      { href: 'variance.html', label: 'MTT Variance' },
    ],
    color: '#f97316',
  },
  {
    id: 'reg',
    step: 7,
    name: 'The winning reg',
    tagline: 'You beat the field over a sample long enough to prove it, and you keep turning up.',
    concept: 'An edge that survives the sample',
    skills: [
      'A schedule you actually keep, and the discipline to skip what is not on it',
      'A bankroll built for tournament variance rather than for a good month',
      'Reading your own results: ROI, sample size, and what neither can tell you yet',
      'A review habit that survives a bad week',
      'Knowing which leak to fix first without waiting to be told',
    ],
    proof:
      'You can name your ROI, the sample it came from, and say honestly how much of it is edge and how much is run.',
    blindSpot:
      'Nothing structural is missing. From here it is upkeep — the field learns, the formats change, and staying level means never quite stopping.',
    volume: '1,000+ tournaments before the number means anything',
    study: '12+ h/week, usually with a group',
    months: 'Ongoing — the sample never really closes',
    stakes: '$22 – $109, or wherever your edge holds',
    bankroll: '$15,000+, or 200 buy-ins of whatever you play',
    reality:
      'The destination, and the loneliest rung: the work stops being about learning new ideas and becomes about applying old ones on the days you would rather not.',
    tools: [
      { href: 'variance.html', label: 'MTT Variance' },
      { href: 'bankroll.html', label: 'Bankroll' },
      { href: 'leakfinder.html', label: 'Leak Finder' },
    ],
    color: '#f43f5e',
  },
]

export interface Truth {
  title: string
  body: string
}

/**
 * The parts that are true at every stage, and that no single rung owns.
 */
export const TRUTHS: Truth[] = [
  {
    title: 'Knowing and doing are different rungs',
    body: 'You can explain minimum defence frequency perfectly and still fold too much at the table on a bad night. A concept is not yours until it survives being tired, tilted and behind.',
  },
  {
    title: 'Volume is what turns study into knowledge',
    body: 'Reading about board texture teaches you the words. A few hundred tournaments teaches you the pattern. Neither substitutes for the other, and study without volume produces players who can argue but not play.',
  },
  {
    title: 'A winning reg still loses for months',
    body: 'Tournament variance is violent enough that a genuinely profitable player can sit below break-even for hundreds of tournaments. That is why the roll is counted in buy-ins and why the schedule matters more than any single night.',
  },
  {
    title: 'Study time is not optional',
    body: 'A rough working ratio is one hour of study for every three or four of play. Players who only play improve for about a year and then stop, because the game keeps moving and they do not.',
  },
  {
    title: 'Stakes are a consequence, not a rung',
    body: 'Moving up should follow understanding and a bankroll, never a heater. Plenty of players sit at buy-ins their game does not support, and plenty of strong players stay low on purpose.',
  },
  {
    title: 'The mental game is the last thing to close',
    body: 'Tilt costs more than any strategic error most players will ever make, and it compounds — a bad session becomes a bad week through decisions made while upset rather than through cards.',
  },
  {
    title: 'Most people stop at stage four or five',
    body: 'Very few players ever really own frequencies, let alone ICM, and fewer still put in the sample that would prove they beat the game. Knowing that in advance turns the climb into a choice rather than a disappointment.',
  },
]

/** Rough cumulative time to reach the start of each stage, in months. */
export function monthsToReach(step: number): { low: number; high: number } {
  const spans: [number, number][] = [
    [0, 0],
    [1, 1],
    [2, 4],
    [3, 7],
    [7, 15],
    [13, 27],
    [19, 39],
  ]
  const index = Math.max(0, Math.min(spans.length - 1, step - 1))
  const [low, high] = spans[index]
  return { low, high }
}

export const STORAGE_KEY = 'poker-tools:roadmap-stage'

/** Which stage the reader says they are on, if they have said. */
export function loadStage(): string | null {
  if (typeof localStorage === 'undefined') return null
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return STAGES.some((stage) => stage.id === stored) ? stored : null
  } catch {
    return null
  }
}

export function saveStage(id: string | null): void {
  if (typeof localStorage === 'undefined') return
  try {
    if (id === null) localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, id)
  } catch {
    // Private mode — the choice just will not persist.
  }
}

export function stageIndex(id: string | null): number {
  if (!id) return -1
  return STAGES.findIndex((stage) => stage.id === id)
}
