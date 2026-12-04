/**
 * The small pieces the two leaderboard pages share.
 *
 * Nothing here knows what a leaderboard is. They are the panel, the form
 * field, the button that asks twice and the sign-in prompt — the things that
 * would otherwise be written once on the hub and again, slightly
 * differently, on the page for a single leaderboard.
 */

import { useState } from 'react'
import { signInWithGoogle } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { rememberReturn, thisPage } from '../../lib/returnTo'
import { GoogleButton } from '../auth/GoogleButton'

export function Panel({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={`rounded-xl border border-slate-800 bg-slate-900/60 p-5 ${className}`}>
      {children}
    </section>
  )
}

export function PanelTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-sm font-semibold text-white">{children}</h2>
}

/** Something went wrong, said where it went wrong. */
export function Problem({ message, className = 'mt-3' }: { message: string; className?: string }) {
  const t = useT()
  return (
    <p
      role="alert"
      className={`rounded-md border border-rose-900/60 bg-rose-950/30 px-3 py-2 text-xs text-rose-300 ${className}`}
    >
      {t(message)}
    </p>
  )
}

/**
 * A labelled input with its own complaint underneath.
 *
 * The label wraps the control, so it needs no id to be associated with it,
 * and the problem is tied on with `aria-describedby` so a screen reader
 * hears what is wrong with the field it is in rather than at the end of the
 * form.
 */
export function Field({
  label,
  hint,
  problem,
  optional = false,
  className = '',
  children,
}: {
  label: string
  hint?: string
  problem?: string
  optional?: boolean
  className?: string
  children: React.ReactNode
}) {
  const t = useT()
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-medium text-slate-300">
        {t(label)}
        {optional && <span className="ml-1.5 font-normal text-slate-600">{t('optional')}</span>}
      </span>
      {children}
      {problem !== undefined ? (
        <span role="alert" className="mt-1 block text-[11px] text-rose-400">
          {t(problem)}
        </span>
      ) : hint !== undefined ? (
        <span className="mt-1 block text-[11px] leading-relaxed text-slate-600">{t(hint)}</span>
      ) : null}
    </label>
  )
}

/**
 * A button that asks before it does something that cannot be undone.
 *
 * In place rather than in a browser dialog: `confirm()` is unstyled, cannot
 * be translated by the page, and is suppressed outright by some browsers
 * after the second one. The first press only swaps the button for the
 * question, so nothing irreversible is ever one click away.
 */
export function ConfirmButton({
  label,
  question,
  confirmLabel,
  onConfirm,
  busy = false,
  className = '',
}: {
  label: string
  question: string
  confirmLabel: string
  onConfirm: () => void
  busy?: boolean
  className?: string
}) {
  const t = useT()
  const [armed, setArmed] = useState(false)

  if (!armed) {
    return (
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          setArmed(true)
        }}
        className={`text-xs font-medium text-slate-500 underline-offset-2 transition-colors hover:text-rose-300 hover:underline disabled:opacity-60 ${className}`}
      >
        {t(label)}
      </button>
    )
  }

  return (
    <span className={`inline-flex flex-wrap items-center justify-end gap-2 text-xs ${className}`}>
      <span className="text-slate-400">{t(question)}</span>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          setArmed(false)
          onConfirm()
        }}
        className="rounded border border-rose-800/70 bg-rose-950/40 px-2 py-0.5 font-semibold text-rose-200 transition-colors hover:bg-rose-900/50 disabled:opacity-60"
      >
        {t(confirmLabel)}
      </button>
      <button
        type="button"
        onClick={() => {
          setArmed(false)
        }}
        className="font-medium text-slate-500 transition-colors hover:text-slate-300"
      >
        {t('Cancel')}
      </button>
    </span>
  )
}

/**
 * Sign in, and come back here afterwards.
 *
 * The address of the page is written down before the browser leaves for
 * Google, because the way back from Google is always the account page; see
 * `returnTo.ts`.
 */
export function SignInToContinue({ error }: { error: string | null }) {
  const [busy, setBusy] = useState(false)
  return (
    <>
      <GoogleButton
        busy={busy}
        onClick={() => {
          setBusy(true)
          rememberReturn(thisPage())
          void signInWithGoogle().finally(() => {
            setBusy(false)
          })
        }}
      />
      {error !== null && <Problem message={error} />}
    </>
  )
}

/** Public or private, as a small label. */
export function VisibilityBadge({ visibility }: { visibility: 'public' | 'private' }) {
  const t = useT()
  return (
    <span
      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
        visibility === 'public'
          ? 'bg-emerald-950/60 text-emerald-300'
          : 'bg-slate-800 text-slate-400'
      }`}
    >
      {t(visibility === 'public' ? 'Public' : 'Private')}
    </span>
  )
}
