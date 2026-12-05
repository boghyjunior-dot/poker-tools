import { describe, expect, it } from 'vitest'
import mountSource from './mount.tsx?raw'
import navSource from './components/nav/SiteNav.tsx?raw'

/**
 * The top bar lives in `mount.tsx` so that it cannot be missing from a page.
 * That only holds while every entry point actually goes through `mount()` — a
 * new page calling `createRoot` itself would render perfectly well and quietly
 * have no navigation and no account badge, which is the sort of difference
 * nobody notices until somebody asks why one page is odd.
 *
 * So this reads the entry points rather than trusting them. Through Vite's
 * glob rather than node:fs, because these files are typechecked by the
 * browser project, which has no node types.
 */

const entries = Object.entries(
  import.meta.glob('./*-main.tsx', { query: '?raw', import: 'default', eager: true }),
) as [string, string][]

describe('page entry points', () => {
  it('finds them, so a rename cannot make this suite vacuous', () => {
    expect(entries.length).toBeGreaterThan(15)
  })

  it('all mount through mount(), so all of them get the bar', () => {
    const offenders = entries.filter(([, source]) => !/\bmount\(/.test(source)).map(([path]) => path)
    expect(offenders).toEqual([])
  })

  it('none creates its own root, which would bypass the shell', () => {
    const offenders = entries.filter(([, source]) => /createRoot/.test(source)).map(([path]) => path)
    expect(offenders).toEqual([])
  })
})

describe('the shell', () => {
  it('puts the bar on every page', () => {
    expect(mountSource).toContain('<SiteNav />')
  })

  it('keeps it inside the error boundary, not beside it', () => {
    // The boundary's fallback is a full-screen panel, so a boundary of its
    // own would mean a crash in the bar covering the page it sits above.
    const nav = mountSource.indexOf('<SiteNav />')
    const open = mountSource.indexOf('<ErrorBoundary>')
    const close = mountSource.indexOf('</ErrorBoundary>')
    expect(open).toBeGreaterThan(-1)
    expect(nav).toBeGreaterThan(open)
    expect(nav).toBeLessThan(close)
  })

  it('puts the bar above the page rather than after it', () => {
    expect(mountSource.indexOf('<SiteNav />')).toBeLessThan(mountSource.indexOf('{page}'))
  })
})

describe('the bar', () => {
  it('carries the account control and the balance, which no page places itself', () => {
    expect(navSource).toContain('<AccountBadge />')
    expect(navSource).toContain('<EvBadge />')
  })

  it('sticks to the top, so it is still there after scrolling', () => {
    expect(navSource).toMatch(/sticky top-0/)
  })
})
