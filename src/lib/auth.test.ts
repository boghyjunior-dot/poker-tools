import { describe, expect, it } from 'vitest'
import type { User } from '@supabase/supabase-js'
import { callbackUrl, displayName, initialsFor, toAuthUser } from './auth'
import { readConfig } from './supabase'

const GOOD = {
  VITE_SUPABASE_URL: 'https://abcdefgh.supabase.co',
  VITE_SUPABASE_ANON_KEY: 'anon-key',
}

/** Enough of a Supabase user for the mapping; the rest is never read. */
function userWith(metadata: Record<string, unknown>, email = 'vali@example.com'): User {
  return { id: 'user-1', email, user_metadata: metadata } as unknown as User
}

describe('readConfig', () => {
  it('accepts a complete pair', () => {
    expect(readConfig(GOOD)).toEqual({
      url: 'https://abcdefgh.supabase.co',
      anonKey: 'anon-key',
    })
  })

  it('trims surrounding whitespace, which a copied variable often carries', () => {
    expect(readConfig({ VITE_SUPABASE_URL: '  https://x.supabase.co \n', VITE_SUPABASE_ANON_KEY: ' k ' }))
      .toEqual({ url: 'https://x.supabase.co', anonKey: 'k' })
  })

  it('treats half a configuration as none', () => {
    expect(readConfig({ VITE_SUPABASE_URL: GOOD.VITE_SUPABASE_URL })).toBeNull()
    expect(readConfig({ VITE_SUPABASE_ANON_KEY: 'anon-key' })).toBeNull()
    expect(readConfig({})).toBeNull()
  })

  it('treats blank and whitespace-only variables as absent', () => {
    expect(readConfig({ ...GOOD, VITE_SUPABASE_URL: '' })).toBeNull()
    expect(readConfig({ ...GOOD, VITE_SUPABASE_ANON_KEY: '   ' })).toBeNull()
  })

  it('refuses anything that is not an http(s) address', () => {
    expect(readConfig({ ...GOOD, VITE_SUPABASE_URL: 'not a url' })).toBeNull()
    expect(readConfig({ ...GOOD, VITE_SUPABASE_URL: 'javascript:alert(1)' })).toBeNull()
    expect(readConfig({ ...GOOD, VITE_SUPABASE_URL: 'ftp://x.supabase.co' })).toBeNull()
  })

  it('allows http, so a local Supabase stack can be pointed at', () => {
    expect(readConfig({ ...GOOD, VITE_SUPABASE_URL: 'http://localhost:54321' })).not.toBeNull()
  })

  it('ignores values that are not strings', () => {
    expect(readConfig({ ...GOOD, VITE_SUPABASE_ANON_KEY: 42 })).toBeNull()
  })
})

describe('callbackUrl', () => {
  it('always lands on the account page, whichever page you started from', () => {
    expect(callbackUrl('https://snapper.poker/bankroll.html')).toBe(
      'https://snapper.poker/account.html',
    )
    expect(callbackUrl('https://snapper.poker/')).toBe('https://snapper.poker/account.html')
    expect(callbackUrl('https://snapper.poker/account.html')).toBe(
      'https://snapper.poker/account.html',
    )
  })

  it('drops the query and hash of the page it was called from', () => {
    expect(callbackUrl('https://snapper.poker/leakfinder.html?a=1#spot')).toBe(
      'https://snapper.poker/account.html',
    )
  })

  it('keeps the port, so the dev server returns to the dev server', () => {
    expect(callbackUrl('http://localhost:5174/home.html')).toBe(
      'http://localhost:5174/account.html',
    )
  })

  it('stays on the host it was given rather than assuming the live site', () => {
    expect(callbackUrl('https://www.snapper.poker/home.html')).toBe(
      'https://www.snapper.poker/account.html',
    )
  })
})

describe('displayName', () => {
  it('prefers the full name the provider supplies', () => {
    expect(displayName({ full_name: 'Valentin Boghiu', name: 'Vali' }, 'v@example.com')).toBe(
      'Valentin Boghiu',
    )
  })

  it('falls back through the other name fields', () => {
    expect(displayName({ name: 'Vali' }, 'v@example.com')).toBe('Vali')
    expect(displayName({ preferred_username: 'snapper' }, 'v@example.com')).toBe('snapper')
  })

  it('falls back to the local part of the email when no name is given', () => {
    expect(displayName({}, 'valentin@example.com')).toBe('valentin')
  })

  it('never returns an empty string', () => {
    expect(displayName({}, '')).toBe('Player')
    expect(displayName({ full_name: '   ' }, '')).toBe('Player')
    expect(displayName({}, '@example.com')).toBe('Player')
  })

  it('ignores name fields that are not strings', () => {
    expect(displayName({ full_name: 123 }, 'vali@example.com')).toBe('vali')
  })
})

describe('initialsFor', () => {
  it('takes the first and last word', () => {
    expect(initialsFor('Valentin Boghiu')).toBe('VB')
    expect(initialsFor('Ana Maria Popescu')).toBe('AP')
  })

  it('takes one letter from a single word', () => {
    expect(initialsFor('Valentin')).toBe('V')
  })

  it('splits on the punctuation an email local part uses', () => {
    expect(initialsFor('boghy.junior')).toBe('BJ')
    expect(initialsFor('mary-jane')).toBe('MJ')
  })

  it('has something to show for an empty name', () => {
    expect(initialsFor('')).toBe('?')
    expect(initialsFor('   ')).toBe('?')
  })
})

describe('toAuthUser', () => {
  it('maps a Google profile across', () => {
    const user = toAuthUser(
      userWith({
        full_name: 'Valentin Boghiu',
        avatar_url: 'https://lh3.googleusercontent.com/a/abc',
      }),
    )
    expect(user).toEqual({
      id: 'user-1',
      email: 'vali@example.com',
      name: 'Valentin Boghiu',
      avatarUrl: 'https://lh3.googleusercontent.com/a/abc',
      initials: 'VB',
    })
  })

  it('accepts `picture` as well, which some providers send instead', () => {
    expect(toAuthUser(userWith({ picture: 'https://example.com/p.png' })).avatarUrl).toBe(
      'https://example.com/p.png',
    )
  })

  it('refuses any avatar that is not https, so metadata cannot become a script URL', () => {
    expect(toAuthUser(userWith({ avatar_url: 'javascript:alert(1)' })).avatarUrl).toBeNull()
    expect(toAuthUser(userWith({ avatar_url: 'http://example.com/p.png' })).avatarUrl).toBeNull()
    expect(toAuthUser(userWith({ avatar_url: 'data:image/png;base64,AAA' })).avatarUrl).toBeNull()
  })

  it('copes with an account that has no metadata and no email', () => {
    const bare = { id: 'user-2' } as unknown as User
    expect(toAuthUser(bare)).toEqual({
      id: 'user-2',
      email: '',
      name: 'Player',
      avatarUrl: null,
      initials: 'P',
    })
  })
})
