import { describe, expect, it } from 'vitest'
import {
  COLOR_CLASSES,
  FORMATS,
  LAYER_COLORS,
  suggestColor,
  FOLD_ANSWER,
  POSITIONS,
  TOTAL_COMBOS,
  acceptedAnswers,
  actionFor,
  answerOptions,
  comboCount,
  distinctStacks,
  nextQuestion,
  parseChartFile,
  randomHand,
  resolveChart,
  serializeCharts,
  sortCharts,
  type PreflopChart,
} from './preflopCharts'

const chart = (layers: { label: string; tokens: string }[]): PreflopChart => ({
  id: 'test',
  position: 'BTN',
  format: 'cEV',
  stackBb: 40,
  action: 'RFI',
  layers: layers.map((layer, index) => ({
    id: `layer-${index}`,
    label: layer.label,
    color: 'red',
    tokens: layer.tokens,
  })),
})

/** Deterministic stand-in for Math.random that walks a fixed list. */
const seq = (values: number[]) => {
  let i = 0
  return () => values[i++ % values.length]
}


/**
 * Two charts to test the library with.
 *
 * These tests used to read the eight charts the app shipped. Those are gone
 * — the library is the player's own now — and borrowing real content as a
 * fixture was always a little wrong anyway: it tied tests about parsing and
 * sorting to decisions about how wide to open from the hijack, so editing a
 * range could fail a test about alphabetical order.
 *
 * File-shaped, `version` and all, because that is what `parseChartFile`
 * takes and the round trip below is the thing worth checking.
 */
const FIXTURE_FILE = {
  version: 1,
  charts: [
    {
      id: 'fixture-btn-40-rfi',
      position: 'BTN',
      format: 'cEV',
      stackBb: 40,
      action: 'RFI',
      layers: [
        { id: 'fixture-btn-40-rfi-l1', label: 'Raise', color: 'red', tokens: '22+, A2s+, KTs+, QJs, AJo+' },
      ],
    },
    {
      // A mix, so the half-frequency grading has something to grade.
      id: 'fixture-sb-25-limp',
      position: 'SB',
      format: 'ICM',
      stackBb: 25,
      action: 'Limp or raise',
      layers: [
        { id: 'fixture-sb-25-limp-l1', label: 'Raise (mix)', color: 'red', tokens: 'A5s', frequency: 50 },
        { id: 'fixture-sb-25-limp-l2', label: 'Limp', color: 'green', tokens: '22+, A2s+' },
      ],
    },
  ],
}

describe('resolveChart', () => {
  it('counts combos and the share of all hands', () => {
    const resolved = resolveChart(chart([{ label: 'Open', tokens: '22+' }]))
    expect(resolved.combos).toBe(78)
    expect(resolved.pct).toBeCloseTo((78 / TOTAL_COMBOS) * 100, 6)
  })

  it('gives an overlapping hand to the first layer that claims it', () => {
    const resolved = resolveChart(
      chart([
        { label: '3-bet', tokens: 'AA, KK' },
        { label: 'Call', tokens: 'AA, QQ' },
      ]),
    )
    expect(resolved.owner.get('AA')!.label).toBe('3-bet')
    expect(resolved.owner.get('QQ')!.label).toBe('Call')
    expect(resolved.layers[0].combos).toBe(12)
    expect(resolved.layers[1].combos).toBe(6)
    // AA is counted once, not twice.
    expect(resolved.combos).toBe(18)
  })

  it('surfaces parse errors tagged with their layer', () => {
    const resolved = resolveChart(chart([{ label: 'Open', tokens: '22+, banana' }]))
    expect(resolved.errors).toEqual(['Open: Could not read "banana"'])
    expect(resolved.combos).toBe(78)
  })
})

describe('actionFor', () => {
  const spot = chart([
    { label: '3-bet', tokens: 'QQ+, AKs' },
    { label: 'Call', tokens: '22+, AJs+' },
  ])

  it('names the layer holding the hand', () => {
    expect(actionFor(spot, 'AA')).toBe('3-bet')
    expect(actionFor(spot, 'AKs')).toBe('3-bet')
    expect(actionFor(spot, 'JJ')).toBe('Call')
    expect(actionFor(spot, 'AJs')).toBe('Call')
  })

  it('falls back to a fold when no layer wants it', () => {
    expect(actionFor(spot, '72o')).toBe(FOLD_ANSWER)
  })
})

describe('answerOptions', () => {
  it('lists each layer once and always offers a fold', () => {
    const options = answerOptions(chart([{ label: 'Raise', tokens: 'AA' }, { label: 'Call', tokens: 'KK' }]))
    expect(options).toEqual(['Raise', 'Call', FOLD_ANSWER])
  })

  it('drops blank and duplicate layer names', () => {
    const options = answerOptions(
      chart([
        { label: 'Raise', tokens: 'AA' },
        { label: 'Raise', tokens: 'KK' },
        { label: '   ', tokens: 'QQ' },
      ]),
    )
    expect(options).toEqual(['Raise', FOLD_ANSWER])
  })
})

describe('randomHand', () => {
  it('deals a suited hand with two matching suits', () => {
    // Walk the deck until a suited cell comes up, then check the suits agree.
    for (let i = 0; i < 200; i++) {
      const hand = randomHand(seq([i / 200, 0.1, 0.9]))
      if (!hand.label.endsWith('s')) continue
      expect(hand.cards[0].suit).toBe(hand.cards[1].suit)
      return
    }
    throw new Error('no suited hand dealt')
  })

  it('never deals two identical cards for a pair or offsuit hand', () => {
    for (let i = 0; i < 500; i++) {
      const hand = randomHand()
      if (hand.label.endsWith('s')) continue
      const [a, b] = hand.cards
      expect(`${a.rank}${a.suit}`).not.toBe(`${b.rank}${b.suit}`)
    }
  })

  it('always produces a label the matrix knows', () => {
    for (let i = 0; i < 300; i++) {
      expect(comboCount([randomHand().label])).toBeGreaterThan(0)
    }
  })

  it('deals offsuit hands far more often than suited ones', () => {
    let suited = 0
    let offsuit = 0
    for (let i = 0; i < 4000; i++) {
      const label = randomHand().label
      if (label.endsWith('s')) suited++
      else if (label.endsWith('o')) offsuit++
    }
    // 936 offsuit combos against 312 suited — about 3:1.
    expect(offsuit / suited).toBeGreaterThan(2.4)
    expect(offsuit / suited).toBeLessThan(3.6)
  })
})

describe('nextQuestion', () => {
  it('returns null with nothing selected', () => {
    expect(nextQuestion([])).toBeNull()
  })

  it('grades the dealt hand against the chart it picked', () => {
    const spot = chart([{ label: 'Open', tokens: '22+' }])
    for (let i = 0; i < 50; i++) {
      const question = nextQuestion([spot])!
      expect(question.chart.id).toBe('test')
      expect(question.expected).toBe(actionFor(spot, question.hand.label))
    }
  })

  it('never picks past the end of the list', () => {
    const spots = [chart([{ label: 'A', tokens: 'AA' }]), chart([{ label: 'B', tokens: 'KK' }])]
    spots[1].id = 'second'
    // A random() of exactly 1 would index out of bounds without clamping.
    const question = nextQuestion(spots, () => 0.999999)
    expect(question).not.toBeNull()
    expect(['test', 'second']).toContain(question!.chart.id)
  })
})

describe('parseChartFile', () => {
  it('reads the { charts: [...] } wrapper and a bare array', () => {
    const one = { position: 'BTN', stackBb: 40, action: 'RFI', layers: [{ label: 'Open', tokens: '22+' }] }
    expect(parseChartFile(JSON.stringify({ charts: [one] })).charts).toHaveLength(1)
    expect(parseChartFile(JSON.stringify([one])).charts).toHaveLength(1)
  })

  it('rejects a chart with an unknown position or no ranges', () => {
    const { charts, errors } = parseChartFile(
      JSON.stringify({
        charts: [
          { position: 'MARS', stackBb: 40, layers: [{ label: 'Open', tokens: '22+' }] },
          { position: 'BTN', stackBb: 40, layers: [] },
          { position: 'BTN', stackBb: 40, layers: [{ label: 'Open', tokens: '22+' }] },
        ],
      }),
    )
    expect(charts).toHaveLength(1)
    expect(errors).toHaveLength(2)
  })

  it('reports invalid JSON without throwing', () => {
    expect(parseChartFile('{ nope').errors[0]).toContain('Invalid JSON')
  })

  it('survives a round trip through serializeCharts', () => {
    const original = parseChartFile(JSON.stringify(FIXTURE_FILE)).charts
    const reparsed = parseChartFile(serializeCharts(original)).charts
    expect(reparsed.map((c) => c.id)).toEqual(original.map((c) => c.id))
  })
})

describe('library ordering', () => {
  const charts = parseChartFile(JSON.stringify(FIXTURE_FILE)).charts

  it('groups by model, then sorts by position and stack depth', () => {
    const seed = charts[0]
    const mixed: PreflopChart[] = [
      { ...seed, id: 'icm-utg', format: 'ICM', position: 'UTG', stackBb: 40 },
      { ...seed, id: 'cev-btn', format: 'cEV', position: 'BTN', stackBb: 40 },
      { ...seed, id: 'cev-utg-100', format: 'cEV', position: 'UTG', stackBb: 100 },
      { ...seed, id: 'cev-utg-25', format: 'cEV', position: 'UTG', stackBb: 25 },
    ]
    // cEV block first, then ICM; inside a block, position then stack depth.
    expect(sortCharts(mixed).map((chart) => chart.id)).toEqual([
      'cev-utg-25',
      'cev-utg-100',
      'cev-btn',
      'icm-utg',
    ])
  })

  it('sorts the bundled charts by position', () => {
    const sorted = sortCharts(charts)
    for (let i = 1; i < sorted.length; i++) {
      expect(POSITIONS.indexOf(sorted[i - 1].position)).toBeLessThanOrEqual(
        POSITIONS.indexOf(sorted[i].position),
      )
    }
  })

  it('lists the distinct stack depths in play, shallowest first', () => {
    expect(distinctStacks(charts)).toEqual([25, 40])
  })
})

describe('models', () => {
  it('supports chip EV and ICM, and nothing else', () => {
    expect(FORMATS).toEqual(['cEV', 'ICM'])
  })
})

describe('layer colours', () => {
  it('offers red, dark red and green as the first three choices', () => {
    expect(LAYER_COLORS.slice(0, 3)).toEqual(['red', 'darkRed', 'green'])
  })

  it('names the three conventional colours by their action', () => {
    expect(COLOR_CLASSES.red.name).toBe('Raise / 3-bet')
    expect(COLOR_CLASSES.darkRed.name).toBe('All in')
    expect(COLOR_CLASSES.green.name).toBe('Call')
  })

  it('paints red brighter than dark red', () => {
    expect(COLOR_CLASSES.red.cell).toContain('bg-red-600')
    expect(COLOR_CLASSES.darkRed.cell).toContain('bg-red-900')
    expect(COLOR_CLASSES.green.cell).toContain('bg-green-600')
  })

  it('suggests red for a raise or a 3-bet', () => {
    for (const label of ['Open', 'Raise', 'RFI', '3-bet', '4bet', 'Iso raise', 'Steal']) {
      expect(suggestColor(label)).toBe('red')
    }
  })

  it('suggests dark red for putting it in', () => {
    for (const label of ['Shove', 'All in', 'All-in', 'Jam', 'Push', 'Open shove']) {
      expect(suggestColor(label)).toBe('darkRed')
    }
  })

  it('suggests green for a call', () => {
    for (const label of ['Call', 'Flat', 'Defend', 'Limp', 'Complete']) {
      expect(suggestColor(label)).toBe('green')
    }
  })

  it('prefers dark red when a label says both raise and all in', () => {
    expect(suggestColor('3-bet shove')).toBe('darkRed')
    expect(suggestColor('Raise all in')).toBe('darkRed')
  })

  it('is case insensitive and ignores surrounding space', () => {
    expect(suggestColor('  CALL  ')).toBe('green')
    expect(suggestColor('sHoVe')).toBe('darkRed')
  })

  it('has no opinion on a label it does not recognise', () => {
    expect(suggestColor('Mixed')).toBeNull()
    expect(suggestColor('')).toBeNull()
  })
})

describe('legacy colour names', () => {
  const withColor = (color: string) =>
    parseChartFile(
      JSON.stringify({
        charts: [
          { position: 'BTN', stackBb: 40, layers: [{ label: 'Whatever', color, tokens: '22+' }] },
        ],
      }),
    ).charts[0].layers[0].color

  it('maps charts saved under the old palette onto the new one', () => {
    expect(withColor('emerald')).toBe('green')
    expect(withColor('rose')).toBe('red')
    expect(withColor('cyan')).toBe('sky')
  })

  it('keeps colours that are still valid', () => {
    expect(withColor('red')).toBe('red')
    expect(withColor('darkRed')).toBe('darkRed')
    expect(withColor('violet')).toBe('violet')
  })

  it('falls back to the label when the colour is unknown', () => {
    const charts = parseChartFile(
      JSON.stringify({
        charts: [
          { position: 'BTN', stackBb: 40, layers: [{ label: 'Call', color: 'chartreuse', tokens: '22+' }] },
        ],
      }),
    ).charts
    expect(charts[0].layers[0].color).toBe('green')
  })
})

describe('mixed frequencies', () => {
  const mixedChart = (): PreflopChart => ({
    id: 'mix',
    position: 'SB',
    format: 'cEV',
    stackBb: 100,
    action: 'Limp-heavy open',
    layers: [
      { id: 'l1', label: 'Raise', color: 'red', tokens: 'AA, KK' },
      { id: 'l2', label: 'Raise (mix)', color: 'amber', tokens: 'A5s, A4s', frequency: 50 },
      { id: 'l3', label: 'Limp', color: 'green', tokens: '22+, A2s+' },
    ],
  })

  it('accepts a single answer for a full-frequency hand', () => {
    expect(acceptedAnswers(mixedChart(), 'AA')).toEqual(['Raise'])
    expect(acceptedAnswers(mixedChart(), 'QQ')).toEqual(['Limp'])
  })

  it('accepts either the mix or what would claim the hand otherwise', () => {
    expect(acceptedAnswers(mixedChart(), 'A5s')).toEqual(['Raise (mix)', 'Limp'])
  })

  it('falls back to a fold when nothing else claims a mixed hand', () => {
    const chartItem = mixedChart()
    chartItem.layers = chartItem.layers.slice(0, 2)
    expect(acceptedAnswers(chartItem, 'A5s')).toEqual(['Raise (mix)', FOLD_ANSWER])
  })

  it('accepts only a fold for a hand no layer wants', () => {
    expect(acceptedAnswers(mixedChart(), '72o')).toEqual([FOLD_ANSWER])
  })

  it('hands the drill every accepted answer', () => {
    for (let i = 0; i < 40; i++) {
      const question = nextQuestion([mixedChart()])!
      expect(question.accepted).toEqual(acceptedAnswers(question.chart, question.hand.label))
      expect(question.accepted).toContain(question.expected)
    }
  })

  it('keeps the frequency through a save and reload', () => {
    const round = parseChartFile(serializeCharts([mixedChart()])).charts[0]
    expect(round.layers[1].frequency).toBe(50)
    expect(round.layers[0].frequency).toBeUndefined()
  })

  it('ignores a frequency of 0 or 100 or nonsense', () => {
    const withFreq = (frequency: unknown) =>
      parseChartFile(
        JSON.stringify({
          charts: [
            {
              position: 'BTN',
              stackBb: 40,
              layers: [{ label: 'Open', color: 'red', tokens: '22+', frequency }],
            },
          ],
        }),
      ).charts[0].layers[0].frequency

    expect(withFreq(100)).toBeUndefined()
    expect(withFreq(0)).toBeUndefined()
    expect(withFreq(-5)).toBeUndefined()
    expect(withFreq('half')).toBeUndefined()
    expect(withFreq(50)).toBe(50)
  })

  it('accepts either answer for a hand in a half-frequency layer', () => {
    const charts = parseChartFile(JSON.stringify(FIXTURE_FILE)).charts
    const sb = charts.find((c) => c.position === 'SB')!
    const bluff = sb.layers.find((l) => l.label === 'Raise (mix)')!
    expect(bluff.frequency).toBe(50)
    // A wheel ace can be raised or limped; both are graded correct.
    expect(acceptedAnswers(sb, 'A5s')).toEqual(['Raise (mix)', 'Limp'])
    // A hand only the full-frequency layer claims has one answer.
    expect(acceptedAnswers(sb, '77')).toEqual(['Limp'])
  })
})
