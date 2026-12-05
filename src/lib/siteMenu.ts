/**
 * The site's menu, in one place.
 *
 * Two things render it and they must not drift apart: the bar across the top
 * of every page, and the launch page the bar's categories are a shortcut
 * into. When those were two lists, adding a tool meant remembering both, and
 * the one forgotten is the bar — the thing a visitor navigates by.
 *
 * So this is data, not markup: no JSX, no React, which also means the rules
 * below can be tested without rendering anything. Icons are named here and
 * drawn in `components/nav/MenuIcon.tsx`, because an SVG path is a different
 * kind of fact from where a link goes.
 *
 * Four categories, because they answer four different questions: what do I
 * practise, what do I work out, what am I competing in, and what am I keeping
 * a record of. Everything else the suite has — the roadmap, the preflop
 * charts, the quiz, mystery bounty, push or fold, the Circuit — stays one
 * press away in the full toolbox at `home.html`, which the bar links to as
 * well. The categories are the shortcuts, not the inventory.
 */

import {
  FEATURE_CHALLENGE_ENABLED,
  FEATURE_CHALLENGE_PUBLISHED,
  FEATURE_GRIND_ENABLED,
  FEATURE_GRIND_PUBLISHED,
  FEATURE_PRACTICE_ENABLED,
} from './featureFlags'

/** Which drawing to put next to an item. See `MenuIcon`. */
export type IconName =
  | 'mdf'
  | 'practice'
  | 'randomizer'
  | 'leak'
  | 'equity'
  | 'bankroll'
  | 'variance'
  | 'challenge'
  | 'schedule'
  | 'tracker'
  | 'stats'
  | 'toolbox'

export interface MenuItem {
  /** Relative, so the site works from a subdirectory and from `dist`. */
  href: string
  title: string
  /** One line. It has to earn its place in a dropdown, so it is short. */
  blurb: string
  icon: IconName
  /**
   * False leaves the item out of this build entirely.
   *
   * It matches the build rather than taste: a page held back in
   * `vite.config.ts` has no HTML in `dist`, so a link to it from a published
   * bar would be a dead end.
   */
  enabled: boolean
  /** True while the page runs locally but is not on the live site. */
  localOnly: boolean
  /** The page is built and reachable, but says "coming soon" when you get there. */
  comingSoon?: boolean
}

export interface MenuCategory {
  /** Stable handle for the dropdown's aria wiring and the launch page anchor. */
  id: string
  name: string
  /** What the whole category is for, on the launch page. */
  blurb: string
  items: MenuItem[]
}

/**
 * A page held back by a flag, as the menu sees it.
 *
 * Two flags rather than one, and they are not the same question. `enabled`
 * asks whether the page exists in this build at all; `localOnly` is the
 * badge, and is the exact inverse of published — it says the thing you are
 * looking at is one the live site has not got.
 */
function held(enabled: boolean, published: boolean) {
  return { enabled, localOnly: !published }
}

/** A page that always ships. */
const SHIPPED = { enabled: true, localOnly: false }

export const MENU: MenuCategory[] = [
  {
    id: 'tools',
    name: 'Tools',
    blurb: 'Build a range, drill it, and find what is leaking.',
    items: [
      {
        href: './mdf.html',
        title: 'MDF Range Tool',
        blurb: 'Paint a defending range and watch it against the fold target.',
        icon: 'mdf',
        ...SHIPPED,
      },
      {
        href: './practice.html',
        title: 'MDF Practice',
        blurb: 'Defend a range against random bets, street by street, for a score.',
        icon: 'practice',
        // The page is always built; without the flag it is a courteous
        // "coming soon" rather than a missing address, so the link stays.
        ...SHIPPED,
        comingSoon: !FEATURE_PRACTICE_ENABLED,
      },
      {
        href: './randomizer.html',
        title: 'Randomizer',
        blurb: 'A number from 1 to 100, for the mixed branch of a strategy.',
        icon: 'randomizer',
        ...SHIPPED,
      },
      {
        href: './leakfinder.html',
        title: 'Leak Finder',
        blurb: 'Rank the leaks in a tracker export, and watch them close.',
        icon: 'leak',
        ...SHIPPED,
      },
    ],
  },
  {
    id: 'calculators',
    name: 'Calculators',
    blurb: 'Put a number on the spot in front of you.',
    items: [
      {
        href: './equity.html',
        title: 'Equity Calculator',
        blurb: 'How a hand or a range runs against what is up against it.',
        icon: 'equity',
        ...SHIPPED,
      },
      {
        href: './bankroll.html',
        title: 'Bankroll',
        blurb: 'What buy-ins your roll supports, at three levels of risk.',
        icon: 'bankroll',
        ...SHIPPED,
      },
      {
        href: './variance.html',
        title: 'MTT Variance',
        blurb: 'How deep a downswing goes, and how long a sample has to be.',
        icon: 'variance',
        ...SHIPPED,
      },
    ],
  },
  {
    id: 'challenge',
    name: 'Challenge',
    blurb: 'A points race for your own group, run from a shared link.',
    items: [
      {
        href: './leaderboard.html',
        title: 'Tournament Challenge',
        blurb: 'Start a leaderboard or join one. Best ten a month, best fifty a year.',
        icon: 'challenge',
        ...held(FEATURE_CHALLENGE_ENABLED, FEATURE_CHALLENGE_PUBLISHED),
      },
    ],
  },
  {
    id: 'grind',
    name: 'Grind',
    blurb: 'The three tools that keep what you put in them — in this browser, on this device.',
    items: [
      {
        href: './schedule.html',
        title: 'Schedule',
        blurb: 'Tonight’s card, with an alarm before late registration shuts.',
        icon: 'schedule',
        ...held(FEATURE_GRIND_ENABLED, FEATURE_GRIND_PUBLISHED),
      },
      {
        href: './tracker.html',
        title: 'Bankroll Tracker',
        blurb: 'Every result you have logged: profit, ROI, ITM, worst stretch.',
        icon: 'tracker',
        ...held(FEATURE_GRIND_ENABLED, FEATURE_GRIND_PUBLISHED),
      },
      {
        href: './stats.html',
        title: 'Stats',
        blurb: 'The same results read sideways, by stake, room and month.',
        icon: 'stats',
        ...held(FEATURE_GRIND_ENABLED, FEATURE_GRIND_PUBLISHED),
      },
    ],
  },
]

/** Where the rest of the suite lives, for the end of the bar. */
export const ALL_TOOLS: MenuItem = {
  href: './home.html',
  title: 'All tools',
  blurb: 'The full toolbox, including the ones no category above claims.',
  icon: 'toolbox',
  ...SHIPPED,
}

/**
 * The menu as it stands in this build.
 *
 * An item whose page is not in this build is dropped rather than greyed out,
 * and a category left with nothing in it disappears instead of leaving an
 * empty heading behind. Pure, and taking the list as an argument, so the
 * rule can be tested against a made-up menu rather than only this one.
 */
export function visible(menu: MenuCategory[] = MENU): MenuCategory[] {
  return menu
    .map((category) => ({ ...category, items: category.items.filter((item) => item.enabled) }))
    .filter((category) => category.items.length > 0)
}

/** The visible menu for this build, computed once. */
export const VISIBLE_MENU = visible()
