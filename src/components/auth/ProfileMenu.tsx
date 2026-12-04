/**
 * The menu behind the account badge, for somebody already signed in.
 *
 * The badge used to be a plain link to the account page, and for the
 * signed-out case it still is: the reasoning in `AccountBadge.tsx` is about
 * not throwing a visitor at a Google consent screen from a button the width
 * of a word, and that has not changed. Once you are in, though, the two
 * things you want from the corner of the page are your profile and the way
 * out, and a link that reaches them in two steps from twenty pages is worth
 * replacing with one that reaches them in one.
 *
 * It deliberately shows the picture from the session rather than the one
 * from the profile table. The session avatar is already in memory on every
 * page; reading the profile would be one request per page load on all twenty
 * of them, to change a 24-pixel circle. The profile picture is for the
 * leaderboard, which is where it is asked for.
 */

import { useEffect, useRef, useState } from 'react'
import { signOut, type AuthUser } from '../../lib/auth'
import { useT } from '../../lib/i18n'

const PROFILE_HREF = './account.html#profile'
const ACCOUNT_HREF = './account.html'

function SessionAvatar({ user, size }: { user: AuthUser; size: number }) {
  if (user.avatarUrl !== null) {
    return (
      <img
        src={user.avatarUrl}
        alt=""
        width={size}
        height={size}
        // Google's picture host does not need a referrer, and not sending
        // one keeps which page you are on out of a third party's logs.
        referrerPolicy="no-referrer"
        className="rounded-full border border-slate-700 object-cover"
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className="flex items-center justify-center rounded-full border border-slate-700 bg-slate-800 font-semibold text-slate-300"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {user.initials}
    </span>
  )
}

const ITEM =
  'block w-full px-3 py-2 text-left text-xs text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus:bg-slate-800 focus:text-white focus:outline-none'

export function ProfileMenu({ user, className = '' }: { user: AuthUser; className?: string }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const wrapper = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  // One listener pair while the menu is open, removed when it closes. Escape
  // puts focus back on the trigger, because a menu that closes and leaves
  // focus nowhere is a menu a keyboard cannot recover from.
  useEffect(() => {
    if (!open) return

    function onKeyDown(event: KeyboardEvent): void {
      if (event.key !== 'Escape') return
      setOpen(false)
      trigger.current?.focus()
    }
    function onPointerDown(event: PointerEvent): void {
      const node = event.target
      if (node instanceof Node && wrapper.current?.contains(node) === true) return
      setOpen(false)
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  return (
    <div ref={wrapper} className={`relative ${className}`}>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          setOpen((was) => !was)
        }}
        className="inline-flex max-w-[11rem] items-center gap-2 rounded-full border border-slate-800 bg-slate-900/60 py-1 pr-3 pl-1 text-xs text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
      >
        <SessionAvatar user={user} size={24} />
        <span className="truncate">{user.name}</span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t('Account')}
          className="absolute right-0 z-50 mt-1 w-56 overflow-hidden rounded-lg border border-slate-800 bg-slate-900 py-1 shadow-xl shadow-black/40"
        >
          <div className="border-b border-slate-800 px-3 pt-1 pb-2">
            <p className="truncate text-xs font-semibold text-white">{user.name}</p>
            <p className="truncate text-[11px] text-slate-500">{user.email}</p>
          </div>
          <a role="menuitem" href={PROFILE_HREF} className={ITEM}>
            {t('Your profile')}
          </a>
          <a role="menuitem" href={ACCOUNT_HREF} className={ITEM}>
            {t('Account')}
          </a>
          <button
            role="menuitem"
            type="button"
            onClick={() => {
              setOpen(false)
              void signOut()
            }}
            className={ITEM}
          >
            {t('Sign out')}
          </button>
        </div>
      )}
    </div>
  )
}
