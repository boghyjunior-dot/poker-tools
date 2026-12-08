/**
 * What went wrong with Grind, in words somebody can act on.
 *
 * The suite already has one of these, `explainError` in `challenges.ts`, and
 * this is not it on purpose. That one carries the whole leaderboard
 * vocabulary and sits in a six-hundred-line module the Grind pages have no
 * other reason to load; these four screens would be paying for the scoring
 * rules of a competition they know nothing about. Eight codes in their own
 * file is cheaper and reads better at the call site.
 *
 * Every code here is raised either by `supabase/migrations/0006_grind.sql` or
 * by the store in front of it. Anything else gets the general line, because a
 * message from the network relayed verbatim is a schema-cache sentence nobody
 * can do anything with.
 */

const KNOWN: Record<string, string> = {
  // From 0006. `too_many` is the only one a person can reach by using the
  // app rather than by it being set up wrong.
  not_signed_in: 'You are not signed in any more. Sign in again and your work is still there.',
  too_many: 'That list is as long as it goes. Delete something to add something.',
  bad_record: 'Something in that list is not a record this can store.',
  not_a_list: 'Something in that list is not a record this can store.',
  unknown_store: 'Something in that list is not a record this can store.',
  not_a_backup: 'That file is not a backup this can read.',
  // Raised by the store rather than the database: the SQL has not been run
  // against this project, or this build has no project at all. The likeliest
  // thing to be wrong on a fresh deploy, and the only one with a fix that is
  // not "try again".
  no_grind_tables: 'Grind has not been switched on for this site yet.',
  not_configured: 'Grind needs an account, and this build has none set up.',
}

export const GENERIC_GRIND_ERROR = 'Could not reach your account. Check your connection.'

/**
 * The sentence for whatever was thrown.
 *
 * Matched by substring, like its counterpart in `challenges.ts`, because
 * Postgres wraps a raised exception in its own wording on the way out and the
 * code is in there rather than being the whole of it.
 */
export function explainGrindError(error: unknown): string {
  const message =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : String(error ?? '')
  for (const [code, words] of Object.entries(KNOWN)) {
    if (message.includes(code)) return words
  }
  // Not a code, and not a connection problem either. Nothing in 0006 is
  // granted to anybody but a signed-in account, so this is what an expired
  // token looks like from here — the request went through and the database
  // declined to recognise the caller. Worth its own sentence, because "check
  // your connection" would send somebody to look at their router.
  if (/permission denied/i.test(message)) return KNOWN.not_signed_in
  return GENERIC_GRIND_ERROR
}
