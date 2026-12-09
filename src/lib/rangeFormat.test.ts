import { describe, expect, it } from 'vitest'
import {
  cellStatesFromText,
  fromCellStates,
  keyForLabel,
  labelAt,
  rangePercent,
  readRange,
  textFromCellStates,
  toCellStates,
  writeRange,
} from './rangeFormat'
import { ALL_CELLS } from './matrix'
import type { RankIndex } from '../types/poker'

/** A range as a plain object, for readable expectations. */
const read = (text: string) => Object.fromEntries(readRange(text).weights)

describe('reading a range', () => {
  it('takes the notation people actually write', () => {
    expect(read('AA')).toEqual({ AA: 100 })
    expect(read('AKs, AKo')).toEqual({ AKs: 100, AKo: 100 })
    // A bare combo means both halves.
    expect(read('AK')).toEqual({ AKs: 100, AKo: 100 })
  })

  it('expands pairs, runs and wildcards through the one parser', () => {
    expect(Object.keys(read('QQ+')).sort()).toEqual(['AA', 'KK', 'QQ'])
    expect(Object.keys(read('77-99')).sort()).toEqual(['77', '88', '99'])
    // The gap the old second parser had: runs and wildcards.
    expect(Object.keys(read('A5s-A3s')).sort()).toEqual(['A3s', 'A4s', 'A5s'])
    expect(Object.keys(read('Axs')).length).toBe(12)
  })

  it('separates on commas, semicolons and newlines', () => {
    expect(read('AA\nKK;QQ,JJ')).toEqual({ AA: 100, KK: 100, QQ: 100, JJ: 100 })
  })

  it('does not split a weight off its hand at a space', () => {
    // "AKs : 50" is one hand at half, not three bad tokens.
    expect(read('AKs : 50')).toEqual({ AKs: 50 })
    expect(readRange('AKs : 50').errors).toEqual([])
  })

  it('closes up a space inside a hand, which is what a wrapped line looks like', () => {
    expect(read('A Ks')).toEqual({ AKs: 100 })
  })

  it('collects a bad token instead of losing the rest of the range', () => {
    const { weights, errors } = readRange('AA, ZZ, KK')
    expect(Object.keys(Object.fromEntries(weights)).sort()).toEqual(['AA', 'KK'])
    expect(errors).toEqual(['ZZ'])
  })

  it('takes the larger weight when a hand is named twice', () => {
    // Ranges get built in layers, and this plainly means the nines are in.
    expect(read('99:50, 77+')).toMatchObject({ '99': 100 })
    expect(read('77+, 99:50')).toMatchObject({ '99': 100 })
  })

  it('drops a hand written at nothing', () => {
    expect(read('AA, KK:0')).toEqual({ AA: 100 })
  })
})

describe('frequencies other tools write', () => {
  it('reads a percentage after a colon', () => {
    expect(read('AKs:50')).toEqual({ AKs: 50 })
    expect(read('AKs:50%')).toEqual({ AKs: 50 })
  })

  it("reads Equilab's brackets", () => {
    expect(read('AKs[50]')).toEqual({ AKs: 50 })
    expect(read('AKs[25%]')).toEqual({ AKs: 25 })
  })

  it('reads a solver fraction', () => {
    expect(read('AKs:0.5')).toEqual({ AKs: 50 })
    expect(read('AKs:0.25')).toEqual({ AKs: 25 })
    expect(read('AKs:1.0')).toEqual({ AKs: 100 })
  })

  it('reads a bare 1 as one percent, because fractions are written 1.0', () => {
    // The only rule that can tell 1 the fraction from 1 the percentage.
    expect(read('AKs:1')).toEqual({ AKs: 1 })
  })

  it('does not let a frequency past 100', () => {
    expect(read('AKs:150')).toEqual({ AKs: 100 })
  })

  it('reports a token whose frequency is unreadable', () => {
    const { weights, errors } = readRange('AA, KK:half')
    expect(Object.fromEntries(weights)).toEqual({ AA: 100 })
    expect(errors).toEqual(['KK:half'])
  })
})

describe('writing a range back', () => {
  it('collapses hands rather than listing all of them', () => {
    expect(writeRange(readRange('QQ, KK, AA').weights)).toBe('QQ+')
  })

  it('leaves a full-strength hand unmarked', () => {
    expect(writeRange(readRange('AKs').weights)).toBe('AKs')
  })

  it('marks a part-frequency hand, and groups by frequency', () => {
    const text = writeRange(readRange('AA, AKs:50').weights)
    expect(text).toContain('AA')
    expect(text).toContain('AKs:50')
    // Full strength leads, which is the order somebody would have typed.
    expect(text.indexOf('AA')).toBeLessThan(text.indexOf('AKs:50'))
  })

  it('writes nothing for an empty range', () => {
    expect(writeRange(new Map())).toBe('')
  })
})

describe('the round trip, which is the whole point', () => {
  const cases = [
    'AA',
    '22+',
    'QQ+, AKs, AKo',
    '77+, AJs+, KQs, QJs, JTs, AKo, AQo',
    'A2s+, K5s+, Q8s+, J9s+, T9s',
    'AKs:50',
    'AA, KK:75, QQ:50, JJ:25',
  ]

  it.each(cases)('survives text → hands → text unchanged: %s', (text) => {
    const once = writeRange(readRange(text).weights)
    const twice = writeRange(readRange(once).weights)
    expect(twice).toBe(once)
  })

  it.each(cases)('means the same after a round trip: %s', (text) => {
    const first = readRange(text).weights
    const again = readRange(writeRange(first)).weights
    expect(Object.fromEntries(again)).toEqual(Object.fromEntries(first))
  })

  it('round-trips every hand on the board at every frequency it can hold', () => {
    const weights = new Map<string, number>()
    const steps = [100, 75, 50, 25]
    let i = 0
    for (const cell of ALL_CELLS) {
      if (keyForLabel(cell.label) !== `${cell.row}-${cell.col}`) continue
      weights.set(cell.label, steps[i % steps.length])
      i += 1
    }
    expect(weights.size).toBe(169)
    const back = readRange(writeRange(weights)).weights
    expect(Object.fromEntries(back)).toEqual(Object.fromEntries(weights))
  })
})

describe('painting and typing are the same range', () => {
  it('puts a hand on the one square that holds it', () => {
    // One square per hand: suited above the diagonal, offsuit below, so AKs
    // and AKo are different squares and neither is a mirror of the other.
    const states = toCellStates(new Map([['AKs', 50]]))
    expect(Object.keys(states)).toEqual([keyForLabel('AKs')])
    expect(states[keyForLabel('AKs')!]).toBe(50)
    expect(states[keyForLabel('AKo')!]).toBeUndefined()
  })

  it('keeps the suited and offsuit halves of a combo apart', () => {
    const states = toCellStates(readRange('AKs, AKo:25').weights)
    expect(states[keyForLabel('AKs')!]).toBe(100)
    expect(states[keyForLabel('AKo')!]).toBe(25)
  })

  it('comes back out of the cells as the same hands', () => {
    const text = 'QQ+, AKs:50, 76s'
    const states = cellStatesFromText(text).states
    expect(textFromCellStates(states)).toBe(writeRange(readRange(text).weights))
  })

  it('reads a cell marked in rather than numbered', () => {
    // The equity tool stores a full cell as 'in'.
    const key = keyForLabel('AA')!
    expect(Object.fromEntries(fromCellStates({ [key]: 'in' }))).toEqual({ AA: 100 })
  })

  it('ignores a cell marked out, and an unknown key', () => {
    const key = keyForLabel('AA')!
    expect(fromCellStates({ [key]: 'out' }).size).toBe(0)
    expect(fromCellStates({ 'not-a-cell': 100 }).size).toBe(0)
  })

  it('names the hand a matrix square holds', () => {
    expect(labelAt(0 as RankIndex, 0 as RankIndex)).toBe('AA')
    expect(labelAt(0 as RankIndex, 1 as RankIndex)).toBe('AKs')
    expect(labelAt(1 as RankIndex, 0 as RankIndex)).toBe('AKo')
  })

  it('reports an unreadable token when loading text onto the grid', () => {
    expect(cellStatesFromText('AA, nonsense').errors).toEqual(['nonsense'])
  })
})

describe('how much of the deck a range is', () => {
  it('calls every hand a hundred percent', () => {
    expect(rangePercent(readRange('22+, A2s+, A2o+, K2s+, K2o+, Q2s+, Q2o+, J2s+, J2o+, T2s+, T2o+, 92s+, 92o+, 82s+, 82o+, 72s+, 72o+, 62s+, 62o+, 52s+, 52o+, 42s+, 42o+, 32s, 32o').weights)).toBeCloseTo(100, 6)
  })

  it('counts pocket aces as the six combos they are', () => {
    // 6 of 1,326.
    expect(rangePercent(readRange('AA').weights)).toBeCloseTo((6 / 1326) * 100, 6)
  })

  it('halves a hand played half the time', () => {
    const full = rangePercent(readRange('AKs').weights)
    expect(rangePercent(readRange('AKs:50').weights)).toBeCloseTo(full / 2, 6)
  })

  it('is nothing for an empty range', () => {
    expect(rangePercent(new Map())).toBe(0)
  })
})
