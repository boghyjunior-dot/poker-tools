/**
 * How every page in both apps starts.
 *
 * There are twenty entry points and they were twenty copies of the same six
 * lines, which is fine until something has to wrap all of them — then it is
 * twenty chances to miss one, and the one missed is the page that white
 * screens. So the shell lives here and each entry is the one thing about it
 * that differs: which page to render.
 *
 * The stylesheet is deliberately not imported here. The published site and
 * Snap Cash load different ones, and pulling both into a shared module would
 * put each app's CSS in the other's bundle.
 */

import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { ErrorBoundary } from './components/ErrorBoundary'

export function mount(page: ReactNode) {
  const host = document.getElementById('root')
  // A missing host is a broken HTML file rather than a runtime condition, so
  // it says which one instead of letting `null!` throw somewhere downstream.
  if (!host) throw new Error('No #root element on this page')

  createRoot(host).render(
    <StrictMode>
      <ErrorBoundary>{page}</ErrorBoundary>
    </StrictMode>,
  )
}
