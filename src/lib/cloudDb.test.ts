import { describe, expect, it } from 'vitest'
import { countsOf, PAGE, payloadsOf, wantsAnotherPage } from './cloudDb'

describe('reading rows back out of the account', () => {
  it('keeps the payload of every row', () => {
    const rows = [{ payload: { id: 'a' } }, { payload: { id: 'b', buyIn: 5 } }]
    expect(payloadsOf(rows)).toEqual([{ id: 'a' }, { id: 'b', buyIn: 5 }])
  })

  it('drops a payload that is not a record, rather than failing the batch', () => {
    // One unreadable row must not cost somebody the other four hundred.
    const rows = [
      { payload: { id: 'a' } },
      { payload: null },
      { payload: 'nope' },
      { payload: [1, 2] },
      {},
      null,
      { payload: { id: 'b' } },
    ]
    expect(payloadsOf(rows)).toEqual([{ id: 'a' }, { id: 'b' }])
  })

  it('reads anything that is not a list of rows as no rows', () => {
    expect(payloadsOf(null)).toEqual([])
    expect(payloadsOf(undefined)).toEqual([])
    expect(payloadsOf({ payload: { id: 'a' } })).toEqual([])
  })
})

describe('paging, which is not optional', () => {
  it('asks again after a full page', () => {
    // PostgREST caps a response and says nothing about it. The
    // thousand-and-first result would simply not be there — and the next
    // save would delete it for good.
    expect(wantsAnotherPage(PAGE)).toBe(true)
  })

  it('stops on a short page', () => {
    expect(wantsAnotherPage(PAGE - 1)).toBe(false)
    expect(wantsAnotherPage(0)).toBe(false)
  })
})

describe('the counts a restore reports', () => {
  it('reads each store off what the database returned', () => {
    expect(countsOf({ entries: 412, schedule: 9, library: 30, bankrolls: 5 })).toEqual({
      entries: 412,
      schedule: 9,
      library: 30,
      bankrolls: 5,
      ranges: 0,
    })
  })

  it('reads a store the answer left out as zero', () => {
    expect(countsOf({ entries: 3 })).toEqual({
      entries: 3,
      schedule: 0,
      library: 0,
      bankrolls: 0,
      ranges: 0,
    })
  })

  it('refuses a count that is not a number', () => {
    expect(countsOf({ entries: '412', schedule: null, library: NaN, bankrolls: 1 })).toEqual({
      entries: 0,
      schedule: 0,
      library: 0,
      bankrolls: 1,
      ranges: 0,
    })
  })

  it('survives an answer that is not an object at all', () => {
    expect(countsOf(null).entries).toBe(0)
    expect(countsOf('ok').entries).toBe(0)
  })
})
