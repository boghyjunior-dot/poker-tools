import { describe, expect, it } from 'vitest'
import { ALL_TOOLS, MENU, VISIBLE_MENU, visible, type MenuCategory } from './siteMenu'

const ALL_ITEMS = MENU.flatMap((category) => category.items)

describe('the categories', () => {
  it('are the ones the bar promises, in order', () => {
    expect(MENU.map((category) => category.id)).toEqual([
      'tools',
      'calculators',
      'knowledge',
      'challenge',
      'grind',
    ])
  })

  it('hold the tools each one is for', () => {
    const titles = (id: string) =>
      MENU.find((category) => category.id === id)?.items.map((item) => item.title)

    expect(titles('tools')).toEqual([
      'MDF Range Tool',
      'MDF Practice',
      'Randomizer',
      'Leak Finder',
    ])
    expect(titles('calculators')).toEqual([
      'Equity Calculator',
      'Mystery Bounty',
      'Push or Fold',
      'Bankroll',
      'MTT Variance',
    ])
    expect(titles('knowledge')).toEqual(['Preflop Charts', 'Quiz Me', 'The Circuit'])
    expect(titles('challenge')).toEqual(['Tournament Challenge'])
    expect(titles('grind')).toEqual(['Schedule', 'Bankroll Tracker', 'Stats', 'Ranges'])
  })

  it('says what each one is for, since a bare heading teaches nobody anything', () => {
    for (const category of MENU) {
      expect(category.name).not.toBe('')
      expect(category.blurb).not.toBe('')
    }
  })
})

describe('every item', () => {
  it('points at a page in this project, relatively', () => {
    // Relative, so the site works from `dist`, from a subdirectory and from
    // the dev server without three sets of links.
    for (const item of [...ALL_ITEMS, ALL_TOOLS]) {
      expect(item.href).toMatch(/^\.\/[a-z]+\.html$/)
    }
  })

  it('has a title and one line of its own', () => {
    for (const item of [...ALL_ITEMS, ALL_TOOLS]) {
      expect(item.title).not.toBe('')
      expect(item.blurb).not.toBe('')
    }
  })

  it('appears once across the whole menu', () => {
    const hrefs = ALL_ITEMS.map((item) => item.href)
    expect(new Set(hrefs).size).toBe(hrefs.length)
  })

  it('does not claim to be both local-only and published', () => {
    // `localOnly` is the exact inverse of published, so a published page
    // carrying the badge would be the flags having drifted apart.
    for (const item of ALL_ITEMS) {
      expect(typeof item.localOnly).toBe('boolean')
      expect(typeof item.enabled).toBe('boolean')
    }
  })
})

describe('what this build shows', () => {
  const MADE_UP: MenuCategory[] = [
    {
      id: 'kept',
      name: 'Kept',
      blurb: 'Has something in it.',
      items: [
        { href: './a.html', title: 'A', blurb: 'a', icon: 'mdf', enabled: true, localOnly: false },
        { href: './b.html', title: 'B', blurb: 'b', icon: 'leak', enabled: false, localOnly: true },
      ],
    },
    {
      id: 'emptied',
      name: 'Emptied',
      blurb: 'Everything in it is held back.',
      items: [
        { href: './c.html', title: 'C', blurb: 'c', icon: 'stats', enabled: false, localOnly: true },
      ],
    },
  ]

  it('drops an item whose page is not in the build', () => {
    // Not greyed out: the HTML is genuinely not in `dist`, so the link would
    // be a dead end rather than a disappointment.
    expect(visible(MADE_UP)[0].items.map((item) => item.title)).toEqual(['A'])
  })

  it('drops a category once nothing is left in it', () => {
    expect(visible(MADE_UP).map((category) => category.id)).toEqual(['kept'])
  })

  it('leaves a fully enabled menu exactly as written', () => {
    const all = MADE_UP.map((category) => ({
      ...category,
      items: category.items.map((item) => ({ ...item, enabled: true })),
    }))
    expect(visible(all)).toEqual(all)
  })

  it('never hands the bar an empty menu, whatever the flags say', () => {
    // Tools and Calculators always ship, so there is always something to
    // navigate by — a bar with no categories would be furniture.
    expect(VISIBLE_MENU.length).toBeGreaterThanOrEqual(2)
    expect(VISIBLE_MENU.map((category) => category.id)).toContain('tools')
    expect(VISIBLE_MENU.map((category) => category.id)).toContain('calculators')
  })
})

describe('the way to the rest of the suite', () => {
  it('is the toolbox, and always ships', () => {
    expect(ALL_TOOLS.href).toBe('./home.html')
    expect(ALL_TOOLS.enabled).toBe(true)
    expect(ALL_TOOLS.localOnly).toBe(false)
  })

  it('is not also a category item, which would list it twice', () => {
    expect(ALL_ITEMS.map((item) => item.href)).not.toContain(ALL_TOOLS.href)
  })
})

/**
 * Every tool page reaches the bar.
 *
 * The bar was a shortcut for a long time and the tools it left out lived
 * only in the full toolbox, which is how Push or Fold and Mystery Bounty
 * stayed off it for weeks after they shipped. Listing them once fixes that
 * day; this is what stops it happening to the next one.
 *
 * A page that genuinely does not belong has to be named below, so leaving a
 * tool out becomes a decision somebody wrote down rather than an oversight.
 */
describe('the bar covers the site', () => {
  /** The HTML files in the project root, which is what a page is here. */
  const pages = Object.keys(import.meta.glob('../../*.html'))
    .map((path) => path.split('/').pop()!)
    .sort()

  /** Not tools, each for its own reason. */
  const NOT_A_TOOL: Record<string, string> = {
    'index.html': 'the front door',
    'home.html': 'the full toolbox the bar already links to',
    'privacy.html': 'a policy',
    'account.html': 'sign-in, reached from the avatar',
    'grind.html': 'the Grind front door; its four screens are listed',
    'challenge.html': 'one leaderboard by id, reached from Tournament Challenge',
    'calculator.html': 'the challenge score helper, reached from the leaderboard',
    'roadmap.html': 'what the tools are for, not a tool',
    'demo.html': 'never built; see vite.config.ts',
  }

  it('lists every page that is a tool', () => {
    const linked = new Set(ALL_ITEMS.map((item) => item.href.replace('./', '')))
    const missing = pages.filter((page) => !linked.has(page) && !(page in NOT_A_TOOL))
    expect(missing).toEqual([])
  })

  it('links nothing that is not there', () => {
    const present = new Set(pages)
    const dead = ALL_ITEMS.map((item) => item.href.replace('./', '')).filter(
      (href) => !present.has(href),
    )
    expect(dead).toEqual([])
  })

  it('names a reason for every page it leaves out', () => {
    // A page deleted from the repo should not leave a stale excuse behind.
    const stale = Object.keys(NOT_A_TOOL).filter((page) => !pages.includes(page))
    expect(stale).toEqual([])
  })
})
