/**
 * The page's copy of the game's arithmetic, held against the database's.
 *
 * Every function tested here exists twice: once in
 * `supabase/migrations/0003_circuit.sql`, where it decides what happens, and
 * once in `circuit.ts`, where it decides what a button says before anybody
 * presses it. These tests pin the second one to the figures the first one
 * uses. If a price or a multiplier is ever changed in the SQL and not here,
 * the page will quote something the server refuses, and the only way to
 * notice is a test that states both.
 *
 * The parsing tests are the other half: a row from this database arrives as a
 * claim, `numeric` columns arrive as strings, and a game that reads "1000" as
 * zero would quietly tell somebody they are broke.
 */

import { describe, expect, it } from 'vitest'
import {
  BASE_CAP_HOURS,
  FORM_CEILING,
  FORM_FLOOR,
  accrued,
  capHours,
  costOf,
  formFloor,
  formMultiplier,
  incomeOf,
  incomeRate,
  levelsByAsset,
  netWorth,
  parseAsset,
  parseBoardRow,
  parseRecorded,
  parseState,
  parseTown,
  payoutFor,
  rankFor,
  townGate,
  type AssetRow,
} from './circuit'
import { PERFECT_EDGE } from './drillEv'

const RAKE: AssetRow = {
  assetId: 'home-game-rake',
  town: 'bucharest',
  baseCost: 120,
  baseIncome: 6,
  maxLevel: 5,
  costStep: 1.6,
  incomeStep: 1.5,
  capHoursPerLevel: 0,
  formFloorPerLevel: 0,
  volatility: 0,
  sort: 1,
}

const SCHOOL: AssetRow = {
  ...RAKE,
  assetId: 'dealer-school',
  baseCost: 1100,
  baseIncome: 40,
  capHoursPerLevel: 1,
  sort: 3,
}

const MILL: AssetRow = {
  ...RAKE,
  assetId: 'satellite-mill',
  town: 'vienna',
  baseCost: 14000,
  baseIncome: 380,
  formFloorPerLevel: 0.05,
  sort: 6,
}

describe('what a business costs and pays', () => {
  it('charges the base price for the first one', () => {
    expect(costOf(RAKE, 0)).toBe(120)
    expect(incomeOf(RAKE, 1)).toBeCloseTo(6, 10)
  })

  it('makes each level dearer than the last by more than it pays', () => {
    expect(costOf(RAKE, 1)).toBeCloseTo(192, 2)
    expect(costOf(RAKE, 2)).toBeCloseTo(307.2, 2)
    expect(incomeOf(RAKE, 2)).toBeCloseTo(9, 10)
    expect(incomeOf(RAKE, 3)).toBeCloseTo(13.5, 10)

    // The point of the two steps differing: the fifth level of one thing is
    // worse value than the first of the next.
    const fifth = costOf(RAKE, 4) / incomeOf(RAKE, 5)
    const first = costOf(RAKE, 0) / incomeOf(RAKE, 1)
    expect(fifth).toBeGreaterThan(first)
  })

  it('pays nothing for a business nobody owns', () => {
    expect(incomeOf(RAKE, 0)).toBe(0)
    expect(incomeRate([], [RAKE])).toBe(0)
    expect(incomeRate([{ assetId: 'nothing-real', level: 3, spent: 0 }], [RAKE])).toBe(0)
  })

  it('adds a board up', () => {
    const rate = incomeRate(
      [
        { assetId: 'home-game-rake', level: 2, spent: 312 },
        { assetId: 'dealer-school', level: 1, spent: 1100 },
      ],
      [RAKE, SCHOOL],
    )
    expect(rate).toBeCloseTo(9 + 40, 10)
  })
})

describe('form', () => {
  it('is the rolling win rate against a perfect one', () => {
    expect(formMultiplier(PERFECT_EDGE)).toBe(1)
    expect(formMultiplier(PERFECT_EDGE / 2)).toBe(0.5)
  })

  it('falls no further than the floor, however cold the run', () => {
    expect(formMultiplier(0)).toBe(FORM_FLOOR)
    expect(formMultiplier(-50)).toBe(FORM_FLOOR)
  })

  it('stops climbing at the ceiling', () => {
    expect(formMultiplier(PERFECT_EDGE * 4)).toBe(FORM_CEILING)
  })

  it('is held up by anything bought for that purpose', () => {
    expect(formFloor([], [MILL])).toBe(FORM_FLOOR)
    const withMill = formFloor([{ assetId: 'satellite-mill', level: 3, spent: 0 }], [MILL])
    expect(withMill).toBeCloseTo(0.4, 10)
    expect(formMultiplier(0, withMill)).toBeCloseTo(0.4, 10)
  })
})

describe('how long the drip runs', () => {
  it('starts at eight hours', () => {
    expect(capHours([], [], 0)).toBe(BASE_CAP_HOURS)
  })

  it('is longer for rank and for a dealer school', () => {
    expect(capHours([], [], 3)).toBe(BASE_CAP_HOURS + 3)
    expect(capHours([{ assetId: 'dealer-school', level: 2, spent: 0 }], [SCHOOL], 1)).toBe(
      BASE_CAP_HOURS + 1 + 2,
    )
  })
})

describe('what has accrued', () => {
  it('pays the rate by the hour', () => {
    expect(accrued(60, 3_600_000, 8)).toBeCloseTo(60, 2)
    expect(accrued(60, 1_800_000, 8)).toBeCloseTo(30, 2)
  })

  it('stops at the cap, however long nobody came back', () => {
    expect(accrued(60, 7 * 24 * 3_600_000, 8)).toBeCloseTo(480, 2)
  })

  it('pays nothing for no time, no rate, or a clock that went backwards', () => {
    expect(accrued(60, 0, 8)).toBe(0)
    expect(accrued(0, 3_600_000, 8)).toBe(0)
    expect(accrued(60, -1000, 8)).toBe(0)
  })
})

describe('what a session pays', () => {
  it('is the win rate over the hands, at the town stake', () => {
    // A flawless ten-spot equity round at Bucharest: forty hands at $2.
    expect(payoutFor(PERFECT_EDGE, 40, 2)).toBeCloseTo(8, 2)
    // The same round with three near misses.
    expect(payoutFor(6.25, 40, 2)).toBeCloseTo(5, 2)
    // And in Vienna, where the stake is two and a half times as much.
    expect(payoutFor(PERFECT_EDGE, 40, 5)).toBeCloseTo(20, 2)
  })

  it('pays nothing for a session worth nothing, and never less', () => {
    expect(payoutFor(0, 40, 2)).toBe(0)
    expect(payoutFor(-5, 40, 2)).toBe(0)
  })

  it('refuses to pay above the perfect rate, whatever it is handed', () => {
    expect(payoutFor(1000, 40, 2)).toBe(payoutFor(PERFECT_EDGE, 40, 2))
  })
})

describe('rank', () => {
  it('needs the money and the hands, not either', () => {
    expect(rankFor(0, 0)).toBe(0)
    expect(rankFor(50_000, 500)).toBe(0)
    expect(rankFor(500, 50_000)).toBe(0)
    expect(rankFor(2_000, 2_000)).toBe(1)
    expect(rankFor(25_000, 10_000)).toBe(2)
    expect(rankFor(250_000, 40_000)).toBe(3)
    expect(rankFor(2_000_000, 120_000)).toBe(4)
  })

  it('gives the highest rank earned, not the first one passed', () => {
    expect(rankFor(5_000_000, 500_000)).toBe(4)
  })
})

describe('net worth', () => {
  it('is the wallet plus everything put into the board', () => {
    expect(
      netWorth(100, [
        { assetId: 'home-game-rake', level: 2, spent: 312 },
        { assetId: 'dealer-school', level: 1, spent: 1100 },
      ]),
    ).toBeCloseTo(1512, 2)
  })
})

describe('the gate on a town', () => {
  const bucharest = {
    town: 'bucharest',
    sort: 1,
    bbValue: 2,
    unlockNetWorth: 0,
    gateEdge: 0,
    gateSessions: 0,
  }
  const vienna = {
    town: 'vienna',
    sort: 2,
    bbValue: 5,
    unlockNetWorth: 2500,
    gateEdge: 5,
    gateSessions: 5,
  }

  it('opens when both the money and the win rate are there', () => {
    expect(townGate(vienna, bucharest, 2500, 5)).toEqual({
      open: true,
      needsNetWorth: 0,
      needsEdge: 0,
    })
  })

  it('says what is missing, and says both when both are', () => {
    expect(townGate(vienna, bucharest, 1600, 3.5)).toEqual({
      open: false,
      needsNetWorth: 900,
      needsEdge: 1.5,
    })
  })

  it('lets anybody go back to a town they have left', () => {
    expect(townGate(bucharest, vienna, 0, 0).open).toBe(true)
  })
})

describe('reading the database', () => {
  it('reads numeric columns that arrive as strings', () => {
    const state = parseState({
      balance: '1250.50',
      lifetime_earned: '9000',
      lifetime_hands: '4000',
      town: 'vienna',
      rank: '2',
      bb_value: '5.00',
      income: '240.00',
      form: '0.75',
      rank_bonus: '1.10',
      rate: '198.00',
      cap_hours: '10',
      pending: '412.30',
      net_worth: '8250.50',
      rolling_edge: '7.50',
      last_collected_at: '2026-12-05T10:00:00Z',
      holdings: [{ assetId: 'home-game-rake', level: '3', spent: '619.20' }],
    })

    expect(state).not.toBeNull()
    expect(state?.balance).toBe(1250.5)
    expect(state?.rank).toBe(2)
    expect(state?.pending).toBe(412.3)
    expect(state?.holdings).toEqual([
      { assetId: 'home-game-rake', level: 3, spent: 619.2 },
    ])
  })

  it('reads a game that has never been played', () => {
    const state = parseState({ balance: '100', holdings: null })
    expect(state?.balance).toBe(100)
    expect(state?.town).toBe('bucharest')
    expect(state?.holdings).toEqual([])
  })

  it('refuses a row that is not one', () => {
    expect(parseState(null)).toBeNull()
    expect(parseTown({ sort: 1 })).toBeNull()
    expect(parseAsset({ town: 'vienna' })).toBeNull()
    expect(parseBoardRow({ net_worth: '100' })).toBeNull()
  })

  it('never lets a broken asset row offer a level that cannot exist', () => {
    const asset = parseAsset({ asset_id: 'x', town: 'bucharest', max_level: 0, cost_step: 0 })
    expect(asset?.maxLevel).toBe(1)
    expect(asset?.costStep).toBe(1)
  })

  it('reads what a recorded session paid, and why it did not', () => {
    expect(parseRecorded([{ paid: '8.00', reason: '' }])).toEqual({ paid: 8, reason: '' })
    expect(parseRecorded([{ paid: '0', reason: 'too_fast' }])).toEqual({
      paid: 0,
      reason: 'too_fast',
    })
    expect(parseRecorded(null)).toEqual({ paid: 0, reason: 'unknown' })
  })
})

describe('the shop', () => {
  it('finds the level a row already holds', () => {
    const levels = levelsByAsset([
      { assetId: 'home-game-rake', level: 2, spent: 312 },
      { assetId: 'snack-table', level: 1, spent: 400 },
    ])
    expect(levels.get('home-game-rake')).toBe(2)
    expect(levels.get('dealer-school')).toBeUndefined()
  })
})
