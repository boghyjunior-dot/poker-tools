/**
 * The drawings for the menu, one per item in `lib/siteMenu.ts`.
 *
 * They are the same marks the toolbox at `home.html` uses, lifted out so the
 * bar and the launch page do not invent a second visual language for the same
 * tools — a tool recognised by its icon in one place and not in another is
 * worse than no icon at all.
 *
 * The size comes from the caller, since the bar wants them small and the
 * launch page wants them big, and `currentColor` means a card hovering
 * brightens its icon with its text rather than through a second rule.
 */

import type { IconName } from '../../lib/siteMenu'

/** Shared geometry. Stroked, round joins, 24-unit box. */
const LINE = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

const SHAPES: Record<IconName, React.ReactNode> = {
  // Two cards, one behind the other: a range on a grid.
  mdf: (
    <>
      <rect x="3" y="3" width="11" height="15" rx="2" />
      <path d="M7 7h3M7 10h3M7 13h1" />
      <rect x="10" y="6" width="11" height="15" rx="2" className="fill-slate-900" />
      <path d="M14 10h3M14 13h3M14 16h1" />
    </>
  ),
  // A target: the drill scores how close you got.
  practice: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
    </>
  ),
  // A die.
  randomizer: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <circle cx="8.5" cy="8.5" r="1.25" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="8.5" r="1.25" fill="currentColor" stroke="none" />
      <circle cx="8.5" cy="15.5" r="1.25" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="15.5" r="1.25" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none" />
    </>
  ),
  // A magnifier over a plus: looking for what to fix.
  leak: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5 21 21" />
      <path d="M8 10.5h5M10.5 8v5" />
    </>
  ),
  // Bars of unequal height: this hand against that range.
  equity: (
    <>
      <path d="M4 19V5" />
      <path d="M4 19h16" />
      <path d="M8 17V11" />
      <path d="M12 17V7" />
      <path d="M16 17v-4" />
    </>
  ),
  // A stack of chips.
  bankroll: (
    <>
      <ellipse cx="12" cy="6" rx="7" ry="2.5" />
      <path d="M5 6v4c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6" />
      <path d="M5 10v4c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-4" />
      <path d="M5 14v4c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-4" />
    </>
  ),
  // Two runs of the same win rate, diverging.
  variance: (
    <>
      <path d="M3 20V4" />
      <path d="M3 20h18" />
      <path d="M6 15c2.5 0 3-7 5.5-7S15 17 18 17" />
      <path d="M6 10c2.5 0 3.5 3 5.5 3s3.5-8 6.5-8" strokeOpacity="0.45" />
    </>
  ),
  // A trophy.
  challenge: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
      <path d="M8 5.5H5.5a2.5 2.5 0 0 0 2.5 2.5M16 5.5h2.5A2.5 2.5 0 0 1 16 8" />
      <path d="M12 13v4" />
      <path d="M9 20h6M10 17h4l.6 3h-5.2l.6-3Z" />
    </>
  ),
  // A calendar with tonight circled.
  schedule: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
      <circle cx="12" cy="15" r="2.5" />
    </>
  ),
  // A line that has been somewhere.
  tracker: (
    <>
      <path d="M4 19V5" />
      <path d="M4 19h16" />
      <path d="M7 15l4-5 3 3 5-7" />
    </>
  ),
  // The same results, in columns.
  stats: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  // A hand matrix: the grid a range is painted on.
  ranges: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
    </>
  ),
  // A sealed envelope: the bounty you do not know the size of.
  bounty: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7.5 12 13l9-5.5" />
      <path d="M12 16.5v2M12 20.5v.01" strokeOpacity="0.5" />
    </>
  ),
  // All of it forward, or none of it.
  pushfold: (
    <>
      <path d="M12 3v11" />
      <path d="M8 7l4-4 4 4" />
      <path d="M4 17h16" />
      <path d="M7 21h10" strokeOpacity="0.45" />
    </>
  ),
  // A chart on a page.
  charts: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M8 8h8M8 12h8M8 16h4" />
    </>
  ),
  // Asked back at you.
  quiz: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.1 2.4c-.6.2-1 .8-1 1.4v.5" />
      <path d="M12 17v.01" />
    </>
  ),
  // A circuit of tables.
  circuit: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="3.5" r="1.6" />
      <circle cx="20.5" cy="12" r="1.6" />
      <circle cx="12" cy="20.5" r="1.6" />
      <circle cx="3.5" cy="12" r="1.6" />
    </>
  ),
  // A toolbox, for the rest of the suite.
  toolbox: (
    <>
      <rect x="2.5" y="7.5" width="19" height="13" rx="2" />
      <path d="M8.5 7.5V5.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2" />
      <path d="M2.5 13h19" />
      <path d="M9.5 11.5v3M14.5 11.5v3" />
    </>
  ),
}

export function MenuIcon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
  return (
    <svg {...LINE} className={className} aria-hidden>
      {SHAPES[name]}
    </svg>
  )
}
