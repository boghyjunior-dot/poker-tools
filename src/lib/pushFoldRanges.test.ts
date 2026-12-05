import { describe, expect, it } from 'vitest'
import { ALL_CELLS } from './matrix'
import { POSITIONS } from './preflopCharts'
import { CELL_COUNT } from './preflopEquityTable'
import { EQUITY_PRESET_RANGES } from './predefinedRanges'
import { countRangeCombosFromStates } from './equityRange'
import {
  callingPresetFor,
  callingRangeFor,
  cellIndexOf,
  keyOf,
  labelOf,
  presetLabelFor,
  presetStates,
  shovingPresetFor,
} from './pushFoldRanges'

describe('the default seat ranges', () => {
  it('gives every seat a calling range and a shoving range that exist', () => {
    for (const seat of POSITIONS) {
      expect(countRangeCombosFromStates(presetStates(callingPresetFor(seat)))).toBeGreaterThan(0)
      expect(countRangeCombosFromStates(presetStates(shovingPresetFor(seat)))).toBeGreaterThan(0)
    }
  })

  it('has every shoving seat shove wider than it calls', () => {
    // Shoving is the side with the fold equity, so this is not a preference:
    // a seat that called wider than it shoved would make the chart nonsense.
    // The big blind is left out: it never shoves in this tool, because there
    // is nobody behind it to fold, so the range it is given is spare.
    for (const seat of POSITIONS.filter((position) => position !== 'BB')) {
      const calls = countRangeCombosFromStates(presetStates(callingPresetFor(seat)))
      const shoves = countRangeCombosFromStates(presetStates(shovingPresetFor(seat)))
      expect(shoves).toBeGreaterThan(calls)
    }
  })

  it('has the big blind call widest, since it is getting the best price', () => {
    const bb = countRangeCombosFromStates(presetStates(callingPresetFor('BB')))
    for (const seat of POSITIONS.filter((position) => position !== 'BB')) {
      expect(bb).toBeGreaterThan(countRangeCombosFromStates(presetStates(callingPresetFor(seat))))
    }
  })

  it('returns an unknown preset as an empty range rather than throwing', () => {
    expect(presetStates('no-such-preset')).toEqual({})
  })
})

describe('flattened calling ranges', () => {
  it('is weights between nothing and everything, one per cell', () => {
    const range = callingRangeFor('BB')
    expect(range).toHaveLength(CELL_COUNT)
    for (const weight of range) {
      expect(weight).toBeGreaterThanOrEqual(0)
      expect(weight).toBeLessThanOrEqual(1)
    }
  })

  it('hands out a copy, so the EV engine cannot edit the cache', () => {
    const first = callingRangeFor('SB')
    first[0] = 0.5
    expect(callingRangeFor('SB')[0]).not.toBe(0.5)
  })
})

describe('naming a cell', () => {
  it('round-trips every hand in the matrix', () => {
    for (let index = 0; index < CELL_COUNT; index++) {
      const label = labelOf(index)
      expect(label).not.toBeNull()
      expect(cellIndexOf(label as string)).toBe(index)
      expect(keyOf(index)).not.toBeNull()
    }
  })

  it('knows the corners of the grid', () => {
    expect(labelOf(0)).toBe('AA')
    expect(cellIndexOf('AKs')).toBe(1)
    expect(cellIndexOf('AKo')).toBe(13)
    expect(labelOf(CELL_COUNT - 1)).toBe('22')
  })

  it('refuses anything that is not a hand', () => {
    expect(cellIndexOf('')).toBeNull()
    expect(cellIndexOf('AKx')).toBeNull()
    expect(cellIndexOf('aks')).toBeNull()
    expect(labelOf(-1)).toBeNull()
    expect(labelOf(CELL_COUNT)).toBeNull()
    expect(labelOf(1.5)).toBeNull()
  })

  it('agrees with the matrix the grid is drawn from', () => {
    expect(ALL_CELLS.map((cell) => cell.label)).toEqual(
      Array.from({ length: CELL_COUNT }, (_, index) => labelOf(index)),
    )
  })
})

describe('naming a preset', () => {
  it('gives the label the pickers show', () => {
    expect(presetLabelFor(callingPresetFor('BB'))).toBe(
      EQUITY_PRESET_RANGES.find((range) => range.id === 'top-40')?.label,
    )
  })

  it('falls back to the id rather than to nothing', () => {
    expect(presetLabelFor('no-such-preset')).toBe('no-such-preset')
  })
})
