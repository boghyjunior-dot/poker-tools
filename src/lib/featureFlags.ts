/**
 * Pages that are visible while developing but held back from the published
 * site until they are deliberately let out.
 *
 * The rule is the same for all of them: on in the dev server, off in a
 * production build, unless the matching environment variable says otherwise.
 * That way a half-finished page can be worked on and linked from the local
 * menu without appearing on the live site by accident, and shipping it is one
 * variable rather than a code change.
 *
 *     npm run dev                              → visible
 *     npm run build                            → hidden
 *     VITE_PUBLISH_ROADMAP=true npm run build  → published
 */

/** Anything Vite might hand us as `import.meta.env`. */
export interface FlagEnv {
  DEV?: boolean
  [key: string]: unknown
}

/** Environment variables are strings, so accept the usual ways of saying yes. */
function isOn(value: unknown): boolean {
  if (value === true) return true
  if (typeof value !== 'string') return false
  const normalised = value.trim().toLowerCase()
  return normalised === 'true' || normalised === '1' || normalised === 'yes'
}

/**
 * Whether a local-only page should render at all: always while developing,
 * and in a build only when its variable is set.
 *
 * Kept pure and exported so the rule can be tested without running a build.
 */
export function isEnabled(env: FlagEnv, variable: string): boolean {
  return env.DEV === true || isOn(env[variable])
}

/** Whether the page would survive into a published build. */
export function isPublished(env: FlagEnv, variable: string): boolean {
  return isOn(env[variable])
}

/** MDF Practice is available only in the Vite dev server; production builds show "Coming soon". */
export const FEATURE_PRACTICE_ENABLED = import.meta.env.DEV

export const ROADMAP_VARIABLE = 'VITE_PUBLISH_ROADMAP'

/** The Roadmap renders locally, and on the live site only once it is let out. */
export const FEATURE_ROADMAP_ENABLED = isEnabled(import.meta.env, ROADMAP_VARIABLE)

/** True once the Roadmap is set to ship, so the page can stop calling itself local. */
export const FEATURE_ROADMAP_PUBLISHED = isPublished(import.meta.env, ROADMAP_VARIABLE)

export const REVIEW_VARIABLE = 'VITE_PUBLISH_IN_REVIEW'

/**
 * Mystery Bounty and Push or Fold are still being checked, so they run
 * locally and stay off the live site until the review is finished. The Equity
 * Calculator used to sit behind this flag too, and shipped once its review
 * closed.
 */
export const FEATURE_REVIEW_ENABLED = isEnabled(import.meta.env, REVIEW_VARIABLE)

/** True once the tools under review are set to ship. */
export const FEATURE_REVIEW_PUBLISHED = isPublished(import.meta.env, REVIEW_VARIABLE)

export const LAST_LONGER_VARIABLE = 'VITE_PUBLISH_LAST_LONGER'

/**
 * The last longer is held back on its own flag, not the challenge's.
 *
 * It is a side contest that needs somebody to be running it, and the points
 * races do not: shipping the leaderboard should not oblige anybody to have
 * organised a nightly last longer as well.
 */
export const FEATURE_LAST_LONGER_ENABLED = isEnabled(import.meta.env, LAST_LONGER_VARIABLE)

/** True once the last longer is set to ship. */
export const FEATURE_LAST_LONGER_PUBLISHED = isPublished(import.meta.env, LAST_LONGER_VARIABLE)

export const CUTOFF_VARIABLE = 'VITE_PUBLISH_CUTOFF'

/**
 * The cutoff targets are held back on their own flag.
 *
 * Every other panel on the leaderboard reports what happened. This one tells
 * people what to go and do tonight, which is a thing that can be wrong in a
 * way a standings table cannot, so it runs locally until the numbers have
 * been read against a month of real results.
 */
export const FEATURE_CUTOFF_ENABLED = isEnabled(import.meta.env, CUTOFF_VARIABLE)

/** True once the targets are set to ship. */
export const FEATURE_CUTOFF_PUBLISHED = isPublished(import.meta.env, CUTOFF_VARIABLE)

export const CHALLENGE_VARIABLE = 'VITE_PUBLISH_CHALLENGE'

/**
 * The MTT Leaderboard. On, on the live site.
 *
 * It was held back while the standings were a mock field, on the reasoning
 * that a made-up table on a page which asks people for an entry fee is the
 * one thing this must not be. That stopped being true when anybody could
 * start their own leaderboard and every row came from a player entering
 * their own result with a screenshot behind it, so the deploy workflow sets
 * this variable and the three pages ship.
 *
 * The flag stays, because it is still the switch: the pages need a Supabase
 * project with the SQL in supabase/migrations/ run against it, and deleting
 * the line from .github/workflows/static.yml takes them off the site again
 * without touching any code.
 */
export const FEATURE_CHALLENGE_ENABLED = isEnabled(import.meta.env, CHALLENGE_VARIABLE)

/** True once the challenge is set to ship. */
export const FEATURE_CHALLENGE_PUBLISHED = isPublished(import.meta.env, CHALLENGE_VARIABLE)

export const KNOWLEDGE_VARIABLE = 'VITE_PUBLISH_KNOWLEDGE'

/** Preflop Charts and Quiz Me ship together, so they share one variable. */
export const FEATURE_KNOWLEDGE_ENABLED = isEnabled(import.meta.env, KNOWLEDGE_VARIABLE)

/** True once the knowledge tools are set to ship. */
export const FEATURE_KNOWLEDGE_PUBLISHED = isPublished(import.meta.env, KNOWLEDGE_VARIABLE)

export const GRIND_VARIABLE = 'VITE_PUBLISH_GRIND'

/**
 * Grind — Schedule, the Bankroll Tracker and Stats — runs locally until it is
 * deliberately let out.
 *
 * These are the only tools that keep what is put into them, which makes
 * shipping them a different kind of decision from shipping a calculator:
 * once somebody has a year of results in a page, that page cannot quietly
 * change shape or go away. So the four pages share one variable and stay
 * off the live site until that is a promise worth making.
 */
export const FEATURE_GRIND_ENABLED = isEnabled(import.meta.env, GRIND_VARIABLE)

/** True once Grind is set to ship. */
export const FEATURE_GRIND_PUBLISHED = isPublished(import.meta.env, GRIND_VARIABLE)

export const CIRCUIT_VARIABLE = 'VITE_PUBLISH_CIRCUIT'

/**
 * The Circuit runs locally until its economy has been played rather than
 * reasoned about.
 *
 * It is the first page that pays people for using the rest of the site, which
 * makes shipping it a promise about numbers: once somebody has a town and a
 * rank, the price of a dealer school cannot quietly double. The faucet also
 * reaches into tools that are themselves held back — MDF Practice runs only
 * in the dev server, and Push or Fold is still in review — so on the live
 * site there would be one drill paying until those ship.
 */
export const FEATURE_CIRCUIT_ENABLED = isEnabled(import.meta.env, CIRCUIT_VARIABLE)

/** True once The Circuit is set to ship. */
export const FEATURE_CIRCUIT_PUBLISHED = isPublished(import.meta.env, CIRCUIT_VARIABLE)
