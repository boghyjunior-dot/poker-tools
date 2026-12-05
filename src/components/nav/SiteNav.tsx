/**
 * The bar across the top of every page.
 *
 * Mounted by `mount.tsx` rather than placed per page, for the reason that
 * file gives: there are twenty-odd entry points, and anything added to all of
 * them by hand is twenty-odd chances to miss one. So the bar cannot be
 * missing from a page, including pages added later.
 *
 * Sticky rather than fixed, and in the document's flow, so it takes its own
 * 3rem at the top instead of floating over the first row of whatever is
 * underneath. The stylesheets read `min-h-screen` as the room left under it;
 * see the note in `index.css`.
 *
 * It also carries the account control and the EV balance, which used to be a
 * separate fixed strip in the top right. Two bars fighting over the same
 * 48 pixels was never going to end well — and the reason that strip existed,
 * that the balance should be in the same place on every page, is this bar's
 * reason too.
 *
 * Four categories, each a dropdown, plus the way into the full toolbox for
 * everything the four do not claim. The categories come from
 * `lib/siteMenu.ts`, shared with the launch page, so a tool cannot be in one
 * and not the other.
 *
 * Opened by click, not hover: a hover menu is unusable on a touchscreen and
 * unkind on a trackpad, and this bar is over every tool on the site, where a
 * menu that drops open while the pointer is on its way somewhere else would
 * cover the thing being reached for.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { useT } from '../../lib/i18n'
import { ALL_TOOLS, VISIBLE_MENU, type MenuCategory, type MenuItem } from '../../lib/siteMenu'
import { AccountBadge } from '../auth/AccountBadge'
import { EvBadge } from '../auth/EvBadge'
import { MenuIcon } from './MenuIcon'

/** The file this page is, for marking where you already are. */
function currentPage(): string {
  if (typeof window === 'undefined') return ''
  const file = window.location.pathname.split('/').pop() ?? ''
  return file === '' ? 'index.html' : file
}

/** `./mdf.html` and `mdf.html` are the same page; compare the file names. */
function pageOf(href: string): string {
  return href.split('/').pop() ?? href
}

function Chevron({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      className={`h-3 w-3 ${className}`}
      aria-hidden
    >
      <path d="m4 6 4 4 4-4" />
    </svg>
  )
}

/** The badge on an item the live site has not got, or has not finished. */
function ItemTag({ item }: { item: MenuItem }) {
  const t = useT()
  if (item.comingSoon) {
    return (
      <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
        {t('Soon')}
      </span>
    )
  }
  if (item.localOnly) {
    return (
      <span className="shrink-0 rounded bg-amber-950/50 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-400/90">
        {t('Local')}
      </span>
    )
  }
  return null
}

/** One line in a dropdown or in the mobile sheet. */
function ItemLink({
  item,
  active,
  withBlurb = true,
}: {
  item: MenuItem
  active: boolean
  withBlurb?: boolean
}) {
  const t = useT()

  return (
    <a
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={`flex items-start gap-3 rounded-lg px-3 py-2 transition-colors ${
        active ? 'bg-slate-800/80' : 'hover:bg-slate-800/60'
      }`}
    >
      <span className={`mt-0.5 shrink-0 ${active ? 'text-indigo-300' : 'text-slate-400'}`}>
        <MenuIcon name={item.icon} />
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-2">
          <span className="text-sm font-medium text-white">{t(item.title)}</span>
          <ItemTag item={item} />
        </span>
        {withBlurb && (
          <span className="mt-0.5 block text-xs leading-snug text-slate-500">{t(item.blurb)}</span>
        )}
      </span>
    </a>
  )
}

/** One category on the wide bar: a button, and the panel it drops. */
function CategoryMenu({
  category,
  page,
  open,
  onToggle,
  onClose,
}: {
  category: MenuCategory
  page: string
  open: boolean
  onToggle: () => void
  onClose: () => void
}) {
  const t = useT()
  const here = category.items.some((item) => pageOf(item.href) === page)
  const panelId = `nav-${category.id}`

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors ${
          here || open ? 'bg-slate-800/80 text-white' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100'
        }`}
      >
        {t(category.name)}
        <Chevron className={open ? 'rotate-180 transition-transform' : 'transition-transform'} />
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute left-0 top-full z-50 mt-1.5 w-80 rounded-xl border border-slate-800 bg-slate-950 p-1.5 shadow-2xl"
        >
          <p className="px-3 pb-1.5 pt-2 text-[11px] leading-snug text-slate-500">
            {t(category.blurb)}
          </p>
          <div className="flex flex-col" onClick={onClose}>
            {category.items.map((item) => (
              <ItemLink key={item.href} item={item} active={pageOf(item.href) === page} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function SiteNav() {
  const t = useT()
  // Read once: these are full page loads, not a router, so the address
  // cannot change under a mounted bar.
  const [page] = useState(currentPage)
  const [openCategory, setOpenCategory] = useState<string | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const bar = useRef<HTMLElement>(null)

  const closeAll = useCallback(() => {
    setOpenCategory(null)
    setSheetOpen(false)
  }, [])

  // Escape closes, wherever the focus is, and a press outside the bar closes
  // too — a dropdown that can only be shut by finding its own button again is
  // a trap on a page this sits over.
  useEffect(() => {
    if (openCategory === null && !sheetOpen) return

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') closeAll()
    }
    function onPointerDown(event: PointerEvent) {
      const target = event.target
      if (target instanceof Node && bar.current?.contains(target)) return
      closeAll()
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [openCategory, sheetOpen, closeAll])

  const allToolsHere = pageOf(ALL_TOOLS.href) === page

  return (
    <header
      ref={bar}
      className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur"
    >
      <div className="mx-auto flex h-12 w-full max-w-6xl items-center gap-1 px-3 sm:px-4">
        {/* The way home. The wordmark is the address, because that is what
            people are told when somebody recommends the site. */}
        <a
          href="./"
          className="mr-1 flex shrink-0 items-baseline text-sm font-bold tracking-tight text-white transition-colors hover:text-indigo-300"
        >
          snapper
          <span className="text-indigo-400">.poker</span>
        </a>

        <nav aria-label={t('Tools')} className="hidden items-center gap-0.5 md:flex">
          {VISIBLE_MENU.map((category) => (
            <CategoryMenu
              key={category.id}
              category={category}
              page={page}
              open={openCategory === category.id}
              onToggle={() =>
                setOpenCategory((current) => (current === category.id ? null : category.id))
              }
              onClose={closeAll}
            />
          ))}
          <a
            href={ALL_TOOLS.href}
            aria-current={allToolsHere ? 'page' : undefined}
            className={`ml-1 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors ${
              allToolsHere
                ? 'bg-slate-800/80 text-white'
                : 'text-slate-500 hover:bg-slate-800/50 hover:text-slate-200'
            }`}
          >
            {t(ALL_TOOLS.title)}
          </a>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <EvBadge />
          <AccountBadge />
          <button
            type="button"
            aria-expanded={sheetOpen}
            aria-controls="nav-sheet"
            aria-label={t('Menu')}
            onClick={() => {
              setOpenCategory(null)
              setSheetOpen((open) => !open)
            }}
            className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-slate-800/60 hover:text-white md:hidden"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-5 w-5" aria-hidden>
              {sheetOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {/* Narrow screens get every category at once rather than a dropdown
          inside a dropdown. Scrollable and capped, so the sheet can never be
          taller than the screen it has to be dismissed on. */}
      {sheetOpen && (
        <div
          id="nav-sheet"
          className="max-h-[75vh] overflow-y-auto border-t border-slate-800/80 bg-slate-950 px-2 pb-3 pt-1 md:hidden"
          onClick={closeAll}
        >
          {VISIBLE_MENU.map((category) => (
            <div key={category.id} className="pt-2">
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-500">
                {t(category.name)}
              </p>
              {category.items.map((item) => (
                <ItemLink
                  key={item.href}
                  item={item}
                  active={pageOf(item.href) === page}
                  withBlurb={false}
                />
              ))}
            </div>
          ))}
          <div className="mt-2 border-t border-slate-800/80 pt-2">
            <ItemLink item={ALL_TOOLS} active={allToolsHere} withBlurb={false} />
          </div>
        </div>
      )}
    </header>
  )
}
