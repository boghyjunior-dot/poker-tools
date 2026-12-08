import { describe, expect, it } from 'vitest'
import { localCopyIsMine, readOwner } from './grindOwner'

describe('whose the copy in this browser is', () => {
  it('offers an unclaimed copy to the first account that signs in', () => {
    // The case this exists for: somebody who has been logging results here
    // since before Grind asked for an account.
    expect(localCopyIsMine(null, 'user-1')).toBe(true)
    expect(localCopyIsMine('', 'user-1')).toBe(true)
  })

  it('gives it back to the account that already has it', () => {
    expect(localCopyIsMine('user-1', 'user-1')).toBe(true)
  })

  it('refuses it to a second account in the same browser', () => {
    // Not a sync bug if this goes wrong — a disclosure. One person's results
    // handed to the next person who signs in on the same laptop.
    expect(localCopyIsMine('user-1', 'user-2')).toBe(false)
  })

  it('treats a page with no accounts at all as this browser’s own', () => {
    // Nobody to withhold it from, and the copy is the whole story there.
    expect(localCopyIsMine(null, null)).toBe(true)
    expect(localCopyIsMine('user-1', null)).toBe(true)
  })
})

describe('reading the note', () => {
  it('says nobody when there is no storage to read it from', () => {
    // The test environment has no localStorage, which is the same answer a
    // private window gives: nothing has been claimed because nothing is kept.
    expect(readOwner()).toBeNull()
  })
})
