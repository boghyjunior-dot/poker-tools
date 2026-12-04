import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { Board } from './Board'
import type { ChallengeResult } from '../../lib/leaderboard'

/**
 * The board, drawn from results handed to it.
 *
 * It was lifted out of a page that read a file, so the thing worth pinning
 * is that it really does draw what it is given and nothing it is not: the
 * roster it was passed, the periods those results fall in, and no trace of
 * the pot the old page used to show.
 */

const result = (over: Partial<ChallengeResult>): ChallengeResult => ({
  id: 'r1',
  player: 'Ana',
  date: '2026-12-03',
  event: 'Bounty Hunters',
  site: 'GGPoker',
  entrants: 1000,
  place: 10,
  buyIn: 11,
  bounties: 22,
  cashed: 150,
  added: '2026-12-04',
  ...over,
})

const results = [
  result({}),
  result({ id: 'r2', player: 'Bogdan', place: 400, cashed: 0, bounties: 0 }),
  result({ id: 'r3', player: 'Ana', date: '2026-11-20', event: 'Sunday Special', place: 3 }),
]
const roster = ['Ana', 'Bogdan', 'Cristi']
const cards = roster.map((name) => ({ name, description: '' }))

const draw = (props: Partial<Parameters<typeof Board>[0]> = {}) =>
  renderToString(
    <Board results={results} roster={roster} cards={cards} today="2026-12-05" {...props} />,
  )

describe('the board', () => {
  it('puts everybody on the roster on the table, played or not', () => {
    const html = draw()
    for (const name of roster) expect(html).toContain(name)
  })

  it('opens on the newest month with a result in it, and offers the others', () => {
    const html = draw()
    expect(html).toContain('December 2026')
    expect(html).toContain('November 2026')
    // The December result is in the history; the November one is not on
    // screen until that month is picked.
    expect(html).toContain('Bounty Hunters')
    expect(html).not.toContain('Sunday Special')
  })

  it('offers the month in progress to a leaderboard nobody has played in', () => {
    const html = draw({ results: [] })
    expect(html).toContain('December 2026')
    expect(html).toContain('Nothing entered for this period yet.')
  })

  it('shows no pot, fee or payout: nothing on the site is paid into', () => {
    const html = draw()
    expect(html).not.toMatch(/Payout|in the pot|to enter/)
  })

  it('draws the per-entry controls only when it is handed some', () => {
    expect(draw()).not.toContain('open-proof')
    const html = draw({ entryActions: (entry) => <span data-id={entry.id}>open-proof</span> })
    expect(html).toContain('open-proof')
    expect(html).toContain('data-id="r1"')
  })
})
