/**
 * Sign up, sign in, sign out — and the page Google returns the browser to.
 *
 * Both halves of the flow live here. Starting it elsewhere and finishing it
 * here would mean every page that offers a button is also a page that has to
 * cope with arriving back carrying `?code=`, so instead this is the only
 * address Supabase ever has to send anybody to.
 *
 * It is also deliberately plain about what an account currently buys:
 * leaderboards, on a build that has them, and otherwise a name and not much
 * else. There is no sync of the tools. Promising storage the site does not
 * have would be the one way to make a login worse than none.
 *
 * Arriving here signed in is not always the end of the journey. Somebody who
 * pressed "sign in to join" on an invitation wanted the invitation, so if a
 * page left a note of where it was, this one goes back there; see
 * `returnTo.ts`.
 */

import { useEffect, useState } from 'react'
import { signInWithGoogle, signOut, useAuth } from '../lib/auth'
import { FEATURE_CHALLENGE_ENABLED } from '../lib/featureFlags'
import { takeReturn } from '../lib/returnTo'
import { useT } from '../lib/i18n'
import { BackToMenu } from './BackToMenu'
import { Footer } from './Footer'
import { GoogleButton } from './auth/GoogleButton'
import { ProfileEditor } from './auth/ProfileEditor'

const CONTACT_EMAIL = 'snapper.gto@gmail.com'

function Panel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-slate-800 bg-slate-900/60 p-5 ${className}`}>
      {children}
    </section>
  )
}

function Problem({ message }: { message: string }) {
  return (
    <p className="mt-3 rounded-md border border-rose-900/60 bg-rose-950/30 px-3 py-2 text-xs text-rose-300">
      {message}
    </p>
  )
}

function SignedOut({ error }: { error: string | null }) {
  const t = useT()
  // Local, not in the store: it describes this button in this tab, and the
  // navigation away is what ends it.
  const [busy, setBusy] = useState(false)

  return (
    <Panel>
      <h2 className="text-sm font-semibold text-white">{t('Sign in with your Google account')}</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-400">
        {t(
          'There is nothing to fill in and no password to pick. Google tells the site your name, your email address and your profile picture, and that is the whole account.',
        )}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-slate-400">
        {t(
          'Signing in is optional. Every tool on this site works exactly the same whether you do or not, and your work stays in your own browser either way.',
        )}
      </p>

      <div className="mt-5">
        <GoogleButton
          busy={busy}
          onClick={() => {
            setBusy(true)
            void signInWithGoogle().finally(() => {
              setBusy(false)
            })
          }}
        />
      </div>
      {error !== null && <Problem message={error} />}

      <p className="mt-4 text-xs text-slate-500">
        {t('What the site does with this is in the')}{' '}
        <a
          href="./privacy.html"
          className="underline decoration-slate-700 underline-offset-2 hover:text-slate-300"
        >
          {t('privacy policy')}
        </a>
        {t('.')}
      </p>
    </Panel>
  )
}

function SignedIn({
  user,
  error,
}: {
  user: { id: string; name: string; email: string; avatarUrl: string | null; initials: string }
  error: string | null
}) {
  const t = useT()
  const [busy, setBusy] = useState(false)

  return (
    <div className="flex flex-col gap-4">
      <Panel>
        <div className="flex items-center gap-4">
          {user.avatarUrl !== null ? (
            <img
              src={user.avatarUrl}
              alt=""
              width={56}
              height={56}
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-full border border-slate-700 object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-14 w-14 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-lg font-semibold text-slate-300"
            >
              {user.initials}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-white">{user.name}</p>
            <p className="truncate text-sm text-slate-400">{user.email}</p>
            <p className="mt-1 text-xs text-slate-500">{t('Signed in with Google')}</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setBusy(true)
              void signOut().finally(() => {
                setBusy(false)
              })
            }}
            className="rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100 disabled:opacity-60"
          >
            {t('Sign out')}
          </button>
          <a
            href="./home.html"
            className="rounded-md border border-indigo-700/60 bg-indigo-900/40 px-3 py-2 text-sm font-medium text-indigo-200 transition-colors hover:bg-indigo-900/70"
          >
            {t('Back to the tools')}
          </a>
        </div>
        {error !== null && <Problem message={error} />}
      </Panel>

      {FEATURE_CHALLENGE_ENABLED && <ProfileEditor key={user.id} userId={user.id} name={user.name} />}

      <Panel>
        <h2 className="text-sm font-semibold text-white">{t('What this account does')}</h2>
        {FEATURE_CHALLENGE_ENABLED ? (
          <>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              {t(
                'One thing: it lets you start and join leaderboards, where the results and screenshots you enter are stored under this account so the other players can see them.',
              )}{' '}
              <a
                href="./leaderboard.html"
                className="font-medium text-indigo-400 underline-offset-2 hover:underline"
              >
                {t('Open the leaderboards')}
              </a>
              {t('.')}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              {t(
                'Everything else is unchanged. Your ranges, charts, saved numbers and drill progress are still kept by your own browser and do not travel with the account.',
              )}
            </p>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              {t(
                'Right now, not much: it signs you in, and the site knows your name on whatever device you sign in from. Your ranges, charts, saved numbers and drill progress are still kept by your own browser and do not travel with the account yet.',
              )}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              {t(
                'Being signed in changes nothing about how the tools work. If that ever changes, it will say so here.',
              )}
            </p>
          </>
        )}
      </Panel>

      <Panel>
        <h2 className="text-sm font-semibold text-white">{t('Deleting the account')}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          {t('Write to')}{' '}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="text-slate-300 underline decoration-slate-700 underline-offset-2 hover:text-slate-100"
          >
            {CONTACT_EMAIL}
          </a>{' '}
          {t(
            'and the account and everything attached to it is removed. Signing out on its own just ends the session on this device.',
          )}
        </p>
      </Panel>
    </div>
  )
}

export function AccountPage() {
  const { status, user, error } = useAuth()
  const t = useT()

  // Signing in was a step on the way to somewhere: go there. Replaced rather
  // than pushed, so Back does not return to a page whose only job was done.
  useEffect(() => {
    if (status !== 'signed-in') return
    const back = takeReturn()
    if (back !== null) window.location.replace(back)
  }, [status])

  return (
    <div className="min-h-screen px-4 py-6">
      <div className="mx-auto w-full max-w-xl">
        <BackToMenu href="./home.html" className="mb-3" />
        <h1 className="text-3xl font-bold text-white">{t('Account')}</h1>
        <p className="mb-6 text-sm text-slate-400">
          {t('Optional. The tools work without one.')}
        </p>

        {status === 'unavailable' && (
          <Panel>
            <h2 className="text-sm font-semibold text-white">{t('Accounts are not set up')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              {t(
                'This build has no account service configured, so there is nothing to sign in to. Every tool still works.',
              )}
            </p>
          </Panel>
        )}

        {status === 'loading' && (
          <Panel>
            <p className="text-sm text-slate-500">{t('Checking…')}</p>
          </Panel>
        )}

        {status === 'signed-out' && <SignedOut error={error} />}
        {status === 'signed-in' && user && <SignedIn user={user} error={error} />}

        <Footer />
      </div>
    </div>
  )
}
