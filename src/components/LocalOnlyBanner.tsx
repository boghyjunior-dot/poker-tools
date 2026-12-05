import { useT } from '../lib/i18n'

/**
 * Says out loud that a page is not on the live site.
 *
 * Several pages are held back at any one time, so the notice is one
 * component rather than a paragraph copied into each — and naming the
 * variable in the banner means the way to ship the page is written on the
 * page itself.
 *
 * It is only ever as true as the flag it is given. A page whose variable is
 * set in the deploy workflow but not in the dev server's environment will
 * say "local only" while it is live, which is exactly what happened to the
 * MTT Leaderboard: the fix was to stop gating a shipped page, not to word
 * this differently.
 */
export function LocalOnlyBanner({
  published,
  variable,
  className = 'mb-6',
  scope = 'page',
}: {
  /** True once the page's flag is set, in which case nothing renders. */
  published: boolean
  variable: string
  className?: string
  /**
   * What is being held back. A flag can gate one panel on a page that ships,
   * and telling somebody the page is unpublished when they are looking at it
   * on the live site would be worse than saying nothing.
   *
   * Two whole sentences rather than a noun dropped into one, because a
   * translation has to agree with the noun it is talking about.
   */
  scope?: 'page' | 'panel'
}) {
  const t = useT()
  if (published) return null

  return (
    <p
      className={`rounded-lg border border-amber-900/60 bg-amber-950/30 px-4 py-3 text-xs text-amber-300 ${className}`}
    >
      {scope === 'panel'
        ? t(
            'Local only — this panel is not on the published site. Build with {variable}=true to ship it.',
            { variable },
          )
        : t(
            'Local only — this page is not on the published site. Build with {variable}=true to ship it.',
            { variable },
          )}
    </p>
  )
}
