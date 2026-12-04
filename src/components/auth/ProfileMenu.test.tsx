import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { ProfileMenu } from './ProfileMenu'
import { ProfileEditor } from './ProfileEditor'
import type { AuthUser } from '../../lib/auth'

/**
 * Rendered to a string, like `Board.test.tsx`, so effects do not run. That
 * limits what can be pinned here to the first paint — but the first paint is
 * where a bad import or a crash on mount shows up, and these two components
 * are the ones a signed-in player meets on every page.
 */

const user: AuthUser = {
  id: '11111111-2222-3333-4444-555555555555',
  email: 'ana@example.com',
  name: 'Ana Popescu',
  avatarUrl: null,
  initials: 'AP',
}

describe('the profile menu', () => {
  it('shows the player and nothing else until it is opened', () => {
    const html = renderToString(<ProfileMenu user={user} />)
    expect(html).toContain('Ana Popescu')
    expect(html).toContain('aria-expanded="false"')
    // The menu itself is not in the document while it is shut, so a reader
    // cannot tab into items that are not visible.
    expect(html).not.toContain('role="menu"')
    expect(html).not.toContain('Sign out')
  })

  it('falls back to initials when the account has no picture', () => {
    expect(renderToString(<ProfileMenu user={user} />)).toContain('AP')
  })

  it('uses the account picture when there is one, without leaking the referrer', () => {
    const html = renderToString(
      <ProfileMenu user={{ ...user, avatarUrl: 'https://example.com/a.jpg' }} />,
    )
    // React's server renderer keeps the attribute camelCased in the string.
    expect(html).toContain('referrerPolicy="no-referrer"')
  })
})

describe('the profile editor', () => {
  it('says it is checking before the profile has arrived', () => {
    const html = renderToString(<ProfileEditor userId={user.id} name={user.name} />)
    expect(html).toContain('Your profile')
    expect(html).toContain('Checking')
    // Nothing to edit yet, so no field is offered.
    expect(html).not.toContain('Save')
  })

  it('is addressable, so the menu can link straight at it', () => {
    expect(renderToString(<ProfileEditor userId={user.id} name={user.name} />)).toContain(
      'id="profile"',
    )
  })
})
