/**
 * MTT Leaderboard: the front door.
 *
 * This used to be one competition — a fixed list of players and a file of
 * results edited by hand. It is now a place where anybody starts their own:
 * give it a name, say whether strangers may join, and send the link round.
 * Each player enters their own results with a screenshot as proof, and the
 * same scoring that ran the original draws the table.
 *
 * So this page is a list and a form. The standings themselves are on the
 * page for one leaderboard, `challenge.html`.
 *
 * It needs an account, because "your own results" has to mean something,
 * and it needs the database to have been set up. Both can be missing — a
 * build without a project, a project the SQL has not been run against — and
 * each is said in plain words rather than left as a spinner.
 */

import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../lib/auth'
import {
  LIMITS,
  challengeHref,
  challengeProblems,
  explainError,
  type Challenge,
  type ChallengeDraft,
  type Problems,
} from '../../lib/challenges'
import { createChallenge, listMine, listPublic } from '../../lib/challengeStore'
import { CHALLENGE_VARIABLE, FEATURE_CHALLENGE_PUBLISHED } from '../../lib/featureFlags'
import { useT } from '../../lib/i18n'
import { CHALLENGE_NAME, FORMATS, STAKE_CEILING, STAKE_FLOOR } from '../../lib/leaderboard'
import { BackToMenu } from '../BackToMenu'
import { DeployedViewSwitch } from '../DeployedViewSwitch'
import { Footer } from '../Footer'
import { LocalOnlyBanner } from '../LocalOnlyBanner'
import { BUTTON, INPUT } from './challengeStyles'
import {
  Field,
  Panel,
  PanelTitle,
  Problem,
  SignInToContinue,
  VisibilityBadge,
} from './challengeUi'

type Listing =
  | { phase: 'loading' }
  | { phase: 'ready'; rows: Challenge[] }
  | { phase: 'error'; message: string }

/**
 * A list fetched once, and again whenever `key` changes.
 *
 * `key` null means "do not ask yet" — the list of your own leaderboards has
 * nobody to ask about until the session has been read.
 */
function useListing(key: string | null, load: () => Promise<Challenge[]>): Listing {
  const [state, setState] = useState<Listing>({ phase: 'loading' })

  useEffect(() => {
    if (key === null) return
    let stale = false
    load().then(
      (rows) => {
        if (!stale) setState({ phase: 'ready', rows })
      },
      (error: unknown) => {
        if (!stale) setState({ phase: 'error', message: explainError(error) })
      },
    )
    return () => {
      stale = true
    }
    // `load` is a fresh closure on every render; `key` is what says whether
    // the question has changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return state
}

function ChallengeCard({ challenge, mine }: { challenge: Challenge; mine: boolean }) {
  const t = useT()
  return (
    <a
      href={challengeHref(challenge.id)}
      className="group block rounded-lg border border-slate-800 bg-slate-950/50 p-4 transition-colors hover:border-indigo-600/70 hover:bg-slate-900"
    >
      <span className="flex flex-wrap items-center gap-2">
        <span className="text-base font-semibold text-white">{challenge.name}</span>
        <VisibilityBadge visibility={challenge.visibility} />
        {mine && (
          <span className="rounded bg-indigo-950/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-300">
            {t('You have joined')}
          </span>
        )}
      </span>
      {challenge.description !== '' && (
        <span className="mt-1.5 line-clamp-2 block text-sm leading-relaxed text-slate-400">
          {challenge.description}
        </span>
      )}
      {challenge.members !== null && (
        <span className="mt-2 block text-xs text-slate-500">
          {challenge.members === 1
            ? t('1 player')
            : t('{n} players', { n: challenge.members })}
        </span>
      )}
    </a>
  )
}

function ChallengeList({
  listing,
  empty,
  mine,
}: {
  listing: Listing
  empty: string
  /** Ids of the leaderboards this player is in, to mark them in a list of everybody's. */
  mine: ReadonlySet<string>
}) {
  const t = useT()
  if (listing.phase === 'loading') {
    return <p className="mt-3 text-sm text-slate-500">{t('Loading…')}</p>
  }
  if (listing.phase === 'error') return <Problem message={listing.message} />
  if (listing.rows.length === 0) {
    return <p className="mt-3 text-sm text-slate-500">{t(empty)}</p>
  }
  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      {listing.rows.map((challenge) => (
        <ChallengeCard key={challenge.id} challenge={challenge} mine={mine.has(challenge.id)} />
      ))}
    </div>
  )
}

const EMPTY_DRAFT: ChallengeDraft = {
  name: '',
  description: '',
  visibility: 'private',
  displayName: '',
}

function StartForm() {
  const t = useT()
  const [draft, setDraft] = useState<ChallengeDraft>(EMPTY_DRAFT)
  const [problems, setProblems] = useState<Problems<'name' | 'description' | 'displayName'>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof ChallengeDraft>(key: K, value: ChallengeDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  const submit = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault()
      const found = challengeProblems(draft)
      setProblems(found)
      setError(null)
      if (Object.keys(found).length > 0) return

      setBusy(true)
      createChallenge(draft).then(
        (id) => {
          // Straight to it: the next thing anybody wants after starting one
          // is the link to send round, and that is on its page.
          window.location.assign(challengeHref(id))
        },
        (failure: unknown) => {
          setError(explainError(failure))
          setBusy(false)
        },
      )
    },
    [draft],
  )

  return (
    <form onSubmit={submit} noValidate className="mt-4 grid gap-4 sm:grid-cols-2">
      <Field label="Name" problem={problems.name} className="sm:col-span-2">
        <input
          className={INPUT}
          value={draft.name}
          maxLength={LIMITS.nameMax}
          placeholder={t('Friday night crew')}
          onChange={(event) => {
            set('name', event.target.value)
          }}
        />
      </Field>

      <Field
        label="What it is"
        optional
        problem={problems.description}
        hint="Who it is for, what is at stake, anything the players should know."
        className="sm:col-span-2"
      >
        <textarea
          className={`${INPUT} min-h-[4.5rem] resize-y`}
          value={draft.description}
          maxLength={LIMITS.descriptionMax}
          onChange={(event) => {
            set('description', event.target.value)
          }}
        />
      </Field>

      <fieldset className="sm:col-span-2">
        <legend className="mb-1.5 text-xs font-medium text-slate-300">{t('Who can join')}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(
            [
              {
                value: 'private',
                title: 'Private',
                text: 'Only people you send the invite link to can see it or join.',
              },
              {
                value: 'public',
                title: 'Public',
                text: 'Listed on this page. Anybody can read the table, and anybody signed in can join.',
              },
            ] as const
          ).map((option) => (
            <label
              key={option.value}
              className={`flex cursor-pointer gap-3 rounded-lg border p-3 transition-colors ${
                draft.visibility === option.value
                  ? 'border-indigo-600/80 bg-indigo-950/30'
                  : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
              }`}
            >
              <input
                type="radio"
                name="visibility"
                value={option.value}
                checked={draft.visibility === option.value}
                onChange={() => {
                  set('visibility', option.value)
                }}
                className="mt-0.5 accent-indigo-500"
              />
              <span>
                <span className="block text-sm font-semibold text-white">{t(option.title)}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-slate-400">
                  {t(option.text)}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Field
        label="Your player name"
        problem={problems.displayName}
        hint="What everybody in the leaderboard sees you as. It does not have to be your real name."
      >
        <input
          className={INPUT}
          value={draft.displayName}
          maxLength={LIMITS.playerMax}
          autoComplete="nickname"
          onChange={(event) => {
            set('displayName', event.target.value)
          }}
        />
      </Field>

      <div className="flex items-end sm:justify-end">
        <button type="submit" disabled={busy} className={BUTTON}>
          {busy ? t('Starting…') : t('Start the leaderboard')}
        </button>
      </div>

      {error !== null && <Problem message={error} className="sm:col-span-2" />}
    </form>
  )
}

export function LeaderboardPage() {
  const t = useT()
  const { status, user, error: authError } = useAuth()

  const everybody = useListing(status === 'unavailable' ? null : 'public', () => listPublic())
  const own = useListing(user?.id ?? null, () => (user ? listMine(user.id) : Promise.resolve([])))
  const mine = new Set(own.phase === 'ready' && user ? own.rows.map((row) => row.id) : [])

  return (
    <div className="min-h-screen px-4 py-6">
      <div className="mx-auto w-full max-w-3xl">
        <BackToMenu className="mb-3" />
        <h1 className="text-3xl font-bold text-white">{t(CHALLENGE_NAME)}</h1>
        <p className="mb-5 max-w-2xl text-sm text-slate-400">
          {t(
            'Start a points race for your own group, or join one. Everybody enters their own tournament results with a screenshot as proof, and the table scores them — on how deep you ran in how big a field, with a bit on top for bounties.',
          )}
        </p>

        <LocalOnlyBanner
          published={FEATURE_CHALLENGE_PUBLISHED}
          variable={CHALLENGE_VARIABLE}
          className="mb-4"
        />

        <div className="flex flex-col gap-4">
          {status === 'unavailable' ? (
            <Panel>
              <PanelTitle>{t('Leaderboards are not available here')}</PanelTitle>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {t(
                  'A leaderboard needs accounts, so that a result belongs to the player who entered it, and this build has no account service set up.',
                )}
              </p>
            </Panel>
          ) : (
            <>
              {status === 'signed-out' && (
                <Panel>
                  <PanelTitle>{t('Sign in to start or join one')}</PanelTitle>
                  <p className="mb-4 mt-2 text-sm leading-relaxed text-slate-400">
                    {t(
                      'Reading a public leaderboard needs nothing. Starting one, joining one and entering results need an account, so that your results are yours.',
                    )}
                  </p>
                  <SignInToContinue error={authError} />
                </Panel>
              )}

              {status === 'signed-in' && (
                <>
                  <Panel>
                    <PanelTitle>{t('Your leaderboards')}</PanelTitle>
                    <ChallengeList
                      listing={own}
                      mine={new Set()}
                      empty="You are not in one yet. Start one below, or open an invite link somebody sent you."
                    />
                  </Panel>

                  <Panel>
                    <PanelTitle>{t('Start a leaderboard')}</PanelTitle>
                    <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500">
                      {t(
                        'You are its organiser and its first player. A result counts as soon as its player enters it; as organiser you can take a result out, or a player.',
                      )}
                    </p>
                    <StartForm />
                  </Panel>
                </>
              )}

              <Panel>
                <PanelTitle>{t('Public leaderboards')}</PanelTitle>
                <ChallengeList
                  listing={everybody}
                  mine={mine}
                  empty="There are no public leaderboards yet."
                />
              </Panel>
            </>
          )}

          <Panel>
            <PanelTitle>{t('How it is scored')}</PanelTitle>
            <p className="mt-2 font-mono text-sm text-indigo-300">
              S = [ 100 × √(N / R) + 25 × (Bty / Bi) ] × ⁴√(Bi / {STAKE_FLOOR})
            </p>
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-slate-500">
              {t(
                'Every leaderboard is scored the same way. N is the number of entries, R is where you finished, Bty is the bounty money you collected and Bi is the buy-in. Only ${low} to ${high} buy-ins score. The monthly table counts your best {monthly} scores of the month; the yearly one counts your best {yearly} of those.',
                {
                  low: STAKE_FLOOR,
                  high: STAKE_CEILING,
                  monthly: FORMATS.monthly.best,
                  yearly: FORMATS.yearly.best,
                },
              )}
            </p>
            <a
              href="./calculator.html"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 transition-colors hover:text-indigo-300"
            >
              {t('Open Calculator')}
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3" aria-hidden>
                <path d="m6 4 4 4-4 4" />
              </svg>
            </a>
          </Panel>
        </div>

        <Footer />
        <DeployedViewSwitch />
      </div>
    </div>
  )
}
