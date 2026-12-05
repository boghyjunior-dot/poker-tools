/**
 * The queue a finished round waits in.
 *
 * Only the pure half is tested here: what a stored queue reads as, and what
 * adding to a full one does. Sending is a network call wrapped in two layers
 * of catch, and the behaviour that matters about it — that it never throws
 * into a drill — is a property of code that is easier to read than to
 * exercise without a server.
 *
 * The parsing cases are not hypothetical. This key is in `localStorage`,
 * which means it is editable by hand, and a queue that read a tampered entry
 * as a real round would hand the server a session with NaN hands in it.
 */

import { describe, expect, it } from 'vitest'
import { QUEUE_LIMIT, parseQueue, withReport, type DrillReport } from './circuitEarn'

const ROUND: DrillReport = { drill: 'equity', hands: 40, edge: 8.5, playedMs: 42_000 }

describe('reading a stored queue', () => {
  it('reads what it wrote', () => {
    expect(parseQueue(JSON.stringify([ROUND]))).toEqual([ROUND])
  })

  it('reads a value as well as a string, so a caller may hand it either', () => {
    expect(parseQueue([ROUND])).toEqual([ROUND])
  })

  it('treats nothing, rubbish and the wrong shape as an empty queue', () => {
    expect(parseQueue(null)).toEqual([])
    expect(parseQueue('not json')).toEqual([])
    expect(parseQueue('{}')).toEqual([])
    expect(parseQueue([null, 7, 'x'])).toEqual([])
  })

  it('drops a round from a drill that does not pay', () => {
    expect(parseQueue([{ ...ROUND, drill: 'leakfinder' }])).toEqual([])
    expect(parseQueue([{ ...ROUND, drill: 'practice' }, { ...ROUND, drill: 'nope' }])).toHaveLength(
      1,
    )
  })

  it('never passes on a number that is not one', () => {
    const [round] = parseQueue([
      { drill: 'equity', hands: Number.NaN, edge: 'lots', playedMs: undefined },
    ])
    expect(round).toEqual({ drill: 'equity', hands: 0, edge: 0, playedMs: 0 })
  })

  it('never passes on a negative figure, whatever was stored', () => {
    const [round] = parseQueue([{ drill: 'equity', hands: -40, edge: -8, playedMs: -1 }])
    expect(round).toEqual({ drill: 'equity', hands: 0, edge: 0, playedMs: 0 })
  })

  it('reads a queue longer than the limit as its newest entries', () => {
    const many = Array.from({ length: QUEUE_LIMIT + 5 }, (_, index) => ({
      ...ROUND,
      hands: index,
    }))
    const queue = parseQueue(many)
    expect(queue).toHaveLength(QUEUE_LIMIT)
    expect(queue[queue.length - 1].hands).toBe(QUEUE_LIMIT + 4)
  })
})

describe('adding to the queue', () => {
  it('puts the new round on the end', () => {
    expect(withReport([ROUND], { ...ROUND, hands: 80 })).toEqual([ROUND, { ...ROUND, hands: 80 }])
  })

  it('drops the oldest round rather than the newest when it is full', () => {
    const full = Array.from({ length: QUEUE_LIMIT }, (_, index) => ({ ...ROUND, hands: index }))
    const queue = withReport(full, { ...ROUND, hands: 999 })
    expect(queue).toHaveLength(QUEUE_LIMIT)
    expect(queue[0].hands).toBe(1)
    expect(queue[queue.length - 1].hands).toBe(999)
  })
})
