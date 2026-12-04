import { useT } from '../../lib/i18n'
import { BackToMenu } from '../BackToMenu'
import { LocalOnlyBanner } from '../LocalOnlyBanner'
import { FEATURE_GRIND_PUBLISHED, GRIND_VARIABLE } from '../../lib/featureFlags'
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
 * on a static site. That reasoning did not hold: the database is IndexedDB,
 * which is the visitor's own browser wherever the page was served from, and
 * the published tools had been keeping work in browser storage all along. It
 * was renamed on the way in because every field in it is a tournament's —
 * buy-in, bounties, ITM, finishing position — and "cash" means the other game.
 *
 * What did not change is where the data is: in one browser, on one device,
 * uploaded nowhere. The page says so in plain words, because somebody is
 * going to put a year of results in here.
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
]

export function GrindHome() {
  const t = useT()

  return (
    <div className="min-h-screen px-4 py-6">
      <div className="mx-auto w-full max-w-3xl">
        <BackToMenu href="./home.html" className="mb-3" />
        <LocalOnlyBanner published={FEATURE_GRIND_PUBLISHED} variable={GRIND_VARIABLE} className="mb-4" />
        <header className="mb-8">
          <h1 className="text-4xl font-bold text-white">{t('Grind')}</h1>
          <p className="mt-2 max-w-xl text-sm text-slate-400">
            {t(
              'Your tournament schedule, your results, and what they add up to — kept in this browser, on this device.',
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

        <section className="mt-8 rounded-lg border border-slate-800 bg-slate-950/50 p-4">
          <h2 className="text-sm font-semibold text-slate-200">{t('Where this is kept')}</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
            {t(
              'Everything you put in here is stored by your own browser, on this device. It is not uploaded anywhere, and it does not follow you to another phone or computer.',
            )}
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-500">
            {t(
              'That also means clearing this site’s data in your browser deletes it, with nobody to ask for it back. The backup below is the only copy that is not in this browser, so take one now and then.',
            )}
          </p>
        </section>

        <BackupPanel />

        <Footer />
      </div>
    </div>
  )
}
