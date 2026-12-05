/**
 * How every page on the site starts.
 *
 * There are twenty entry points and they were twenty copies of the same six
 * lines, which is fine until something has to wrap all of them — then it is
 * twenty chances to miss one, and the one missed is the page that white
 * screens. So the shell lives here and each entry is the one thing about it
 * that differs: which page to render.
 *
 * The stylesheet is deliberately not imported here. Most pages load
 * index.css and the Grind pages load grind.css, which redefines the same
 * colour variables in green. Importing either from a module every page
 * shares would put both in one document, and the second would win.
 */

import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { ErrorBoundary } from './components/ErrorBoundary'
import { AccountCorner } from './components/auth/AccountCorner'

export function mount(page: ReactNode) {
  const host = document.getElementById('root')
  // A missing host is a broken HTML file rather than a runtime condition, so
  // it says which one instead of letting `null!` throw somewhere downstream.
  if (!host) throw new Error('No #root element on this page')

  createRoot(host).render(
    <StrictMode>
      {/* Inside the boundary, not beside it: the fallback is a full-screen
          panel, so giving a corner widget its own would mean a crash in the
          badge covering the page it is a corner of. */}
      <ErrorBoundary>
        <AccountCorner />
        {page}
      </ErrorBoundary>
    </StrictMode>,
  )
}
