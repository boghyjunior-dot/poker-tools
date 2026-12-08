/**
 * Who is signed in, for the rest of the interface to read.
 *
 * Shaped like `i18n.ts` on purpose: a module-level value, a set of
 * listeners, and `useSyncExternalStore` on top. The suite is twenty separate
 * HTML pages rather than one app, so there is no provider at the root to
 * hang a context off — each page mounts its own React tree, and a plain
 * module is the only thing all of them can share.
 *
 * Signing in used to be the only thing accounts did. It is not any more:
 * Grind — the schedule, the results log and the stats read off it — asks for
 * an account and keeps what you put in it in `grind_records`, because those
 * four lists are the only things on this site that cannot be worked out
 * again. Everything else is still worked out in the browser and still forgets
 * itself, signed in or not, and the privacy page says which is which.
 */

import { useSyncExternalStore } from 'react'
import { authIsConfigured, loadSupabase } from './supabase'
import type { Session, User } from '@supabase/supabase-js'

export type AuthStatus =
  /** No project in this build: accounts do not exist here. */
  | 'unavailable'
  /** Asking storage and the server who this is. */
  | 'loading'
  | 'signed-out'
  | 'signed-in'

export interface AuthUser {
  id: string
  email: string
  name: string
  avatarUrl: string | null
  initials: string
}

export interface AuthState {
  status: AuthStatus
  user: AuthUser | null
  /** The last thing that went wrong, for showing next to the button. */
  error: string | null
}

/**
 * The name to greet somebody by.
 *
 * Google supplies `full_name`, but a provider is free not to, and an account
 * with no name at all should still render as a person rather than a blank.
 * So: the name, else the part of the email before the @, else a word.
 */
export function displayName(metadata: Record<string, unknown>, email: string): string {
  for (const key of ['full_name', 'name', 'preferred_username']) {
    const value = metadata[key]
    if (typeof value === 'string' && value.trim() !== '') return value.trim()
  }
  const local = email.split('@')[0]?.trim()
  return local !== undefined && local !== '' ? local : 'Player'
}

/** One or two letters for the avatar fallback. */
export function initialsFor(name: string): string {
  const words = name.split(/[\s._-]+/).filter((word) => word !== '')
  if (words.length === 0) return '?'
  const letters = words.length === 1 ? [words[0][0]] : [words[0][0], words[words.length - 1][0]]
  return letters.join('').toUpperCase()
}

function avatarFrom(metadata: Record<string, unknown>): string | null {
  for (const key of ['avatar_url', 'picture']) {
    const value = metadata[key]
    // Only https, so a hostile metadata value cannot turn into a javascript:
    // URL in an <img src>. Google's own pictures are https.
    if (typeof value === 'string' && value.startsWith('https://')) return value
  }
  return null
}

export function toAuthUser(user: User): AuthUser {
  const metadata = (user.user_metadata ?? {}) as Record<string, unknown>
  const email = user.email ?? ''
  const name = displayName(metadata, email)
  return { id: user.id, email, name, avatarUrl: avatarFrom(metadata), initials: initialsFor(name) }
}

/**
 * Where Google sends the browser back to.
 *
 * Always the account page, never the page you started on. Supabase checks
 * the return address against a list configured in its dashboard, and one
 * fixed URL is one entry to get right — a list of twenty, or a wildcard
 * broad enough to cover them, is a worse thing to maintain and a worse
 * thing to have. The account page then offers the way back.
 *
 * Pure and takes the current address, so the derivation is testable.
 */
export function callbackUrl(href: string): string {
  return new URL('account.html', href).toString()
}

const INITIAL: AuthState = {
  status: authIsConfigured() ? 'loading' : 'unavailable',
  user: null,
  error: null,
}

let state: AuthState = INITIAL
const listeners = new Set<() => void>()

function setState(next: AuthState): void {
  state = next
  for (const listener of listeners) listener()
}

function applySession(session: Session | null): void {
  setState({
    status: session?.user ? 'signed-in' : 'signed-out',
    user: session?.user ? toAuthUser(session.user) : null,
    error: null,
  })
}

let started = false

/**
 * Ask who is signed in, once per page load.
 *
 * Deliberately not run at import: a page that only wants to know whether
 * accounts exist should not fetch the library, open storage or start a token
 * refresh timer. The first component to subscribe starts it.
 */
function start(): void {
  if (started) return
  started = true
  if (!authIsConfigured()) return

  void loadSupabase()
    .then(async (supabase) => {
      if (!supabase) return

      // Subscribed before anything is asked, so the event that settles the
      // `?code=` exchange cannot land in the gap between the two calls.
      supabase.auth.onAuthStateChange((_event, session) => {
        applySession(session)
      })

      const { data } = await supabase.auth.getSession()
      // An onAuthStateChange event may already have landed a newer answer.
      if (state.status === 'loading') applySession(data.session)
    })
    .catch((error: unknown) => {
      setState({ status: 'signed-out', user: null, error: messageFor(error) })
    })
}

function subscribe(listener: () => void): () => void {
  start()
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function snapshot(): AuthState {
  return state
}

/** The signed-in user, or who is being asked about. */
export function useAuth(): AuthState {
  return useSyncExternalStore(subscribe, snapshot, () => INITIAL)
}

/**
 * Who is signed in, for code that is not a component.
 *
 * The stores need this and cannot use the hook. Reading the module value
 * directly is safe for them because they only ever run behind
 * `SignInRequired`, which does not render the page until the answer is
 * settled — so by the time a store asks, there is somebody to name.
 *
 * Null means nobody, which every caller has to handle anyway: a tab left
 * open while the session expires is exactly that.
 */
export function signedInUserId(): string | null {
  return state.status === 'signed-in' ? state.user?.id ?? null : null
}

function messageFor(error: unknown): string {
  if (error instanceof Error && error.message !== '') return error.message
  return 'Something went wrong. Try again.'
}

/**
 * Hand the browser to Google.
 *
 * This navigates away, so there is nothing to await on success — the next
 * thing that happens is a fresh load of the account page. A rejection is
 * the only interesting outcome, and it goes into the state so the button
 * can say so instead of appearing to do nothing.
 */
export async function signInWithGoogle(): Promise<void> {
  const supabase = await loadSupabase()
  if (!supabase) return

  setState({ ...state, error: null })
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: callbackUrl(window.location.href) },
  })
  if (error) setState({ ...state, error: messageFor(error) })
}

export async function signOut(): Promise<void> {
  const supabase = await loadSupabase()
  if (!supabase) return

  const { error } = await supabase.auth.signOut()
  if (error) {
    setState({ ...state, error: messageFor(error) })
    return
  }
  setState({ status: 'signed-out', user: null, error: null })
}
