/**
 * The small account control in the corner of the menu.
 *
 * It links to the account page rather than starting the Google redirect
 * itself. One extra click, in exchange for nobody being thrown at a consent
 * screen from a button the width of a word — the account page says what an
 * account is for first, which matters here because right now it is for very
 * little, and the sign-in flow then always begins and ends on the same page.
 *
 * On a build with no Supabase project this renders nothing at all, so the
 * menu looks exactly as it did before accounts existed.
 */

import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'

const ACCOUNT_HREF = './account.html'

function Avatar({ url, initials, name }: { url: string | null; initials: string; name: string }) {
  if (url !== null) {
    return (
      <img
        src={url}
        alt=""
        width={24}
        height={24}
        // Google's picture host does not need a referrer, and not sending
        // one keeps which page you are on out of a third party's logs.
        referrerPolicy="no-referrer"
        className="h-6 w-6 rounded-full border border-slate-700 object-cover"
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      title={name}
      className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-[10px] font-semibold text-slate-300"
    >
      {initials}
    </span>
  )
}

export function AccountBadge({ className = '' }: { className?: string }) {
  const { status, user } = useAuth()
  const t = useT()

  if (status === 'unavailable') return null

  // A fixed-height shell while the session is read, so the header does not
  // jump when the answer arrives a frame later.
  if (status === 'loading') return <span className={`block h-6 ${className}`} />

  if (status === 'signed-in' && user) {
    return (
      <a
        href={ACCOUNT_HREF}
        className={`inline-flex max-w-[11rem] items-center gap-2 rounded-full border border-slate-800 bg-slate-900/60 py-1 pr-3 pl-1 text-xs text-slate-300 transition-colors hover:border-slate-700 hover:text-white ${className}`}
      >
        <Avatar url={user.avatarUrl} initials={user.initials} name={user.name} />
        <span className="truncate">{user.name}</span>
      </a>
    )
  }

  return (
    <a
      href={ACCOUNT_HREF}
      className={`inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/60 px-3 py-1.5 text-xs text-slate-400 transition-colors hover:border-slate-700 hover:text-slate-100 ${className}`}
    >
      {t('Sign in')}
    </a>
  )
}
