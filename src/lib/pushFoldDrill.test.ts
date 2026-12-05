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
  chooseCell,
  clearStoredRun,
  currentHand,
  dealDrill,
  decodeRun,
  encodeRun,
  gradeAnswer,
  gradeRun,
  isFinished,
  readStoredRun,
  recordAnswer,
  stackBandOf,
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

  it('covers every stack depth and every table size the tool supports', () => {
    const hands = dealDrill(DRILL_SIZE, rng(4))
    const stacks = new Set(hands.map((hand) => hand.spot.heroStack))
    const tables = new Set(hands.map((hand) => hand.spot.players))
    for (const stack of DRILL_STACKS) expect(stacks).toContain(stack)
    for (const players of DRILL_TABLES) expect(tables).toContain(players)
  })

  it('covers every seat the biggest table deals, never the big blind', () => {
    const hands = dealDrill(DRILL_SIZE, rng(5))
    const seats = new Set(hands.map((hand) => hand.spot.heroPosition))
    // Under the gun is a seat at one table size out of five, so rolling the
    // seat rather than walking it would ask about it roughly once a run.
    for (const seat of shovingSeats(Math.max(...DRILL_TABLES))) expect(seats).toContain(seat)
    for (const hand of hands) {
      expect(hand.spot.heroPosition).not.toBe('BB')
      expect(shovingSeats(hand.spot.players)).toContain(hand.spot.heroPosition)
    }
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
    // This is the whole claim the sampling makes. A hundred uniform draws at
    // these depths is a hundred easy folds and "always fold" would score in
    // the nineties; if either blanket answer ever gets near that again, the
    // draw has stopped being a drill.
    const dealt = run(21)
    const pushing = summarise(answerAll(dealt, 'push'))
    const folding = summarise(answerAll(dealt, 'fold'))
    expect(pushing.pct).toBeLessThan(80)
    expect(folding.pct).toBeLessThan(80)
    expect(pushing.correct + folding.correct).toBe(DRILL_SIZE)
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
