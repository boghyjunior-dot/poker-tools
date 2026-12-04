/**
 * Where somebody sets the face and the line that go beside their name.
 *
 * Two fields and no more. A profile here is not an identity — the name a
 * player is known by is chosen per leaderboard, when they join one — it is
 * the picture and the one line that turn a column of names into people you
 * recognise. See the note at the top of `playerProfiles.ts`.
 *
 * Both fields are optional and stay optional. Somebody who never opens this
 * panel keeps their initials and their colour, ranks identically, and is
 * never prompted about it anywhere else.
 */

import { useEffect, useRef, useState } from 'react'
import { explainError } from '../../lib/challenges'
import { useT } from '../../lib/i18n'
import { prepareAvatar } from '../../lib/avatarImage'
import { initials as initialsOf, avatarTone } from '../../lib/playerProfiles'
import { QUOTE_MAX_LENGTH, quoteExcess, tidyQuote } from '../../lib/profiles'
import {
  clearAvatar,
  loadProfile,
  profileAvatarUrl,
  saveAvatar,
  saveQuote,
} from '../../lib/profileStore'

type Stage = 'loading' | 'ready' | 'failed'

function Preview({ url, name, size = 64 }: { url: string | undefined; name: string; size?: number }) {
  if (url !== undefined) {
    return (
      <img
        src={url}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-full border border-slate-700 object-cover"
        style={{ width: size, height: size }}
      />
    )
  }
  const tone = avatarTone(name)
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full border border-slate-700 font-bold"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        background: tone.background,
        color: tone.text,
      }}
    >
      {initialsOf(name)}
    </span>
  )
}

export function ProfileEditor({ userId, name }: { userId: string; name: string }) {
  const t = useT()
  const [stage, setStage] = useState<Stage>('loading')
  const [quote, setQuote] = useState('')
  const [savedQuote, setSavedQuote] = useState('')
  const [avatarPath, setAvatarPath] = useState('')
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  // Mounted with a key of the account id (see AccountPage), so this runs
  // once per profile and 'loading' is already the state it starts in.
  useEffect(() => {
    let live = true
    void loadProfile(userId)
      .then((profile) => {
        if (!live) return
        setQuote(profile?.quote ?? '')
        setSavedQuote(profile?.quote ?? '')
        setAvatarPath(profile?.avatarPath ?? '')
        setAvatarUrl(profileAvatarUrl(profile))
        setStage('ready')
      })
      .catch((error: unknown) => {
        if (!live) return
        setProblem(explainError(error))
        setStage('failed')
      })
    return () => {
      live = false
    }
  }, [userId])

  const tidied = tidyQuote(quote)
  const over = quoteExcess(quote)
  const changed = tidied !== savedQuote
  const left = QUOTE_MAX_LENGTH - tidied.length

  function announce(message: string): void {
    setDone(message)
    setProblem(null)
  }

  function onSaveQuote(): void {
    if (over > 0) return
    setBusy(true)
    setProblem(null)
    setDone(null)
    void saveQuote(userId, tidied)
      .then(() => {
        setSavedQuote(tidied)
        setQuote(tidied)
        announce(t('Saved.'))
      })
      .catch((error: unknown) => {
        setProblem(explainError(error))
      })
      .finally(() => {
        setBusy(false)
      })
  }

  function onPick(file: File | undefined): void {
    if (file === undefined) return
    setBusy(true)
    setProblem(null)
    setDone(null)
    void prepareAvatar(file)
      .then((prepared) => saveAvatar(userId, prepared, avatarPath))
      .then((path) => {
        setAvatarPath(path)
        setAvatarUrl(profileAvatarUrl({ userId, quote: savedQuote, avatarPath: path }))
        announce(t('Picture updated.'))
      })
      .catch((error: unknown) => {
        // prepareAvatar throws sentences of its own; the store throws codes.
        const message = error instanceof Error ? error.message : ''
        // prepareAvatar throws sentences; the store throws codes.
        setProblem(message.includes(' ') ? message : explainError(error))
      })
      .finally(() => {
        setBusy(false)
        // So choosing the same file again still fires a change event.
        if (fileInput.current !== null) fileInput.current.value = ''
      })
  }

  function onRemove(): void {
    setBusy(true)
    setProblem(null)
    setDone(null)
    void clearAvatar(userId, avatarPath)
      .then(() => {
        setAvatarPath('')
        setAvatarUrl(undefined)
        announce(t('Back to your initials.'))
      })
      .catch((error: unknown) => {
        setProblem(explainError(error))
      })
      .finally(() => {
        setBusy(false)
      })
  }

  return (
    <section
      id="profile"
      className="scroll-mt-4 rounded-xl border border-slate-800 bg-slate-900/60 p-5"
    >
      <h2 className="text-sm font-semibold text-white">{t('Your profile')}</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-400">
        {t(
          'The face and the line beside your name on a leaderboard. Both are optional — without them you show up with your initials, and you rank exactly the same.',
        )}
      </p>

      {stage === 'loading' && <p className="mt-4 text-sm text-slate-500">{t('Checking…')}</p>}

      {stage !== 'loading' && (
        <>
          <div className="mt-5 flex items-center gap-4">
            <Preview url={avatarUrl} name={name} />
            <div className="flex flex-wrap gap-2">
              <input
                ref={fileInput}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(event) => {
                  onPick(event.target.files?.[0])
                }}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => fileInput.current?.click()}
                className="rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100 disabled:opacity-60"
              >
                {avatarUrl === undefined ? t('Add a picture') : t('Change picture')}
              </button>
              {avatarUrl !== undefined && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={onRemove}
                  className="rounded-md border border-slate-800 px-3 py-2 text-sm text-slate-400 transition-colors hover:border-slate-700 hover:text-slate-200 disabled:opacity-60"
                >
                  {t('Remove')}
                </button>
              )}
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {t(
              'Cropped square and shrunk to 256 pixels in your browser before it is sent, so only the pixels go — not where the photo was taken.',
            )}
          </p>

          <div className="mt-5">
            <label htmlFor="profile-quote" className="block text-sm font-medium text-slate-300">
              {t('Your line')}
            </label>
            <textarea
              id="profile-quote"
              rows={2}
              value={quote}
              disabled={busy}
              onChange={(event) => {
                setQuote(event.target.value)
                setDone(null)
              }}
              placeholder={t('Only plays Sundays.')}
              className="mt-2 w-full resize-none rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-indigo-600 focus:outline-none disabled:opacity-60"
            />
            <div className="mt-1 flex items-center justify-between gap-3">
              <span className={`text-xs ${over > 0 ? 'text-rose-400' : 'text-slate-500'}`}>
                {over > 0 ? t('Too long by {n}', { n: over }) : t('{n} left', { n: left })}
              </span>
              <button
                type="button"
                disabled={busy || !changed || over > 0}
                onClick={onSaveQuote}
                className="rounded-md border border-indigo-700/60 bg-indigo-900/40 px-3 py-2 text-sm font-medium text-indigo-200 transition-colors hover:bg-indigo-900/70 disabled:opacity-50"
              >
                {busy ? t('Saving…') : t('Save')}
              </button>
            </div>
          </div>

          {problem !== null && (
            <p
              role="alert"
              className="mt-3 rounded-md border border-rose-900/60 bg-rose-950/30 px-3 py-2 text-xs text-rose-300"
            >
              {t(problem)}
            </p>
          )}
          {done !== null && (
            <p role="status" className="mt-3 text-xs text-emerald-400">
              {done}
            </p>
          )}
        </>
      )}
    </section>
  )
}
