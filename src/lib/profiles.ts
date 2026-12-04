/**
 * The profile a player writes for themselves: a picture and one line.
 *
 * `playerProfiles.ts` already describes what a leaderboard draws — a
 * `PlayerCard` of name, description and optional avatar — and it was built
 * for cards written by hand into the repository. This module is where those
 * cards come from once the players write their own: it parses the rows, and
 * turns a membership list plus a pile of profiles into exactly the cards the
 * table already knows how to render.
 *
 * Everything here is pure. The network lives in `profileStore.ts`, and the
 * rules below are repeated in `supabase/migrations/0002_player_profiles.sql`
 * on purpose: the database is what enforces them, and these exist so a form
 * can say what is wrong before the round trip rather than relaying a
 * constraint name afterwards.
 *
 * A player with no profile is the normal case, not an error. They keep their
 * initials and their colour, and they rank exactly as they did before — see
 * the note at the top of `playerProfiles.ts`, which this does not change.
 */

import type { PlayerCard } from './playerProfiles'

/**
 * One line, and no more.
 *
 * Long enough for a joke about how somebody plays, short enough that it
 * cannot push the row it sits in off the side of a phone. The check in the
 * SQL is the same number.
 */
export const QUOTE_MAX_LENGTH = 120

/** The bucket avatars live in. Public; see the migration for why. */
export const AVATAR_BUCKET = 'avatars'

export interface PlayerProfile {
  userId: string
  /** Their line. Empty is normal and renders as no line at all. */
  quote: string
  /** Path inside the avatars bucket, or '' for none. */
  avatarPath: string
}

/** Just enough of a member to put a card together. */
export interface NamedMember {
  userId: string
  displayName: string
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value)
}

/**
 * A quote as it will be stored: one line, no runs of space.
 *
 * Newlines collapse rather than being rejected, because the thing people do
 * with a one-line field is paste two lines into it, and refusing that is a
 * worse answer than joining them.
 */
export function tidyQuote(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim()
}

/**
 * How many characters over the limit a quote is. Zero when it fits.
 *
 * A number rather than a sentence, so the interface writes the words and the
 * words can be translated — a message with the count already baked into it
 * matches no dictionary key. Measured after tidying, so trailing space never
 * costs somebody a character they thought they had.
 */
export function quoteExcess(raw: string): number {
  return Math.max(0, tidyQuote(raw).length - QUOTE_MAX_LENGTH)
}

/**
 * A row from the profiles table, or null if it is not one.
 *
 * Anybody holding the site's public key can write to this table within the
 * database's rules, so a row having the right TypeScript type is a claim
 * rather than a fact. A profile with no usable user id is no profile; a
 * quote that is somehow too long is cut rather than thrown away, because
 * dropping a player's face over their own typo helps nobody.
 */
export function parseProfile(raw: unknown): PlayerProfile | null {
  if (typeof raw !== 'object' || raw === null) return null
  const row = raw as Record<string, unknown>
  if (!isUuid(row.user_id)) return null

  const avatarPath = text(row.avatar_path)
  return {
    userId: row.user_id,
    quote: tidyQuote(text(row.quote)).slice(0, QUOTE_MAX_LENGTH),
    // A path outside this player's own folder is one the database should
    // have refused. Treat it as no avatar rather than fetching it.
    avatarPath: avatarPath.split('/')[0] === row.user_id ? avatarPath : '',
  }
}

/**
 * Where a new picture for this player goes.
 *
 * Their own folder, because every storage policy in the migration keys off
 * the first segment. A fresh name each time rather than a fixed one, so a
 * replaced avatar is a new URL and no cache anywhere has to be persuaded
 * that the old picture is gone.
 */
export function avatarObjectPath(userId: string, extension: string, id: string): string {
  return `${userId}/${id}.${extension}`
}

/**
 * The address of a stored avatar.
 *
 * The bucket is public, so this is a plain URL that needs no signing and no
 * round trip — which is the reason it is public: a leaderboard draws every
 * player at once, and signing per row would be a request per row.
 */
export function avatarPublicUrl(baseUrl: string | null, avatarPath: string): string | undefined {
  if (baseUrl === null || baseUrl === '' || avatarPath === '') return undefined
  const path = avatarPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')
  return `${baseUrl.replace(/\/+$/, '')}/storage/v1/object/public/${AVATAR_BUCKET}/${path}`
}

/** The profiles, by the account they belong to. */
export function profilesByUser(
  profiles: readonly PlayerProfile[],
): Map<string, PlayerProfile> {
  return new Map(profiles.map((profile) => [profile.userId, profile]))
}

/**
 * The cards for a leaderboard's members.
 *
 * Keyed by account rather than by name, so renaming yourself in one
 * leaderboard does not lose you your face. A member with no profile gets the
 * blank card the table has always drawn for a player who has not written
 * one.
 */
export function cardsFor(
  members: readonly NamedMember[],
  profiles: readonly PlayerProfile[],
  baseUrl: string | null,
): PlayerCard[] {
  const byUser = profilesByUser(profiles)
  return members.map((member) => {
    const profile = byUser.get(member.userId)
    const avatar = avatarPublicUrl(baseUrl, profile?.avatarPath ?? '')
    const card: PlayerCard = { name: member.displayName, description: profile?.quote ?? '' }
    if (avatar !== undefined) card.avatar = avatar
    return card
  })
}
