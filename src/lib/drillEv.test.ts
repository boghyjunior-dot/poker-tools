/**
 * The faucet's calibration, written down.
 *
 * Everything the minigame pays out comes through `sessionFrom`, so these
 * tests are less about catching a broken function than about pinning the
 * numbers a player will feel: what a clean round is worth, what a few near
 * misses cost, and that a bad round pays nothing rather than going negative.
 * If a balance change is ever wanted, it should have to come through here.
 *
 * The first test is the one that matters most. It checks the equity drill's
 * cost against the EV worked out the long way, from the pot and the call,
 * because the shortcut this module uses — the equity gap, with the chips
 * cancelled — is an algebraic identity rather than an approximation, and a
 * reader has every right to doubt that.
 */

import { describe, expect, it } from 'vitest'
import {
  DECISION_WEIGHT,
  PERFECT_EDGE,
  POT_BB,
  lossFromEquityCall,
  lossFromFoldFrequency,
  lossFromShove,
  sessionFrom,
  tooFast,
} from './drillEv'

describe('pricing an equity-drill answer', () => {
  it('charges the EV of the call, as a share of the pot', () => {
    // The long way round: a spot where calling 2000 into 3000 needs 40%, and
    // hero has 45%, so calling is worth 0.45 * 5000 - 2000 = 250 chips.
    const pot = 3000
    const call = 2000
    const needed = (call / (pot + call)) * 100
    const equity = needed + 5
    const evChips = (equity / 100) * (pot + call) - call
    const expected = (evChips / (pot + call)) * POT_BB

    const loss = lossFromEquityCall({ equity, needed, enough: true, tooClose: false, said: false })

    expect(evChips).toBeCloseTo(250, 6)
    expect(loss).toBeCloseTo(expected, 10)
    expect(loss).toBeCloseTo(0.5, 10)
  })

  it('costs nothing when the answer was right', () => {
    const right = { equity: 45, needed: 40, enough: true, tooClose: false }
    expect(lossFromEquityCall({ ...right, said: true })).toBe(0)
    expect(lossFromEquityCall({ ...right, said: false })).toBeGreaterThan(0)
  })

  it('costs nothing either way when the simulation cannot tell', () => {
    const coinFlip = { equity: 40.2, needed: 40, enough: true, tooClose: true }
    expect(lossFromEquityCall({ ...coinFlip, said: true })).toBe(0)
    expect(lossFromEquityCall({ ...coinFlip, said: false })).toBe(0)
  })
})

describe('pricing a shove-or-fold answer', () => {
  it('charges the EV the tool already reported, in big blinds', () => {
    expect(lossFromShove({ evBb: 2.4, evMarginBb: 0.1, shoved: false })).toBeCloseTo(2.4, 10)
    expect(lossFromShove({ evBb: -1.5, evMarginBb: 0.1, shoved: true })).toBeCloseTo(1.5, 10)
  })

  it('charges nothing for the better side', () => {
    expect(lossFromShove({ evBb: 2.4, evMarginBb: 0.1, shoved: true })).toBe(0)
    expect(lossFromShove({ evBb: -1.5, evMarginBb: 0.1, shoved: false })).toBe(0)
  })

  it('charges nothing inside the table own margin', () => {
    expect(lossFromShove({ evBb: 0.05, evMarginBb: 0.2, shoved: false })).toBe(0)
    expect(lossFromShove({ evBb: -0.05, evMarginBb: 0.2, shoved: true })).toBe(0)
  })
})

describe('pricing a fold frequency', () => {
  it('charges the miss as a share of the pot, whichever way it went', () => {
    expect(lossFromFoldFrequency(5)).toBeCloseTo(0.5, 10)
    expect(lossFromFoldFrequency(-5)).toBeCloseTo(0.5, 10)
  })

  it('charges nothing for hitting the target', () => {
    expect(lossFromFoldFrequency(0)).toBe(0)
  })
})

describe('what a sitting is worth', () => {
  it('pays a flawless ten-spot round the full rate', () => {
    const session = sessionFrom(Array.from({ length: 10 }, () => 0))
    expect(session.decisions).toBe(10)
    expect(session.hands).toBe(10 * DECISION_WEIGHT)
    expect(session.evLossPer100).toBe(0)
    expect(session.edge).toBe(PERFECT_EDGE)
  })

  it('takes a quarter off a round with three near misses', () => {
    // Three spots five points the wrong side of the price: half a big blind
    // each, over forty hands.
    const losses = [0.5, 0.5, 0.5, 0, 0, 0, 0, 0, 0, 0]
    const session = sessionFrom(losses)
    expect(session.evLossPer100).toBeCloseTo(3.75, 10)
    expect(session.edge).toBeCloseTo(6.25, 10)
  })

  it('pays nothing for a round that was all mistakes, and never less', () => {
    const session = sessionFrom(Array.from({ length: 10 }, () => 0.5))
    expect(session.evLossPer100).toBeCloseTo(12.5, 10)
    expect(session.edge).toBe(0)
  })

  it('treats a round nobody played as worth nothing rather than perfect', () => {
    expect(sessionFrom([])).toEqual({ decisions: 0, hands: 0, evLossPer100: 0, edge: 0 })
  })

  it('ignores a loss that is not a number rather than poisoning the round', () => {
    const session = sessionFrom([Number.NaN, 0.5, 0, 0, 0, 0, 0, 0, 0, 0])
    expect(session.edge).toBeCloseTo(8.75, 10)
  })
})

describe('whether a round was played at all', () => {
  it('believes a round that took a second and a half a decision', () => {
    expect(tooFast(10, 15_000)).toBe(false)
    expect(tooFast(10, 14_999)).toBe(true)
  })

  it('believes nothing about an empty round', () => {
    expect(tooFast(0, 60_000)).toBe(true)
  })
})
