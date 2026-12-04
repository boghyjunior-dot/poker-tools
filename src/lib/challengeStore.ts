/**
 * The database calls behind the leaderboards, and nothing else.
 *
 * Thin on purpose. What a player may read or write is decided by the
 * database — row-level security and three functions, all in
 * `supabase/migrations/0001_mtt_leaderboard.sql` — and not by anything in
 * this file, which ships to the browser and can be bypassed by anybody with
 * the developer tools open. So nothing here checks permissions: it asks,
 * and reports what the database said. The rules worth testing are in
 * `challenges.ts`, where they can be tested without a network.
 *
 * Every function throws an `Error` on failure. The pages hand it to
 * `explainError`, which turns the handful of codes the database raises on
 * purpose into sentences and everything else into one generic line.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { loadSupabase } from './supabase'
import {
  parseChallenge,
  parseInvite,
  parseMember,
  parseResult,
  parseRows,
  proofPath,
  tidy,
  type Challenge,
  type ChallengeDraft,
  type ChallengeMember,
  type InvitePreview,
  type ResultInput,
  type SubmittedResult,
} from './challenges'
import type { PreparedProof } from './proofImage'

const BUCKET = 'proofs'

/** How long a link to a screenshot works for. Long enough to look at it. */
const PROOF_LINK_SECONDS = 300

/** The storage API takes a list; this keeps any one request a sane size. */
const REMOVE_BATCH = 100

const CHALLENGE_COLUMNS =
  'id, owner_id, name, description, visibility, invite_code, created_at, challenge_members(count)'

async function client(): Promise<SupabaseClient> {
  const supabase = await loadSupabase()
  if (supabase === null) throw new Error('not_configured')
  return supabase
}

/**
 * The error the API handed back, as something throwable.
 *
 * The one translation done here: a table or function the API has never heard
 * of means the SQL has not been run against this project, which is a
 * different thing to tell somebody than "try again".
 */
function failure(error: { message?: string; code?: string }): Error {
  const code = error.code ?? ''
  const message = error.message ?? ''
  const missing =
    code === '42P01' ||
    code === '42883' ||
    code === 'PGRST202' ||
    code === 'PGRST205' ||
    /could not find the (table|function)/i.test(message) ||
    /bucket not found/i.test(message)
  return new Error(missing ? 'not_set_up' : message || 'unknown')
}

// ----------------------------------------------------------------- reading --

/** Public leaderboards, newest first. Readable signed out. */
export async function listPublic(limit = 50): Promise<Challenge[]> {
  const supabase = await client()
  const { data, error } = await supabase
    .from('challenges')
    .select(CHALLENGE_COLUMNS)
    .eq('visibility', 'public')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw failure(error)
  return parseRows(data, parseChallenge)
}

/** The leaderboards this player is in, their own included. */
export async function listMine(userId: string): Promise<Challenge[]> {
  const supabase = await client()
  const joined = await supabase.from('challenge_members').select('challenge_id').eq('user_id', userId)
  if (joined.error) throw failure(joined.error)
  const ids = (joined.data ?? [])
    .map((row) => (row as { challenge_id?: unknown }).challenge_id)
    .filter((id): id is string => typeof id === 'string')
  if (ids.length === 0) return []

  const { data, error } = await supabase
    .from('challenges')
    .select(CHALLENGE_COLUMNS)
    .in('id', ids)
    .order('created_at', { ascending: false })
  if (error) throw failure(error)
  return parseRows(data, parseChallenge)
}

export interface LoadedChallenge {
  challenge: Challenge
  members: ChallengeMember[]
  results: SubmittedResult[]
}

/**
 * One leaderboard with everybody and everything in it.
 *
 * Null when the database returns no row, which is what it does both for a
 * leaderboard that does not exist and for a private one this visitor may
 * not see. The two are indistinguishable on purpose: telling them apart
 * would confirm that a private leaderboard exists to anybody who guessed
 * its id.
 */
export async function loadChallenge(id: string): Promise<LoadedChallenge | null> {
  const supabase = await client()
  const found = await supabase.from('challenges').select(CHALLENGE_COLUMNS).eq('id', id).maybeSingle()
  if (found.error) throw failure(found.error)
  const challenge = parseChallenge(found.data)
  if (challenge === null) return null

  const [members, results] = await Promise.all([
    supabase
      .from('challenge_members')
      .select('challenge_id, user_id, display_name, joined_at')
      .eq('challenge_id', id)
      .order('joined_at', { ascending: true }),
    supabase
      .from('challenge_results')
      .select(
        'id, challenge_id, user_id, played_on, event, site, entrants, place, buy_in, bounties, cashed, proof_path, created_at',
      )
      .eq('challenge_id', id)
      .order('played_on', { ascending: false })
      // Far above anything a leaderboard of 500 players best-of-fifty needs
      // to draw, and a ceiling on what one page load can ask for.
      .limit(20_000),
  ])
  if (members.error) throw failure(members.error)
  if (results.error) throw failure(results.error)

  return {
    challenge,
    members: parseRows(members.data, parseMember),
    results: parseRows(results.data, parseResult),
  }
}

/** What an invite link shows somebody who is not in yet. Null on a bad code. */
export async function peekInvite(id: string, inviteCode: string): Promise<InvitePreview | null> {
  const supabase = await client()
  const { data, error } = await supabase.rpc('challenge_invite', {
    p_challenge: id,
    p_invite_code: inviteCode,
  })
  if (error) throw failure(error)
  return parseRows(data, parseInvite)[0] ?? null
}

// ------------------------------------------------------ starting and joining --

/** Start a leaderboard. The organiser is its first player. Returns its id. */
export async function createChallenge(draft: ChallengeDraft): Promise<string> {
  const supabase = await client()
  const { data, error } = await supabase.rpc('create_challenge', {
    p_name: tidy(draft.name),
    p_description: draft.description.trim(),
    p_visibility: draft.visibility,
    p_display_name: tidy(draft.displayName),
  })
  if (error) throw failure(error)
  if (typeof data !== 'string') throw new Error('unknown')
  return data
}

export async function joinChallenge(
  id: string,
  displayName: string,
  inviteCode: string | null,
): Promise<void> {
  const supabase = await client()
  const { error } = await supabase.rpc('join_challenge', {
    p_challenge: id,
    p_display_name: tidy(displayName),
    p_invite_code: inviteCode,
  })
  if (error) throw failure(error)
}

// ------------------------------------------------------------- screenshots --

async function removeProofs(supabase: SupabaseClient, paths: readonly string[]): Promise<void> {
  for (let start = 0; start < paths.length; start += REMOVE_BATCH) {
    // Best effort. A screenshot that outlives its result is a file nobody
    // can reach — nothing links to it and the bucket is private — whereas
    // refusing to delete a result because its picture would not go would
    // leave a player unable to take back their own mistake.
    await supabase.storage
      .from(BUCKET)
      .remove(paths.slice(start, start + REMOVE_BATCH))
      .catch(() => undefined)
  }
}

async function proofPathsOf(
  supabase: SupabaseClient,
  challengeId: string,
  userId?: string,
): Promise<string[]> {
  let query = supabase.from('challenge_results').select('proof_path').eq('challenge_id', challengeId)
  if (userId !== undefined) query = query.eq('user_id', userId)
  const { data, error } = await query
  if (error) throw failure(error)
  return (data ?? [])
    .map((row) => (row as { proof_path?: unknown }).proof_path)
    .filter((path): path is string => typeof path === 'string' && path !== '')
}

/**
 * A short-lived link to one screenshot.
 *
 * The bucket is private, so there is no address to hand out; the storage
 * service signs one that works for a few minutes, and only for somebody its
 * rules let read the file — which is the members of that leaderboard.
 */
export async function proofUrl(path: string): Promise<string> {
  const supabase = await client()
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, PROOF_LINK_SECONDS)
  if (error) throw failure(error)
  return data.signedUrl
}

// ----------------------------------------------------------------- results --

/**
 * Store a result: the screenshot first, then the row that points at it.
 *
 * In that order so a row can never exist without its proof. If the row is
 * then refused, the screenshot is taken back out rather than left behind.
 */
export async function submitResult(
  challengeId: string,
  userId: string,
  input: ResultInput,
  proof: PreparedProof,
): Promise<void> {
  const supabase = await client()
  const id = crypto.randomUUID()
  const path = proofPath(challengeId, userId, id, proof.extension)

  const uploaded = await supabase.storage
    .from(BUCKET)
    .upload(path, proof.blob, { contentType: proof.contentType, upsert: false })
  if (uploaded.error) throw failure(uploaded.error)

  const { error } = await supabase.from('challenge_results').insert({
    id,
    challenge_id: challengeId,
    user_id: userId,
    played_on: input.playedOn,
    event: input.event,
    site: input.site,
    entrants: input.entrants,
    place: input.place,
    buy_in: input.buyIn,
    bounties: input.bounties,
    cashed: input.cashed,
    proof_path: path,
  })
  if (error) {
    await removeProofs(supabase, [path])
    throw failure(error)
  }
}

/** Take a result off the board, and its screenshot with it. */
export async function removeResult(result: SubmittedResult): Promise<void> {
  const supabase = await client()
  // The picture first, while the rules still let this player reach it.
  if (result.proofPath !== '') await removeProofs(supabase, [result.proofPath])
  const { data, error } = await supabase
    .from('challenge_results')
    .delete()
    .eq('id', result.id)
    .select('id')
  if (error) throw failure(error)
  // Row-level security does not refuse a delete it will not allow; it just
  // deletes nothing. Saying "removed" then would be a lie.
  if ((data ?? []).length === 0) throw new Error('not_allowed')
}

// ------------------------------------------------------- leaving and ending --

/**
 * Take a player out of a leaderboard: themselves leaving, or the organiser
 * removing somebody. Their results go with them, which the database does;
 * their screenshots go first, which it cannot.
 */
export async function removeMember(challengeId: string, userId: string): Promise<void> {
  const supabase = await client()
  await removeProofs(supabase, await proofPathsOf(supabase, challengeId, userId))
  const { data, error } = await supabase
    .from('challenge_members')
    .delete()
    .eq('challenge_id', challengeId)
    .eq('user_id', userId)
    .select('user_id')
  if (error) throw failure(error)
  if ((data ?? []).length === 0) throw new Error('not_allowed')
}

/** End a leaderboard for everybody. Only its organiser's request succeeds. */
export async function deleteChallenge(challengeId: string): Promise<void> {
  const supabase = await client()
  await removeProofs(supabase, await proofPathsOf(supabase, challengeId))
  const { data, error } = await supabase.from('challenges').delete().eq('id', challengeId).select('id')
  if (error) throw failure(error)
  if ((data ?? []).length === 0) throw new Error('not_allowed')
}
