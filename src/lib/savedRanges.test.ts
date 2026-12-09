import { describe, expect, it } from 'vitest'
import {
  byName,
  byNewest,
  canonical,
  freeName,
  newRange,
  parseStoredRanges,
  percentOf,
  put,
  remove,
  updateRange,
  MAX_NAME,
  type SavedRange,
} from './savedRanges'

const at = (iso: string) => new Date(iso)

describe('making a saved range', () => {
  it('keeps the canonical spelling, not what was typed', () => {
    // Storing what somebody typed would mean two identical ranges are two
    // different strings, and the list could never say they are the same.
    expect(newRange('Opens', 'KK, AA, QQ').text).toBe('QQ+')
    expect(newRange('Opens', 'AKs:100').text).toBe('AKs')
  })

  it('tidies a name without rewriting it', () => {
    expect(newRange('  BTN   open  ', 'AA').name).toBe('BTN open')
  })

  it('names an unnamed range rather than storing a blank', () => {
    expect(newRange('', 'AA').name).toBe('Untitled range')
    expect(newRange('   ', 'AA').name).toBe('Untitled range')
  })

  it('cuts a name that is too long rather than refusing it', () => {
    const long = 'x'.repeat(MAX_NAME + 40)
    expect(newRange(long, 'AA').name).toHaveLength(MAX_NAME)
  })

  it('gives every range its own id', () => {
    expect(newRange('a', 'AA').id).not.toBe(newRange('a', 'AA').id)
  })

  it('records when it was saved', () => {
    expect(newRange('a', 'AA', at('2026-12-09T10:00:00.000Z')).updatedAt).toBe(
      '2026-12-09T10:00:00.000Z',
    )
  })
})

describe('saving over one', () => {
  const original = newRange('Opens', 'QQ+', at('2026-12-01T00:00:00.000Z'))

  it('keeps the id, so anything pointing at it still holds', () => {
    expect(updateRange(original, { text: 'JJ+' }).id).toBe(original.id)
  })

  it('takes the new text through the standard', () => {
    expect(updateRange(original, { text: 'AA, KK, QQ, JJ' }).text).toBe('JJ+')
  })

  it('moves the timestamp on', () => {
    const later = updateRange(original, { text: 'JJ+' }, at('2026-12-09T00:00:00.000Z'))
    expect(later.updatedAt).toBe('2026-12-09T00:00:00.000Z')
  })

  it('leaves alone what was not asked to change', () => {
    expect(updateRange(original, { name: 'Raises' }).text).toBe('QQ+')
    expect(updateRange(original, { text: 'JJ+' }).name).toBe('Opens')
  })
})

describe('a list of them', () => {
  const list: SavedRange[] = [
    { id: 'a', name: 'Zulu', text: 'AA', updatedAt: '2026-12-01T00:00:00.000Z' },
    { id: 'b', name: 'Alpha', text: 'KK', updatedAt: '2026-12-09T00:00:00.000Z' },
    { id: 'c', name: 'Mike', text: 'QQ', updatedAt: '2026-12-05T00:00:00.000Z' },
  ]

  it('orders by when it was last saved', () => {
    expect(byNewest(list).map((range) => range.id)).toEqual(['b', 'c', 'a'])
  })

  it('orders by name for a picker that gets scanned', () => {
    expect(byName(list).map((range) => range.name)).toEqual(['Alpha', 'Mike', 'Zulu'])
  })

  it('does not reorder the list it was given', () => {
    byNewest(list)
    byName(list)
    expect(list.map((range) => range.id)).toEqual(['a', 'b', 'c'])
  })

  it('replaces by id rather than adding a second copy', () => {
    const changed = { ...list[0], text: 'KK' }
    const after = put(list, changed)
    expect(after).toHaveLength(3)
    expect(after.find((range) => range.id === 'a')!.text).toBe('KK')
  })

  it('adds one that is not there yet', () => {
    expect(put(list, newRange('New', 'AA'))).toHaveLength(4)
  })

  it('removes by id, and ignores an id it does not hold', () => {
    expect(remove(list, 'b').map((range) => range.id)).toEqual(['a', 'c'])
    expect(remove(list, 'nope')).toHaveLength(3)
  })
})

describe('a free name', () => {
  const list = [newRange('BTN open', 'AA'), newRange('BTN open (2)', 'KK')]

  it('leaves a name that is not taken alone', () => {
    expect(freeName(list, 'CO open')).toBe('CO open')
  })

  it('counts up past the ones taken', () => {
    expect(freeName(list, 'BTN open')).toBe('BTN open (3)')
  })

  it('does not stop a range being saved under a name already used', () => {
    // Two spots really can want the same name; only duplicating asks for a
    // free one. The app does not get to label somebody else's work.
    expect(newRange('BTN open', 'QQ').name).toBe('BTN open')
  })
})

describe('reading stored ranges back', () => {
  it('takes a well-formed row', () => {
    const rows = parseStoredRanges([
      { id: 'a', name: 'Opens', text: 'QQ+', updatedAt: '2026-12-01T00:00:00.000Z' },
    ])
    expect(rows).toEqual([
      { id: 'a', name: 'Opens', text: 'QQ+', updatedAt: '2026-12-01T00:00:00.000Z' },
    ])
  })

  it('drops a row whose text is no longer a range', () => {
    // An empty range under a familiar name is worse than one plainly gone:
    // you would go on using it and every number it fed would be wrong.
    expect(parseStoredRanges([{ id: 'a', name: 'Opens', text: 'nonsense' }])).toEqual([])
    expect(parseStoredRanges([{ id: 'a', name: 'Opens', text: '' }])).toEqual([])
  })

  it('drops a row with no id', () => {
    expect(parseStoredRanges([{ name: 'Opens', text: 'AA' }])).toEqual([])
  })

  it('survives anything that is not a list of rows', () => {
    expect(parseStoredRanges(null)).toEqual([])
    expect(parseStoredRanges('AA')).toEqual([])
    expect(parseStoredRanges([null, 7, 'x'])).toEqual([])
  })

  it('keeps one row per id when the account holds the same id twice', () => {
    const rows = parseStoredRanges([
      { id: 'a', name: 'First', text: 'AA' },
      { id: 'a', name: 'Second', text: 'KK' },
    ])
    expect(rows).toHaveLength(1)
    expect(rows[0].name).toBe('Second')
  })

  it('normalises text on the way in, so an old row reads canonically', () => {
    expect(parseStoredRanges([{ id: 'a', name: 'x', text: 'AA, KK, QQ' }])[0].text).toBe('QQ+')
  })

  it('stands in a date for a row that has no usable one', () => {
    const [row] = parseStoredRanges([{ id: 'a', name: 'x', text: 'AA', updatedAt: 'whenever' }])
    expect(new Date(row.updatedAt).getTime()).toBe(0)
  })

  it('reads a row an older build wrote without a name', () => {
    expect(parseStoredRanges([{ id: 'a', text: 'AA' }])[0].name).toBe('Untitled range')
  })
})

describe('what a range is worth knowing at a glance', () => {
  it('says how much of the deck it covers', () => {
    expect(percentOf(newRange('Aces', 'AA'))).toBeCloseTo((6 / 1326) * 100, 6)
  })

  it('reads nothing as an empty range rather than as an error', () => {
    expect(canonical('')).toBe('')
    expect(canonical('total nonsense')).toBe('')
  })
})
