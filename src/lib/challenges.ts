/**
 * Leaderboards people set up themselves: the shapes, and the rules for what
 * may go into one.
 *
 * The scoring is not here. It is in `leaderboard.ts`, where it always was,
 * and it still takes a plain list of results — which is the whole reason a
 * challenge kept in a database can be drawn by the same table that used to
 * read a hand-edited file. This module is the seam between the two: rows as
 * the database hands them over on one side, `ChallengeResult` on the other.
 *
 * Everything here is pure, and everything that arrives from outside is
 * parsed rather than cast. A row came over the network from a table anybody
 * with the site's public key can write to within the database's own rules,
 * so "it has the right TypeScript type" is a claim, not a fact.
 *
 * The limits below repeat the ones in the SQL on purpose. The database is
 * the one that enforces them; these exist so the form can say what is wrong
 * before the round trip rather than relaying a constraint name afterwards.
 */

import type { ChallengeResult } from './leaderboard'

export type Visibility = 'public' | 'private'

export interface Challenge {
  id: string
  ownerId: string
  name: string
  description: string
  visibility: Visibility
  inviteCode: string
  createdAt: string
  /** How many are in it, when the query that fetched it also counted. */
  members: number | null
}

export interface ChallengeMember {
  challengeId: string
  userId: string
  displayName: string
  joinedAt: string
}

/** One submitted result, as stored. `ChallengeResult` is what it scores as. */
export interface SubmittedResult {
  id: string
  challengeId: string
  userId: string
  /** ISO date, day resolution. */
  playedOn: string
  event: string
  site: string
  entrants: number
  place: number
  buyIn: number
  bounties: number
  cashed: number
  proofPath: string
  createdAt: string
}

export const LIMITS = {
  nameMin: 3,
  nameMax: 60,
  descriptionMax: 500,
  playerMin: 2,
  playerMax: 24,
  eventMax: 80,
  siteMax: 40,
  entrantsMin: 2,
  entrantsMax: 1_000_000,
  buyInMax: 100_000,
  bountiesMax: 10_000_000,
  cashedMax: 100_000_000,
} as const

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value)
}

/** Trimmed, with runs of whitespace folded to one space. */
export function tidy(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

// ----------------------------------------------------------------- parsing --

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/**
 * Postgres sends `numeric` as a string, so numbers arrive as either.
 *
 * Only those two, and not an empty string: `Number(null)` and `Number('')`
 * are both zero, which would read a missing field as a field of nought.
 */
function number(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : Number.NaN
  if (typeof value !== 'string' || value.trim() === '') return Number.NaN
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : Number.NaN
}

function countOrNull(value: unknown): number | null {
  const count = number(value)
  return Number.isFinite(count) && count >= 0 ? count : null
}

/**
 * A count embedded by the API as `[{ count: n }]`.
 *
 * Null when the query did not ask for one, which is different from zero and
 * is shown differently.
 */
function embeddedCount(value: unknown): number | null {
  if (!Array.isArray(value) || value.length === 0) return null
  const first = value[0] as Record<string, unknown> | null
  return countOrNull(first?.count)
}

export function parseChallenge(raw: unknown): Challenge | null {
  if (typeof raw !== 'object' || raw === null) return null
  const row = raw as Record<string, unknown>
  if (!isUuid(row.id) || !isUuid(row.owner_id)) return null
  const name = tidy(text(row.name))
  if (name === '') return null
  return {
    id: row.id,
    ownerId: row.owner_id,
    name,
    description: text(row.description),
    // Anything unrecognised is treated as private: the cautious reading of a
    // value this build does not understand.
    visibility: row.visibility === 'public' ? 'public' : 'private',
    inviteCode: text(row.invite_code),
    createdAt: text(row.created_at),
    members: 'members' in row ? countOrNull(row.members) : embeddedCount(row.challenge_members),
  }
}

/**
 * What an invite link shows somebody who is not in yet: enough to know what
 * they are being asked to join, and nothing about who is in it.
 */
export interface InvitePreview {
  id: string
  name: string
  description: string
  visibility: Visibility
  members: number | null
}

export function parseInvite(raw: unknown): InvitePreview | null {
  if (typeof raw !== 'object' || raw === null) return null
  const row = raw as Record<string, unknown>
  if (!isUuid(row.id)) return null
  const name = tidy(text(row.name))
  if (name === '') return null
  return {
    id: row.id,
    name,
    description: text(row.description),
    visibility: row.visibility === 'public' ? 'public' : 'private',
    members: countOrNull(row.members),
  }
}

export function parseMember(raw: unknown): ChallengeMember | null {
  if (typeof raw !== 'object' || raw === null) return null
  const row = raw as Record<string, unknown>
  if (!isUuid(row.challenge_id) || !isUuid(row.user_id)) return null
  const displayName = tidy(text(row.display_name))
  if (displayName === '') return null
  return {
    challengeId: row.challenge_id,
    userId: row.user_id,
    displayName,
    joinedAt: text(row.joined_at),
  }
}

export function parseResult(raw: unknown): SubmittedResult | null {
  if (typeof raw !== 'object' || raw === null) return null
  const row = raw as Record<string, unknown>
  if (!isUuid(row.id) || !isUuid(row.challenge_id) || !isUuid(row.user_id)) return null

  const playedOn = text(row.played_on).slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(playedOn)) return null

  const entrants = number(row.entrants)
  const place = number(row.place)
  const buyIn = number(row.buy_in)
  // A row that cannot be scored is dropped rather than scored as something
  // else: the engine reads a missing field as a field of one.
  if (![entrants, place, buyIn].every(Number.isFinite)) return null
  if (entrants < 1 || place < 1 || buyIn <= 0) return null

  const bounties = number(row.bounties)
  const cashed = number(row.cashed)
  return {
    id: row.id,
    challengeId: row.challenge_id,
    userId: row.user_id,
    playedOn,
    event: text(row.event),
    site: text(row.site),
    entrants,
    place,
    buyIn,
    bounties: Number.isFinite(bounties) ? bounties : 0,
    cashed: Number.isFinite(cashed) ? cashed : 0,
    proofPath: text(row.proof_path),
    createdAt: text(row.created_at),
  }
}

/** Parse a list, quietly leaving out anything that is not a row. */
export function parseRows<T>(raw: unknown, parse: (row: unknown) => T | null): T[] {
  if (!Array.isArray(raw)) return []
  return raw.map(parse).filter((row): row is T => row !== null)
}

// ------------------------------------------------------- into the engine --

/**
 * Stored results, as the scoring engine wants them.
 *
 * The engine keys players by name, so each result is given the name its
 * player goes by in this challenge. A result whose player is not on the
 * member list is left out: the database deletes a member's results with the
 * member, so the only way to see one is to have fetched the two lists a
 * moment apart, and a nameless row would otherwise show up as a player
 * called "undefined" at the bottom of the table.
 */
export function toChallengeResults(
  results: readonly SubmittedResult[],
  members: readonly ChallengeMember[],
): ChallengeResult[] {
  const names = new Map(members.map((member) => [member.userId, member.displayName]))
  const out: ChallengeResult[] = []
  for (const result of results) {
    const player = names.get(result.userId)
    if (player === undefined) continue
    out.push({
      id: result.id,
      player,
      date: result.playedOn,
      event: result.event,
      site: result.site,
      entrants: result.entrants,
      place: result.place,
      buyIn: result.buyIn,
      bounties: result.bounties,
      cashed: result.cashed,
      added: result.createdAt.slice(0, 10) || undefined,
    })
  }
  return out
}

/** Everybody in it, in the order they joined — played yet or not. */
export function rosterOf(members: readonly ChallengeMember[]): string[] {
  return [...members]
    .sort((a, b) => a.joinedAt.localeCompare(b.joinedAt))
    .map((member) => member.displayName)
}


// -------------------------------------------------------------- validation --

/** A problem with one field, as an English sentence the page translates. */
export type Problems<Field extends string> = Partial<Record<Field, string>>

export interface ChallengeDraft {
  name: string
  description: string
  visibility: Visibility
  /** The name the organiser will play under. */
  displayName: string
}

export function playerNameProblem(name: string): string | null {
  const clean = tidy(name)
  if (clean.length < LIMITS.playerMin) return 'A player name needs at least 2 characters.'
  if (clean.length > LIMITS.playerMax) return 'A player name can be 24 characters at most.'
  return null
}

export function challengeProblems(
  draft: ChallengeDraft,
): Problems<'name' | 'description' | 'displayName'> {
  const problems: Problems<'name' | 'description' | 'displayName'> = {}
  const name = tidy(draft.name)
  if (name.length < LIMITS.nameMin) problems.name = 'Give it a name of at least 3 characters.'
  else if (name.length > LIMITS.nameMax) problems.name = 'A name can be 60 characters at most.'
  if (draft.description.length > LIMITS.descriptionMax) {
    problems.description = 'A description can be 500 characters at most.'
  }
  const player = playerNameProblem(draft.displayName)
  if (player !== null) problems.displayName = player
  return problems
}

/** A result as the form holds it: text, exactly as typed. */
export interface ResultDraft {
  playedOn: string
  event: string
  site: string
  entrants: string
  place: string
  buyIn: string
  bounties: string
  cashed: string
}

export const EMPTY_RESULT: ResultDraft = {
  playedOn: '',
  event: '',
  site: '',
  entrants: '',
  place: '',
  buyIn: '',
  bounties: '',
  cashed: '',
}

/** A result ready to store: everything but the ids and the proof. */
export interface ResultInput {
  playedOn: string
  event: string
  site: string
  entrants: number
  place: number
  buyIn: number
  bounties: number
  cashed: number
}

export type ResultField = keyof ResultDraft

/**
 * A typed amount as a number, or NaN.
 *
 * Accepts a comma for the decimal point, because half the people typing a
 * buy-in here use one, and strips a leading currency sign and thousands
 * spaces. Blank is zero only where the caller says so.
 */
export function amount(raw: string, blankIsZero = false): number {
  const clean = raw.replace(/[\s$€£]/g, '').replace(',', '.')
  if (clean === '') return blankIsZero ? 0 : Number.NaN
  if (!/^\d+(\.\d+)?$/.test(clean)) return Number.NaN
  return Number(clean)
}

function wholeNumber(raw: string): number {
  const clean = raw.replace(/[\s,.]/g, '')
  if (!/^\d+$/.test(clean)) return Number.NaN
  return Number(clean)
}

/** Today as YYYY-MM-DD, in the reader's own time zone. */
export function isoDay(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

/**
 * Check a result, and hand back either what is wrong or something storable.
 *
 * `today` is passed in so the future-date rule can be tested without a clock.
 */
export function readResult(
  draft: ResultDraft,
  today: string,
): { input: ResultInput; problems: null } | { input: null; problems: Problems<ResultField> } {
  const problems: Problems<ResultField> = {}

  const playedOn = draft.playedOn.trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(playedOn) || Number.isNaN(Date.parse(playedOn))) {
    problems.playedOn = 'Pick the day it was played.'
  } else if (playedOn > today) {
    problems.playedOn = 'That day has not happened yet.'
  }

  const event = tidy(draft.event)
  if (event === '') problems.event = 'Say which tournament it was.'
  else if (event.length > LIMITS.eventMax) problems.event = 'A tournament name can be 80 characters at most.'

  const site = tidy(draft.site)
  if (site.length > LIMITS.siteMax) problems.site = 'A site name can be 40 characters at most.'

  const entrants = wholeNumber(draft.entrants)
  if (!Number.isFinite(entrants) || entrants < LIMITS.entrantsMin) {
    problems.entrants = 'Enter how many played: at least 2.'
  } else if (entrants > LIMITS.entrantsMax) {
    problems.entrants = 'That field is too large to be a real one.'
  }

  const place = wholeNumber(draft.place)
  if (!Number.isFinite(place) || place < 1) {
    problems.place = 'Enter where you finished: 1 is a win.'
  } else if (Number.isFinite(entrants) && place > entrants) {
    problems.place = 'You cannot finish below the size of the field.'
  }

  const buyIn = amount(draft.buyIn)
  if (!Number.isFinite(buyIn) || buyIn <= 0) problems.buyIn = 'Enter the buy-in.'
  else if (buyIn > LIMITS.buyInMax) problems.buyIn = 'That buy-in is too large.'

  const bounties = amount(draft.bounties, true)
  if (!Number.isFinite(bounties)) problems.bounties = 'Enter the bounties as a number, or leave it empty.'
  else if (bounties > LIMITS.bountiesMax) problems.bounties = 'That is too much in bounties.'

  const cashed = amount(draft.cashed, true)
  if (!Number.isFinite(cashed)) problems.cashed = 'Enter the prize as a number, or leave it empty.'
  else if (cashed > LIMITS.cashedMax) problems.cashed = 'That prize is too large.'

  if (Object.keys(problems).length > 0) return { input: null, problems }
  return {
    input: { playedOn, event, site, entrants, place, buyIn, bounties, cashed },
    problems: null,
  }
}

/**
 * A draft as the engine would score it, for showing the points before the
 * result is sent. Null until the three numbers a score needs are all there.
 */
export function previewResult(draft: ResultDraft): ChallengeResult | null {
  const entrants = wholeNumber(draft.entrants)
  const place = wholeNumber(draft.place)
  const buyIn = amount(draft.buyIn)
  if (![entrants, place, buyIn].every(Number.isFinite)) return null
  if (entrants < LIMITS.entrantsMin || place < 1 || place > entrants || buyIn <= 0) return null
  const bounties = amount(draft.bounties, true)
  return {
    id: 'preview',
    player: '',
    date: draft.playedOn,
    event: draft.event,
    site: draft.site,
    entrants,
    place,
    buyIn,
    bounties: Number.isFinite(bounties) ? bounties : 0,
    cashed: 0,
  }
}

// ------------------------------------------------------------ addresses --

/** Where a proof is kept: `<challenge>/<player>/<file>`, as the bucket's rules expect. */
export function proofPath(
  challengeId: string,
  userId: string,
  fileId: string,
  extension: string,
): string {
  return `${challengeId}/${userId}/${fileId}.${extension}`
}

export interface ChallengeAddress {
  id: string | null
  invite: string | null
}

/** Read `?id=…&invite=…` off a page address. Anything malformed reads as absent. */
export function readAddress(search: string): ChallengeAddress {
  const params = new URLSearchParams(search)
  const id = params.get('id')
  const invite = params.get('invite')
  return {
    id: isUuid(id) ? id.toLowerCase() : null,
    invite: invite !== null && /^[0-9a-f]{16,64}$/i.test(invite) ? invite : null,
  }
}

/** The page for one challenge, relative to the page linking to it. */
export function challengeHref(id: string, invite?: string | null): string {
  const query = new URLSearchParams({ id })
  if (invite) query.set('invite', invite)
  return `./challenge.html?${query.toString()}`
}

/** The full link to send somebody. Private challenges carry their code. */
export function shareLink(challenge: Challenge, pageHref: string): string {
  const invite = challenge.visibility === 'private' ? challenge.inviteCode : null
  return new URL(challengeHref(challenge.id, invite), pageHref).toString()
}

// ----------------------------------------------------- coming back signed in --

/**
 * Where to send somebody back to once they have signed in.
 *
 * An invite link opened signed out leads to the account page, and without
 * this the invitation is lost on the way. Only a page of this site is ever
 * accepted — a relative `./name.html` with an optional query — so a value
 * planted in storage cannot turn the sign-in page into a redirect to
 * somewhere else.
 */
export const RETURN_KEY = 'poker-tools:return-to'

export function safeReturn(value: unknown): string | null {
  if (typeof value !== 'string') return null
  return /^\.\/[a-z-]+\.html(\?[A-Za-z0-9=&%_.-]*)?$/.test(value) ? value : null
}

/** How long a remembered way back is good for. Signing in takes a minute. */
export const RETURN_MINUTES = 15

/** What goes into storage: where to, and when it was asked for. */
export function writeReturn(to: string, now: number): string | null {
  const safe = safeReturn(to)
  return safe === null ? null : JSON.stringify({ to: safe, at: now })
}

/**
 * Read it back out, or nothing.
 *
 * It expires, because storage outlives the intention: somebody who gave up
 * at Google's screen and signs in from the account page an hour later did
 * not ask to be taken anywhere, and being moved off the page they just
 * opened would look like the site misbehaving.
 */
export function readReturn(raw: unknown, now: number): string | null {
  if (typeof raw !== 'string') return null
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  if (typeof parsed !== 'object' || parsed === null) return null
  const { to, at } = parsed as { to?: unknown; at?: unknown }
  if (typeof at !== 'number' || !Number.isFinite(at)) return null
  if (now < at || now - at > RETURN_MINUTES * 60_000) return null
  return safeReturn(to)
}

// ------------------------------------------------------------------ errors --

/**
 * What the database's short error codes mean, in words.
 *
 * The functions in the SQL raise these on purpose. Anything not on the list
 * is reported as a generic failure rather than shown raw: a constraint name
 * is not something to put in front of a player.
 */
const KNOWN_ERRORS: Record<string, string> = {
  not_signed_in: 'You need to be signed in to do that.',
  too_many_challenges: 'You have reached the limit of 10 leaderboards. Delete one to start another.',
  challenge_not_found: 'That leaderboard does not exist, or the invite link is not valid.',
  challenge_full: 'That leaderboard is full.',
  name_taken: 'Somebody in this leaderboard already plays under that name. Pick another.',
  // Raised by the store rather than the database: the SQL has not been run
  // against this project, the build has no project, or the database let a
  // delete through without deleting anything.
  not_set_up: 'Leaderboards have not been switched on for this site yet.',
  not_configured: 'Leaderboards need accounts, and this build has none set up.',
  // Profiles are a second migration, so a project can have leaderboards
  // working and still not have this table. Named so it cannot be mistaken
  // for 'not_set_up' by the substring match below.
  no_profile_table: 'Profiles have not been switched on for this site yet.',
  not_allowed: 'You are not allowed to do that, or it was already gone.',
  // The Circuit, from 0003. Its functions raise these; see circuitStore.ts.
  no_circuit_tables: 'The Circuit has not been switched on for this site yet.',
  // 0005 moved the purse to the EV wallet, so the refusal changed name
  // with it. The old one stays: a project still on 0003 raises it.
  insufficient_funds: 'You cannot afford that yet.',
  insufficient_ev: 'Not enough EV for that yet. Go and drill.',
  asset_locked: 'That business is in a town you have not reached.',
  max_level: 'That one is as big as it goes.',
  town_locked: 'You have not built up enough to move there yet.',
  skill_gate: 'That town wants to see you playing better than this first. Go and drill.',
  unknown_asset: 'There is no such business.',
  unknown_town: 'There is no such town.',
}

export const GENERIC_ERROR = 'That did not work. Check your connection and try again.'

export function explainError(error: unknown): string {
  const message =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : String(error ?? '')
  for (const [code, words] of Object.entries(KNOWN_ERRORS)) {
    if (message.includes(code)) return words
  }
  // The one constraint a player can hit through the form without the form
  // having caught it first: two people taking the same name at once.
  if (message.includes('challenge_members_unique_name')) return KNOWN_ERRORS.name_taken
  return GENERIC_ERROR
}
