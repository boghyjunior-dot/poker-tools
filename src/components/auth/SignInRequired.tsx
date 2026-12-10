/**
 * The door in front of Grind.
 *
 * Grind is the only part of this site that asks anybody to sign in, and it is
 * worth being clear about why, because the rest of the suite is deliberately
 * the other way: a calculator that wanted a login would be a calculator
 * nobody used, and none of them keeps anything, so none of them has anything
 * to keep for you.
 *
 * These four screens are not like that. A schedule you mark up and a results
 * log built over a year are a database, and until now it was a database in
 * one browser on one device — gone with a cleared cache, absent on the phone,
 * impossible to move house with except through a backup file. The honest fix
 * is somewhere to put it that is yours rather than the laptop's, and that
 * needs to know who you are.
 *
 * Which is not the same as a gate for its own sake. This site used to have
 * one of those — a password in front of a few of the tools, to withhold
 * them — and it is gone. This door is the only one left, and it is here to
 * be able to give something back rather than to keep anybody out: the page
 * under it says what it is and what it would keep.
 *
 * It renders nothing of the page until the question is settled, because a
 * Grind screen's first act is to read a list and its second is to save one:
 * mounting it for somebody who turns out to be signed out would be a load
 * that fails and then a save that writes an empty list over whatever it
 * could not read.
 */

import { useState, type ReactNode } from 'react'
import { signInWithGoogle, useAuth } from '../../lib/auth'
import { authIsConfigured } from '../../lib/supabase'
import { rememberReturn, thisPage } from '../../lib/returnTo'
import { useT } from '../../lib/i18n'
import { GoogleButton } from './GoogleButton'
import { BackToMenu } from '../BackToMenu'

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen px-4 py-6">
      <div className="mx-auto w-full max-w-xl">
        <BackToMenu href="./home.html" className="mb-3" />
        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
          {children}
        </section>
      </div>
    </div>
  )
}

/**
 * What the page is for, in one line, so the door is not a dead end.
 *
 * Passed in rather than written here: somebody who clicked "Stats" should be
 * told what Stats would do for them, not what Grind is in general.
 */
export function SignInRequired({
  what,
  why,
  children,
}: {
  /** The screen's own name, as its heading uses it. */
  what: string
  /** One sentence on what signing in buys on this particular screen. */
  why: string
  children: ReactNode
}) {
  const t = useT()
  const { status, error } = useAuth()
  const [busy, setBusy] = useState(false)

  if (status === 'signed-in') return <>{children}</>

  // A build with no Supabase project has no accounts to offer, so there is
  // no button that would help. Saying so beats a sign-in that cannot work:
  // see `supabase.ts` for why a build like that is a normal thing to be.
  if (!authIsConfigured()) {
    return (
      <Shell>
        <h1 className="text-xl font-bold text-white">{t(what)}</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          {t(
            'This screen keeps what you put into it in your account, and this build of the site has no accounts set up — so there is nowhere to keep it. Nothing is wrong with your browser.',
          )}
        </p>
      </Shell>
    )
  }

  // Still asking storage and the server. A blank beat is better than a
  // sign-in prompt that vanishes a moment later for somebody already signed
  // in, which is what a page that rendered the door first would do on every
  // single load.
  if (status === 'loading') {
    return (
      <Shell>
        <p className="text-sm text-slate-500">{t('One moment…')}</p>
      </Shell>
    )
  }

  return (
    <Shell>
      <h1 className="text-xl font-bold text-white">{t(what)}</h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-400">{t(why)}</p>
      <p className="mt-3 text-sm leading-relaxed text-slate-400">
        {t(
          'So this one asks you to sign in. What you log is kept in your account instead of in this browser, which means it is still there on your phone, and still there after you clear your cache or replace the laptop.',
        )}
      </p>

      <div className="mt-5">
        <GoogleButton
          busy={busy}
          onClick={() => {
            setBusy(true)
            // Written down before the browser leaves, because Google always
            // returns it to the account page; see `returnTo.ts`.
            rememberReturn(thisPage())
            void signInWithGoogle().finally(() => {
              setBusy(false)
            })
          }}
        />
      </div>
      {error !== null && (
        <p className="mt-3 rounded-md border border-rose-900/60 bg-rose-950/30 px-3 py-2 text-xs text-rose-300">
          {error}
        </p>
      )}

      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        {t(
          'If you have been keeping results in this browser already, they are moved up the first time you sign in. Nothing else on the site asks for an account, and nothing else stores anything on a server.',
        )}
      </p>
      <p className="mt-3 text-xs text-slate-500">
        {t('What the site does with this is in the')}{' '}
        <a
          href="./privacy.html"
          className="underline decoration-slate-700 underline-offset-2 hover:text-slate-300"
        >
          {t('privacy policy')}
        </a>
        {t('.')}
      </p>
    </Shell>
  )
}
