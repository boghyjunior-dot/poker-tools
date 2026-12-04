import { describe, expect, it } from 'vitest'
import { failureWith, isMissingSchema } from './supabaseError'

describe('isMissingSchema', () => {
  it('knows the Postgres codes for a missing table and function', () => {
    expect(isMissingSchema({ code: '42P01' })).toBe(true)
    expect(isMissingSchema({ code: '42883' })).toBe(true)
  })

  it('knows the PostgREST schema-cache codes', () => {
    expect(isMissingSchema({ code: 'PGRST202' })).toBe(true)
    expect(isMissingSchema({ code: 'PGRST205' })).toBe(true)
  })

  it('reads the message when there is no code', () => {
    expect(
      isMissingSchema({ message: "Could not find the table 'public.profiles' in the schema cache" }),
    ).toBe(true)
    expect(isMissingSchema({ message: 'Bucket not found' })).toBe(true)
  })

  it('does not mistake an ordinary failure for a missing schema', () => {
    expect(isMissingSchema({ code: '23505', message: 'duplicate key value' })).toBe(false)
    expect(isMissingSchema({})).toBe(false)
  })
})

describe('failureWith', () => {
  it('raises the code the caller asked for when the schema is absent', () => {
    expect(failureWith({ code: 'PGRST205' }, 'no_profile_table').message).toBe('no_profile_table')
  })

  it('keeps an ordinary message', () => {
    expect(failureWith({ message: 'network down' }, 'no_profile_table').message).toBe('network down')
  })

  it('says something rather than nothing when the API said nothing', () => {
    expect(failureWith({}, 'no_profile_table').message).toBe('unknown')
  })
})
