import { describe, expect, it } from 'vitest'
import { canSave, planLoad, shouldPersist } from './persisted'

const account = [{ id: 'a1' }, { id: 'a2' }]
const browser = [{ id: 'b1' }]
const offline = [{ id: 'o1' }, { id: 'o2' }, { id: 'o3' }]
const seed = () => [{ id: 'seed1' }, { id: 'seed2' }]

describe('deciding what a list starts as', () => {
  it('takes the account whenever it holds anything', () => {
    const plan = planLoad({ fromAccount: account, fromBrowser: browser, seed })
    expect(plan.records).toEqual(account)
    expect(plan.source).toBe('account')
    expect(plan.writeBack).toBe(false)
  })

  it('never lets a stale copy in this browser overwrite newer work', () => {
    // An older build left rows behind. The account has moved on since, very
    // possibly on another device.
    const plan = planLoad({ fromAccount: account, fromBrowser: browser, seed })
    expect(plan.records.map((r) => r.id)).not.toContain('b1')
  })

  it('moves this browser’s copy up once, when the account is empty', () => {
    const plan = planLoad({ fromAccount: [], fromBrowser: browser, seed })
    expect(plan.records).toEqual(browser)
    expect(plan.source).toBe('migrated')
    expect(plan.writeBack).toBe(true)
  })

  it('migrates in preference to seeding, so a first sign-in keeps what you had', () => {
    // The seed is the built-in cards. Handing those to someone who already
    // has a schedule would bury it under three hundred rows.
    const plan = planLoad({ fromAccount: [], fromBrowser: browser, seed, seeded: false })
    expect(plan.source).toBe('migrated')
  })

  it('seeds only when there is nothing anywhere and nothing has been seeded', () => {
    const plan = planLoad({ fromAccount: [], fromBrowser: [], seed, seeded: false })
    expect(plan.records).toEqual(seed())
    expect(plan.source).toBe('seeded')
    expect(plan.writeBack).toBe(true)
  })

  it('stays empty once the seed has been offered, so clearing means it', () => {
    const plan = planLoad({ fromAccount: [], fromBrowser: [], seed, seeded: true })
    expect(plan.records).toEqual([])
    expect(plan.source).toBe('empty')
    expect(plan.writeBack).toBe(false)
  })

  it('stays empty when there is no seed to fall back on', () => {
    const plan = planLoad({ fromAccount: [], fromBrowser: [] })
    expect(plan.source).toBe('empty')
    expect(plan.writeBack).toBe(false)
  })

  it('copies rather than handing back the arrays it was given', () => {
    const source = [{ id: 'a' }]
    const plan = planLoad({ fromAccount: source, fromBrowser: [] })
    expect(plan.records).not.toBe(source)
    plan.records.push({ id: 'b' })
    expect(source).toHaveLength(1)
  })
})

describe('an account that could not be read', () => {
  it('is not the same thing as an account holding nothing', () => {
    const unread = planLoad({ fromAccount: null, fromBrowser: [], offline })
    const empty = planLoad({ fromAccount: [], fromBrowser: [], offline })
    expect(unread.source).toBe('offline')
    expect(empty.source).toBe('empty')
  })

  it('shows the copy this browser kept, so the numbers are still there', () => {
    const plan = planLoad({ fromAccount: null, fromBrowser: [], offline })
    expect(plan.records).toEqual(offline)
  })

  it('writes nothing back, which is the whole point of telling them apart', () => {
    // Writing here would replace four hundred tournaments nobody could read
    // with whatever this browser happened to have kept.
    const plan = planLoad({ fromAccount: null, fromBrowser: browser, offline, seed })
    expect(plan.writeBack).toBe(false)
  })

  it('never seeds over a list it could not read', () => {
    const plan = planLoad({ fromAccount: null, fromBrowser: [], seed, seeded: false })
    expect(plan.records).toEqual([])
    expect(plan.source).toBe('offline')
  })
})

describe('the guards on saving', () => {
  it('refuses every write until the load has returned', () => {
    // The whole point. A save before then is the page's empty starting
    // state, and writing that is how a year of results disappears.
    expect(shouldPersist(false)).toBe(false)
    expect(shouldPersist(true)).toBe(true)
  })

  it('refuses every write on a page that is showing a copy', () => {
    expect(canSave('offline')).toBe(false)
    expect(canSave('account')).toBe(true)
    expect(canSave('migrated')).toBe(true)
    expect(canSave('seeded')).toBe(true)
    expect(canSave('empty')).toBe(true)
  })
})
