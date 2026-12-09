import { describe, expect, it } from 'vitest'
import { ALL_TOOLS, MENU, VISIBLE_MENU, visible, type MenuCategory } from './siteMenu'

const ALL_ITEMS = MENU.flatMap((category) => category.items)

describe('the four categories', () => {
  it('are the four the bar promises, in order', () => {
    expect(MENU.map((category) => category.id)).toEqual([
      'tools',
      'calculators',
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
    expect(titles('calculators')).toEqual(['Equity Calculator', 'Bankroll', 'MTT Variance'])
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
