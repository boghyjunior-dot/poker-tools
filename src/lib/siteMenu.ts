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
 * Five categories, because they answer five different questions: what do I
 * practise, what do I work out, what am I learning, what am I competing in,
 * and what am I keeping a record of. The last of those is the only one that
 * asks for an account, because it is the only one that keeps anything.
 *
 * The bar used to be a shortcut rather than an inventory, and the tools it
 * left out sat in the full toolbox at `home.html`. That is no longer the
 * trade: a tool nobody can find from the bar is one most people never learn
 * is there, and Push or Fold and Mystery Bounty had been live for weeks
 * without appearing in it. So every tool is here now, and `home.html` is the
 * same list with room to describe each one properly rather than the only
 * place some of them appear.
 *
 * The Roadmap is the exception, and not a tool: it is the page that says what
 * the rest of these are for.
 */

import {
  FEATURE_CIRCUIT_ENABLED,
  FEATURE_CIRCUIT_PUBLISHED,
  FEATURE_KNOWLEDGE_ENABLED,
  FEATURE_KNOWLEDGE_PUBLISHED,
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
  | 'ranges'
  | 'bounty'
  | 'pushfold'
  | 'charts'
  | 'quiz'
  | 'circuit'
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

/** A page that always ships. */
const SHIPPED = { enabled: true, localOnly: false }

/**
 * A page behind a flag: built locally, in the published site only once its
 * variable is set. Same shape the launch page uses, for the same reason —
 * a link to a page that is not in `dist` is a dead end.
 */
const local = (enabled: boolean, published: boolean) => ({ enabled, localOnly: !published })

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
        href: './bounty.html',
        title: 'Mystery Bounty',
        blurb: 'What an average bounty is worth, and how much wider it lets you call.',
        icon: 'bounty',
        ...SHIPPED,
      },
      {
        href: './pushfold.html',
        title: 'Push or Fold',
        blurb: 'The EV of shoving every hand against the ranges behind you.',
        icon: 'pushfold',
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
    id: 'knowledge',
    name: 'Knowledge',
    // Says what the category is about rather than listing what it does,
    // because what it does changes with the build. Everything here but the
    // Circuit is held back from the live site, where this blurb therefore
    // sits above Ranges on its own — and the old wording promised a test to
    // take and hours to get paid for, neither of which is there. A subject
    // is true whether one tool is showing or four.
    blurb: 'Which hands to play, and from where.',
    items: [
      {
        href: './ranges.html',
        title: 'Ranges',
        blurb: 'Build a range, name it, and use it in every tool that asks for one.',
        icon: 'ranges',
        ...SHIPPED,
      },
      {
        href: './charts.html',
        title: 'Preflop Charts',
        blurb: 'What to open, call and shove from every seat, at every stack.',
        icon: 'charts',
        ...local(FEATURE_KNOWLEDGE_ENABLED, FEATURE_KNOWLEDGE_PUBLISHED),
      },
      {
        href: './quiz.html',
        title: 'Quiz Me',
        blurb: 'The same charts, asked back at you until you stop guessing.',
        icon: 'quiz',
        ...local(FEATURE_KNOWLEDGE_ENABLED, FEATURE_KNOWLEDGE_PUBLISHED),
      },
      {
        // The minigame the drills pay for, so it belongs with the drilling
        // rather than in a category of its own.
        href: './circuit.html',
        title: 'The Circuit',
        blurb: 'Work the tables up from a home game, paid for by the drills you do.',
        icon: 'circuit',
        ...local(FEATURE_CIRCUIT_ENABLED, FEATURE_CIRCUIT_PUBLISHED),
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
        ...SHIPPED,
      },
    ],
  },
  {
    id: 'grind',
    name: 'Grind',
    blurb: 'The tools that keep what you put in them — in your account, on every device.',
    items: [
      {
        href: './schedule.html',
        title: 'Schedule',
        blurb: 'Tonight’s card, with an alarm before late registration shuts.',
        icon: 'schedule',
        ...SHIPPED,
      },
      {
        href: './tracker.html',
        title: 'Bankroll Tracker',
        blurb: 'Every result you have logged: profit, ROI, ITM, worst stretch.',
        icon: 'tracker',
        ...SHIPPED,
      },
      {
        href: './stats.html',
        title: 'Stats',
        blurb: 'The same results read sideways, by stake, room and month.',
        icon: 'stats',
        ...SHIPPED,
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
