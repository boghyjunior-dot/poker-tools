import { describe, expect, it } from 'vitest'
import { translate } from '../../lib/i18n'
import source from './GgImport.tsx?raw'

/**
 * Every string this panel shows has Romanian behind it.
 *
 * Read off the component's own source rather than listed here, so a string
 * added to the panel tomorrow fails this rather than quietly shipping in
 * English. The regex is deliberately narrow — a single-quoted first argument
 * to `t(` — which is how every call in this file is written; anything fancier
 * would be missed, and missing a key only costs a false pass.
 *
 * This panel and not the whole app: most of the site is translated and some
 * of it is not, and a test that failed on all of it from the first day would
 * be turned off rather than fixed. The importer is a page that shipped
 * English-only once already, which is reason enough to pin this one.
 */
const USE = new RegExp(String.raw`\bt\(\s*'((?:\\.|[^'\\])*)'`, 'g')
const KEYS = [...new Set([...source.matchAll(USE)].map((match) => match[1]))]

/** The names inside {braces}, which are what carry the numbers. */
function slotsIn(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()
}

describe('the GG importer in Romanian', () => {
  it('finds the strings it is meant to be checking', () => {
    // A regex that matched nothing would pass every assertion below.
    expect(KEYS.length).toBeGreaterThan(10)
    expect(KEYS).toContain('Import GG summaries')
  })

  it('has a translation for every one of them', () => {
    const untranslated = KEYS.filter((key) => translate('ro', key) === key)
    expect(untranslated).toEqual([])
  })

  it('keeps the placeholders, so no count goes missing in translation', () => {
    for (const key of KEYS) {
      expect(slotsIn(translate('ro', key)), key).toEqual(slotsIn(key))
    }
  })
})
