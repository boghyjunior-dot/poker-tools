import { describe, expect, it } from 'vitest'
import { localDay } from './localDay'

describe('the day an instant falls on', () => {
  it('reads a date off the calendar it is on', () => {
    expect(localDay(new Date(2026, 10, 27, 12, 0, 0))).toBe('2026-11-27')
  })

  it('pads the month and the day', () => {
    expect(localDay(new Date(2026, 0, 5, 12, 0, 0))).toBe('2026-01-05')
  })

  it('takes an ISO string as readily as a date', () => {
    const noon = new Date(2026, 10, 27, 12, 0, 0)
    expect(localDay(noon.toISOString())).toBe(localDay(noon))
  })

  it('does not slip to yesterday just after midnight', () => {
    // The whole point. East of Greenwich, one in the morning is still the
    // previous day in UTC, and slicing an ISO string gives that day — which
    // is most of the week for somebody who plays at night.
    const oneAm = new Date(2026, 10, 27, 1, 0, 0)
    expect(localDay(oneAm)).toBe('2026-11-27')
    if (oneAm.toISOString().slice(0, 10) !== '2026-11-27') {
      expect(localDay(oneAm)).not.toBe(oneAm.toISOString().slice(0, 10))
    }
  })

  it('does not run ahead to tomorrow late in the evening', () => {
    // The same mistake the other way round, west of Greenwich.
    const lateEvening = new Date(2026, 10, 27, 23, 30, 0)
    expect(localDay(lateEvening)).toBe('2026-11-27')
  })

  it('falls back to today rather than to the epoch', () => {
    expect(localDay('not a date')).toBe(localDay(new Date()))
    expect(localDay('not a date')).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
