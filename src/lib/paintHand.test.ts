/**
 * Painting a chart.
 *
 * The thing worth testing here is not that a hand lands in a layer — it is
 * that it leaves every other one. Layers resolve first-wins, so a painter
 * that only added would be silently broken for exactly the hands a player
 * is most likely to click: the ones already spoken for.
 *
 * The other half is the round trip. `paintHand` stores each layer as
 * shorthand text and reads it back with the parser, so a set of hands that
 * does not survive `formatRange` → `parseRangeString` would corrupt the
 * chart on the next stroke. Painting makes ragged sets — one hand here, a
 * gap, three more there — which is precisely where a shorthand formatter
 * has room to get it wrong, so that is what the round trip is tested on.
 */

import { describe, expect, it } from 'vitest'
import { ALL_CELLS } from './matrix'
import { formatRange, parseRangeString } from './rangeParser'
import {
  actionFor,
  paintHand,
  resolveChart,
  standardLayers,
  type PreflopChart,
} from './preflopCharts'

const chartWith = (layers: PreflopChart['layers']): PreflopChart => ({
  id: 'chart-1',
  position: 'BTN',
  format: 'cEV',
  stackBb: 40,
  action: 'RFI',
  layers,
})

const blank = () => chartWith(standardLayers())
const layerNamed = (chart: PreflopChart, label: string) =>
  chart.layers.find((layer) => layer.label === label)!

describe('standardLayers', () => {
  it('gives the three house colours their own line', () => {
    expect(standardLayers().map((layer) => [layer.label, layer.color])).toEqual([
      ['All in', 'darkRed'],
      ['Raise', 'red'],
      ['Call', 'green'],
    ])
  })

  it('starts every line empty', () => {
    expect(standardLayers().every((layer) => layer.tokens === '')).toBe(true)
  })

  it('gives each line its own id', () => {
    const ids = standardLayers().map((layer) => layer.id)
    expect(new Set(ids).size).toBe(3)
  })
})

describe('paintHand', () => {
  it('puts a hand in the layer asked for', () => {
    const chart = blank()
    const painted = paintHand(chart, 'AKs', layerNamed(chart, 'Raise').id)
    expect(actionFor(painted, 'AKs')).toBe('Raise')
  })

  it('takes the hand out of the layer that had it', () => {
    const chart = blank()
    const raise = layerNamed(chart, 'Raise').id
    const call = layerNamed(chart, 'Call').id

    const asRaise = paintHand(chart, 'AKs', raise)
    const asCall = paintHand(asRaise, 'AKs', call)

    expect(actionFor(asCall, 'AKs')).toBe('Call')
    expect(layerNamed(asCall, 'Raise').tokens).toBe('')
  })

  /**
   * The regression this whole function exists for. "Raise" sits above
   * "Call", so a painter that merely added AKs to Call would leave Raise
   * still claiming it and the cell would not change colour.
   */
  it('moves a hand down the order, not just into the new layer', () => {
    const chart = chartWith(standardLayers())
    const withRaise = paintHand(chart, 'AKs', layerNamed(chart, 'Raise').id)
    expect(actionFor(withRaise, 'AKs')).toBe('Raise')

    const moved = paintHand(withRaise, 'AKs', layerNamed(chart, 'Call').id)
    expect(actionFor(moved, 'AKs')).toBe('Call')
  })

  it('folds a hand when the layer is null', () => {
    const chart = blank()
    const painted = paintHand(chart, 'AKs', layerNamed(chart, 'Raise').id)
    const erased = paintHand(painted, 'AKs', null)
    expect(actionFor(erased, 'AKs')).toBe('Fold')
    expect(erased.layers.every((layer) => layer.tokens === '')).toBe(true)
  })

  it('erasing a hand nobody owns changes nothing', () => {
    const chart = paintHand(blank(), 'AKs', layerNamed(blank(), 'Raise').id)
    expect(paintHand(chart, 'Q7o', null)).toEqual(chart)
  })

  it('leaves the layers it does not touch exactly as they were typed', () => {
    const layers = standardLayers()
    layers[1] = { ...layers[1], tokens: '22+, Ax' }
    const chart = chartWith(layers)

    // 'Call' gains a hand; 'Raise' never held it, so its text is untouched
    // rather than tidied into canonical form behind the user's back.
    const painted = paintHand(chart, '72o', layerNamed(chart, 'Call').id)
    expect(layerNamed(painted, 'Raise').tokens).toBe('22+, Ax')
    expect(layerNamed(painted, 'Call').tokens).toBe('72o')
  })

  it('keeps a layer it does move as readable shorthand', () => {
    const chart = blank()
    const call = layerNamed(chart, 'Call').id
    let painted = chart
    for (const label of ['22', '33', '44', '55']) painted = paintHand(painted, label, call)
    // High card first, the way a pair range is written at a table.
    expect(layerNamed(painted, 'Call').tokens).toBe('55-22')
  })

  it('painting the same hand twice is the same as painting it once', () => {
    const chart = blank()
    const raise = layerNamed(chart, 'Raise').id
    const once = paintHand(chart, 'AKs', raise)
    expect(paintHand(once, 'AKs', raise)).toEqual(once)
  })

  it('never lets two layers claim the same hand', () => {
    const chart = blank()
    let painted = chart
    for (const layer of chart.layers) painted = paintHand(painted, 'AKs', layer.id)

    const holders = painted.layers.filter((layer) =>
      parseRangeString(layer.tokens).labels.has('AKs'),
    )
    expect(holders).toHaveLength(1)
    expect(holders[0].label).toBe('Call')
  })

  it('can paint every hand on the board without losing one', () => {
    const chart = blank()
    const raise = layerNamed(chart, 'Raise').id
    let painted = chart
    for (const cell of ALL_CELLS) painted = paintHand(painted, cell.label, raise)

    const resolved = resolveChart(painted)
    expect(resolved.owner.size).toBe(ALL_CELLS.length)
    expect(resolved.pct).toBeCloseTo(100, 6)
    expect(resolved.errors).toEqual([])
  })
})

describe('the round trip painting leans on', () => {
  it('survives every single hand on its own', () => {
    for (const cell of ALL_CELLS) {
      const one = new Set([cell.label])
      const back = parseRangeString(formatRange(one)).labels
      expect([...back]).toEqual([cell.label])
    }
  })

  it('survives ragged sets, which is what painting makes', () => {
    // A deterministic spread rather than a tidy "22+, A2s+": every third
    // hand, then every seventh, then a short run, so the formatter has to
    // cope with gaps it cannot collapse into shorthand.
    const picks = [
      ALL_CELLS.filter((_, i) => i % 3 === 0),
      ALL_CELLS.filter((_, i) => i % 7 === 1),
      ALL_CELLS.slice(40, 58),
      ALL_CELLS.filter((_, i) => i % 2 === 0 && i < 60),
    ]

    for (const cells of picks) {
      const original = new Set(cells.map((cell) => cell.label))
      const back = parseRangeString(formatRange(original)).labels
      expect([...back].sort()).toEqual([...original].sort())
    }
  })
})
