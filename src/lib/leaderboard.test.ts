import { describe, expect, it } from 'vitest'
import {
  DAILY_MAIN,
  FORMATS,
  MIN_CONTESTED,
  STAKE_CEILING,
  STAKE_EXPONENT,
  STAKE_FLOOR,
  bountyByPlayer,
  bountyPoints,
  cashByPlayer,
  countedFor,
  depthNeeded,
  finishPoints,
  inMonth,
  inYear,
  eligible,
  history,
  isEligible,
  isLastLonger,
  ineligible,
  lastLongerRounds,
  lastLongerStandings,
  moneyByPlayer,
  monthlyQualifiers,
  monthsIn,
  placeNeeded,
  openingMonth,
  openingYear,
  isUpcoming,
  monthsToOffer,
  yearsToOffer,
  score,
  scoreToReach,
  stakeFactor,
  wholeShares,
  standings,
  yearsIn,
  type ChallengeResult,
  type Standing,
} from './leaderboard'

let seq = 0
const result = (over: Partial<ChallengeResult> = {}): ChallengeResult => ({
  id: `c${(seq += 1)}`,
  player: 'Ana',
  date: '2026-07-04',
  event: 'Bounty Hunters',
  site: 'GGPoker',
  entrants: 1000,
  place: 500,
  buyIn: STAKE_FLOOR,
  bounties: 0,
  cashed: 0,
  ...over,
})

describe('the finish half of a score', () => {
  it('is 100 root N over R', () => {
    expect(finishPoints(1000, 10)).toBeCloseTo(1000, 6)
    expect(finishPoints(100, 1)).toBeCloseTo(1000, 6)
    expect(finishPoints(10_000, 1)).toBeCloseTo(10_000, 6)
  })

  it('pays a hundred for turning up and busting last', () => {
    expect(finishPoints(500, 500)).toBeCloseTo(100, 6)
  })

  it('treats a place below the field size as bad data, not a worse result', () => {
    // Nobody finishes 600th in a 500-runner. Floor the ratio rather than
    // paying out less than the player who finished last.
    expect(finishPoints(500, 600)).toBeCloseTo(100, 6)
  })

  it('refuses to divide by a field or a place that is not there', () => {
    expect(Number.isFinite(finishPoints(0, 10))).toBe(true)
    expect(Number.isFinite(finishPoints(1000, 0))).toBe(true)
    expect(Number.isFinite(finishPoints(Number.NaN, Number.NaN))).toBe(true)
  })
})

describe('the bounty half of a score', () => {
  it('is 25 times what you collected, per buy-in', () => {
    expect(bountyPoints(22, 22)).toBeCloseTo(25, 6)
    expect(bountyPoints(220, 22)).toBeCloseTo(250, 6)
  })

  it('is a ratio, so the same effort scores the same at any stake', () => {
    expect(bountyPoints(11, 5.5)).toBeCloseTo(bountyPoints(1100, 550), 6)
  })

  it('has nothing to measure against in a freeroll', () => {
    expect(bountyPoints(50, 0)).toBe(0)
  })

  it('does not pay for a negative or missing bounty', () => {
    expect(bountyPoints(-10, 22)).toBe(0)
    expect(bountyPoints(Number.NaN, 22)).toBe(0)
  })
})

describe('a score', () => {
  it('adds the two halves', () => {
    const s = score(result({ entrants: 1000, place: 10, buyIn: 5, bounties: 10 }))
    expect(s).toBeCloseTo(1000 + 50, 6)
  })

  it('multiplies the lot by the stake', () => {
    const cheap = score(result({ entrants: 1000, place: 10, buyIn: STAKE_FLOOR }))
    const dear = score(result({ entrants: 1000, place: 10, buyIn: STAKE_CEILING }))
    expect(dear).toBeCloseTo(cheap * stakeFactor(STAKE_CEILING), 6)
  })

  it('is worth more for the same finish in a bigger field', () => {
    const small = score(result({ entrants: 500, place: 10 }))
    const big = score(result({ entrants: 5000, place: 10 }))
    expect(big).toBeGreaterThan(small)
  })
})

describe('the table', () => {
  const field = (player: string, scores: { entrants: number; place: number }[]) =>
    scores.map((spot) => result({ player, ...spot }))

  it('counts only a player\'s best, up to the format limit', () => {
    const format = { ...FORMATS.monthly, best: 2 }
    const [row] = standings(
      field('Ana', [
        { entrants: 1000, place: 10 }, // 1000
        { entrants: 1000, place: 1000 }, // 100
        { entrants: 1000, place: 40 }, // 500
      ]),
      format,
    )
    expect(row.points).toBeCloseTo(1500, 6)
    expect(row.counted).toBe(2)
    expect(row.played).toBe(3)
  })

  it('names the bar a new result has to beat, once the quota is full', () => {
    const format = { ...FORMATS.monthly, best: 2 }
    const [row] = standings(
      field('Ana', [
        { entrants: 1000, place: 10 },
        { entrants: 1000, place: 40 },
      ]),
      format,
    )
    expect(row.cutoff).toBeCloseTo(500, 6)
  })

  it('has no bar while there is still room, because anything helps', () => {
    const [row] = standings(field('Ana', [{ entrants: 1000, place: 10 }]), FORMATS.monthly)
    expect(row.cutoff).toBeNull()
    expect(row.counted).toBe(1)
  })

  it('puts the most points first', () => {
    const rows = standings(
      [
        ...field('Ana', [{ entrants: 1000, place: 500 }]),
        ...field('Bogdan', [{ entrants: 1000, place: 1 }]),
      ],
      FORMATS.monthly,
    )
    expect(rows.map((row) => row.player)).toEqual(['Bogdan', 'Ana'])
    expect(rows.map((row) => row.rank)).toEqual([1, 2])
  })

  it('lets a tie share a rank and pushes the next player down', () => {
    // There is no tiebreak in the rules, and inventing one here would quietly
    // decide who gets paid.
    const rows = standings(
      [
        ...field('Ana', [{ entrants: 1000, place: 10 }]),
        ...field('Bogdan', [{ entrants: 1000, place: 10 }]),
        ...field('Cristi', [{ entrants: 1000, place: 1000 }]),
      ],
      FORMATS.monthly,
    )
    expect(rows.map((row) => row.rank)).toEqual([1, 1, 3])
    expect(rows.map((row) => row.player)).toEqual(['Ana', 'Bogdan', 'Cristi'])
  })

  it('says how much of a total came out of bounties', () => {
    const [row] = standings(
      [result({ player: 'Ana', entrants: 1000, place: 10, buyIn: 5, bounties: 10 })],
      FORMATS.monthly,
    )
    expect(row.fromBounties).toBeCloseTo(50, 6)
    expect(row.points).toBeCloseTo(1050, 6)
  })

  it('counts the share over the scores that are counting, not every one', () => {
    const format = { ...FORMATS.monthly, best: 1 }
    const [row] = standings(
      [
        result({ player: 'Ana', entrants: 1000, place: 10, buyIn: 5, bounties: 10 }),
        result({ player: 'Ana', entrants: 1000, place: 900, buyIn: 5, bounties: 100 }),
      ],
      format,
    )
    expect(row.counted).toBe(1)
    expect(row.fromBounties).toBeCloseTo(50, 6)
  })

  it('has no table without results', () => {
    expect(standings([], FORMATS.yearly)).toEqual([])
  })
})

describe('the stake', () => {
  it('counts for nothing at the bottom of the band', () => {
    expect(stakeFactor(STAKE_FLOOR)).toBeCloseTo(1, 10)
  })

  it('is a shallow root, so the whole band is under two to one', () => {
    // Finishing points go as the square root of the field, so a factor of f
    // is worth finishing f² deeper. Anything steeper than this and the stake
    // stops being a nudge and starts being the competition.
    const spread = stakeFactor(STAKE_CEILING)
    expect(STAKE_EXPONENT).toBe(0.25)
    expect(spread).toBeGreaterThan(1.5)
    expect(spread).toBeLessThan(2)
    expect(spread ** 2).toBeLessThan(4)
  })

  it('rises with the buy-in, all the way up the band', () => {
    const steps = [5, 11, 22, 33, 54, 60].map(stakeFactor)
    for (let i = 1; i < steps.length; i += 1) expect(steps[i]).toBeGreaterThan(steps[i - 1])
  })

  it('goes no further than the band, in either direction', () => {
    // A stray row from outside should be dull rather than spectacular.
    expect(stakeFactor(500)).toBeCloseTo(stakeFactor(STAKE_CEILING), 10)
    expect(stakeFactor(1)).toBeCloseTo(stakeFactor(STAKE_FLOOR), 10)
  })

  it('does not fall over on a buy-in that is not one', () => {
    expect(stakeFactor(0)).toBe(1)
    expect(stakeFactor(-20)).toBe(1)
    expect(stakeFactor(Number.NaN)).toBe(1)
  })
})

describe('what is in the challenge', () => {
  it('takes the band, ends included', () => {
    expect(isEligible(result({ buyIn: STAKE_FLOOR }))).toBe(true)
    expect(isEligible(result({ buyIn: STAKE_CEILING }))).toBe(true)
    expect(isEligible(result({ buyIn: 22 }))).toBe(true)
  })

  it('leaves out anything cheaper or dearer', () => {
    expect(isEligible(result({ buyIn: 4.99 }))).toBe(false)
    expect(isEligible(result({ buyIn: 109 }))).toBe(false)
    expect(isEligible(result({ buyIn: 0 }))).toBe(false)
  })

  it('splits a log into what counts and what does not', () => {
    const log = [
      result({ player: 'Ana', buyIn: 22 }),
      result({ player: 'Bogdan', buyIn: 215 }),
      result({ player: 'Cristi', buyIn: 2.2 }),
    ]
    expect(eligible(log).map((row) => row.player)).toEqual(['Ana'])
    expect(ineligible(log).map((row) => row.player)).toEqual(['Bogdan', 'Cristi'])
  })

  it('keeps the two halves adding up to the whole', () => {
    const log = [result({ buyIn: 22 }), result({ buyIn: 215 }), result({ buyIn: 5 })]
    expect(eligible(log).length + ineligible(log).length).toBe(log.length)
  })
})

describe('the two competitions', () => {
  it('are best ten in a month, and best fifty in a year', () => {
    expect(FORMATS.monthly).toMatchObject({ best: 10, period: 'month' })
    expect(FORMATS.yearly).toMatchObject({ best: 50, period: 'year' })
  })

  it('carry no price: nothing on the site is paid into', () => {
    expect(FORMATS.monthly).not.toHaveProperty('fee')
    expect(FORMATS.yearly).not.toHaveProperty('fee')
  })
})

describe('periods', () => {
  const log = [
    result({ date: '2026-07-04' }),
    result({ date: '2026-07-30' }),
    result({ date: '2026-08-01' }),
    result({ date: '2025-12-31' }),
  ]

  it('cuts a calendar month', () => {
    expect(inMonth(log, '2026-07')).toHaveLength(2)
  })

  it('cuts a calendar year', () => {
    expect(inYear(log, '2026')).toHaveLength(3)
  })

  it('lists the periods it has, newest first', () => {
    expect(monthsIn(log)).toEqual(['2026-08', '2026-07', '2025-12'])
    expect(yearsIn(log)).toEqual(['2026', '2025'])
  })
})

describe('showing the working', () => {
  it('hands back the results a standing is made of, best first', () => {
    const format = { ...FORMATS.monthly, best: 2 }
    const counted = countedFor(
      [
        result({ player: 'Ana', entrants: 1000, place: 1000 }),
        result({ player: 'Ana', entrants: 1000, place: 10 }),
        result({ player: 'Ana', entrants: 1000, place: 40 }),
        result({ player: 'Bogdan', entrants: 1000, place: 1 }),
      ],
      'Ana',
      format,
    )
    expect(counted).toHaveLength(2)
    expect(counted.map((entry) => Math.round(entry.score))).toEqual([1000, 500])
  })
})

describe('the last longer', () => {
  const main = (over: Partial<ChallengeResult> = {}) =>
    result({ event: 'Daily Main', site: 'GGPoker', buyIn: 54, ...over })

  it('knows the one event it is run in', () => {
    expect(DAILY_MAIN).toEqual({ event: 'Daily Main', site: 'GGPoker', buyIn: 54 })
    expect(isLastLonger(main(), DAILY_MAIN)).toBe(true)
  })

  it('is not the same name in another lobby, or at another buy-in', () => {
    // A Mini Main and a satellite into the Main are not the Main.
    expect(isLastLonger(main({ site: 'PokerStars' }), DAILY_MAIN)).toBe(false)
    expect(isLastLonger(main({ buyIn: 5.5 }), DAILY_MAIN)).toBe(false)
    expect(isLastLonger(main({ event: 'Mini Main' }), DAILY_MAIN)).toBe(false)
  })

  it('gives the night to whoever busted last', () => {
    const [round] = lastLongerRounds([
      main({ player: 'Ana', place: 80 }),
      main({ player: 'Bogdan', place: 12 }),
      main({ player: 'Cristi', place: 340 }),
    ])
    expect(round.winners).toEqual(['Bogdan'])
    expect(round.place).toBe(12)
    expect(round.contested).toBe(3)
  })

  it('reports what the winner cashed, not what they scored', () => {
    // The last longer is a tournament everybody entered, so the answer to
    // "what did lasting longest get you" is in money.
    const [round] = lastLongerRounds([
      main({ player: 'Ana', entrants: 1000, place: 10, cashed: 420, bounties: 99 }),
      main({ player: 'Bogdan', entrants: 1000, place: 500, cashed: 0 }),
    ])
    expect(round.cash).toBe(420)
  })

  it('counts the prize only, with the buy-in left on and the heads left out', () => {
    const [round] = lastLongerRounds([
      main({ player: 'Ana', place: 10, buyIn: 54, cashed: 200, bounties: 150 }),
      main({ player: 'Bogdan', place: 900 }),
    ])
    expect(round.cash).toBe(200)
  })

  it('does not record a walkover as a win', () => {
    // One entrant is not a contest, and counting it would reward being the
    // only one awake.
    expect(lastLongerRounds([main({ player: 'Ana', date: '2026-07-04' })])).toEqual([])
    expect(MIN_CONTESTED).toBe(2)
  })

  it('keeps the nights apart', () => {
    const rounds = lastLongerRounds([
      main({ date: '2026-07-04', player: 'Ana', place: 5 }),
      main({ date: '2026-07-04', player: 'Bogdan', place: 50 }),
      main({ date: '2026-07-05', player: 'Ana', place: 90 }),
      main({ date: '2026-07-05', player: 'Bogdan', place: 9 }),
    ])
    expect(rounds).toHaveLength(2)
    expect(rounds.map((round) => round.date)).toEqual(['2026-07-05', '2026-07-04'])
    expect(rounds.map((round) => round.winners[0])).toEqual(['Bogdan', 'Ana'])
  })

  it('shows both names rather than picking one, when the data says they tied', () => {
    // Two people cannot finish 40th in the same tournament, so this is a typo
    // somewhere — and quietly choosing a winner would hide it.
    const [round] = lastLongerRounds([
      main({ player: 'Ana', place: 40 }),
      main({ player: 'Bogdan', place: 40 }),
    ])
    expect(round.winners).toEqual(['Ana', 'Bogdan'])
  })

  it('ignores everything that is not the Main', () => {
    expect(
      lastLongerRounds([
        result({ player: 'Ana', event: 'Sunday Major', place: 1 }),
        main({ player: 'Bogdan', place: 70 }),
        main({ player: 'Cristi', place: 90 }),
      ])[0].winners,
    ).toEqual(['Bogdan'])
  })
})

describe('the last longer table', () => {
  const night = (date: string, places: Record<string, number>) =>
    Object.entries(places).map(([player, place]) =>
      result({ event: 'Daily Main', site: 'GGPoker', buyIn: 54, date, player, place }),
    )

  const log = [
    ...night('2026-07-01', { Ana: 10, Bogdan: 200, Cristi: 400 }),
    ...night('2026-07-02', { Ana: 300, Bogdan: 20 }),
    ...night('2026-07-03', { Ana: 5, Bogdan: 600, Cristi: 60 }),
  ]

  it('counts the nights each player took', () => {
    const table = lastLongerStandings(log)
    expect(table.map((row) => [row.player, row.won])).toEqual([
      ['Ana', 2],
      ['Bogdan', 1],
      ['Cristi', 0],
    ])
  })

  it('counts the nights they turned up for', () => {
    const table = new Map(lastLongerStandings(log).map((row) => [row.player, row]))
    expect(table.get('Ana')?.played).toBe(3)
    expect(table.get('Cristi')?.played).toBe(2)
    expect(table.get('Cristi')?.winPct).toBe(0)
    expect(table.get('Ana')?.winPct).toBeCloseTo(66.67, 1)
  })

  it('remembers the deepest anybody got, win or not', () => {
    const table = new Map(lastLongerStandings(log).map((row) => [row.player, row]))
    expect(table.get('Bogdan')?.bestPlace).toBe(20)
    expect(table.get('Cristi')?.bestPlace).toBe(60)
  })

  it('adds up what the winning nights paid', () => {
    const table = new Map(lastLongerStandings(log).map((row) => [row.player, row]))
    const rounds = lastLongerRounds(log).filter((round) => round.winners.includes('Ana'))
    expect(table.get('Ana')?.cashFromWins).toBeCloseTo(
      rounds.reduce((sum, round) => sum + round.cash, 0),
      6,
    )
  })

  it('lets a tie on wins share a rank', () => {
    const table = lastLongerStandings([
      ...night('2026-07-01', { Ana: 10, Bogdan: 200 }),
      ...night('2026-07-02', { Ana: 300, Bogdan: 20 }),
    ])
    expect(table.map((row) => row.rank)).toEqual([1, 1])
  })

  it('leaves out a player whose only nights were walkovers', () => {
    const table = lastLongerStandings([
      ...night('2026-07-01', { Ana: 10, Bogdan: 200 }),
      ...night('2026-07-09', { Cristi: 3 }),
    ])
    expect(table.map((row) => row.player)).toEqual(['Ana', 'Bogdan'])
  })

  it('has no table without a contest', () => {
    expect(lastLongerStandings([])).toEqual([])
  })
})

describe('the periods on offer', () => {
  const log = [
    result({ date: '2027-03-04' }),
    result({ date: '2027-03-19' }),
    result({ date: '2026-11-02' }),
  ]

  /** The part of the list that has actually happened, which leads it. */
  const soFar = (offered: string[], today: string) =>
    offered.filter((period) => !isUpcoming(period, today))

  it('offers this month before anybody has played, so a new leaderboard opens on something', () => {
    expect(soFar(monthsToOffer([], '2026-12-04'), '2026-12-04')).toEqual(['2026-12'])
    expect(soFar(yearsToOffer([], '2026-12-04'), '2026-12-04')).toEqual(['2026'])
  })

  it('offers every month played in, and this one, newest first', () => {
    expect(soFar(monthsToOffer(log, '2027-04-10'), '2027-04-10')).toEqual([
      '2027-04',
      '2027-03',
      '2026-11',
    ])
  })

  it('does not list this month twice when it has results in it', () => {
    const offered = monthsToOffer(log, '2027-03-30')
    expect(soFar(offered, '2027-03-30')).toEqual(['2027-03', '2026-11'])
    expect(offered.filter((month) => month === '2027-03')).toHaveLength(1)
  })

  it('offers no past month nobody played in', () => {
    // Twelve empty months of a season nobody declared would be twelve tables
    // of noughts. Months still to come are a different matter — those are
    // the ones somebody is setting a race up for.
    expect(monthsToOffer(log, '2027-04-10')).not.toContain('2027-01')
    expect(monthsToOffer(log, '2027-04-10')).not.toContain('2027-02')
  })

  it('lists the years newest first, with this one among them', () => {
    expect(soFar(yearsToOffer(log, '2028-01-02'), '2028-01-02')).toEqual([
      '2028',
      '2027',
      '2026',
    ])
  })

  it('opens on the newest month anybody has played', () => {
    // Not on the month in progress: on the first of April that would hide
    // how March finished behind an empty table.
    expect(openingMonth(log, '2027-04-01')).toBe('2027-03')
  })

  it('opens on this month when nobody has played yet', () => {
    expect(openingMonth([], '2026-12-04')).toBe('2026-12')
  })
})

describe('qualifying for the year', () => {
  const night = (player: string, date: string, place: number) =>
    result({ player, date, place, entrants: 1000, buyIn: 5 })

  it('keeps each player a month at a time', () => {
    const log = [
      ...Array.from({ length: 5 }, (_, i) => night('Ana', '2027-01-0' + (i + 1), 10 + i)),
      ...Array.from({ length: 5 }, (_, i) => night('Ana', '2027-02-0' + (i + 1), 10 + i)),
    ]
    expect(monthlyQualifiers(log, 3)).toHaveLength(6)
  })

  it('takes the best of a month and leaves the rest out', () => {
    const log = [night('Ana', '2027-01-01', 1), night('Ana', '2027-01-02', 900), night('Ana', '2027-01-03', 5)]
    const kept = monthlyQualifiers(log, 2).map((row) => row.place).sort((a, b) => a - b)
    expect(kept).toEqual([1, 5])
  })

  it('does not let one player eat another player\'s places', () => {
    const log = [
      night('Ana', '2027-01-01', 1),
      night('Ana', '2027-01-02', 2),
      night('Bogdan', '2027-01-03', 800),
    ]
    const kept = monthlyQualifiers(log, 2)
    expect(kept.filter((row) => row.player === 'Bogdan')).toHaveLength(1)
  })

  it('keeps everything when nobody fills their ten', () => {
    const log = [night('Ana', '2027-01-01', 4), night('Ana', '2027-02-01', 9)]
    expect(monthlyQualifiers(log, 10)).toHaveLength(2)
  })

  it('means a score outside a monthly ten can never reach the year', () => {
    // The whole point of the rule: a result has to earn its place twice.
    const strong = Array.from({ length: 10 }, (_, i) => night('Ana', '2027-01-0' + ((i % 9) + 1), i + 1))
    const extra = night('Ana', '2027-01-15', 400)
    const kept = monthlyQualifiers([...strong, extra], 10)
    expect(kept).toHaveLength(10)
    expect(kept.some((row) => row.id === extra.id)).toBe(false)
  })

  it('has nothing to qualify out of an empty log', () => {
    expect(monthlyQualifiers([], 10)).toEqual([])
  })
})

describe('what has been entered', () => {
  it('puts the newest entry first, whenever it was played', () => {
    const rows = history([
      result({ id: 'a', date: '2027-03-01', added: '2027-03-02' }),
      result({ id: 'b', date: '2027-01-01', added: '2027-05-09' }),
    ])
    expect(rows.map((row) => row.result.id)).toEqual(['b', 'a'])
  })

  it('sends a row with no entry date to the bottom rather than the top', () => {
    const rows = history([
      result({ id: 'old' }),
      result({ id: 'new', added: '2027-02-02' }),
    ])
    expect(rows.map((row) => row.result.id)).toEqual(['new', 'old'])
  })

  it('falls back to the night played when two went in together', () => {
    const rows = history([
      result({ id: 'a', date: '2027-01-01', added: '2027-05-01' }),
      result({ id: 'b', date: '2027-04-01', added: '2027-05-01' }),
    ])
    expect(rows.map((row) => row.result.id)).toEqual(['b', 'a'])
  })

  it('keeps a result the band throws out, and marks it', () => {
    const rows = history([result({ buyIn: 215 }), result({ buyIn: 22 })])
    expect(rows.map((row) => row.counts)).toContain(false)
    expect(rows.map((row) => row.counts)).toContain(true)
    expect(rows).toHaveLength(2)
  })

  it('carries the score each row produced', () => {
    const [row] = history([result({ entrants: 1000, place: 10, buyIn: 5 })])
    expect(row.score).toBeCloseTo(1000, 6)
  })
})

describe('prize money per player', () => {
  it('adds up what each of them cashed', () => {
    const paid = cashByPlayer([
      result({ player: 'Ana', cashed: 120 }),
      result({ player: 'Ana', cashed: 40 }),
      result({ player: 'Bogdan', cashed: 500 }),
    ])
    expect(paid.get('Ana')).toBe(160)
    expect(paid.get('Bogdan')).toBe(500)
  })

  it('counts a result that scored nothing, because the money is still money', () => {
    // Out of the band, so no points — but they did win it.
    const paid = cashByPlayer([result({ player: 'Ana', buyIn: 215, cashed: 900 })])
    expect(paid.get('Ana')).toBe(900)
  })

  it('leaves bounties out and the buy-in on', () => {
    const paid = cashByPlayer([result({ player: 'Ana', buyIn: 54, cashed: 200, bounties: 300 })])
    expect(paid.get('Ana')).toBe(200)
  })

  it('gives a player who never cashed a nought rather than nothing', () => {
    const paid = cashByPlayer([result({ player: 'Ana', cashed: 0 })])
    expect(paid.get('Ana')).toBe(0)
  })

  it('adds the heads up on their own', () => {
    const heads = bountyByPlayer([
      result({ player: 'Ana', buyIn: 54, bounties: 108 }),
      result({ player: 'Ana', buyIn: 54, bounties: 27 }),
      result({ player: 'Bogdan', buyIn: 54, bounties: 0 }),
    ])
    expect(heads.get('Ana')).toBe(135)
    expect(heads.get('Bogdan')).toBe(0)
  })

  it('adds cashes and heads together for what the month was worth', () => {
    const log = [
      result({ player: 'Ana', buyIn: 54, cashed: 200, bounties: 300 }),
      result({ player: 'Ana', buyIn: 54, cashed: 0, bounties: 54 }),
      result({ player: 'Bogdan', buyIn: 54, cashed: 90, bounties: 0 }),
    ]
    const all = moneyByPlayer(log)
    expect(all.get('Ana')).toBe(554)
    expect(all.get('Bogdan')).toBe(90)
  })

  it('splits into the two figures the player window shows', () => {
    // The three have to agree, because the window shows the parts under
    // the sum and somebody will add them up.
    const log = [
      result({ player: 'Ana', buyIn: 54, cashed: 200, bounties: 300 }),
      result({ player: 'Ana', buyIn: 11, cashed: 45, bounties: 22 }),
    ]
    const cash = cashByPlayer(log).get('Ana') ?? 0
    const heads = bountyByPlayer(log).get('Ana') ?? 0
    expect(cash + heads).toBe(moneyByPlayer(log).get('Ana'))
  })

  it('counts money from a result that scored no points at all', () => {
    // Out of the band, so the points ignore it. The money happened.
    const log = [result({ player: 'Ana', buyIn: 215, cashed: 900, bounties: 430 })]
    expect(moneyByPlayer(log).get('Ana')).toBe(1330)
  })

  it('ignores a negative in either half', () => {
    const log = [result({ player: 'Ana', buyIn: 54, cashed: -50, bounties: -20 })]
    expect(moneyByPlayer(log).get('Ana')).toBe(0)
    expect(bountyByPlayer(log).get('Ana')).toBe(0)
  })

  it('ignores a negative, which is not a cash', () => {
    expect(cashByPlayer([result({ player: 'Ana', cashed: -50 })]).get('Ana')).toBe(0)
  })
})

describe('a roster of players who have not played', () => {
  const roster = ['Ana', 'Bogdan', 'Cristi', 'Dana']

  it('puts everybody entered on the table, at nought', () => {
    // They have paid and they are in the pot; hiding them until their first
    // result would tell everybody the field is smaller than it is.
    const table = standings([], FORMATS.monthly, roster)
    expect(table.map((row) => row.player).sort()).toEqual([...roster].sort())
    expect(table.every((row) => row.points === 0 && row.played === 0)).toBe(true)
  })

  it('ranks them all level while nobody has scored', () => {
    expect(standings([], FORMATS.monthly, roster).every((row) => row.rank === 1)).toBe(true)
  })

  it('lets somebody who has played rise above the rest', () => {
    const table = standings(
      [result({ player: 'Bogdan', entrants: 1000, place: 10 })],
      FORMATS.monthly,
      roster,
    )
    expect(table[0].player).toBe('Bogdan')
    expect(table).toHaveLength(4)
    expect(table[1].rank).toBe(2)
  })

  it('still counts somebody with results who is not on the roster', () => {
    const table = standings([result({ player: 'Guest' })], FORMATS.monthly, roster)
    expect(table.map((row) => row.player)).toContain('Guest')
  })
})

describe('the year to open on', () => {
  it('is the newest with anything in it', () => {
    expect(openingYear([result({ date: '2026-12-04' })], '2027-02-01')).toBe('2026')
  })

  it('falls back to this year before anybody plays', () => {
    expect(openingYear([], '2027-02-01')).toBe('2027')
  })

  it('prefers the newest when both years have results', () => {
    expect(
      openingYear([result({ date: '2026-12-04' }), result({ date: '2027-02-01' })], '2027-02-01'),
    ).toBe('2027')
  })
})

describe('fitting whole units into a total', () => {
  const sum = (parts: readonly number[]) => parts.reduce((total, part) => total + part, 0)

  it('adds up to the total rather than to the rounded parts', () => {
    // The case the money columns kept getting wrong: rounded apart these
    // are 3,266 and 476, which is a dollar more than the 3,741 above them.
    expect(Math.round(3265.6) + Math.round(475.6)).toBe(3742)

    const parts = wholeShares([3265.6, 475.6])
    expect(sum(parts)).toBe(3741)
    // Which half gives up the dollar is not worth pinning down: the two
    // fractions are the same to the eye and differ only in the last bits of
    // a float. Every part staying within a dollar of itself is the promise.
    expect(Math.abs(parts[0] - 3265.6)).toBeLessThan(1)
    expect(Math.abs(parts[1] - 475.6)).toBeLessThan(1)
  })

  it('gives everybody their floor and the spare to the largest fraction', () => {
    expect(wholeShares([137.5, 82.5, 55])).toEqual([138, 82, 55])
    expect(wholeShares([0.2, 0.3, 0.5])).toEqual([0, 0, 1])
  })

  it('keeps the order it was given when fractions tie', () => {
    // Stable, so the caller decides who the spare unit favours by the order
    // the parts arrive in.
    expect(wholeShares([10.5, 20.5])).toEqual([11, 20])
    expect(wholeShares([20.5, 10.5])).toEqual([21, 10])
  })

  it('hits a total it is handed rather than the one it works out', () => {
    // The window is given the figure the standings column shows, so the two
    // cannot disagree even if the halves were summed somewhere else.
    expect(sum(wholeShares([100.4, 100.4], 201))).toBe(201)
  })

  it('leaves whole parts alone', () => {
    expect(wholeShares([10, 20, 30])).toEqual([10, 20, 30])
  })

  it('has nothing to do with no parts', () => {
    expect(wholeShares([])).toEqual([])
  })

  it('treats a part that is not a number as nothing', () => {
    // The 11 is the lone real part rounding up, not the NaN contributing.
    expect(wholeShares([Number.NaN, 10.5])).toEqual([0, 11])
    expect(wholeShares([Number.NaN, 10.4])).toEqual([0, 10])
  })

  it('always adds up, over a spread of awkward splits', () => {
    for (let i = 0; i < 200; i += 1) {
      const parts = [i / 7, i / 3, i / 11, i / 13]
      expect(sum(wholeShares(parts))).toBe(Math.round(sum(parts)))
    }
  })
})

describe('what it would take tonight', () => {
  const row = (over: Partial<Standing> = {}): Standing => ({
    rank: 1,
    player: 'Ana',
    points: 0,
    counted: 0,
    played: 0,
    best: 0,
    cutoff: null,
    fromBounties: 0,
    ...over,
  })

  describe('the depth a target needs', () => {
    it('is the finishing term turned around', () => {
      // 100 root(N/R) = 1000 at the floor stake wants N/R = 100, which is
      // the top one per cent of whatever the field happens to be.
      expect(depthNeeded(1000, STAKE_FLOOR)).toBeCloseTo(0.01, 9)
      expect(depthNeeded(200, STAKE_FLOOR)).toBeCloseTo(0.25, 9)
    })

    it('is the whole field when turning up already beats it', () => {
      // Last of the field is worth 100 at the floor, so anything under that
      // is beaten by any finish at all.
      expect(depthNeeded(99, STAKE_FLOOR)).toBe(1)
      expect(depthNeeded(0, STAKE_FLOOR)).toBe(1)
      expect(depthNeeded(-50, STAKE_FLOOR)).toBe(1)
      expect(depthNeeded(Number.NaN, STAKE_FLOOR)).toBe(1)
    })

    it('asks for less of a dearer field, by the stake factor squared', () => {
      const cheap = depthNeeded(1000, STAKE_FLOOR)
      const dear = depthNeeded(1000, STAKE_CEILING)
      expect(dear).toBeGreaterThan(cheap)
      // Finishing points go as the root of the field, so a factor of f on
      // the score is f squared on the depth.
      expect(dear / cheap).toBeCloseTo(stakeFactor(STAKE_CEILING) ** 2, 9)
    })
  })

  describe('the place a target needs', () => {
    it('beats the target rather than matching it', () => {
      // 10th of 1,000 is worth exactly 1,000, and a result level with the
      // cutoff moves nothing, so the answer is the place above it.
      expect(finishPoints(1000, 10)).toBeCloseTo(1000, 9)
      expect(placeNeeded(1000, 1000, STAKE_FLOOR)).toBe(9)
    })

    it('is the same share of a bigger field', () => {
      expect(placeNeeded(1000, 10000, STAKE_FLOOR)).toBe(99)
      expect(placeNeeded(1000, 2500, STAKE_FLOOR)).toBe(24)
    })

    it('is any finish when the target is nothing', () => {
      expect(placeNeeded(0, 1500, STAKE_FLOOR)).toBe(1500)
      expect(placeNeeded(99, 1500, STAKE_FLOOR)).toBe(1500)
    })

    it('is null when winning it outright would not do', () => {
      // A win in 1,000 is worth 3,162 at the floor stake.
      expect(placeNeeded(5000, 1000, STAKE_FLOOR)).toBeNull()
      expect(placeNeeded(3163, 1000, STAKE_FLOOR)).toBeNull()
      expect(placeNeeded(3000, 1000, STAKE_FLOOR)).toBe(1)
    })

    it('handles a field nobody could call one', () => {
      expect(placeNeeded(50, 1, STAKE_FLOOR)).toBe(1)
      expect(placeNeeded(150, 1, STAKE_FLOOR)).toBeNull()
      expect(placeNeeded(100, 0, STAKE_FLOOR)).toBeNull()
      expect(placeNeeded(100, Number.NaN, STAKE_FLOOR)).toBeNull()
    })

    it('lets a dearer game finish shallower', () => {
      const cheap = placeNeeded(1000, 2500, STAKE_FLOOR) ?? 0
      const dear = placeNeeded(1000, 2500, STAKE_CEILING) ?? 0
      expect(dear).toBeGreaterThan(cheap)
    })

    it('agrees with the scoring formula on both sides of the line', () => {
      // The test that matters: whatever the inverse says, scoring that
      // finish has to beat the target and scoring one place deeper has not.
      for (const buyIn of [STAKE_FLOOR, 11, 22, 54, STAKE_CEILING]) {
        for (const entrants of [100, 1000, 2500, 9999]) {
          for (const target of [120, 500, 1000, 2000, 4000]) {
            const place = placeNeeded(target, entrants, buyIn)
            if (place === null) {
              expect(score(result({ entrants, place: 1, buyIn }))).toBeLessThanOrEqual(target)
              continue
            }
            expect(score(result({ entrants, place, buyIn }))).toBeGreaterThan(target)
            if (place < entrants) {
              expect(score(result({ entrants, place: place + 1, buyIn }))).toBeLessThanOrEqual(
                target,
              )
            }
          }
        }
      }
    })
  })

  describe('the score that reaches a total', () => {
    it('is the plain gap while the quota has room', () => {
      expect(scoreToReach(row({ points: 400, cutoff: null }), 1000)).toBe(600)
    })

    it('is the gap plus the cutoff once the quota is full', () => {
      // A new score replaces the worst one rather than joining it, so the
      // ground that score was already holding has to be made up as well.
      expect(scoreToReach(row({ points: 400, counted: 10, cutoff: 150 }), 1000)).toBe(750)
    })

    it('is nothing once they are there, and never less', () => {
      expect(scoreToReach(row({ points: 1000, cutoff: 150 }), 1000)).toBe(0)
      expect(scoreToReach(row({ points: 2000, cutoff: 150 }), 1000)).toBe(0)
    })

    it('costs more than the gap, read off a real table', () => {
      const format = { ...FORMATS.monthly, best: 2 }
      const log = [
        result({ player: 'Ana', entrants: 1000, place: 10 }),
        result({ player: 'Ana', entrants: 1000, place: 40 }),
        result({ player: 'Bogdan', entrants: 1000, place: 100 }),
        result({ player: 'Bogdan', entrants: 1000, place: 250 }),
      ]
      const [ana, bogdan] = standings(log, format)
      const needed = scoreToReach(bogdan, ana.points)

      expect(bogdan.counted).toBe(2)
      // Swapping it for the cutoff lands him exactly level, which is first
      // place: ties share a rank, so catching is enough.
      expect(bogdan.points - (bogdan.cutoff ?? 0) + needed).toBeCloseTo(ana.points, 6)
      expect(needed).toBeGreaterThan(ana.points - bogdan.points)
    })
  })
})


describe('setting a race up before it starts', () => {
  const log: ChallengeResult[] = [
    result({ date: '2026-11-02' }),
    result({ date: '2026-12-01' }),
  ]

  it('offers every month of next year in December, which is when a season gets arranged', () => {
    const offered = monthsToOffer(log, '2026-12-09')
    for (let month = 1; month <= 12; month += 1) {
      expect(offered).toContain(`2027-${String(month).padStart(2, '0')}`)
    }
  })

  it('offers next year itself', () => {
    expect(yearsToOffer(log, '2026-12-09')).toContain('2027')
  })

  it('keeps the month in progress at the top, not buried under a year of empties', () => {
    // The reason the list is two groups rather than one sort: newest-first
    // across the lot would put December 2027 first and this month 13th.
    expect(monthsToOffer(log, '2026-12-09')[0]).toBe('2026-12')
    expect(yearsToOffer(log, '2026-12-09')[0]).toBe('2026')
  })

  it('runs the months still to come in the order they will arrive', () => {
    const offered = monthsToOffer([], '2026-12-09')
    const ahead = offered.filter((month) => isUpcoming(month, '2026-12-09'))
    expect(ahead[0]).toBe('2027-01')
    expect(ahead.at(-1)).toBe('2027-12')
    expect([...ahead].sort((a, b) => a.localeCompare(b))).toEqual(ahead)
  })

  it('stops at the end of next year rather than running on forever', () => {
    const offered = monthsToOffer([], '2026-12-09')
    expect(offered).not.toContain('2028-01')
    expect(yearsToOffer([], '2026-12-09')).not.toContain('2028')
  })

  it('still reaches the end of next year from the middle of this one', () => {
    const offered = monthsToOffer([], '2026-06-15')
    expect(offered).toContain('2026-07')
    expect(offered).toContain('2027-12')
    expect(offered).not.toContain('2028-01')
    // June is where it stands, so May is gone and July is ahead.
    expect(offered).not.toContain('2026-05')
  })

  it('does not list a month twice when somebody has already played in the future', () => {
    // A result dated ahead of today puts its month in both groups unless the
    // two are merged, and a duplicated <option> is a React key collision.
    const ahead: ChallengeResult[] = [result({ date: '2027-05-04' })]
    const offered = monthsToOffer(ahead, '2026-12-09')
    expect(offered.filter((month) => month === '2027-05')).toHaveLength(1)
    expect(new Set(offered).size).toBe(offered.length)

    const years = yearsToOffer(ahead, '2026-12-09')
    expect(years.filter((year) => year === '2027')).toHaveLength(1)
    expect(new Set(years).size).toBe(years.length)
  })

  it('knows which periods have not started, at either resolution', () => {
    expect(isUpcoming('2027-01', '2026-12-09')).toBe(true)
    expect(isUpcoming('2026-12', '2026-12-09')).toBe(false)
    expect(isUpcoming('2026-11', '2026-12-09')).toBe(false)
    expect(isUpcoming('2027', '2026-12-09')).toBe(true)
    expect(isUpcoming('2026', '2026-12-09')).toBe(false)
  })

  it('does not open on a month that has not started', () => {
    // The whole list now reaches into next year; what opens must not.
    expect(openingMonth(log, '2026-12-09')).toBe('2026-12')
    expect(openingYear(log, '2026-12-09')).toBe('2026')
    expect(isUpcoming(openingMonth([], '2026-12-09'), '2026-12-09')).toBe(false)
  })

  it('crosses the year end without inventing a thirteenth month', () => {
    const offered = monthsToOffer([], '2026-11-30')
    expect(offered).toContain('2026-12')
    expect(offered).toContain('2027-01')
    expect(offered).not.toContain('2026-13')
    expect(offered).not.toContain('2027-00')
    for (const month of offered) expect(month).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/)
  })
})
