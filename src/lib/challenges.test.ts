import { describe, expect, it } from 'vitest'
import {
  EMPTY_RESULT,
  GENERIC_ERROR,
  amount,
  cardsOf,
  challengeHref,
  challengeProblems,
  explainError,
  isUuid,
  isoDay,
  parseChallenge,
  parseMember,
  parseResult,
  parseRows,
  playerNameProblem,
  previewResult,
  proofPath,
  readAddress,
  readReturn,
  readResult,
  rosterOf,
  safeReturn,
  shareLink,
  tidy,
  toChallengeResults,
  writeReturn,
  parseInvite,
  RETURN_MINUTES,
  type Challenge,
  type ChallengeMember,
  type ResultDraft,
  type SubmittedResult,
} from './challenges'
import { FORMATS, score, standings } from './leaderboard'

const C1 = '11111111-1111-4111-8111-111111111111'
const U1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const U2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const R1 = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
const INVITE = '0123456789abcdef0123456789abcdef'

const member = (over: Partial<ChallengeMember> = {}): ChallengeMember => ({
  challengeId: C1,
  userId: U1,
  displayName: 'Ana',
  joinedAt: '2026-12-01T10:00:00Z',
  ...over,
})

const stored = (over: Partial<SubmittedResult> = {}): SubmittedResult => ({
  id: R1,
  challengeId: C1,
  userId: U1,
  playedOn: '2026-12-03',
  event: 'Bounty Hunters',
  site: 'GGPoker',
  entrants: 1000,
  place: 10,
  buyIn: 11,
  bounties: 22,
  cashed: 150,
  proofPath: `${C1}/${U1}/${R1}.webp`,
  createdAt: '2026-12-04T08:30:00Z',
  ...over,
})

const draft = (over: Partial<ResultDraft> = {}): ResultDraft => ({
  playedOn: '2026-12-03',
  event: 'Bounty Hunters',
  site: 'GGPoker',
  entrants: '1000',
  place: '10',
  buyIn: '11',
  bounties: '',
  cashed: '',
  ...over,
})

describe('telling an id from anything else', () => {
  it('accepts a uuid in either case', () => {
    expect(isUuid(C1)).toBe(true)
    expect(isUuid(C1.toUpperCase())).toBe(true)
  })

  it('refuses everything that is not one', () => {
    for (const value of ['', 'abc', `${C1}x`, ` ${C1}`, null, undefined, 12, {}]) {
      expect(isUuid(value)).toBe(false)
    }
  })

  it('refuses a filter smuggled in where an id belongs', () => {
    expect(isUuid(`${C1},owner_id.eq.x`)).toBe(false)
    expect(isUuid('../../etc/passwd')).toBe(false)
  })
})

describe('tidying what was typed', () => {
  it('trims, and folds runs of whitespace', () => {
    expect(tidy('  Sunday   Million \n')).toBe('Sunday Million')
  })
})

describe('reading a challenge off the wire', () => {
  const row = {
    id: C1,
    owner_id: U1,
    name: '  Friday  crew ',
    description: 'Best ten of the month.',
    visibility: 'public',
    invite_code: INVITE,
    created_at: '2026-12-01T10:00:00Z',
  }

  it('reads a well-formed row', () => {
    expect(parseChallenge(row)).toEqual<Challenge>({
      id: C1,
      ownerId: U1,
      name: 'Friday crew',
      description: 'Best ten of the month.',
      visibility: 'public',
      inviteCode: INVITE,
      createdAt: '2026-12-01T10:00:00Z',
      members: null,
    })
  })

  it('takes a member count the query embedded', () => {
    expect(parseChallenge({ ...row, challenge_members: [{ count: 7 }] })?.members).toBe(7)
  })

  it('takes a member count a function returned', () => {
    expect(parseChallenge({ ...row, members: 3 })?.members).toBe(3)
  })

  it('treats a visibility it does not recognise as private', () => {
    // The cautious reading of a value this build does not understand.
    expect(parseChallenge({ ...row, visibility: 'unlisted' })?.visibility).toBe('private')
    expect(parseChallenge({ ...row, visibility: undefined })?.visibility).toBe('private')
  })

  it('refuses a row with no usable id, owner or name', () => {
    expect(parseChallenge({ ...row, id: 'nope' })).toBeNull()
    expect(parseChallenge({ ...row, owner_id: null })).toBeNull()
    expect(parseChallenge({ ...row, name: '   ' })).toBeNull()
    expect(parseChallenge(null)).toBeNull()
    expect(parseChallenge('challenge')).toBeNull()
  })
})

describe('reading a member off the wire', () => {
  it('reads a well-formed row', () => {
    expect(
      parseMember({
        challenge_id: C1,
        user_id: U1,
        display_name: ' Ana ',
        joined_at: '2026-12-01T10:00:00Z',
      }),
    ).toEqual(member())
  })

  it('refuses one with no name or no ids', () => {
    expect(parseMember({ challenge_id: C1, user_id: U1, display_name: '' })).toBeNull()
    expect(parseMember({ challenge_id: C1, user_id: 'x', display_name: 'Ana' })).toBeNull()
  })
})

describe('reading a result off the wire', () => {
  const row = {
    id: R1,
    challenge_id: C1,
    user_id: U1,
    played_on: '2026-12-03',
    event: 'Bounty Hunters',
    site: 'GGPoker',
    entrants: 1000,
    place: 10,
    // Postgres hands a numeric column over as text.
    buy_in: '11.00',
    bounties: '22.50',
    cashed: '150',
    proof_path: `${C1}/${U1}/${R1}.webp`,
    created_at: '2026-12-04T08:30:00Z',
  }

  it('reads a well-formed row, numbers sent as text included', () => {
    const parsed = parseResult(row)
    expect(parsed).toMatchObject({ entrants: 1000, place: 10, buyIn: 11, bounties: 22.5, cashed: 150 })
    expect(parsed?.playedOn).toBe('2026-12-03')
  })

  it('refuses a row that could not be scored', () => {
    // The engine reads a missing field as a field of one, so a row like this
    // would score as something rather than as nothing.
    expect(parseResult({ ...row, entrants: null })).toBeNull()
    expect(parseResult({ ...row, place: 'first' })).toBeNull()
    expect(parseResult({ ...row, buy_in: undefined })).toBeNull()
  })

  it('refuses a row with no day on it', () => {
    expect(parseResult({ ...row, played_on: 'yesterday' })).toBeNull()
  })

  it('reads missing money as none', () => {
    expect(parseResult({ ...row, bounties: null, cashed: 'lots' })).toMatchObject({
      bounties: 0,
      cashed: 0,
    })
  })

  it('leaves out of a list whatever is not a row', () => {
    expect(parseRows([row, null, { id: 'x' }, 'row'], parseResult)).toHaveLength(1)
    expect(parseRows('not a list', parseResult)).toEqual([])
  })
})

describe('handing results to the scoring engine', () => {
  const members = [member(), member({ userId: U2, displayName: 'Bogdan' })]

  it('gives each result the name its player goes by here', () => {
    const [result] = toChallengeResults([stored({ userId: U2 })], members)
    expect(result.player).toBe('Bogdan')
  })

  it('carries every figure a score is made of', () => {
    const [result] = toChallengeResults([stored()], members)
    expect(result).toMatchObject({
      id: R1,
      date: '2026-12-03',
      event: 'Bounty Hunters',
      site: 'GGPoker',
      entrants: 1000,
      place: 10,
      buyIn: 11,
      bounties: 22,
      cashed: 150,
      added: '2026-12-04',
    })
    expect(score(result)).toBeGreaterThan(0)
  })

  it('leaves out a result whose player is not on the list', () => {
    // Otherwise it turns up as a player called "undefined".
    expect(toChallengeResults([stored({ userId: U2 })], [member()])).toEqual([])
  })

  it('makes a table the engine can rank, with everybody on it', () => {
    const results = toChallengeResults([stored()], members)
    const table = standings(results, FORMATS.monthly, rosterOf(members))
    expect(table.map((row) => row.player)).toEqual(['Ana', 'Bogdan'])
    expect(table[1].points).toBe(0)
  })

  it('lists the roster in the order people joined', () => {
    const late = member({ userId: U2, displayName: 'Bogdan', joinedAt: '2026-12-02T10:00:00Z' })
    expect(rosterOf([late, member()])).toEqual(['Ana', 'Bogdan'])
  })

  it('gives everybody a card with no picture', () => {
    expect(cardsOf(members)).toEqual([
      { name: 'Ana', description: '' },
      { name: 'Bogdan', description: '' },
    ])
  })
})

describe('checking a new leaderboard', () => {
  const good = { name: 'Friday crew', description: '', visibility: 'private' as const, displayName: 'Ana' }

  it('passes a good one', () => {
    expect(challengeProblems(good)).toEqual({})
  })

  it('wants a name of three to sixty characters', () => {
    expect(challengeProblems({ ...good, name: ' ab ' }).name).toBeDefined()
    expect(challengeProblems({ ...good, name: 'x'.repeat(61) }).name).toBeDefined()
    expect(challengeProblems({ ...good, name: 'x'.repeat(60) }).name).toBeUndefined()
  })

  it('caps the description', () => {
    expect(challengeProblems({ ...good, description: 'x'.repeat(501) }).description).toBeDefined()
  })

  it('wants a player name of two to twenty-four characters', () => {
    expect(playerNameProblem('A')).not.toBeNull()
    expect(playerNameProblem('  A  ')).not.toBeNull()
    expect(playerNameProblem('x'.repeat(25))).not.toBeNull()
    expect(playerNameProblem('Al')).toBeNull()
    expect(challengeProblems({ ...good, displayName: '' }).displayName).toBeDefined()
  })
})

describe('reading a typed amount', () => {
  it('reads a plain number', () => {
    expect(amount('11')).toBe(11)
    expect(amount('5.50')).toBe(5.5)
  })

  it('reads a comma as the decimal point, and ignores a currency sign', () => {
    expect(amount('5,50')).toBe(5.5)
    expect(amount('$ 11')).toBe(11)
    expect(amount('1 050')).toBe(1050)
  })

  it('reads blank as nothing unless told blank is zero', () => {
    expect(amount('')).toBeNaN()
    expect(amount('  ', true)).toBe(0)
  })

  it('refuses what is not a number', () => {
    for (const text of ['abc', '-5', '1e3', '5.5.5', '0x10']) expect(amount(text)).toBeNaN()
  })
})

describe('checking a result before it is sent', () => {
  const today = '2026-12-04'

  it('turns a good one into something storable', () => {
    const { input, problems } = readResult(draft({ bounties: '5,5', cashed: '$150' }), today)
    expect(problems).toBeNull()
    expect(input).toEqual({
      playedOn: '2026-12-03',
      event: 'Bounty Hunters',
      site: 'GGPoker',
      entrants: 1000,
      place: 10,
      buyIn: 11,
      bounties: 5.5,
      cashed: 150,
    })
  })

  it('reads empty bounties and prize as none', () => {
    expect(readResult(draft(), today).input).toMatchObject({ bounties: 0, cashed: 0 })
  })

  it('reads a field typed with a thousands separator', () => {
    expect(readResult(draft({ entrants: '1,250' }), today).input?.entrants).toBe(1250)
  })

  it('names every field that is wrong, not only the first', () => {
    const { problems } = readResult(EMPTY_RESULT, today)
    expect(Object.keys(problems ?? {}).sort()).toEqual(
      ['buyIn', 'entrants', 'event', 'place', 'playedOn'].sort(),
    )
  })

  it('refuses a day that has not happened', () => {
    expect(readResult(draft({ playedOn: '2026-12-05' }), today).problems?.playedOn).toBeDefined()
    expect(readResult(draft({ playedOn: today }), today).problems).toBeNull()
  })

  it('refuses a day that is not one', () => {
    expect(readResult(draft({ playedOn: '2026-13-40' }), today).problems?.playedOn).toBeDefined()
    expect(readResult(draft({ playedOn: '04/12/2026' }), today).problems?.playedOn).toBeDefined()
  })

  it('refuses a finish below the size of the field', () => {
    expect(readResult(draft({ entrants: '50', place: '51' }), today).problems?.place).toBeDefined()
    expect(readResult(draft({ entrants: '50', place: '50' }), today).problems).toBeNull()
  })

  it('refuses a field of one and a place of nought', () => {
    expect(readResult(draft({ entrants: '1', place: '1' }), today).problems?.entrants).toBeDefined()
    expect(readResult(draft({ place: '0' }), today).problems?.place).toBeDefined()
  })

  it('refuses a free buy-in, which the formula cannot divide by', () => {
    expect(readResult(draft({ buyIn: '0' }), today).problems?.buyIn).toBeDefined()
  })

  it('refuses money typed as words', () => {
    expect(readResult(draft({ bounties: 'two' }), today).problems?.bounties).toBeDefined()
    expect(readResult(draft({ cashed: '-5' }), today).problems?.cashed).toBeDefined()
  })

  it('refuses a name too long for the column', () => {
    expect(readResult(draft({ event: 'x'.repeat(81) }), today).problems?.event).toBeDefined()
    expect(readResult(draft({ site: 'x'.repeat(41) }), today).problems?.site).toBeDefined()
  })
})

describe('showing the score before it is sent', () => {
  it('scores a draft exactly as the stored result will score', () => {
    const typed = draft({ bounties: '22' })
    const preview = previewResult(typed)
    const { input } = readResult(typed, '2026-12-04')
    const [kept] = toChallengeResults([stored({ ...input })], [member()])
    expect(preview).not.toBeNull()
    expect(score(preview!)).toBeCloseTo(score(kept), 9)
  })

  it('waits until the three numbers a score needs are there', () => {
    expect(previewResult(draft({ entrants: '' }))).toBeNull()
    expect(previewResult(draft({ place: '' }))).toBeNull()
    expect(previewResult(draft({ buyIn: '' }))).toBeNull()
    expect(previewResult(draft({ entrants: '10', place: '11' }))).toBeNull()
  })
})

describe('the day it is', () => {
  it('is written year first, padded, in local time', () => {
    expect(isoDay(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05')
  })
})

describe('where a proof is kept', () => {
  it('is the challenge, then the player, then the file', () => {
    // The storage rules read the first two folders to decide who may open it.
    expect(proofPath(C1, U1, R1, 'webp')).toBe(`${C1}/${U1}/${R1}.webp`)
  })
})

describe('reading a page address', () => {
  it('reads the id and the invite', () => {
    expect(readAddress(`?id=${C1}&invite=${INVITE}`)).toEqual({ id: C1, invite: INVITE })
  })

  it('reads a missing or malformed id as none', () => {
    expect(readAddress('').id).toBeNull()
    expect(readAddress('?id=7').id).toBeNull()
    expect(readAddress(`?id=${C1}%27%20or%201=1`).id).toBeNull()
  })

  it('reads a malformed invite as none', () => {
    expect(readAddress(`?id=${C1}&invite=<script>`).invite).toBeNull()
    expect(readAddress(`?id=${C1}&invite=abc`).invite).toBeNull()
  })

  it('writes the address it reads', () => {
    const href = challengeHref(C1, INVITE)
    expect(readAddress(href.slice(href.indexOf('?')))).toEqual({ id: C1, invite: INVITE })
    expect(challengeHref(C1)).toBe(`./challenge.html?id=${C1}`)
  })
})

describe('the link to send somebody', () => {
  const challenge: Challenge = {
    id: C1,
    ownerId: U1,
    name: 'Friday crew',
    description: '',
    visibility: 'private',
    inviteCode: INVITE,
    createdAt: '',
    members: null,
  }

  it('carries the code for a private leaderboard', () => {
    expect(shareLink(challenge, 'https://snapper.poker/challenge.html?id=x')).toBe(
      `https://snapper.poker/challenge.html?id=${C1}&invite=${INVITE}`,
    )
  })

  it('leaves the code off a public one, which needs none', () => {
    expect(shareLink({ ...challenge, visibility: 'public' }, 'https://snapper.poker/leaderboard.html')).toBe(
      `https://snapper.poker/challenge.html?id=${C1}`,
    )
  })

  it('keeps a sub-path the site is served under', () => {
    expect(shareLink({ ...challenge, visibility: 'public' }, 'https://example.org/tools/leaderboard.html')).toBe(
      `https://example.org/tools/challenge.html?id=${C1}`,
    )
  })
})

describe('where to go back to after signing in', () => {
  it('accepts a page of this site, with its query', () => {
    expect(safeReturn(challengeHref(C1, INVITE))).toBe(challengeHref(C1, INVITE))
    expect(safeReturn('./leaderboard.html')).toBe('./leaderboard.html')
  })

  it('refuses anywhere else', () => {
    for (const value of [
      'https://evil.example/challenge.html',
      '//evil.example/x.html',
      '/challenge.html',
      './challenge.html#x',
      './../x.html',
      './a/b.html',
      'javascript:alert(1)',
      './challenge.html?next=https://evil.example',
      '',
      null,
      42,
    ]) {
      expect(safeReturn(value)).toBeNull()
    }
  })
})

describe('remembering the way back across a sign-in', () => {
  const now = 1_800_000_000_000
  const to = challengeHref(C1, INVITE)

  it('reads back what it wrote', () => {
    expect(readReturn(writeReturn(to, now), now + 60_000)).toBe(to)
  })

  it('will not write an address that is not this site', () => {
    expect(writeReturn('https://evil.example/', now)).toBeNull()
  })

  it('forgets after a quarter of an hour', () => {
    const stored = writeReturn(to, now)
    expect(readReturn(stored, now + RETURN_MINUTES * 60_000)).toBe(to)
    expect(readReturn(stored, now + RETURN_MINUTES * 60_000 + 1)).toBeNull()
  })

  it('refuses one dated in the future, which nothing honest writes', () => {
    expect(readReturn(writeReturn(to, now + 5000), now)).toBeNull()
  })

  it('refuses a stored address somebody tampered with', () => {
    expect(readReturn(JSON.stringify({ to: 'https://evil.example/', at: now }), now)).toBeNull()
    expect(readReturn(JSON.stringify({ to, at: 'now' }), now)).toBeNull()
    expect(readReturn('{not json', now)).toBeNull()
    expect(readReturn('null', now)).toBeNull()
    expect(readReturn(null, now)).toBeNull()
  })
})

describe('what an invite link shows', () => {
  it('reads the name and the size, and nothing about who is in it', () => {
    expect(
      parseInvite({ id: C1, name: 'Friday crew', description: '', visibility: 'private', members: '4' }),
    ).toEqual({ id: C1, name: 'Friday crew', description: '', visibility: 'private', members: 4 })
  })

  it('refuses a row with no id or no name', () => {
    expect(parseInvite({ id: 'x', name: 'Friday crew' })).toBeNull()
    expect(parseInvite({ id: C1, name: '' })).toBeNull()
    expect(parseInvite(undefined)).toBeNull()
  })
})

describe('putting an error into words', () => {
  it('knows the codes the database raises on purpose', () => {
    expect(explainError({ message: 'name_taken' })).toContain('already plays under that name')
    expect(explainError(new Error('challenge_full'))).toContain('full')
    expect(explainError({ message: 'too_many_challenges' })).toContain('10')
  })

  it('reads two people taking a name at once as a taken name', () => {
    expect(
      explainError({
        message: 'duplicate key value violates unique constraint "challenge_members_unique_name"',
      }),
    ).toBe(explainError({ message: 'name_taken' }))
  })

  it('does not show a player anything it does not recognise', () => {
    const raw = 'new row violates check constraint "challenge_results_buy_in"'
    expect(explainError({ message: raw })).toBe(GENERIC_ERROR)
    expect(explainError(null)).toBe(GENERIC_ERROR)
    expect(explainError(undefined)).toBe(GENERIC_ERROR)
  })
})
