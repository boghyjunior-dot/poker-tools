import { useState } from 'react'
import { useT } from '../../lib/i18n'
import { signInWithGoogle, useAuth } from '../../lib/auth'
import { authIsConfigured } from '../../lib/supabase'
import { rememberReturn, thisPage } from '../../lib/returnTo'
import { GoogleButton } from '../auth/GoogleButton'
import { BackToMenu } from '../BackToMenu'
import { Footer } from '../Footer'
import { BackupPanel } from '../session/BackupPanel'

/**
 * The front door of Grind: Schedule, the Bankroll Tracker and Stats.
 *
 * These three are the only tools on the site that keep anything. A calculator
 * answers a question and forgets it; a schedule you mark up and a results log
 * you build over a year are a database, and a database is a thing that can be
 * lost, backed up and moved. So they get a front door of their own, and the
 * backup panel lives on it rather than inside any one of them.
 *
 * This used to be a separate app called Snap Cash, run locally on its own
 * port and never deployed, on the reasoning that a database should not live
 * on a static site. That reasoning did not hold: the published tools had been
 * keeping work in browser storage all along. It was renamed on the way in
 * because every field in it is a tournament's — buy-in, bounties, ITM,
 * finishing position — and "cash" means the other game.
 *
 * What did change, and what shipping these pages was waiting on, is where the
 * data goes. IndexedDB is one browser on one device, and a year of results
 * that a cleared cache can take is not something to invite anybody to build.
 * So Grind asks for an account and keeps the four lists in it — and the
 * backup panel below is still here, because the one copy that is not on
 * somebody else's computer is worth having too.
 */

interface Tool {
  href: string
  title: string
  description: string
  icon: React.ReactNode
}

function ScheduleIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-6 w-6">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
      <circle cx="12" cy="15" r="2.5" />
    </svg>
  )
}

function StatsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-6 w-6">
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </svg>
  )
}

function TrackerIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-6 w-6">
      <path d="M4 19V5" />
      <path d="M4 19h16" />
      <path d="M7 15l4-5 3 3 5-7" />
    </svg>
  )
}

function RangesIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-6 w-6">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
    </svg>
  )
}

const TOOLS: Tool[] = [
  {
    href: './schedule.html',
    title: 'Schedule',
    description:
      'Tonight’s card: what you are playing, what you have passed on, and an alarm before late registration shuts.',
    icon: <ScheduleIcon />,
  },
  {
    href: './tracker.html',
    title: 'Bankroll Tracker',
    description:
      'Every result you have logged, and what it adds up to — profit, ROI, ITM, and the worst stretch you have sat through.',
    icon: <TrackerIcon />,
  },
  {
    href: './stats.html',
    title: 'Stats',
    description:
      'The same results read sideways: which stakes you are beating, which rooms earn their hours, and how this month compares.',
    icon: <StatsIcon />,
  },
  {
    href: './ranges.html',
    title: 'Ranges',
    description:
      'Your own hand ranges, painted or typed, saved under a name and offered in every tool on the site that asks for one.',
    icon: <RangesIcon />,
  },
]

/**
 * The way in, for somebody who is not signed in yet.
 *
 * On this page rather than in front of it, because the cards above it are the
 * answer to "what is Grind" and that question is worth answering before the
 * one about an account. The three screens themselves are behind
 * `SignInRequired`, which says the same thing again at the door.
 */
function SignIn() {
  const t = useT()
  const [busy, setBusy] = useState(false)

  if (!authIsConfigured()) {
    return (
      <section className="mt-8 rounded-lg border border-slate-800 bg-slate-950/50 p-4">
        <h2 className="text-sm font-semibold text-slate-200">{t('Where this is kept')}</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
          {t(
            'These three keep what you put into them in your account, and this build of the site has no accounts set up — so there is nowhere to keep it.',
          )}
        </p>
      </section>
    )
  }

  return (
    <section className="mt-8 rounded-lg border border-slate-800 bg-slate-950/50 p-5">
      <h2 className="text-sm font-semibold text-slate-200">{t('Sign in to use these')}</h2>
      <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-slate-500">
        {t(
          'These are the only tools on the site that keep anything, and what they keep — a schedule you mark up, a results log built over a year — is worth more than the browser it was typed into. So it goes in your account instead: the same list on your phone as on this screen, and still there after you clear your cache.',
        )}
      </p>
      <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-slate-500">
        {t(
          'If you have been keeping results in this browser already, they are moved up the first time you sign in. Nothing else on the site asks for an account.',
        )}
      </p>
      <div className="mt-4">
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
      </div>
    </section>
  )
}

export function GrindHome() {
  const t = useT()
  // Read rather than asserted: this page is in front of the door, not behind
  // it, so a signed-out visitor is the normal case here.
  const { status, user } = useAuth()
  const signedIn = status === 'signed-in'

  return (
    <div className="min-h-screen px-4 py-6">
      <div className="mx-auto w-full max-w-3xl">
        <BackToMenu href="./home.html" className="mb-3" />
        <header className="mb-8">
          <h1 className="text-4xl font-bold text-white">{t('Grind')}</h1>
          <p className="mt-2 max-w-xl text-sm text-slate-400">
            {t(
              'Your tournament schedule, your results, and what they add up to — kept in your account, so they are the same on every device you open them on.',
            )}
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((tool) => (
            <a
              key={tool.href}
              href={tool.href}
              className="group rounded-xl border border-slate-800 bg-slate-900/60 p-5 transition-colors hover:border-indigo-600/70 hover:bg-slate-900"
            >
              <span className="flex items-center gap-3 text-indigo-400">
                {tool.icon}
                <span className="text-lg font-semibold text-white">{t(tool.title)}</span>
              </span>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{t(tool.description)}</p>
            </a>
          ))}
        </div>

        {/* Only while developing. The demo page writes six months of invented
            results into the same stores as real ones, and it is not built for
            the live site at all — so on a published page this would be a link
            to nothing, offering to do something nobody should do by accident. */}
        {import.meta.env.DEV && (
          <p className="mt-4 text-[13px] text-slate-500">
            {t('Nothing logged yet?')}{' '}
            <a
              href="./demo.html"
              className="font-medium text-indigo-400 underline-offset-2 hover:underline"
            >
              {t('Fill it with demo data')}
            </a>{' '}
            {t('to see what the pages look like with six months behind them.')}
          </p>
        )}

        {/* Both of these need an account to say anything true, and the backup
            panel needs one to read at all, so a visitor gets the way in
            instead. */}
        {signedIn ? (
          <>
            <section className="mt-8 rounded-lg border border-slate-800 bg-slate-950/50 p-4">
              <h2 className="text-sm font-semibold text-slate-200">{t('Where this is kept')}</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
                {t(
                  'Everything you put in here is stored against your account, {email}, and is readable by nobody else. Clearing your browser’s data no longer takes it with it, and it is the same list on your phone as on this screen.',
                  { email: user?.email ?? '' },
                )}
              </p>
              <p className="mt-2 text-[13px] leading-relaxed text-slate-500">
                {t(
                  'Grind is the only part of this site that stores anything away from your own machine. Every other tool still works out its answer in the browser and forgets it, signed in or not.',
                )}
              </p>
              <p className="mt-2 text-[13px] leading-relaxed text-slate-500">
                {t(
                  'A backup is still worth taking. It is the one copy that is neither in this browser nor on somebody else’s computer, and it is also how you would move a results log somewhere this site is not.',
                )}
              </p>
            </section>

            <BackupPanel />
          </>
        ) : (
          <SignIn />
        )}

        <Footer />
      </div>
    </div>
  )
}
