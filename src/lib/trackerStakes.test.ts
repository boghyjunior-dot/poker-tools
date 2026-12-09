import { describe, expect, it } from 'vitest'
import { buildViews, type Entry } from './tracker'
import {
  adviseStakes,
  COMBINED,
  feePctOf,
  roiPctOf,
  TYPICAL_FIELD,
} from './trackerStakes'
import type { SiteBankroll } from './siteBankrolls'

const entry = (over: Partial<Entry> = {}): Entry => ({
  id: 'e1',
  date: '2026-01-01',
  name: 'Nightly',
  site: 'GGPoker',
  buyIn: 100,
  fee: 10,
  cashed: 0,
  bounties: 0,
  ...over,
})

/** A log with a given ROI: n entries, one of which cashes enough to make it. */
const logWithRoi = (roiPct: number, n = 200) => {
  const rows = Array.from({ length: n }, (_, i) => entry({ id: `e${i}` }))
  // Staked is n * 110; the cash needed to hit the ROI goes on the last row.
  const staked = n * 110
  rows[n - 1] = entry({ id: 'win', cashed: staked * (1 + roiPct / 100) })
  return buildViews(rows)
}

describe('measuring the edge off the log', () => {
  it('reads the fee as a share of the buy-in', () => {
    expect(feePctOf(buildViews([entry()]))).toBeCloseTo(10, 6)
    expect(feePctOf(buildViews([entry({ buyIn: 100, fee: 5 })]))).toBeCloseTo(5, 6)
  })

  it('reports no fee rather than dividing by nothing on an empty log', () => {
    expect(feePctOf([])).toBe(0)
    expect(roiPctOf([])).toBe(0)
  })

  it('reads ROI against what was staked, fee included', () => {
    // Two $110 entries, one returning $220: staked 220, profit 0.
    const views = buildViews([entry({ id: 'a' }), entry({ id: 'b', cashed: 220 })])
    expect(roiPctOf(views)).toBeCloseTo(0, 6)
  })
})

describe('what each room supports', () => {
  const rolls: SiteBankroll[] = [
    { id: 'GGPoker', amount: 5000 },
    { id: 'iPoker', amount: 1000 },
  ]

  it('sizes each room off its own balance and the pooled edge', () => {
    const views = logWithRoi(25)
    const advice = adviseStakes(views, rolls)

    expect(advice.hasEdge).toBe(true)
    const gg = advice.rooms.find((room) => room.site === 'GGPoker')
    const ipoker = advice.rooms.find((room) => room.site === 'iPoker')
    expect(gg).toBeDefined()
    expect(ipoker).toBeDefined()
    // The same share of a bigger account is a bigger seat.
    expect(gg!.quarter).toBeGreaterThan(ipoker!.quarter)
  })

  it('stakes nothing at all when the log shows no edge', () => {
    // Every entry a bust: ROI is -100%.
    const advice = adviseStakes(buildViews([entry(), entry({ id: 'b' })]), rolls)
    expect(advice.hasEdge).toBe(false)
    expect(advice.combined.full).toBe(0)
    expect(advice.combined.quarter).toBe(0)
  })

  it('orders the fractions the way Kelly does', () => {
    const advice = adviseStakes(logWithRoi(30), rolls)
    const room = advice.combined
    expect(room.full).toBeGreaterThan(room.half)
    expect(room.half).toBeGreaterThan(room.quarter)
    // Growth stops somewhere above the growth-maximising stake.
    expect(room.ceiling).toBeGreaterThan(room.full)
  })

  it('adds the balances up for the combined row, and says which it is', () => {
    const advice = adviseStakes(logWithRoi(25), rolls)
    expect(advice.combined.site).toBe(COMBINED)
    // 6000 started, less what the log did to it, which both rooms share.
    const summed = advice.rooms.reduce((total, room) => total + room.bankroll, 0)
    expect(advice.combined.bankroll).toBeCloseTo(summed, 6)
  })

  it('leaves out a room with nothing on it', () => {
    const views = logWithRoi(25)
    const advice = adviseStakes(views, [{ id: 'GGPoker', amount: 5000 }])
    expect(advice.rooms.map((room) => room.site)).toEqual(['GGPoker'])
  })

  it('never quotes a seat the account cannot cover', () => {
    const advice = adviseStakes(logWithRoi(25), [{ id: 'GGPoker', amount: 5000 }])
    for (const room of advice.rooms) {
      const cost = room.quarter * (1 + advice.feePct / 100)
      expect(cost).toBeLessThanOrEqual(room.bankroll)
    }
  })

  it('rounds a seat down rather than up', () => {
    const advice = adviseStakes(logWithRoi(25), [{ id: 'GGPoker', amount: 5000 }])
    for (const room of advice.rooms) {
      if (room.quarter >= 10) expect(Number.isInteger(room.quarter)).toBe(true)
    }
  })

  it('takes a bigger field as a reason for a smaller seat', () => {
    const views = logWithRoi(25)
    const small = adviseStakes(views, rolls, { fieldSize: 100, paidPct: 15 })
    const huge = adviseStakes(views, rolls, { fieldSize: 10_000, paidPct: 15 })
    // More runners is more variance, so Kelly stakes less of the roll.
    expect(huge.fraction).toBeLessThan(small.fraction)
  })

  it('starts from the same field the Bankroll tool does', () => {
    expect(TYPICAL_FIELD).toEqual({ fieldSize: 1000, paidPct: 15 })
  })

  it('survives an empty log without inventing an edge', () => {
    const advice = adviseStakes([], rolls)
    expect(advice.count).toBe(0)
    expect(advice.hasEdge).toBe(false)
    expect(advice.roiPct).toBe(0)
  })
})
