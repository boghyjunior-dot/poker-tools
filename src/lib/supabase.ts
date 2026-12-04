/**
 * The one place that knows whether this build has a Supabase project.
 *
 * Everything about accounts is optional. The site was static for its whole
 * life and still works that way: if the two variables below are absent the
 * client is never created, no request is made to anybody, and the sign-in
 * UI does not render at all. That is not a graceful-degradation nicety, it
 * is the normal case — the variables are set in one place, the deploy
 * workflow, so a checkout without them builds exactly the site that existed
 * before accounts were added.
 *
 * The anon key is public on purpose. It ships inside the bundle, which is
 * the design: it identifies the project and nothing else, and what a holder
 * of it may read or write is decided by row-level security in the database,
 * not by keeping the string quiet. The key to keep quiet is the service
 * role key, which must never appear in this repo.
 *
 *     VITE_SUPABASE_URL=https://<ref>.supabase.co
 *     VITE_SUPABASE_ANON_KEY=<the anon / publishable key>
 *
 * See docs/supabase-google-auth.md for where those come from.
 */

// Type-only, so nothing from the library is in this module's import graph.
// The library itself arrives through the dynamic import at the bottom; see
// the note there for why that matters.
import type { SupabaseClient } from '@supabase/supabase-js'

export interface SupabaseConfig {
  url: string
  anonKey: string
}

/**
 * Browser storage is shared by both of this origin's apps and by the gate,
 * so the session lives under the same namespace as everything else rather
 * than the library's default. It also keeps the privacy page honest: one
 * "clear site data for this site" really does remove all of it.
 */
export const AUTH_STORAGE_KEY = 'poker-tools:auth'

/**
 * A usable pair, or nothing.
 *
 * Half a configuration is worse than none — a URL with no key produces a
 * client that fails on every call — so anything short of both is read as
 * "this build has no accounts". Pure, and takes the environment as an
 * argument, so the rule can be tested without a build.
 */
export function readConfig(env: Record<string, unknown>): SupabaseConfig | null {
  const url = typeof env.VITE_SUPABASE_URL === 'string' ? env.VITE_SUPABASE_URL.trim() : ''
  const anonKey =
    typeof env.VITE_SUPABASE_ANON_KEY === 'string' ? env.VITE_SUPABASE_ANON_KEY.trim() : ''
  if (url === '' || anonKey === '') return null

  // A malformed URL would otherwise throw inside createClient at import
  // time and take the whole page down with it, which is a bad trade for a
  // typo in a deploy variable.
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
  } catch {
    return null
  }

  return { url, anonKey }
}

const CONFIG = readConfig(import.meta.env as unknown as Record<string, unknown>)

/** The project's URL, for building a public storage address. */
export function supabaseUrl(): string | null {
  return CONFIG?.url ?? null
}

/** Whether this build has somewhere to sign in to. */
export function authIsConfigured(): boolean {
  return CONFIG !== null
}

let client: Promise<SupabaseClient> | null = null

/**
 * The shared client, or null on a build without a project.
 *
 * The library is fetched with a dynamic import, and that is the whole point
 * of this function's shape. supabase-js is 57 kB over the wire — more than
 * twice the privacy page's entire bundle — and the privacy page imports this
 * module only to ask `authIsConfigured()` so it knows which paragraph to
 * print. A static import would put those 57 kB in the preload list of every
 * page that wants the boolean, on a build where the answer is "there are no
 * accounts" and the library is never used at all.
 *
 * So: the question is free, and only actually signing in pays for it.
 */
export function loadSupabase(): Promise<SupabaseClient | null> {
  const config = CONFIG
  if (config === null) return Promise.resolve(null)
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(config.url, config.anonKey, {
      auth: {
        storageKey: AUTH_STORAGE_KEY,
        persistSession: true,
        autoRefreshToken: true,
        // The site is a set of separate HTML pages, so the return from
        // Google is a fresh page load carrying `?code=`. Creating the client
        // is what notices it and trades it for a session.
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    }),
  )
  return client
}
