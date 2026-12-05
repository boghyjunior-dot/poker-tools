/**
 * How every page on the site starts.
 *
 * There are twenty entry points and they were twenty copies of the same six
 * lines, which is fine until something has to wrap all of them — then it is
 * twenty chances to miss one, and the one missed is the page that white
 * screens. So the shell lives here and each entry is the one thing about it
 * that differs: which page to render.
 *
 * The shell is the top bar and the page under it. The bar carries the four
 * categories, the way into the full toolbox, the account control and the EV
 * balance; it is here rather than on each page for the same reason as the
 * rest of this file, and because navigation that is missing from one page is
 * worse than navigation that is missing from all of them.
 *
 * The stylesheet is deliberately not imported here. Most pages load
 * index.css and the Grind pages load grind.css, which redefines the same
 * colour variables in green. Importing either from a module every page
 * shares would put both in one document, and the second would win. The bar
 * is written in the same slate-and-indigo classes as everything else, so it
 * turns green with the rest of a Grind page without knowing it has.
 */

import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { ErrorBoundary } from './components/ErrorBoundary'
import { SiteNav } from './components/nav/SiteNav'

export function mount(page: ReactNode) {
  const host = document.getElementById('root')
  // A missing host is a broken HTML file rather than a runtime condition, so
  // it says which one instead of letting `null!` throw somewhere downstream.
  if (!host) throw new Error('No #root element on this page')

  createRoot(host).render(
    <StrictMode>
      {/* Inside the boundary, not beside it: the fallback is a full-screen
          panel, so giving the bar its own would mean a crash in the account
          badge covering the page it sits above. */}
      <ErrorBoundary>
        <div className="flex min-h-screen flex-col">
          <SiteNav />
          <div className="flex-1">{page}</div>
        </div>
      </ErrorBoundary>
    </StrictMode>,
  )
}
