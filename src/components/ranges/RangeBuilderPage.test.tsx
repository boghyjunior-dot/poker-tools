import { describe, expect, it } from 'vitest'
import panel from './RangeBuilderPage.tsx?raw'
import picker from '../SavedRangePicker.tsx?raw'
import { ro } from '../../lib/locales/ro'
import { rangeReducer, initialState } from '../../state/rangeReducer'

/**
 * Every `t('…')` in the new screens, by dictionary membership.
 *
 * Membership rather than `translate(...) !== key`, because this dictionary
 * deliberately leaves the poker nouns in English — "BTN open" is the same in
 * both languages, and an identity translation there is correct rather than
 * missing. Only the key's absence is a real gap.
 */
const USE = new RegExp(String.raw`\bt\(\s*'((?:\\.|[^'\\])*)'`, 'g')
const keysIn = (source: string) => [...new Set([...source.matchAll(USE)].map((m) => m[1]))]

describe.each([
  ['the range builder', panel],
  ['the saved-range picker', picker],
])('%s speaks Romanian', (_name, source) => {
  it('has every string it shows in the dictionary', () => {
    const keys = keysIn(source)
    expect(keys.length).toBeGreaterThan(0)
    expect(keys.filter((key) => !(key in ro))).toEqual([])
  })
})

describe('loading a range into the MDF tool', () => {
  const load = (text: string) => rangeReducer(initialState, { type: 'LOAD_RANGE_TEXT', text })

  it('puts the hands in the grid', () => {
    const state = load('QQ+')
    expect(Object.values(state.cellStates).filter((cell) => cell === 'in')).toHaveLength(3)
  })

  it('reads a run and a wildcard, which the old loader could not', () => {
    expect(Object.keys(load('A5s-A2s').cellStates)).toHaveLength(4)
    expect(Object.keys(load('Axs').cellStates)).toHaveLength(12)
  })

  it('flattens a frequency to in, since this tool has no use for one', () => {
    // A hand that defends half the time is not a thing here: the question is
    // which combos defend at all.
    const state = load('AKs:50')
    expect(state.cellStates).toEqual(load('AKs').cellStates)
  })

  it('leaves the state alone when the text is not a range', () => {
    expect(load('nonsense')).toBe(initialState)
    expect(load('')).toBe(initialState)
  })

  it('clears the board and the combo work the old range left behind', () => {
    const dirty = {
      ...initialState,
      foldedCombos: { '0-0': ['AhAs'] } as never,
      board: ['Ah'] as never,
    }
    const state = rangeReducer(dirty, { type: 'LOAD_RANGE_TEXT', text: 'KK' })
    expect(state.foldedCombos).toEqual({})
    expect(state.board).toEqual([])
  })
})
