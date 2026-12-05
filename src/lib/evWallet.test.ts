import { beforeEach, describe, expect, it } from 'vitest'
import { parseQueue, withClaim, QUEUE_LIMIT } from './evStore'
import {
  forgetWallet,
  noteAward,
  subscribeToWallet,
  serverWalletSnapshot,
  walletSnapshot,
} from './evWallet'
import type { EvClaim } from './ev'

const claim = (over: Partial<EvClaim> = {}): EvClaim => ({
  source: 'equity',
  items: 10,
  edge: 5,
  correct: 0,
  playedMs: 20_000,
  ...over,
})

describe('the queue of rounds played while signed out', () => {
  it('reads back what it wrote', () => {
    const queue = [claim(), claim({ source: 'quiz', correct: 7 })]
    expect(parseQueue(JSON.stringify(queue))).toEqual(queue)
  })

  it('survives a stored value somebody has edited by hand', () => {
    expect(parseQueue('not json')).toEqual([])
    expect(parseQueue('{"source":"equity"}')).toEqual([])
    expect(parseQueue(null)).toEqual([])
    expect(parseQueue(42)).toEqual([])
  })

  it('drops a round from a source that does not pay', () => {
    const mixed = JSON.stringify([claim(), { ...claim(), source: 'withdraw' }])
    expect(parseQueue(mixed)).toHaveLength(1)
  })

  it('refuses to be talked into a negative or fractional claim', () => {
    const odd = JSON.stringify([{ source: 'equity', items: -4.7, edge: -2, playedMs: -1 }])
    expect(parseQueue(odd)).toEqual([
      { source: 'equity', items: 0, edge: 0, correct: 0, playedMs: 0 },
    ])
  })

  it('keeps the newest rounds when it is full, not the oldest', () => {
    let queue: EvClaim[] = []
    for (let i = 0; i < QUEUE_LIMIT + 5; i++) queue = withClaim(queue, claim({ items: i }))
    expect(queue).toHaveLength(QUEUE_LIMIT)
    // The round somebody just finished is the one they are watching for.
    expect(queue[queue.length - 1].items).toBe(QUEUE_LIMIT + 4)
    expect(queue[0].items).toBe(5)
  })

  it('trims an over-long stored queue on the way in too', () => {
    const many = JSON.stringify(Array.from({ length: 60 }, (_, i) => claim({ items: i })))
    expect(parseQueue(many)).toHaveLength(QUEUE_LIMIT)
  })
})

describe('the shared balance', () => {
  beforeEach(() => {
    forgetWallet()
  })

  it('is unread rather than zero before anything has been asked', () => {
    // A badge showing 0 to somebody who has 120 would be worse than showing
    // nothing, so "not read yet" has to be distinguishable from "empty".
    expect(walletSnapshot()).toBeNull()
    expect(serverWalletSnapshot()).toBeNull()
  })

  it('takes the balance from what an award returned, without asking again', () => {
    noteAward({ awarded: 10, balance: 110, reason: '' })
    expect(walletSnapshot()?.balance).toBe(110)
    expect(walletSnapshot()?.lifetimeEarned).toBe(10)
  })

  it('still updates from a refused round, which carries a balance too', () => {
    noteAward({ awarded: 0, balance: 42, reason: 'daily_cap' })
    expect(walletSnapshot()?.balance).toBe(42)
    expect(walletSnapshot()?.lifetimeEarned).toBe(0)
  })

  it('ignores being told nothing happened', () => {
    noteAward({ awarded: 5, balance: 5, reason: '' })
    noteAward(null)
    expect(walletSnapshot()?.balance).toBe(5)
  })

  it('tells whoever is showing the number', () => {
    let told = 0
    const stop = subscribeToWallet(() => {
      told++
    })
    noteAward({ awarded: 1, balance: 1, reason: '' })
    expect(told).toBe(1)
    stop()
    noteAward({ awarded: 1, balance: 2, reason: '' })
    expect(told).toBe(1)
  })

  it('forgets the balance on the way out, since it belongs to the account', () => {
    noteAward({ awarded: 1, balance: 1, reason: '' })
    forgetWallet()
    expect(walletSnapshot()).toBeNull()
  })
})
