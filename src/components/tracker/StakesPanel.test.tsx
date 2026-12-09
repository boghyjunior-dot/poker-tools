import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { StakesPanel } from './StakesPanel'
import { buildViews, type Entry } from '../../lib/tracker'
import { translate } from '../../lib/i18n'
import { ro } from '../../lib/locales/ro'
import panel from './StakesPanel.tsx?raw'
import page from './TrackerPage.tsx?raw'

/**
 * Every string the Tracker shows has Romanian behind it.
 *
 * Read off the components' own source, so a string added tomorrow fails here
 * rather than shipping in English — the same guard the GG importer carries,
 * for the same reason, extended to the page the panel sits on because the two
 * share a table and one of them was already half-translated.
 *
 * Checked against the dictionary object rather than the text of `ro.ts`,
 * which writes its keys unquoted, single-quoted and double-quoted in
 * different places — a grep over that file reports keys that are plainly
 * there as missing. And by membership rather than by whether the output
 * differs, because plenty of entries are deliberately identical: the
 * dictionary keeps poker vocabulary in English on purpose, so ROI, ITM,
 * buy-in and bankroll all translate to themselves and a difference test
 * would call every one of them a hole.
 */
const USE = new RegExp(String.raw`\bt\(\s*'((?:\\.|[^'\\])*)'`, 'g')

const keysIn = (source: string) => [
  ...new Set([...source.matchAll(USE)].map((match) => match[1])),
]

/** The names inside {braces}, which are what carry the numbers. */
function slotsIn(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()
}

describe.each([
  ['the stakes panel', panel],
  ['the tracker page', page],
])('%s speaks Romanian', (_name, source) => {
  const keys = keysIn(source)

  it('has strings to check at all, so a broken regex fails loudly', () => {
    expect(keys.length).toBeGreaterThan(5)
  })

  it('has a Romanian entry for every string it shows', () => {
    expect(keys.filter((key) => !(key in ro))).toEqual([])
  })

  it('keeps every placeholder through the translation', () => {
    for (const key of keys) {
      expect(slotsIn(translate('ro', key)), key).toEqual(slotsIn(key))
    }
  })
})

/**
 * What the panel actually draws.
 *
 * The sizing itself is tested in `lib/trackerStakes.test.ts`; this pins the
 * join — which branch renders, and whether the seat reaches the table at all.
 * Worth having because the log this was built against shows a small loss, so
 * the no-edge branch is the only one a browser could be pointed at, and the
 * table is the half that matters once somebody is winning.
 */
describe('what the panel draws', () => {
  const entry = (over: Partial<Entry> = {}): Entry => ({
    id: 'e1',
    date: '2026-01-01',
    name: 'Nightly',
    site: 'GGPoker',
    buyIn: 100,
    fee: 10,
    cashed: 0,
    bounties: 0,
    ...over,
  })

  const logWithRoi = (roiPct: number, n = 200) => {
    const rows = Array.from({ length: n }, (_, i) => entry({ id: 'e' + i }))
    rows[n - 1] = entry({ id: 'win', cashed: n * 110 * (1 + roiPct / 100) })
    return buildViews(rows)
  }

  const rolls = [{ id: 'GGPoker', amount: 50_000 }]

  it('draws a seat for the room, and the combined row, when there is an edge', () => {
    const html = renderToStaticMarkup(
      <StakesPanel views={logWithRoi(30)} rolls={rolls} />,
    )
    expect(html).toContain('Quarter Kelly')
    expect(html).toContain('GGPoker')
    expect(html).toContain('All rooms')
    expect(html).toContain('if it were one account')
    // A dollar figure reached the table rather than an empty cell.
    expect(html).toMatch(/\$[\d,]+/)
  })

  it('says so instead, and draws no table, when the log is losing', () => {
    const html = renderToStaticMarkup(
      <StakesPanel views={buildViews([entry()])} rolls={rolls} />,
    )
    expect(html).toContain('not showing a profit')
    expect(html).not.toContain('Quarter Kelly')
  })

  it('draws nothing at all on an empty log', () => {
    expect(renderToStaticMarkup(<StakesPanel views={[]} rolls={rolls} />)).toBe('')
  })
})
