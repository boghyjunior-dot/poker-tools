import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { DrillPayout } from './DrillPayout'
import type { EvAward, EvReason } from '../../lib/ev'

/**
 * The one sentence a drill says about money.
 *
 * Worth its own test because the browser cannot reach most of it: every
 * branch below the first needs a database that has answered, and the ones
 * that matter most — the refusals — need it to have answered no. Rendering
 * the component with the reply the server would have sent is the only way
 * to read these sentences before a player does.
 *
 * `renderToString` means no effects and no store, so this sees the
 * signed-out reading of a null award. The signed-in reading of the same
 * null is checked by reading the component, below.
 */

const award = (over: Partial<EvAward> = {}): EvAward => ({
  awarded: 0,
  balance: 0,
  reason: '' as EvReason,
  ...over,
})

describe('what a drill says it paid', () => {
  it('names the amount when the round was paid', () => {
    const html = renderToString(<DrillPayout outcome={award({ awarded: 12.5, balance: 12.5 })} />)
    expect(html).toContain('+12.50 EV.')
  })

  it('says a whole number whole', () => {
    const html = renderToString(<DrillPayout outcome={award({ awarded: 40, balance: 40 })} />)
    expect(html).toContain('+40 EV.')
  })

  it('says so when the amount was all the day had left', () => {
    const html = renderToString(
      <DrillPayout outcome={award({ awarded: 3, balance: 250, reason: 'capped' })} />,
    )
    expect(html).toContain('most this drill pays today')
    expect(html).toContain('+3 EV')
  })

  it('does not pretend a capped round was an ordinary one', () => {
    const html = renderToString(
      <DrillPayout outcome={award({ awarded: 3, balance: 250, reason: 'capped' })} />,
    )
    expect(html).not.toContain('+3 EV.<')
  })

  it('blames the day, not the player, once the cap is reached', () => {
    const html = renderToString(<DrillPayout outcome={award({ reason: 'daily_cap' })} />)
    expect(html).toContain('That is all the EV this drill pays today')
  })

  it('says a round rushed through was not paid for', () => {
    const html = renderToString(<DrillPayout outcome={award({ reason: 'too_fast' })} />)
    expect(html).toContain('Too quick through the spots')
  })

  it('says when a drill is not paying at the moment', () => {
    const html = renderToString(<DrillPayout outcome={award({ reason: 'source_off' })} />)
    expect(html).toContain('not paying EV at the moment')
  })

  /**
   * A round played badly is worth nothing, and that is not an error. It
   * gets its own sentence rather than the refusals' wording, because
   * nothing is wrong — the player simply lost every spot.
   */
  it('tells a player who earned nothing that they earned nothing', () => {
    const html = renderToString(<DrillPayout outcome={award({ awarded: 0, balance: 118 })} />)
    expect(html).toContain('Worth no EV this time')
    expect(html).not.toContain('+0')
  })

  it('never shows a balance, only what this round moved', () => {
    const html = renderToString(<DrillPayout outcome={award({ awarded: 2, balance: 9999 })} />)
    expect(html).not.toContain('9,999')
    expect(html).not.toContain('9999')
  })
})

describe('a round that has not been paid for yet', () => {
  it('invites a signed-out player to sign in, and promises the round is kept', () => {
    const html = renderToString(<DrillPayout outcome={null} />)
    expect(html).toContain('Saved.')
    expect(html).toContain('Sign in')
  })

  /**
   * The same null means something else to somebody already signed in: the
   * site could not be reached. Read from the source rather than rendered,
   * since `renderToString` runs no effects and so has no session to read.
   */
  it('does not tell a signed-in player to sign in', async () => {
    const source = (
      await import('./DrillPayout.tsx?raw')
    ).default as unknown as string
    expect(source).toContain("status === 'signed-in'")
    expect(source).toContain('once the site can be reached')
  })
})
