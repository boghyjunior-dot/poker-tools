/**
 * The last thing between a thrown render and a white screen.
 *
 * Every tool here is a single page with no server behind it, so an
 * uncaught error in a component does not degrade the page — it unmounts
 * the whole tree and leaves the visitor looking at the background colour,
 * with no message, no way back, and nothing to report. That is the worst
 * failure mode a static site has, and it is the one it gets by default.
 *
 * A class, because `getDerivedStateFromError` is the only way React hands a
 * render error to anybody. Everything else in the codebase is a function
 * component; this is the documented exception rather than a style lapse.
 *
 * There is nowhere to send a report to — no backend, by design — so the
 * error is shown to the person instead of swallowed, next to the address
 * that can actually do something about it.
 */

import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useT } from '../lib/i18n'

const CONTACT_EMAIL = 'snapper.gto@gmail.com'

/**
 * The fallback is its own component so it can use the translator: hooks do
 * not run in a class, and an error page that only speaks English to somebody
 * using the site in Romanian is a second failure on top of the first.
 */
function Fallback({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const t = useT()

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg rounded-xl border border-slate-800 bg-slate-900/60 p-6">
        <h1 className="text-xl font-bold text-white">{t('Something broke')}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          {t(
            'This page hit an error and stopped. Nothing was sent anywhere — these tools run entirely in your browser — but whatever was on screen is gone.',
          )}
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onRetry}
            className="rounded-md border border-indigo-700/60 bg-indigo-900/40 px-3 py-2 text-sm font-medium text-indigo-200 transition-colors hover:bg-indigo-900/70"
          >
            {t('Try again')}
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100"
          >
            {t('Reload the page')}
          </button>
          <a
            href="./"
            className="rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100"
          >
            {t('Back to the tools')}
          </a>
        </div>

        <details className="mt-5">
          <summary className="cursor-pointer text-xs text-slate-500 hover:text-slate-300">
            {t('What went wrong')}
          </summary>
          <pre className="mt-2 max-h-48 overflow-auto rounded-md border border-slate-800 bg-slate-950/60 p-3 text-[11px] leading-relaxed whitespace-pre-wrap text-slate-400">
            {error.message}
            {error.stack ? `\n\n${error.stack}` : ''}
          </pre>
        </details>

        <p className="mt-4 text-xs text-slate-500">
          {t('If it keeps happening, tell me what you were doing:')}{' '}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="text-slate-400 underline decoration-slate-700 underline-offset-2 transition-colors hover:text-slate-200 hover:decoration-slate-500"
          >
            {CONTACT_EMAIL}
          </a>
        </p>
      </div>
    </div>
  )
}

interface State {
  error: Error | null
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: unknown): State {
    // Anything can be thrown, not just an Error. Normalised here so the
    // fallback never has to guess whether `.message` exists.
    return { error: error instanceof Error ? error : new Error(String(error)) }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Logged rather than reported: there is no server to report to, and a
    // caught error that leaves no trace in the console is harder to chase
    // than an uncaught one.
    console.error('Unhandled error:', error, info.componentStack)
  }

  render() {
    if (this.state.error === null) return this.props.children
    return (
      <Fallback
        error={this.state.error}
        // Worth having even though a deterministic error throws straight
        // back: plenty of them are not deterministic, and the alternative
        // for those is making the person find the reload button.
        onRetry={() => this.setState({ error: null })}
      />
    )
  }
}
