import { describe, expect, it } from 'vitest'
import {
  applyFilter,
  clampPage,
  isFiltering,
  matches,
  NO_FILTER,
  pageCount,
  pageOf,
  pageRange,
  placeOf,
  sitesIn,
  type ResultFilter,
} from './trackerFilter'
import { buildViews, type Entry } from './tracker'

/**
 * The filter decides which of a few thousand rows somebody is looking at, so
 * the cases that matter are the ones where a row could fall through: a result
 * with no finishing place, a bounty-only cash, a bound somebody is halfway
 * through typing, and a page number left behind by a narrower filter.
 */

function entry(over: Partial<Entry> & { id: string }): Entry {
  return {
    date: '2026-03-01',
    name: 'Daily',
    site: 'GGPoker',
    buyIn: 20,
    fee: 2,
    cashed: 0,
    bounties: 0,
    ...over,
  }
}

const views = (entries: Entry[]) => buildViews(entries)
const one = (over: Partial<Entry> & { id: string }) => views([entry(over)])[0]

const filter = (over: Partial<ResultFilter>): ResultFilter => ({ ...NO_FILTER, ...over })

describe('which bucket a result finished in', () => {
  it('calls the top nine a final table', () => {
    for (const position of [1, 2, 9]) {
      expect(placeOf(one({ id: 'a', position, cashed: 500 })), String(position)).toBe('ft')
    }
    expect(placeOf(one({ id: 'a', position: 10, cashed: 500 }))).toBe('itm')
  })

  it('calls a cash with no place recorded in the money', () => {
    // GG writes the place down only sometimes and hand-typed rows often skip
    // it, so a missing position must not cost a row its bucket.
    expect(placeOf(one({ id: 'a', cashed: 40 }))).toBe('itm')
  })

  it('does not count a knockout as a cash', () => {
    // Same rule as the ITM figure at the top of the page: bounty money is
    // money, but a bounty collected on the way out is not reaching the places.
    expect(placeOf(one({ id: 'a', bounties: 120 }))).toBe('other')
  })

  it('treats a final table as a final table even with the cash left blank', () => {
    expect(placeOf(one({ id: 'a', position: 3 }))).toBe('ft')
  })

  it('ignores a place that cannot be a place', () => {
    expect(placeOf(one({ id: 'a', position: 0, cashed: 10 }))).toBe('itm')
  })
})

describe('an untouched filter', () => {
  it('is not filtering', () => {
    expect(isFiltering(NO_FILTER)).toBe(false)
  })

  it('keeps every row, and in the order they arrived', () => {
    const rows = views([
      entry({ id: 'a', date: '2026-01-01' }),
      entry({ id: 'b', date: '2026-02-01' }),
    ])
    expect(applyFilter(rows, NO_FILTER).map((row) => row.id)).toEqual(['a', 'b'])
  })
})

describe('filtering by date', () => {
  const rows = views([
    entry({ id: 'jan', date: '2026-01-15' }),
    entry({ id: 'feb', date: '2026-02-15' }),
    entry({ id: 'mar', date: '2026-03-15' }),
  ])

  it('takes both ends inclusively', () => {
    const kept = applyFilter(rows, filter({ from: '2026-01-15', to: '2026-02-15' }))
    expect(kept.map((row) => row.id)).toEqual(['jan', 'feb'])
  })

  it('leaves one end open when it is empty', () => {
    expect(applyFilter(rows, filter({ from: '2026-02-01' })).map((row) => row.id)).toEqual([
      'feb',
      'mar',
    ])
    expect(applyFilter(rows, filter({ to: '2026-02-01' })).map((row) => row.id)).toEqual(['jan'])
  })
})

describe('filtering by room and by what it cost', () => {
  const rows = views([
    entry({ id: 'gg', site: 'GGPoker', buyIn: 20, fee: 2 }),
    entry({ id: 'stars', site: 'PokerStars', buyIn: 100, fee: 9 }),
    entry({ id: 'nexa', site: 'Nexa', buyIn: 5, fee: 0.5 }),
  ])

  it('matches the room exactly', () => {
    expect(applyFilter(rows, filter({ site: 'Nexa' })).map((row) => row.id)).toEqual(['nexa'])
  })

  it('measures the range against the cost, fee included', () => {
    // The $20 + $2 row is a $22 row, so a $21 ceiling must not hold it.
    expect(applyFilter(rows, filter({ maxCost: '21' })).map((row) => row.id)).toEqual(['nexa'])
    expect(applyFilter(rows, filter({ minCost: '22' })).map((row) => row.id)).toEqual([
      'gg',
      'stars',
    ])
  })

  it('takes both bounds inclusively', () => {
    expect(applyFilter(rows, filter({ minCost: '22', maxCost: '22' })).map((row) => row.id)).toEqual(
      ['gg'],
    )
  })

  it('treats a bound still being typed as no bound', () => {
    // Otherwise the table empties itself under somebody mid-keystroke, which
    // reads as a log that has lost its rows.
    for (const half of ['', '   ', 'abc', '-']) {
      expect(applyFilter(rows, filter({ maxCost: half })), JSON.stringify(half)).toHaveLength(3)
    }
  })

  it('counts a re-entered tournament at what it actually cost', () => {
    // The importer multiplies the buy-in by the entries, so three bullets at
    // $22 is one $66 row. Filtering has to agree with the Cost column.
    const fired = views([entry({ id: 'three', buyIn: 60, fee: 6 })])
    expect(matches(fired[0], filter({ maxCost: '30' }))).toBe(false)
    expect(matches(fired[0], filter({ minCost: '66', maxCost: '66' }))).toBe(true)
  })
})

describe('filtering by where it finished', () => {
  const rows = views([
    entry({ id: 'won', position: 1, cashed: 900 }),
    entry({ id: 'cashed', position: 40, cashed: 44 }),
    entry({ id: 'ko', bounties: 22 }),
    entry({ id: 'nothing' }),
  ])

  it('splits the rows three ways and loses none of them', () => {
    const ft = applyFilter(rows, filter({ place: 'ft' }))
    const itm = applyFilter(rows, filter({ place: 'itm' }))
    const other = applyFilter(rows, filter({ place: 'other' }))
    expect(ft.map((row) => row.id)).toEqual(['won'])
    expect(itm.map((row) => row.id)).toEqual(['cashed'])
    expect(other.map((row) => row.id)).toEqual(['ko', 'nothing'])
    expect(ft.length + itm.length + other.length).toBe(rows.length)
  })
})

describe('two filters at once', () => {
  it('has to satisfy both', () => {
    const rows = views([
      entry({ id: 'a', date: '2026-01-10', site: 'GGPoker', cashed: 100, position: 2 }),
      entry({ id: 'b', date: '2026-01-10', site: 'Nexa', cashed: 100, position: 2 }),
      entry({ id: 'c', date: '2026-05-10', site: 'GGPoker', cashed: 100, position: 2 }),
    ])
    const kept = applyFilter(rows, filter({ site: 'GGPoker', to: '2026-02-01', place: 'ft' }))
    expect(kept.map((row) => row.id)).toEqual(['a'])
  })
})

describe('the rooms offered in the dropdown', () => {
  it('are the ones these rows were played in, once each, in order', () => {
    const rows = views([
      entry({ id: 'a', site: 'Nexa' }),
      entry({ id: 'b', site: 'GGPoker' }),
      entry({ id: 'c', site: 'Nexa' }),
    ])
    expect(sitesIn(rows)).toEqual(['GGPoker', 'Nexa'])
  })

  it('is empty for an empty log rather than a list of rooms never played', () => {
    expect(sitesIn([])).toEqual([])
  })
})

describe('cutting rows into pages', () => {
  const rows = Array.from({ length: 125 }, (_, index) => index + 1)

  it('counts the pages, with a last one that is not full', () => {
    expect(pageCount(125, 50)).toBe(3)
    expect(pageCount(100, 50)).toBe(2)
  })

  it('says one page when there is nothing, so "1 of 1" still reads', () => {
    expect(pageCount(0, 50)).toBe(1)
  })

  it('hands out the right slice', () => {
    expect(pageOf(rows, 1, 50)[0]).toBe(1)
    expect(pageOf(rows, 2, 50)[0]).toBe(51)
    expect(pageOf(rows, 3, 50)).toEqual([101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125])
  })

  it('pulls a page number back to one that exists', () => {
    // Filtering while deep in the log is how this happens, and an empty table
    // at page 30 reads as "no results" instead of "past the end".
    expect(clampPage(30, 125, 50)).toBe(3)
    expect(clampPage(0, 125, 50)).toBe(1)
    expect(clampPage(-4, 125, 50)).toBe(1)
    expect(clampPage(Number.NaN, 125, 50)).toBe(1)
  })

  it('shows the last page rather than nothing when asked past the end', () => {
    expect(pageOf(rows, 99, 50)[0]).toBe(101)
  })

  it('counts out which rows are on screen', () => {
    expect(pageRange(125, 1, 50)).toEqual({ first: 1, last: 50 })
    expect(pageRange(125, 3, 50)).toEqual({ first: 101, last: 125 })
  })

  it('counts nothing when there is nothing, rather than row 1 of 0', () => {
    expect(pageRange(0, 1, 50)).toEqual({ first: 0, last: 0 })
  })
})

describe('a bounty event has its own bucket', () => {
  // The ITM figure above the table leaves bounty events out, because GG
  // reports prize and bounty as one number. The filter has to agree with it:
  // calling these rows "no cash" would put them somewhere the stat says they
  // do not belong.
  const bounty = (over: Partial<Entry> & { id: string }) =>
    entry({ bounty: true, ...over })

  it('does not call a bounty event a miss', () => {
    const [view] = views([bounty({ id: 'a', bounties: 300 })])
    expect(placeOf(view)).toBe('unknown')
  })

  it('does not call one a cash either, even with money back', () => {
    const [view] = views([bounty({ id: 'a', bounties: 900, position: 40 })])
    expect(placeOf(view)).not.toBe('itm')
    expect(placeOf(view)).toBe('unknown')
  })

  it('still calls a final table a final table, which the position does say', () => {
    const [view] = views([bounty({ id: 'a', bounties: 900, position: 3 })])
    expect(placeOf(view)).toBe('ft')
  })

  it('keeps the four buckets covering every row exactly once', () => {
    const rows = views([
      entry({ id: 'ft', position: 2, cashed: 500 }),
      entry({ id: 'cash', position: 40, cashed: 60 }),
      entry({ id: 'bust', position: 900 }),
      bounty({ id: 'pko', position: 120, bounties: 44 }),
    ])
    // Keyed by id rather than by order: buildViews sorts the log, and what
    // is being pinned is the bucketing, not the sort.
    const buckets = Object.fromEntries(rows.map((view) => [view.id, placeOf(view)]))
    expect(buckets).toEqual({ ft: 'ft', cash: 'itm', bust: 'other', pko: 'unknown' })
  })

  it('filters down to just the rows that cannot be judged', () => {
    const rows = views([
      entry({ id: 'cash', position: 40, cashed: 60 }),
      bounty({ id: 'pko1', bounties: 20 }),
      bounty({ id: 'pko2', bounties: 0 }),
    ])
    const found = applyFilter(rows, { ...NO_FILTER, place: 'unknown' })
    expect(found.map((view) => view.id)).toEqual(['pko1', 'pko2'])
  })

  it('leaves a row alone when nothing says it was a bounty event', () => {
    const [view] = views([entry({ id: 'a', cashed: 60, position: 40 })])
    expect(placeOf(view)).toBe('itm')
  })
})
