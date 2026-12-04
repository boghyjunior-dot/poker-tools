/**
 * The database calls behind player profiles, and nothing else.
 *
 * Thin, like `challengeStore.ts`, and for the same reason: what anybody may
 * read or write is decided by row-level security in
 * `supabase/migrations/0002_player_profiles.sql`, not by this file, which
 * ships to the browser and can be bypassed by anybody with the developer
 * tools open. The rules worth testing are in `profiles.ts`, where they can
 * be tested without a network.
 *
 * One thing here is deliberate and worth not undoing. Reading profiles never
 * fails a page: if 0002 has not been run, or the request simply does not
 * come back, `loadProfiles` returns an empty list rather than throwing. A
 * leaderboard whose standings refuse to draw because nobody has uploaded a
 * picture would be a worse bug than a leaderboard of initials, and initials
 * are exactly what the table has always drawn for a player without a
 * profile. Writing is the opposite: if a save fails the player has to be
 * told, so those throw.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { loadSupabase, supabaseUrl } from './supabase'
import { failureWith, type ApiError } from './supabaseError'
import {
  AVATAR_BUCKET,
  avatarObjectPath,
  avatarPublicUrl,
  parseProfile,
  tidyQuote,
  QUOTE_MAX_LENGTH,
  type PlayerProfile,
} from './profiles'
import type { PreparedAvatar } from './avatarImage'

const COLUMNS = 'user_id, quote, avatar_path'

/** How many accounts one request will ask about. Far above a full board. */
const LOOKUP_LIMIT = 500

async function client(): Promise<SupabaseClient> {
  const supabase = await loadSupabase()
  if (supabase === null) throw new Error('not_configured')
  return supabase
}

function failure(error: ApiError): Error {
  return failureWith(error, 'no_profile_table')
}

// ----------------------------------------------------------------- reading --

/**
 * One profile, or null when that account has not written one.
 *
 * Throws, unlike `loadProfiles`: this is what the editor loads to show
 * somebody their own quote, and silently showing them a blank where their
 * line should be would invite them to type it again.
 */
export async function loadProfile(userId: string): Promise<PlayerProfile | null> {
  const supabase = await client()
  const { data, error } = await supabase
    .from('profiles')
    .select(COLUMNS)
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw failure(error)
  return parseProfile(data)
}

/**
 * The profiles for a list of accounts. Never throws; see the module note.
 *
 * Rows that do not parse are dropped rather than failing the batch, and
 * accounts with no row simply do not appear — `cardsFor` treats both the
 * same way, as a player who has not written a profile.
 */
export async function loadProfiles(
  userIds: readonly string[],
): Promise<PlayerProfile[]> {
  const ids = [...new Set(userIds)].slice(0, LOOKUP_LIMIT)
  if (ids.length === 0) return []

  try {
    const supabase = await client()
    const { data, error } = await supabase.from('profiles').select(COLUMNS).in('user_id', ids)
    if (error) return []
    if (!Array.isArray(data)) return []
    return data
      .map((row) => parseProfile(row))
      .filter((profile): profile is PlayerProfile => profile !== null)
  } catch {
    return []
  }
}

/** The address of this profile's picture, or nothing. */
export function profileAvatarUrl(profile: PlayerProfile | null): string | undefined {
  if (profile === null) return undefined
  return avatarPublicUrl(supabaseUrl(), profile.avatarPath)
}

// ----------------------------------------------------------------- writing --

/**
 * Write the fields of a profile, creating the row if there is none.
 *
 * An upsert rather than an insert-then-update because a profile has exactly
 * one row per account, keyed by the account, and the first save and the
 * tenth are the same operation.
 */
async function upsert(
  supabase: SupabaseClient,
  userId: string,
  fields: { quote?: string; avatar_path?: string },
): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .upsert({ user_id: userId, ...fields }, { onConflict: 'user_id' })
  if (error) throw failure(error)
}

/** Save their line. Tidied and cut here as well as in the database. */
export async function saveQuote(userId: string, quote: string): Promise<void> {
  const supabase = await client()
  await upsert(supabase, userId, { quote: tidyQuote(quote).slice(0, QUOTE_MAX_LENGTH) })
}

async function removeAvatars(supabase: SupabaseClient, paths: readonly string[]): Promise<void> {
  const real = paths.filter((path) => path !== '')
  if (real.length === 0) return
  // Best effort. A picture that outlives the row pointing at it is a file in
  // a bucket that nothing links to, whereas refusing to change somebody's
  // avatar because the old one would not delete would leave them stuck with
  // a face they have replaced.
  await supabase.storage
    .from(AVATAR_BUCKET)
    .remove([...real])
    .catch(() => undefined)
}

/**
 * Store a new picture: upload first, then point the row at it.
 *
 * That order so the row never names a file that is not there. The previous
 * picture goes afterwards, once the row no longer refers to it — if that
 * delete is what fails, the player still has the avatar they asked for.
 *
 * Returns the stored path, so the caller can show the new picture without
 * re-reading the row.
 */
export async function saveAvatar(
  userId: string,
  prepared: PreparedAvatar,
  previousPath = '',
): Promise<string> {
  const supabase = await client()
  const path = avatarObjectPath(userId, prepared.extension, crypto.randomUUID())

  const uploaded = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, prepared.blob, { contentType: prepared.contentType, upsert: false })
  if (uploaded.error) throw failure(uploaded.error)

  try {
    await upsert(supabase, userId, { avatar_path: path })
  } catch (error) {
    // The row still names the old picture, so the new one is unreachable.
    await removeAvatars(supabase, [path])
    throw error
  }

  if (previousPath !== path) await removeAvatars(supabase, [previousPath])
  return path
}

/** Go back to initials. The row is kept; only the picture goes. */
export async function clearAvatar(userId: string, previousPath = ''): Promise<void> {
  const supabase = await client()
  await upsert(supabase, userId, { avatar_path: '' })
  await removeAvatars(supabase, [previousPath])
}
