/**
 * One leaderboard: who is in it, what they have entered, and the table.
 *
 * Reached as `challenge.html?id=…`, with `&invite=…` on the end for a
 * private one. Everything that differs between visitors is decided by the
 * database, not here: a private leaderboard simply does not come back for
 * somebody who is not in it, and a screenshot's link is only signed for a
 * member. This page draws whatever it was given and offers the actions that
 * would succeed — offering one that would not is only ever a wasted click,
 * never a hole, because the rules are enforced where the data is.
 *
 * A result counts the moment its player enters it. There is no approval
 * step; the organiser can take a result out afterwards, and the screenshot
 * is there so the rest of the table can see why it should stay.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth, type AuthUser } from '../../lib/auth'
import {
  EMPTY_RESULT,
  LIMITS,
  explainError,
  isoDay,
  playerNameProblem,
  previewResult,
  readAddress,
  readResult,
  rosterOf,
  shareLink,
  toChallengeResults,
  type Challenge,
  type ChallengeMember,
  type InvitePreview,
  type Problems,
  type ResultDraft,
  type ResultField,
  type SubmittedResult,
} from '../../lib/challenges'
import {
  deleteChallenge,
  joinChallenge,
  loadChallenge,
  peekInvite,
  proofUrl,
  removeMember,
  removeResult,
  submitResult,
  type LoadedChallenge,
} from '../../lib/challengeStore'
import { CHALLENGE_VARIABLE, FEATURE_CHALLENGE_PUBLISHED } from '../../lib/featureFlags'
import { useT } from '../../lib/i18n'
import {
  CHALLENGE_NAME,
  STAKE_CEILING,
  STAKE_FLOOR,
  isEligible,
  score,
  type ChallengeResult,
} from '../../lib/leaderboard'
import { profileFor } from '../../lib/playerProfiles'
import { cardsFor, type PlayerProfile } from '../../lib/profiles'
import { loadProfiles } from '../../lib/profileStore'
import { supabaseUrl } from '../../lib/supabase'
import { prepareProof, proofProblem } from '../../lib/proofImage'
import { BackToMenu } from '../BackToMenu'
import { DeployedViewSwitch } from '../DeployedViewSwitch'
import { Footer } from '../Footer'
import { LocalOnlyBanner } from '../LocalOnlyBanner'
import { Avatar } from './Avatar'
import { Board } from './Board'
import { BUTTON, INPUT, QUIET_BUTTON } from './challengeStyles'
import {
  ConfirmButton,
  Field,
  Panel,
  PanelTitle,
  Problem,
  SignInToContinue,
  VisibilityBadge,
} from './challengeUi'

type View =
  | { phase: 'loading' }
  | { phase: 'ready'; data: LoadedChallenge }
  /** Nothing came back: it is private, or it is not there. */
  | { phase: 'hidden'; invite: InvitePreview | null }
  | { phase: 'error'; message: string }

/**
 * Fetch the leaderboard, and again whenever asked or whenever who is asking
 * changes.
 *
 * `who` is null until the session has been read. Asking before then would
 * ask as nobody, get "not found" for a private leaderboard its own member is
 * looking at, and flash the wrong page at them.
 */
function useChallenge(
  id: string | null,
  inviteCode: string | null,
  who: string | null,
): [View, () => void] {
  const [view, setView] = useState<View>({ phase: 'loading' })
  const [asked, setAsked] = useState(0)

  useEffect(() => {
    if (id === null || who === null) return
    let stale = false
    const load = async (): Promise<View> => {
      const data = await loadChallenge(id)
      if (data !== null) return { phase: 'ready', data }
      const invite = inviteCode !== null ? await peekInvite(id, inviteCode) : null
      return { phase: 'hidden', invite }
    }
    load().then(
      (next) => {
        if (!stale) setView(next)
      },
      (error: unknown) => {
        if (!stale) setView({ phase: 'error', message: explainError(error) })
      },
    )
    return () => {
      stale = true
    }
  }, [id, inviteCode, who, asked])

  const reload = useCallback(() => {
    setAsked((count) => count + 1)
  }, [])
  return [view, reload]
}

const points = (value: number) => Math.round(value).toLocaleString('en-US')

// ------------------------------------------------------------------ joining --

function JoinForm({
  challengeId,
  inviteCode,
  onJoined,
}: {
  challengeId: string
  inviteCode: string | null
  onJoined: () => void
}) {
  const t = useT()
  const [name, setName] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const found = playerNameProblem(name)
    setProblem(found)
    if (found !== null) return
    setBusy(true)
    joinChallenge(challengeId, name, inviteCode).then(onJoined, (error: unknown) => {
      setProblem(explainError(error))
      setBusy(false)
    })
  }

  return (
    <form onSubmit={submit} noValidate className="mt-4 flex flex-wrap items-start gap-3">
      <Field
        label="Your player name"
        problem={problem ?? undefined}
        hint="What everybody in the leaderboard sees you as. It does not have to be your real name."
        className="min-w-[14rem] flex-1"
      >
        <input
          className={INPUT}
          value={name}
          maxLength={LIMITS.playerMax}
          autoComplete="nickname"
          onChange={(event) => {
            setName(event.target.value)
          }}
        />
      </Field>
      <button type="submit" disabled={busy} className={`${BUTTON} mt-[1.35rem]`}>
        {busy ? t('Joining…') : t('Join')}
      </button>
    </form>
  )
}

/** The offer to join, for somebody who can see the leaderboard but is not in it. */
function JoinPanel({
  challengeId,
  inviteCode,
  signedIn,
  authError,
  onJoined,
}: {
  challengeId: string
  inviteCode: string | null
  signedIn: boolean
  authError: string | null
  onJoined: () => void
}) {
  const t = useT()
  return (
    <Panel className="border-indigo-800/60">
      <PanelTitle>{t('Join this leaderboard')}</PanelTitle>
      {signedIn ? (
        <>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
            {t(
              'Pick the name you will play under. Once you are in, you enter your own results, each with a screenshot as proof.',
            )}
          </p>
          <JoinForm challengeId={challengeId} inviteCode={inviteCode} onJoined={onJoined} />
        </>
      ) : (
        <>
          <p className="mb-4 mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
            {t(
              'Joining needs an account, so that the results you enter are yours. Sign in and you will be brought straight back here.',
            )}
          </p>
          <SignInToContinue error={authError} />
        </>
      )}
    </Panel>
  )
}

// ------------------------------------------------------------ adding a result --

const NUMERIC = { inputMode: 'decimal', autoComplete: 'off' } as const

function ResultForm({
  challengeId,
  userId,
  today,
  onAdded,
}: {
  challengeId: string
  userId: string
  today: string
  onAdded: () => void
}) {
  const t = useT()
  const [draft, setDraft] = useState<ResultDraft>({ ...EMPTY_RESULT, playedOn: today })
  const [file, setFile] = useState<File | null>(null)
  /** Bumped to remount the file input, which is the only way to empty one. */
  const [fileRound, setFileRound] = useState(0)
  const [problems, setProblems] = useState<Problems<ResultField>>({})
  const [fileProblem, setFileProblem] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [added, setAdded] = useState(false)

  const set = (key: ResultField) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setAdded(false)
    setDraft((current) => ({ ...current, [key]: event.target.value }))
  }

  const preview = previewResult(draft)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const read = readResult(draft, today)
    const picture = proofProblem(file)
    setProblems(read.problems ?? {})
    setFileProblem(picture)
    setError(null)
    setAdded(false)
    if (read.input === null || picture !== null || file === null) return

    setBusy(true)
    try {
      let proof
      try {
        proof = await prepareProof(file)
      } catch (failure) {
        // These are sentences written for the player, not database errors.
        setFileProblem(failure instanceof Error ? failure.message : 'That picture could not be opened. Try a PNG or a JPEG.')
        return
      }
      await submitResult(challengeId, userId, read.input, proof)
      setDraft({ ...EMPTY_RESULT, playedOn: draft.playedOn })
      setFile(null)
      setFileRound((round) => round + 1)
      setAdded(true)
      onAdded()
    } catch (failure) {
      setError(explainError(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      onSubmit={(event) => {
        void submit(event)
      }}
      noValidate
      className="mt-4 grid gap-4 sm:grid-cols-6"
    >
      <Field label="Played on" problem={problems.playedOn} className="sm:col-span-2">
        <input type="date" className={INPUT} value={draft.playedOn} max={today} onChange={set('playedOn')} />
      </Field>
      <Field label="Tournament" problem={problems.event} className="sm:col-span-4">
        <input
          className={INPUT}
          value={draft.event}
          maxLength={LIMITS.eventMax}
          placeholder={t('Bounty Hunters $11')}
          onChange={set('event')}
        />
      </Field>

      <Field label="Site" optional problem={problems.site} className="sm:col-span-2">
        <input className={INPUT} value={draft.site} maxLength={LIMITS.siteMax} onChange={set('site')} />
      </Field>
      <Field label="Entries" problem={problems.entrants} className="sm:col-span-2">
        <input className={INPUT} value={draft.entrants} {...NUMERIC} inputMode="numeric" onChange={set('entrants')} />
      </Field>
      <Field label="You finished" problem={problems.place} className="sm:col-span-2">
        <input className={INPUT} value={draft.place} {...NUMERIC} inputMode="numeric" onChange={set('place')} />
      </Field>

      <Field label="Buy-in ($)" problem={problems.buyIn} className="sm:col-span-2">
        <input className={INPUT} value={draft.buyIn} {...NUMERIC} onChange={set('buyIn')} />
      </Field>
      <Field label="Bounties won ($)" optional problem={problems.bounties} className="sm:col-span-2">
        <input className={INPUT} value={draft.bounties} {...NUMERIC} onChange={set('bounties')} />
      </Field>
      <Field label="Prize ($)" optional problem={problems.cashed} className="sm:col-span-2">
        <input className={INPUT} value={draft.cashed} {...NUMERIC} onChange={set('cashed')} />
      </Field>

      <Field
        label="Screenshot"
        problem={fileProblem ?? undefined}
        hint="The lobby or results screen showing the tournament, the field and where you finished. Only the players in this leaderboard can open it. It is scaled down before it is stored."
        className="sm:col-span-6"
      >
        <input
          key={fileRound}
          type="file"
          accept="image/*"
          onChange={(event) => {
            setAdded(false)
            setFileProblem(null)
            setFile(event.target.files?.[0] ?? null)
          }}
          className="block w-full text-xs text-slate-400 file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-slate-800 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate-200 hover:file:bg-slate-700"
        />
      </Field>

      <p className="text-sm text-slate-400 sm:col-span-4" aria-live="polite">
        {preview === null ? (
          <span className="text-slate-500">
            {t('Fill in the entries, your place and the buy-in to see what it scores.')}
          </span>
        ) : isEligible(preview) ? (
          <>
            {t('This result scores')}{' '}
            <span className="font-bold tabular-nums text-white">{points(score(preview))}</span>{' '}
            {t('points.')}
          </>
        ) : (
          <span className="text-amber-300">
            {t(
              'That buy-in is outside the ${low}–${high} band, so the result is kept on the record and scores nothing.',
              { low: STAKE_FLOOR, high: STAKE_CEILING },
            )}
          </span>
        )}
      </p>
      <div className="flex items-start sm:col-span-2 sm:justify-end">
        <button type="submit" disabled={busy} className={BUTTON}>
          {busy ? t('Adding…') : t('Add the result')}
        </button>
      </div>

      {error !== null && <Problem message={error} className="sm:col-span-6" />}
      {added && (
        <p role="status" className="rounded-md border border-emerald-900/60 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-300 sm:col-span-6">
          {t('Added. It is on the table now.')}
        </p>
      )}
    </form>
  )
}

// ---------------------------------------------------------------- the proof --

/**
 * A screenshot, opened over the page.
 *
 * In a dialog rather than a new tab because the link has to be asked for
 * first, and a tab opened after waiting for an answer is a pop-up that
 * browsers block.
 */
function ProofDialog({
  result,
  player,
  onClose,
}: {
  result: SubmittedResult | null
  player: string
  onClose: () => void
}) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)
  const [loaded, setLoaded] = useState<{ path: string; url?: string; error?: string } | null>(null)
  const path = result?.proofPath ?? null

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (path !== null && !dialog.open) dialog.showModal()
    if (path === null && dialog.open) dialog.close()
  }, [path])

  useEffect(() => {
    if (path === null) return
    let stale = false
    proofUrl(path).then(
      (url) => {
        if (!stale) setLoaded({ path, url })
      },
      (error: unknown) => {
        if (!stale) setLoaded({ path, error: explainError(error) })
      },
    )
    return () => {
      stale = true
    }
  }, [path])

  // Whatever was fetched for a different result is not this one's picture.
  const current = loaded !== null && loaded.path === path ? loaded : null

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => {
        // A click on the backdrop lands on the dialog element itself.
        if (event.target === ref.current) onClose()
      }}
      className="m-auto w-[min(96vw,64rem)] max-w-none rounded-xl border border-slate-700 bg-slate-900 p-0 text-slate-200 backdrop:bg-black/70"
    >
      {result !== null && (
        <div className="p-4">
          <div className="mb-3 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {player} · {result.event}
              </p>
              <p className="text-xs text-slate-500">
                {result.playedOn} · {t('{place} of {entrants}', {
                  place: result.place,
                  entrants: result.entrants.toLocaleString('en-US'),
                })}
              </p>
            </div>
            <button type="button" onClick={onClose} className={QUIET_BUTTON}>
              {t('Close')}
            </button>
          </div>
          {current === null ? (
            <p className="py-10 text-center text-sm text-slate-500">{t('Loading…')}</p>
          ) : current.url !== undefined ? (
            <img
              src={current.url}
              alt={t('Screenshot submitted as proof of this result')}
              referrerPolicy="no-referrer"
              className="mx-auto max-h-[78vh] w-auto max-w-full rounded-md"
            />
          ) : (
            <Problem message={current.error ?? 'That did not work. Check your connection and try again.'} />
          )}
        </div>
      )}
    </dialog>
  )
}

// ---------------------------------------------------------- one leaderboard --

function Heading({ challenge, members }: { challenge: Pick<Challenge, 'name' | 'description' | 'visibility'>; members: number | null }) {
  const t = useT()
  return (
    <header className="mb-5">
      <h1 className="text-3xl font-bold text-white">{challenge.name}</h1>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <VisibilityBadge visibility={challenge.visibility} />
        {members !== null && (
          <span>{members === 1 ? t('1 player') : t('{n} players', { n: members })}</span>
        )}
      </p>
      {challenge.description !== '' && (
        <p className="mt-3 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-slate-400">
          {challenge.description}
        </p>
      )}
    </header>
  )
}

function ShareBox({ challenge }: { challenge: Challenge }) {
  const t = useT()
  const [copied, setCopied] = useState(false)
  const link = shareLink(challenge, window.location.href)

  return (
    <Panel>
      <PanelTitle>{t('Invite players')}</PanelTitle>
      <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500">
        {challenge.visibility === 'private'
          ? t(
              'This leaderboard is private. Anybody who has this link can see it and join, so send it only to the people you want in.',
            )
          : t('This leaderboard is public: it is listed, and anybody signed in can join. This is its address.')}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <input
          readOnly
          value={link}
          aria-label={t('Invite link')}
          onFocus={(event) => {
            event.target.select()
          }}
          className={`${INPUT} min-w-0 flex-1 font-mono text-xs`}
        />
        <button
          type="button"
          className={QUIET_BUTTON}
          onClick={() => {
            void navigator.clipboard.writeText(link).then(
              () => {
                setCopied(true)
              },
              () => {
                setCopied(false)
              },
            )
          }}
        >
          {copied ? t('Copied') : t('Copy link')}
        </button>
      </div>
    </Panel>
  )
}

function Loaded({
  data,
  user,
  today,
  authError,
  reload,
}: {
  data: LoadedChallenge
  user: AuthUser | null
  today: string
  authError: string | null
  reload: () => void
}) {
  const t = useT()
  const { challenge, members, results } = data

  const me = user ? members.find((member) => member.userId === user.id) : undefined
  const organiser = user !== null && user.id === challenge.ownerId

  const scored = useMemo(() => toChallengeResults(results, members), [results, members])
  const roster = useMemo(() => rosterOf(members), [members])
  // The faces and the lines beside the names. Loaded separately from the
  // leaderboard rather than joined onto it, because a profile belongs to the
  // account and not to this board, and because loadProfiles never throws —
  // a board whose standings refused to draw until everyone had uploaded a
  // picture would be worse than a board of initials. See profileStore.ts.
  const [profiles, setProfiles] = useState<readonly PlayerProfile[]>([])
  const memberKey = members.map((member) => member.userId).join(',')
  useEffect(() => {
    let live = true
    const ids = memberKey === '' ? [] : memberKey.split(',')
    void loadProfiles(ids).then((found) => {
      if (live) setProfiles(found)
    })
    return () => {
      live = false
    }
  }, [memberKey])

  const cards = useMemo(() => cardsFor(members, profiles, supabaseUrl()), [members, profiles])
  const stored = useMemo(() => new Map(results.map((result) => [result.id, result])), [results])
  const names = useMemo(
    () => new Map(members.map((member) => [member.userId, member.displayName])),
    [members],
  )

  const [adding, setAdding] = useState(false)
  const [proof, setProof] = useState<SubmittedResult | null>(null)
  const [working, setWorking] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  /** Run something that changes the leaderboard, then fetch it again. */
  const act = (work: () => Promise<void>, after: () => void = reload) => {
    setWorking(true)
    setProblem(null)
    work().then(
      () => {
        setWorking(false)
        after()
      },
      (error: unknown) => {
        setWorking(false)
        setProblem(explainError(error))
        // Fetched again even so: "it was already gone" is a failure whose
        // cure is showing the page as it now is.
        reload()
      },
    )
  }

  const entryActions = (entry: ChallengeResult) => {
    const row = stored.get(entry.id)
    if (row === undefined) return null
    const removable = organiser || row.userId === user?.id
    return (
      <span className="inline-flex items-center justify-end gap-3">
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => {
            setProof(row)
          }}
          className="text-xs font-semibold text-indigo-400 underline-offset-2 transition-colors hover:text-indigo-300 hover:underline"
        >
          {t('View')}
        </button>
        {removable && (
          <ConfirmButton
            label="Remove"
            question="Remove this result?"
            confirmLabel="Remove"
            busy={working}
            onConfirm={() => {
              act(() => removeResult(row))
            }}
          />
        )}
      </span>
    )
  }

  return (
    <>
      <Heading challenge={challenge} members={members.length} />

      <div className="flex flex-col gap-4">
        {problem !== null && <Problem message={problem} className="" />}

        {me === undefined ? (
          <JoinPanel
            challengeId={challenge.id}
            inviteCode={null}
            signedIn={user !== null}
            authError={authError}
            onJoined={reload}
          />
        ) : (
          <Panel>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <PanelTitle>{t('Enter a result')}</PanelTitle>
                <p className="mt-0.5 text-xs text-slate-500">
                  {t('You are playing as {name}.', { name: me.displayName })}{' '}
                  {t('A result counts as soon as you add it, and needs a screenshot.')}
                </p>
              </div>
              {!adding && user !== null && (
                <button
                  type="button"
                  className={BUTTON}
                  onClick={() => {
                    setAdding(true)
                  }}
                >
                  {t('Add a result')}
                </button>
              )}
            </div>
            {adding && user !== null && (
              <ResultForm challengeId={challenge.id} userId={user.id} today={today} onAdded={reload} />
            )}
          </Panel>
        )}

        <Board
          key={challenge.id}
          results={scored}
          roster={roster}
          cards={cards}
          today={today}
          // Only members get the column: nobody else can open a screenshot,
          // and a link that always fails is worse than no link.
          entryActions={me !== undefined ? entryActions : undefined}
        />

        <Panel>
          <PanelTitle>{t('Players')}</PanelTitle>
          <ul className="mt-3 divide-y divide-slate-800/70">
            {members.map((member) => (
              <MemberRow
                key={member.userId}
                member={member}
                isOrganiser={member.userId === challenge.ownerId}
                isMe={member.userId === user?.id}
                card={profileFor(member.displayName, cards)}
                canRemove={organiser && member.userId !== challenge.ownerId}
                busy={working}
                onRemove={() => {
                  act(() => removeMember(challenge.id, member.userId))
                }}
              />
            ))}
          </ul>
        </Panel>

        {me !== undefined && <ShareBox challenge={challenge} />}

        {me !== undefined && (
          <Panel>
            {organiser ? (
              <>
                <PanelTitle>{t('End this leaderboard')}</PanelTitle>
                <p className="mb-3 mt-1 max-w-2xl text-xs leading-relaxed text-slate-500">
                  {t(
                    'Deleting it removes the table, every result and every screenshot, for everybody in it. It cannot be brought back.',
                  )}
                </p>
                <ConfirmButton
                  label="Delete this leaderboard"
                  question="Delete it for everybody, for good?"
                  confirmLabel="Delete"
                  busy={working}
                  className="justify-start"
                  onConfirm={() => {
                    act(
                      () => deleteChallenge(challenge.id),
                      () => {
                        window.location.assign('./leaderboard.html')
                      },
                    )
                  }}
                />
              </>
            ) : (
              <>
                <PanelTitle>{t('Leave this leaderboard')}</PanelTitle>
                <p className="mb-3 mt-1 max-w-2xl text-xs leading-relaxed text-slate-500">
                  {t(
                    'Leaving takes your name off the table and deletes the results and screenshots you entered here. It cannot be undone, though you can join again and start from nothing.',
                  )}
                </p>
                <ConfirmButton
                  label="Leave"
                  question="Leave, and delete your results here?"
                  confirmLabel="Leave"
                  busy={working}
                  className="justify-start"
                  onConfirm={() => {
                    if (user === null) return
                    act(
                      () => removeMember(challenge.id, user.id),
                      () => {
                        window.location.assign('./leaderboard.html')
                      },
                    )
                  }}
                />
              </>
            )}
          </Panel>
        )}
      </div>

      <ProofDialog
        result={proof}
        player={proof ? (names.get(proof.userId) ?? '') : ''}
        onClose={() => {
          setProof(null)
        }}
      />
    </>
  )
}

function MemberRow({
  member,
  card,
  isOrganiser,
  isMe,
  canRemove,
  busy,
  onRemove,
}: {
  member: ChallengeMember
  card: { name: string; description: string }
  isOrganiser: boolean
  isMe: boolean
  canRemove: boolean
  busy: boolean
  onRemove: () => void
}) {
  const t = useT()
  return (
    <li className="flex flex-wrap items-center gap-3 py-2">
      <Avatar card={card} size={28} />
      <span className="font-medium text-slate-100">{member.displayName}</span>
      {isOrganiser && (
        <span className="rounded bg-amber-950/60 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
          {t('Organiser')}
        </span>
      )}
      {isMe && (
        <span className="rounded bg-indigo-950/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-300">
          {t('You')}
        </span>
      )}
      <span className="ml-auto flex items-center gap-3">
        {member.joinedAt !== '' && (
          <span className="text-xs tabular-nums text-slate-600">
            {t('joined {date}', { date: member.joinedAt.slice(0, 10) })}
          </span>
        )}
        {canRemove && (
          <ConfirmButton
            label="Remove"
            question="Remove this player and all their results?"
            confirmLabel="Remove"
            busy={busy}
            onConfirm={onRemove}
          />
        )}
      </span>
    </li>
  )
}

/** The page for an address that did not produce a leaderboard. */
function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  const t = useT()
  return (
    <Panel>
      <PanelTitle>{t(title)}</PanelTitle>
      <div className="mt-2 space-y-3 text-sm leading-relaxed text-slate-400">{children}</div>
      <a
        href="./leaderboard.html"
        className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 transition-colors hover:text-indigo-300"
      >
        {t('All leaderboards')}
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3" aria-hidden>
          <path d="m6 4 4 4-4 4" />
        </svg>
      </a>
    </Panel>
  )
}

export function ChallengePage() {
  const t = useT()
  const { status, user, error: authError } = useAuth()
  // Read once: the address does not change under a page that is a document.
  const [address] = useState(() => readAddress(window.location.search))
  const [today] = useState(() => isoDay())

  const who = status === 'loading' || status === 'unavailable' ? null : (user?.id ?? 'nobody')
  const [view, reload] = useChallenge(address.id, address.invite, who)

  let body: React.ReactNode
  if (status === 'unavailable') {
    body = (
      <Notice title="Leaderboards are not available here">
        <p>
          {t(
            'A leaderboard needs accounts, so that a result belongs to the player who entered it, and this build has no account service set up.',
          )}
        </p>
      </Notice>
    )
  } else if (address.id === null) {
    body = (
      <Notice title="This link does not lead to a leaderboard">
        <p>{t('The address is missing the part that says which one. Check the link you were sent, or pick one from the list.')}</p>
      </Notice>
    )
  } else if (who === null || view.phase === 'loading') {
    body = <p className="py-10 text-sm text-slate-500">{t('Loading…')}</p>
  } else if (view.phase === 'error') {
    body = (
      <Notice title="The leaderboard could not be loaded">
        <Problem message={view.message} className="" />
        <button type="button" className={QUIET_BUTTON} onClick={reload}>
          {t('Try again')}
        </button>
      </Notice>
    )
  } else if (view.phase === 'hidden' && view.invite !== null) {
    body = (
      <>
        <Heading challenge={view.invite} members={view.invite.members} />
        <JoinPanel
          challengeId={view.invite.id}
          inviteCode={address.invite}
          signedIn={user !== null}
          authError={authError}
          onJoined={reload}
        />
        <p className="mt-4 text-xs leading-relaxed text-slate-500">
          {t('You have been invited to a private leaderboard. The table and its players are shown once you are in.')}
        </p>
      </>
    )
  } else if (view.phase === 'hidden') {
    body = (
      <Notice title="This leaderboard is private, or it is not there">
        <p>
          {t(
            'If somebody invited you, open the invite link they sent: it carries a code that this address is missing or has wrong.',
          )}
        </p>
        {user === null && (
          <>
            <p>{t('If you are already in it, sign in to see it.')}</p>
            <SignInToContinue error={authError} />
          </>
        )}
      </Notice>
    )
  } else {
    body = <Loaded data={view.data} user={user} today={today} authError={authError} reload={reload} />
  }

  return (
    <div className="min-h-screen px-4 py-6">
      <div className="mx-auto w-full max-w-5xl">
        <BackToMenu className="mb-3" href="./leaderboard.html" label={CHALLENGE_NAME} />
        <LocalOnlyBanner
          published={FEATURE_CHALLENGE_PUBLISHED}
          variable={CHALLENGE_VARIABLE}
          className="mb-4"
        />
        {body}
        <Footer />
        <DeployedViewSwitch />
      </div>
    </div>
  )
}
