/**
 * The front door at snapper.poker.
 *
 * What this page owes a first-time visitor is two sentences and a way in: what
 * the site is, what it costs, and where the thing they came for lives. It used
 * to be two large cards — the toolbox and the challenge — which was an honest
 * shape while those were the only two ideas here, but it made everybody press
 * twice to reach a calculator and told them nothing about what they would find
 * when they got there.
 *
 * So the four categories are on the page itself, in the same order and with
 * the same names as the bar above it, and from the same list in
 * `lib/siteMenu.ts`. Somebody who learns the bar here knows it on every other
 * page, and a tool cannot appear in one and be missing from the other.
 *
 * The facts under the title are the ones people actually ask before trying
 * a calculator: do I have to sign up, and where does my data go. They are
 * stated plainly rather than being left for the privacy policy to answer,
 * because nobody reads a policy first.
 *
 * Price is not among them, and deliberately: there was a "Free, all of it"
 * pill here, and a promise on the front door is the hardest thing to take
 * back. The site charges for nothing today; when that changes it should be
 * a page that says what costs what, not the quiet deletion of a boast.
 */

import { useT } from '../lib/i18n'
import { ALL_TOOLS, VISIBLE_MENU, type MenuCategory, type MenuItem } from '../lib/siteMenu'
import { Footer } from './Footer'
import { MenuIcon } from './nav/MenuIcon'

/**
 * A colour per category, so the four read as four.
 *
 * Presentation, so it lives here rather than in the shared menu: the bar
 * wants none of it, and a category that turns up without an entry gets the
 * neutral one instead of breaking the page.
 */
const ACCENT: Record<string, { hover: string; icon: string }> = {
  tools: { hover: 'hover:border-indigo-600/70', icon: 'text-indigo-400' },
  calculators: { hover: 'hover:border-violet-600/70', icon: 'text-violet-400' },
  challenge: { hover: 'hover:border-amber-600/70', icon: 'text-amber-400' },
  grind: { hover: 'hover:border-emerald-600/70', icon: 'text-emerald-400' },
}

const NEUTRAL = { hover: 'hover:border-slate-600/70', icon: 'text-slate-400' }

/** What the site is, in the questions people ask before trying it. */
const FACTS = ['No account needed', 'Runs in your browser']

function Tag({ item }: { item: MenuItem }) {
  const t = useT()
  if (item.comingSoon) {
    return (
      <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
        {t('Coming soon')}
      </span>
    )
  }
  if (item.localOnly) {
    return (
      <span className="shrink-0 rounded bg-amber-950/50 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-400/90">
        {t('Local only')}
      </span>
    )
  }
  return null
}

function ToolCard({ item, accent }: { item: MenuItem; accent: typeof NEUTRAL }) {
  const t = useT()

  return (
    <a
      href={item.href}
      className={`group flex gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4 transition-all duration-200 hover:bg-slate-900 hover:shadow-lg ${accent.hover}`}
    >
      <span className={`mt-0.5 shrink-0 ${accent.icon}`}>
        <MenuIcon name={item.icon} className="h-6 w-6" />
      </span>
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-white">{t(item.title)}</span>
          <Tag item={item} />
        </span>
        <span className="mt-1 block text-sm leading-relaxed text-slate-400">{t(item.blurb)}</span>
      </span>
    </a>
  )
}

function Category({ category }: { category: MenuCategory }) {
  const t = useT()
  const accent = ACCENT[category.id] ?? NEUTRAL

  return (
    <section id={category.id}>
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-slate-800 pb-2">
        <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-300">
          {t(category.name)}
        </h2>
        <p className="text-xs text-slate-500">{t(category.blurb)}</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {category.items.map((item) => (
          <ToolCard key={item.href} item={item} accent={accent} />
        ))}
      </div>
    </section>
  )
}

export function LaunchPage() {
  const t = useT()

  return (
    <div className="min-h-screen px-4 py-10 sm:py-14">
      <div className="mx-auto w-full max-w-4xl">
        <header className="mb-10 text-center sm:mb-12">
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
            snapper<span className="text-indigo-400">.poker</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            {t('Tools for tournament poker: work out the spot, drill the ranges, and keep track of what the grind is actually doing.')}
          </p>
          <ul className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {FACTS.map((fact) => (
              <li
                key={fact}
                className="rounded-full border border-slate-800 bg-slate-900/60 px-3 py-1 text-xs text-slate-400"
              >
                {t(fact)}
              </li>
            ))}
          </ul>
          <p className="mx-auto mt-4 max-w-lg text-xs leading-relaxed text-slate-500">
            {t('Every calculation happens on your own machine. Nothing you type is uploaded, and the tools that remember anything remember it in this browser.')}
          </p>
        </header>

        <div className="flex flex-col gap-9">
          {VISIBLE_MENU.map((category) => (
            <Category key={category.id} category={category} />
          ))}
        </div>

        {/* The four categories are the shortcuts, not the inventory — the
            toolbox has the rest, and saying so is cheaper than letting
            somebody conclude the site has only ten pages. */}
        <a
          href={ALL_TOOLS.href}
          className="group mt-9 flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/40 p-4 transition-colors hover:border-slate-600/70 hover:bg-slate-900"
        >
          <span className="shrink-0 text-slate-400">
            <MenuIcon name={ALL_TOOLS.icon} className="h-6 w-6" />
          </span>
          <span className="min-w-0">
            <span className="block font-semibold text-white">{t('Everything else')}</span>
            <span className="mt-0.5 block text-sm text-slate-400">
              {t('The full toolbox: preflop charts, the quiz, mystery bounty, push or fold, the roadmap and the rest.')}
            </span>
          </span>
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="ml-auto h-4 w-4 shrink-0 text-slate-600 transition-colors group-hover:text-slate-300"
            aria-hidden
          >
            <path d="m6 4 4 4-4 4" />
          </svg>
        </a>

        <Footer />
      </div>
    </div>
  )
}
