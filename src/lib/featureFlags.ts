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

/*
 * Three pages shared a flag here, VITE_PUBLISH_IN_REVIEW, and none do now.
 *
 * It was never about whether a page was finished. All three — the Equity
 * Calculator, Push or Fold and Mystery Bounty — worked from the day they
 * were written; what they were waiting on was somebody reading their output
 * against something other than the reasoning that produced it. A calculator
 * that is confidently wrong is worse than one that is missing, because the
 * number it hands you goes into a decision at a table and nothing about the
 * page suggests checking it.
 *
 * Each left as its own review closed, which is why the variable outlived two
 * of them. With the last one out, the flag would only be a switch nobody can
 * throw, so it is gone rather than kept for the next page that wants one.
 */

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

/*
 * The MTT Leaderboard had a flag here, VITE_PUBLISH_CHALLENGE, and no longer
 * does. It was held back while the standings were a mock field, on the
 * reasoning that a made-up table on a page which asks people for an entry
 * fee is the one thing this must not be. That stopped being true once
 * anybody could start their own leaderboard and every row came from a player
 * entering their own result with a screenshot behind it.
 *
 * A flag that is set in the only build that matters is not a switch, it is a
 * lie told to the dev server: every one of those pages went on saying "local
 * only" while it was live. So the pages ship like any other, and what they
 * still need — a Supabase project with the SQL in supabase/migrations/ run
 * against it — they say for themselves when it is missing.
 */

export const KNOWLEDGE_VARIABLE = 'VITE_PUBLISH_KNOWLEDGE'

/*
 * This held Preflop Charts as well, and holds only Quiz Me now.
 *
 * They shared it because they were written together, which is a reason for
 * one commit and not for one switch. The charts are a reference you read and
 * now build yourself; the quiz is a drill that marks you and pays EV for
 * being right, and that second thing is the one still worth a look before it
 * is on the live site.
 */
export const FEATURE_KNOWLEDGE_ENABLED = isEnabled(import.meta.env, KNOWLEDGE_VARIABLE)

/** True once Quiz Me is set to ship. */
export const FEATURE_KNOWLEDGE_PUBLISHED = isPublished(import.meta.env, KNOWLEDGE_VARIABLE)

/*
 * Grind — the front door, Schedule, the Bankroll Tracker and Stats — had a
 * flag here, VITE_PUBLISH_GRIND, and no longer does.
 *
 * It was held back because these are the only tools that keep what is put
 * into them, which makes shipping them a different kind of decision from
 * shipping a calculator: once somebody has a year of results in a page, that
 * page cannot quietly change shape or go away. And the only place those
 * results went was one browser's IndexedDB — one device deep, gone with a
 * cleared cache. Inviting anybody to build a year of evenings into that was
 * the promise not worth making.
 *
 * What changed is not the confidence, it is the storage. The four pages ask
 * for an account and keep their lists in it; see
 * supabase/migrations/0006_grind.sql. So they ship like any other page, and
 * what they still need — a Supabase project with that SQL run against it —
 * they say for themselves when it is missing, the same way the leaderboard
 * does.
 */

export const CIRCUIT_VARIABLE = 'VITE_PUBLISH_CIRCUIT'

/**
 * The Circuit runs locally until its economy has been played rather than
 * reasoned about.
 *
 * It is the first page that pays people for using the rest of the site, which
 * makes shipping it a promise about numbers: once somebody has a town and a
 * rank, the price of a dealer school cannot quietly double. The faucet also
 * reaches into a tool that is itself held back — MDF Practice runs only in
 * the dev server — so on the live site there would be fewer drills paying
 * than the page implies. Push or Fold was the other one, until it shipped.
 */
export const FEATURE_CIRCUIT_ENABLED = isEnabled(import.meta.env, CIRCUIT_VARIABLE)

/** True once The Circuit is set to ship. */
export const FEATURE_CIRCUIT_PUBLISHED = isPublished(import.meta.env, CIRCUIT_VARIABLE)
