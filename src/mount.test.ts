import { describe, expect, it } from 'vitest'
import mountSource from './mount.tsx?raw'

/**
 * The account badge lives in `mount.tsx` so that it cannot be missing from a
 * page. That only holds while every entry point actually goes through
 * `mount()` — a new page calling `createRoot` itself would render perfectly
 * well and quietly have no badge, which is the sort of difference nobody
 * notices until somebody asks why one page is odd.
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

  it('all mount through mount(), so all of them get the account badge', () => {
    const offenders = entries.filter(([, source]) => !/\bmount\(/.test(source)).map(([path]) => path)
    expect(offenders).toEqual([])
  })

  it('none creates its own root, which would bypass the shell', () => {
    const offenders = entries.filter(([, source]) => /createRoot/.test(source)).map(([path]) => path)
    expect(offenders).toEqual([])
  })
})

describe('the shell', () => {
  it('puts the account corner on every page', () => {
    expect(mountSource).toContain('AccountCorner')
  })

  it('keeps it inside the error boundary, not beside it', () => {
    // The boundary's fallback is a full-screen panel, so a boundary of its
    // own would mean a crash in the corner covering the page it corners.
    const corner = mountSource.indexOf('<AccountCorner />')
    const open = mountSource.indexOf('<ErrorBoundary>')
    const close = mountSource.indexOf('</ErrorBoundary>')
    expect(open).toBeGreaterThan(-1)
    expect(corner).toBeGreaterThan(open)
    expect(corner).toBeLessThan(close)
  })
})
