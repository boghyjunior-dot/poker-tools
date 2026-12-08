import { describe, expect, it } from 'vitest'
import { rng } from './seededRandom'
import { POSITIONS, type Position } from './preflopCharts'
import { shoveChart, shovingSeats } from './pushFold'
import { cellIndexOf } from './pushFoldRanges'
import {
  DRILL_SIZE,
  DRILL_STACKS,
  DRILL_TABLES,
  EDGE_CELLS,
  answeredCount,
  callRangesFor,
  cardsOf,
  chooseCell,
  clearStoredRun,
  currentHand,
  dealDrill,
  dealSuits,
  decodeRun,
  tableShare,
  defaultSuits,
  encodeRun,
  gradeAnswer,
  gradeRun,
  isFinished,
  readHand,
  readStoredRun,
  recordAnswer,
  stackBandOf,
  suitsFit,
  startRun,
  storeRun,
  summarise,
  tableSpot,
  verdictFor,
  type DrillAnswer,
  type DrillHand,
  type DrillRun,
} from './pushFoldDrill'

function run(seed = 7, size = DRILL_SIZE): DrillRun {
  return startRun(rng(seed), size)
}

/** Answer a whole run the same way, which is how a drill gets measured. */
function answerAll(from: DrillRun, said: DrillAnswer): DrillRun {
  let current = from
  while (!isFinished(current)) current = recordAnswer(current, said)
  return current
}

describe('dealing a run', () => {
  it('deals the hundred hands it was asked for', () => {
    expect(dealDrill(DRILL_SIZE, rng(1))).toHaveLength(DRILL_SIZE)
    expect(dealDrill(12, rng(1))).toHaveLength(12)
    expect(dealDrill(0, rng(1))).toHaveLength(0)
  })

  it('deals the same run twice from the same seed', () => {
    expect(dealDrill(30, rng(99))).toEqual(dealDrill(30, rng(99)))
  })

  it('deals different runs from different seeds', () => {
    expect(dealDrill(30, rng(1))).not.toEqual(dealDrill(30, rng(2)))
  })

  it('puts every table size in every round', () => {
    // Ten hands cannot cover thirteen depths, so this is the guarantee a
    // round does keep: the sizes are shared out rather than drawn, and a
    // round of ten heads-up spots is not something the shuffle can produce.
    for (const seed of [4, 14, 24, 34, 44]) {
      const tables = new Set(dealDrill(DRILL_SIZE, rng(seed)).map((hand) => hand.spot.players))
      for (const players of DRILL_TABLES) expect(tables, `seed ${seed}`).toContain(players)
    }
  })

  it('varies the depth inside a round rather than repeating one', () => {
    for (const seed of [4, 14, 24, 34, 44]) {
      const stacks = new Set(dealDrill(DRILL_SIZE, rng(seed)).map((hand) => hand.spot.heroStack))
      // Drawn without replacement per table size, so ten hands land on at
      // least five different depths however the shuffle falls.
      expect(stacks.size, `seed ${seed}`).toBeGreaterThanOrEqual(5)
    }
  })

  it('reaches every depth and every seat over a handful of rounds', () => {
    // What a hundred-hand run used to promise in one go. The pool did not
    // shrink when the round did: each round reshuffles the whole list.
    const stacks = new Set<number>()
    const seats = new Set<string>()
    for (let seed = 1; seed <= 20; seed++) {
      for (const hand of dealDrill(DRILL_SIZE, rng(seed))) {
        stacks.add(hand.spot.heroStack)
        seats.add(hand.spot.heroPosition)
      }
    }
    for (const stack of DRILL_STACKS) expect(stacks).toContain(stack)
    for (const seat of shovingSeats(Math.max(...DRILL_TABLES))) expect(seats).toContain(seat)
  })

  it('never seats hero in the big blind, or off the table', () => {
    for (const hand of dealDrill(DRILL_SIZE, rng(5))) {
      expect(hand.spot.heroPosition).not.toBe('BB')
      expect(shovingSeats(hand.spot.players)).toContain(hand.spot.heroPosition)
    }
  })

  it('shares a round out between the table sizes, biggest first', () => {
    expect(tableShare(10)).toEqual([2, 2, 2, 2, 2])
    expect(tableShare(12)).toEqual([3, 3, 2, 2, 2])
    expect(tableShare(3)).toEqual([1, 1, 1, 0, 0])
    expect(tableShare(0)).toEqual([0, 0, 0, 0, 0])
    expect(tableShare(10).reduce((sum, n) => sum + n, 0)).toBe(10)
  })

  it('asks about hands that exist, in spots that build', () => {
    for (const hand of dealDrill(DRILL_SIZE, rng(6))) {
      expect(cellIndexOf(hand.hand)).not.toBeNull()
      expect(() => tableSpot(hand.spot)).not.toThrow()
    }
  })

  it('posts an ante in some spots and not others', () => {
    const modes = new Set(dealDrill(DRILL_SIZE, rng(8)).map((hand) => hand.spot.anteMode))
    expect(modes.size).toBeGreaterThan(1)
    expect(modes).toContain('none')
  })

  it('leans on the hands sitting near the line', () => {
    const hands = dealDrill(DRILL_SIZE, rng(11))
    const edge = hands.filter((hand) => hand.band === 'edge').length
    expect(edge).toBeGreaterThan(DRILL_SIZE / 2)
    // But not all of them: obvious hands are most of what you are dealt, and
    // a run without any would be its own kind of unrealistic.
    expect(edge).toBeLessThan(DRILL_SIZE)
  })
})

describe('the run is worth answering', () => {
  it('cannot be beaten by shoving everything or folding everything', () => {
    // This is the whole claim the sampling makes. Uniform draws at these
    // depths are easy folds and "always fold" would score in the nineties;
    // if either blanket answer ever gets near that again, the draw has
    // stopped being a drill.
    //
    // Pooled over thirty rounds rather than read off one. Ten answers is a
    // sample where eight right is an ordinary afternoon, so a threshold on a
    // single round would be measuring the seed rather than the draw.
    let pushed = 0
    let folded = 0
    let asked = 0
    for (let seed = 21; seed < 51; seed++) {
      const dealt = run(seed)
      pushed += summarise(answerAll(dealt, 'push')).correct
      folded += summarise(answerAll(dealt, 'fold')).correct
      asked += dealt.hands.length
    }
    expect((pushed / asked) * 100).toBeLessThan(75)
    expect((folded / asked) * 100).toBeLessThan(75)
    // Every hand is one or the other, so the two scores account for all of it.
    expect(pushed + folded).toBe(asked)
  })

  it('asks questions the equity table can actually settle', () => {
    for (const hand of dealDrill(40, rng(22))) {
      const verdict = verdictFor(hand)
      expect(verdict).not.toBeNull()
      expect(verdict?.marginal).toBe(false)
    }
  })
})

describe('choosing the hand in a spot', () => {
  const spot = tableSpot({
    players: 2,
    heroPosition: 'SB',
    heroStack: 12,
    ante: 0,
    anteMode: 'none',
  })
  const cells = shoveChart(spot, callRangesFor(spot)).cells

  it('takes a near-the-line hand when the draw says to', () => {
    const closest = [...cells]
      .filter((cell) => !cell.marginal)
      .sort((a, b) => Math.abs(a.evBb) - Math.abs(b.evBb))
      .slice(0, EDGE_CELLS)
      .map((cell) => cell.label)
    const chosen = chooseCell(cells, () => 0)
    expect(chosen?.band).toBe('edge')
    expect(closest).toContain(chosen?.hand)
  })

  it('takes one from the rest of the matrix when it does not', () => {
    // A draw that is past the edge share and then at the far end of what is
    // left: the most obvious hand in the spot.
    const chosen = chooseCell(cells, () => 0.999)
    expect(chosen?.band).toBe('clear')
    const verdict = verdictFor({
      spot: { players: 2, heroPosition: 'SB', heroStack: 12, ante: 0, anteMode: 'none' },
      hand: chosen?.hand ?? '',
      band: 'clear',
    })
    expect(Math.abs(verdict?.evBb ?? 0)).toBeGreaterThan(1)
  })

  it('never offers a hand the equity table cannot separate from break-even', () => {
    const marginal = new Set(cells.filter((cell) => cell.marginal).map((cell) => cell.label))
    const random = rng(3)
    for (let i = 0; i < 200; i++) {
      const chosen = chooseCell(cells, random)
      expect(marginal.has(chosen?.hand ?? '')).toBe(false)
    }
  })

  it('has nothing to ask when every hand is inside the margin', () => {
    expect(chooseCell(cells.map((cell) => ({ ...cell, marginal: true })), () => 0)).toBeNull()
  })
})

describe('what the chart says', () => {
  it('is the same answer the chart on the other tab gives', () => {
    // The point of the drill scoring through `shoveEv`: it cannot come to
    // disagree with the page it sits on.
    const spot = { players: 3, heroPosition: 'BTN' as Position, heroStack: 9, ante: 1, anteMode: 'bb' as const }
    const table = tableSpot(spot)
    const chart = shoveChart(table, callRangesFor(table))
    for (const cell of chart.cells) {
      const verdict = verdictFor({ spot, hand: cell.label, band: 'edge' })
      expect(verdict?.shove).toBe(cell.shove)
      expect(verdict?.evBb).toBeCloseTo(cell.evBb, 10)
    }
  })

  it('shoves any two cards at four big blinds heads-up', () => {
    const verdict = verdictFor({
      spot: { players: 2, heroPosition: 'SB', heroStack: 4, ante: 0, anteMode: 'none' },
      hand: '72o',
      band: 'clear',
    })
    expect(verdict?.shove).toBe(true)
  })

  it('folds a weak hand from under the gun at twenty big blinds', () => {
    const verdict = verdictFor({
      spot: { players: 8, heroPosition: 'UTG', heroStack: 20, ante: 0, anteMode: 'none' },
      hand: '72o',
      band: 'clear',
    })
    expect(verdict?.shove).toBe(false)
  })

  it('says nothing about a hand or a spot that does not exist', () => {
    expect(
      verdictFor({
        spot: { players: 2, heroPosition: 'SB', heroStack: 10, ante: 0, anteMode: 'none' },
        hand: 'ZZ',
        band: 'edge',
      }),
    ).toBeNull()
    expect(
      verdictFor({
        spot: { players: 2, heroPosition: 'BB', heroStack: 10, ante: 0, anteMode: 'none' },
        hand: 'AA',
        band: 'edge',
      }),
    ).toBeNull()
  })
})

describe('working through a run', () => {
  const dealt = run(31, 5)

  it('starts on the first hand with nothing answered', () => {
    expect(answeredCount(dealt)).toBe(0)
    expect(currentHand(dealt)).toEqual(dealt.hands[0])
    expect(isFinished(dealt)).toBe(false)
  })

  it('moves on without touching the run it was given', () => {
    const next = recordAnswer(dealt, 'push')
    expect(dealt.said).toEqual([])
    expect(next.said).toEqual(['push'])
    expect(currentHand(next)).toEqual(dealt.hands[1])
  })

  it('stops at the end rather than running past it', () => {
    const finished = answerAll(dealt, 'fold')
    expect(answeredCount(finished)).toBe(5)
    expect(isFinished(finished)).toBe(true)
    expect(currentHand(finished)).toBeNull()
    expect(recordAnswer(finished, 'push')).toBe(finished)
  })
})

describe('marking the answers', () => {
  const hand: DrillHand = {
    spot: { players: 2, heroPosition: 'SB', heroStack: 4, ante: 0, anteMode: 'none' },
    hand: '72o',
    band: 'clear',
  }

  it('marks an answer against the chart, not against the hand', () => {
    expect(gradeAnswer(hand, 'push')?.correct).toBe(true)
    expect(gradeAnswer(hand, 'fold')?.correct).toBe(false)
    expect(gradeAnswer(hand, 'fold')?.chart).toBe('push')
  })

  it('marks nothing it cannot work out', () => {
    expect(gradeAnswer({ ...hand, hand: 'QQQ' }, 'push')).toBeNull()
  })

  it('marks only what has been answered', () => {
    const dealt = run(41, 6)
    expect(gradeRun(dealt)).toHaveLength(0)
    expect(gradeRun(recordAnswer(dealt, 'push'))).toHaveLength(1)
  })
})

describe('the summary', () => {
  it('counts what is right, what is wrong and what is left', () => {
    const dealt = answerAll(run(51, 20), 'push')
    const summary = summarise(dealt)
    expect(summary.total).toBe(20)
    expect(summary.answered).toBe(20)
    expect(summary.correct + summary.wrong).toBe(20)
    expect(summary.pct).toBeCloseTo((summary.correct / 20) * 100, 10)
    expect(summary.misses).toHaveLength(summary.wrong)
    for (const miss of summary.misses) {
      expect(miss.correct).toBe(false)
      expect(miss.said).not.toBe(miss.chart)
    }
  })

  it('reports an unfinished run on what has been answered so far', () => {
    const summary = summarise(recordAnswer(recordAnswer(run(52, 20), 'push'), 'fold'))
    expect(summary.total).toBe(20)
    expect(summary.answered).toBe(2)
  })

  it('is empty, not broken, before anything is answered', () => {
    const summary = summarise(run(53, 10))
    expect(summary.answered).toBe(0)
    expect(summary.pct).toBe(0)
    expect(summary.misses).toEqual([])
    expect(summary.byStack).toEqual([])
    expect(summary.byPosition).toEqual([])
  })

  it('breaks the score down by depth and by seat, so a pattern shows', () => {
    const summary = summarise(answerAll(run(54), 'push'))
    const asked = (rows: { asked: number }[]) => rows.reduce((sum, row) => sum + row.asked, 0)
    expect(asked(summary.byStack)).toBe(DRILL_SIZE)
    expect(asked(summary.byPosition)).toBe(DRILL_SIZE)
    expect(summary.byStack.length).toBeGreaterThan(1)
    // Seats come back in seat order, which is how the page reads them.
    const order = summary.byPosition.map((row) => POSITIONS.indexOf(row.key as Position))
    expect([...order].sort((a, b) => a - b)).toEqual(order)
    for (const row of [...summary.byStack, ...summary.byPosition]) {
      expect(row.correct).toBeLessThanOrEqual(row.asked)
    }
  })

  it('says how many of the questions came from the edge of the chart', () => {
    const dealt = answerAll(run(55, 25), 'fold')
    expect(summarise(dealt).edgeAsked).toBe(
      dealt.hands.filter((hand) => hand.band === 'edge').length,
    )
  })
})

describe('the hand as two cards', () => {
  it('reads a label into ranks and a shape', () => {
    expect(readHand('AA')).toEqual({ high: 0, low: 0, suited: false })
    expect(readHand('A5s')).toEqual({ high: 0, low: 9, suited: true })
    expect(readHand('T9o')).toEqual({ high: 4, low: 5, suited: false })
  })

  it('refuses anything that is not a hand', () => {
    // Including the ones that look like one: the low card never outranks the
    // high card, a pair is never suited, and a hand always says which it is.
    for (const label of ['', 'A', 'AKx', 'aks', '5As', 'AAs', 'AK', 'AKso', '72']) {
      expect(readHand(label)).toBeNull()
    }
  })

  it('deals suits the hand can actually have', () => {
    const random = rng(71)
    for (const label of ['AA', 'A5s', 'T9o', '22', 'KQs', '72o']) {
      for (let i = 0; i < 50; i++) {
        expect(suitsFit(label, dealSuits(label, random))).toBe(true)
      }
    }
  })

  it('deals more than one pair of suits over a run', () => {
    const random = rng(72)
    const seen = new Set<string>()
    for (let i = 0; i < 50; i++) seen.add(dealSuits('A5s', random).join(''))
    expect(seen.size).toBeGreaterThan(1)
  })

  it('turns a dealt hand into two real cards', () => {
    const [high, low] = cardsOf({
      spot: { players: 2, heroPosition: 'SB', heroStack: 10, ante: 0, anteMode: 'none' },
      hand: 'A5s',
      band: 'edge',
      suits: ['d', 'd'],
    }) as [{ rank: number; suit: string }, { rank: number; suit: string }]
    expect(high).toEqual({ rank: 0, suit: 'd' })
    expect(low).toEqual({ rank: 9, suit: 'd' })
  })

  it('gives a hand written by hand a legal pair of suits anyway', () => {
    for (const label of ['AA', 'A5s', 'T9o']) {
      const hand: DrillHand = {
        spot: { players: 2, heroPosition: 'SB', heroStack: 10, ante: 0, anteMode: 'none' },
        hand: label,
        band: 'edge',
      }
      expect(suitsFit(label, defaultSuits(label))).toBe(true)
      const cards = cardsOf(hand)
      expect(cards).not.toBeNull()
      expect(cards?.[0].suit === cards?.[1].suit).toBe(label.endsWith('s'))
    }
  })

  it('ignores suits the hand could not have', () => {
    // Two spades is not an offsuit hand and two different suits is not a
    // suited one, however they got into the store.
    const cards = cardsOf({
      spot: { players: 2, heroPosition: 'SB', heroStack: 10, ante: 0, anteMode: 'none' },
      hand: 'T9o',
      band: 'edge',
      suits: ['s', 's'],
    })
    expect(cards?.[0].suit).not.toBe(cards?.[1].suit)
  })

  it('says nothing about a hand that is not one', () => {
    expect(
      cardsOf({
        spot: { players: 2, heroPosition: 'SB', heroStack: 10, ante: 0, anteMode: 'none' },
        hand: 'ZZ',
        band: 'edge',
      }),
    ).toBeNull()
  })

  it('deals every hand in a run a pair of cards to show', () => {
    for (const hand of dealDrill(DRILL_SIZE, rng(73))) {
      expect(suitsFit(hand.hand, hand.suits ?? [])).toBe(true)
      expect(cardsOf(hand)).not.toBeNull()
    }
  })
})

describe('depth bands', () => {
  it('puts every stack in exactly one band', () => {
    expect(stackBandOf(2)).toBe('upTo6')
    expect(stackBandOf(6)).toBe('upTo6')
    expect(stackBandOf(7)).toBe('7to10')
    expect(stackBandOf(10)).toBe('7to10')
    expect(stackBandOf(11)).toBe('11to15')
    expect(stackBandOf(15)).toBe('11to15')
    expect(stackBandOf(16)).toBe('over15')
    expect(stackBandOf(500)).toBe('over15')
  })
})

describe('surviving a reload', () => {
  it('round-trips a part-answered run', () => {
    const dealt = recordAnswer(recordAnswer(run(61, 8), 'push'), 'fold')
    const back = decodeRun(encodeRun(dealt))
    expect(back).toEqual(dealt)
  })

  it('keeps the questions identical, so the score still means something', () => {
    const dealt = run(62, 8)
    const back = decodeRun(encodeRun(dealt))
    expect(back?.hands.map((hand) => hand.hand)).toEqual(dealt.hands.map((hand) => hand.hand))
    expect(summarise(answerAll(back as DrillRun, 'push'))).toEqual(
      summarise(answerAll(dealt, 'push')),
    )
  })

  it('refuses anything it did not write', () => {
    expect(decodeRun('')).toBeNull()
    expect(decodeRun('not json')).toBeNull()
    expect(decodeRun('null')).toBeNull()
    expect(decodeRun('[]')).toBeNull()
    expect(decodeRun(JSON.stringify({ version: 2, hands: [], said: [] }))).toBeNull()
    expect(decodeRun(JSON.stringify({ version: 1, hands: [], said: [] }))).toBeNull()
  })

  it('refuses a run with a spot the engine would throw on', () => {
    const dealt = run(63, 3)
    const bent = (change: (hand: DrillHand) => unknown): string =>
      JSON.stringify({
        version: 1,
        size: dealt.size,
        hands: dealt.hands.map((hand, index) => (index === 0 ? change(hand) : hand)),
        said: [],
      })

    // The big blind has nobody behind it to fold, so it is not a spot.
    expect(decodeRun(bent((hand) => ({ ...hand, spot: { ...hand.spot, heroPosition: 'BB' } })))).toBeNull()
    // UTG is not dealt in heads-up.
    expect(
      decodeRun(bent((hand) => ({ ...hand, spot: { ...hand.spot, players: 2, heroPosition: 'UTG' } }))),
    ).toBeNull()
    expect(decodeRun(bent((hand) => ({ ...hand, spot: { ...hand.spot, heroStack: 0 } })))).toBeNull()
    expect(decodeRun(bent((hand) => ({ ...hand, spot: { ...hand.spot, ante: -1 } })))).toBeNull()
    expect(decodeRun(bent((hand) => ({ ...hand, spot: { ...hand.spot, anteMode: 'half' } })))).toBeNull()
    expect(decodeRun(bent((hand) => ({ ...hand, hand: 'AKx' })))).toBeNull()
    expect(decodeRun(bent((hand) => ({ ...hand, band: 'middling' })))).toBeNull()
    expect(decodeRun(bent(() => 'a hand'))).toBeNull()
  })

  it('keeps the suits a run was dealt', () => {
    const dealt = run(66, 4)
    const back = decodeRun(encodeRun(dealt))
    expect(back?.hands.map((hand) => hand.suits)).toEqual(dealt.hands.map((hand) => hand.suits))
  })

  it('redeals impossible suits rather than throwing the run away', () => {
    // A picture, not part of the question — so a stored hand with no suits,
    // or with two the shape does not allow, still loads.
    const dealt = run(67, 3)
    const stripped = JSON.parse(encodeRun(dealt))
    stripped.hands = stripped.hands.map((hand: Record<string, unknown>, index: number) =>
      index === 0 ? { ...hand, suits: undefined } : { ...hand, suits: ['s', 's', 'h'] },
    )
    const back = decodeRun(JSON.stringify(stripped))
    expect(back).not.toBeNull()
    for (const hand of back?.hands ?? []) {
      expect(suitsFit(hand.hand, hand.suits ?? [])).toBe(true)
    }
  })

  it('refuses more answers than there were questions', () => {
    const dealt = run(64, 2)
    expect(
      decodeRun(
        JSON.stringify({ version: 1, size: 2, hands: dealt.hands, said: ['push', 'fold', 'push'] }),
      ),
    ).toBeNull()
    expect(
      decodeRun(JSON.stringify({ version: 1, size: 2, hands: dealt.hands, said: ['maybe'] })),
    ).toBeNull()
  })

  it('reads nothing back when there is no browser to read from', () => {
    // Vitest runs without a DOM, so there is no localStorage here at all —
    // which is the case these guards exist for, and the one a server-rendered
    // page hits.
    expect(typeof localStorage).toBe('undefined')
    expect(readStoredRun()).toBeNull()
    expect(() => storeRun(run(65, 2))).not.toThrow()
    expect(() => clearStoredRun()).not.toThrow()
  })
})
