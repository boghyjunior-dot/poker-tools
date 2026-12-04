import { describe, expect, it } from 'vitest'
import {
  avatarObjectPath,
  avatarPublicUrl,
  cardsFor,
  parseProfile,
  profilesByUser,
  quoteExcess,
  tidyQuote,
  QUOTE_MAX_LENGTH,
  type PlayerProfile,
} from './profiles'

const ANA = '11111111-2222-3333-4444-555555555555'
const VLAD = '66666666-7777-8888-9999-aaaaaaaaaaaa'
const BASE = 'https://abcdefghijklm.supabase.co'

function profile(over: Partial<PlayerProfile> = {}): PlayerProfile {
  return { userId: ANA, quote: '', avatarPath: '', ...over }
}

describe('tidyQuote', () => {
  it('makes one line out of whatever was pasted in', () => {
    expect(tidyQuote('  I snap   call\n\nya  ')).toBe('I snap call ya')
  })

  it('leaves an empty quote empty rather than inventing one', () => {
    expect(tidyQuote('   ')).toBe('')
  })
})

describe('quoteExcess', () => {
  it('is nothing for a line that fits', () => {
    expect(quoteExcess('Only plays Sundays.')).toBe(0)
  })

  it('is nothing at exactly the limit', () => {
    expect(quoteExcess('x'.repeat(QUOTE_MAX_LENGTH))).toBe(0)
  })

  it('counts after tidying, so trailing space costs nobody a character', () => {
    expect(quoteExcess('x'.repeat(QUOTE_MAX_LENGTH) + '    ')).toBe(0)
  })

  it('says how many over, so the interface can say it in any language', () => {
    expect(quoteExcess('x'.repeat(QUOTE_MAX_LENGTH + 7))).toBe(7)
  })
})

describe('parseProfile', () => {
  it('reads a row', () => {
    expect(parseProfile({ user_id: ANA, quote: 'I snap call ya', avatar_path: `${ANA}/a.webp` })).toEqual(
      { userId: ANA, quote: 'I snap call ya', avatarPath: `${ANA}/a.webp` },
    )
  })

  it('refuses anything without a real account behind it', () => {
    expect(parseProfile(null)).toBeNull()
    expect(parseProfile({ quote: 'hi' })).toBeNull()
    expect(parseProfile({ user_id: 'not-a-uuid', quote: 'hi' })).toBeNull()
  })

  it('fills in the fields a row left out', () => {
    expect(parseProfile({ user_id: ANA })).toEqual({ userId: ANA, quote: '', avatarPath: '' })
  })

  it('cuts an over-long quote rather than dropping the player', () => {
    const row = { user_id: ANA, quote: 'x'.repeat(QUOTE_MAX_LENGTH + 40) }
    expect(parseProfile(row)?.quote).toHaveLength(QUOTE_MAX_LENGTH)
  })

  it('ignores an avatar stored outside its own folder', () => {
    // The database should have refused this. If one is there anyway, it is
    // somebody else's picture being passed off as this player's.
    const row = { user_id: ANA, avatar_path: `${VLAD}/stolen.webp` }
    expect(parseProfile(row)?.avatarPath).toBe('')
  })
})

describe('avatarObjectPath', () => {
  it('puts the picture in the account own folder', () => {
    expect(avatarObjectPath(ANA, 'webp', 'abc')).toBe(`${ANA}/abc.webp`)
  })
})

describe('avatarPublicUrl', () => {
  it('builds a plain public URL', () => {
    expect(avatarPublicUrl(BASE, `${ANA}/abc.webp`)).toBe(
      `${BASE}/storage/v1/object/public/avatars/${ANA}/abc.webp`,
    )
  })

  it('survives a base URL with a trailing slash', () => {
    expect(avatarPublicUrl(`${BASE}/`, `${ANA}/abc.webp`)).toBe(
      `${BASE}/storage/v1/object/public/avatars/${ANA}/abc.webp`,
    )
  })

  it('is nothing at all when there is no picture or no project', () => {
    expect(avatarPublicUrl(BASE, '')).toBeUndefined()
    expect(avatarPublicUrl(null, `${ANA}/abc.webp`)).toBeUndefined()
  })

  it('escapes a path segment rather than pasting it into a URL', () => {
    expect(avatarPublicUrl(BASE, `${ANA}/a b?c.webp`)).toBe(
      `${BASE}/storage/v1/object/public/avatars/${ANA}/a%20b%3Fc.webp`,
    )
  })
})

describe('profilesByUser', () => {
  it('keys them by account', () => {
    const map = profilesByUser([profile(), profile({ userId: VLAD, quote: 'Nit.' })])
    expect(map.get(VLAD)?.quote).toBe('Nit.')
    expect(map.size).toBe(2)
  })
})

describe('cardsFor', () => {
  const members = [
    { userId: ANA, displayName: 'Ana' },
    { userId: VLAD, displayName: 'Vlad' },
  ]

  it('gives each member their own quote and picture', () => {
    const cards = cardsFor(
      members,
      [profile({ quote: 'I snap call ya', avatarPath: `${ANA}/a.webp` })],
      BASE,
    )
    expect(cards).toEqual([
      {
        name: 'Ana',
        description: 'I snap call ya',
        avatar: `${BASE}/storage/v1/object/public/avatars/${ANA}/a.webp`,
      },
      { name: 'Vlad', description: '' },
    ])
  })

  it('keeps a member who has written nothing in the list', () => {
    expect(cardsFor(members, [], BASE)).toEqual([
      { name: 'Ana', description: '' },
      { name: 'Vlad', description: '' },
    ])
  })

  it('matches by account, so renaming yourself does not lose your face', () => {
    const renamed = [{ userId: ANA, displayName: 'Ana M.' }]
    const cards = cardsFor(renamed, [profile({ avatarPath: `${ANA}/a.webp` })], BASE)
    expect(cards[0].name).toBe('Ana M.')
    expect(cards[0].avatar).toContain(`${ANA}/a.webp`)
  })

  it('omits the avatar key entirely when there is none, as PlayerCard expects', () => {
    const cards = cardsFor(members, [profile({ quote: 'Nit.' })], BASE)
    expect('avatar' in cards[0]).toBe(false)
  })
})
