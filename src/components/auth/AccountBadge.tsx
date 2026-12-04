/**
 * The small account control in the corner of the menu.
 *
 * Signed out, it links to the account page rather than starting the Google
 * redirect itself. One extra click, in exchange for nobody being thrown at a
 * consent screen from a button the width of a word — the account page says
 * what an account is for first, which matters here because right now it is
 * for very little, and the sign-in flow then always begins and ends on the
 * same page.
 *
 * Signed in, there is no consent screen to protect anybody from and the two
 * things wanted from the corner of a page are the profile and the way out,
 * so it becomes a menu; see `ProfileMenu.tsx`.
 *
 * On a build with no Supabase project this renders nothing at all, so the
 * menu looks exactly as it did before accounts existed.
 */

import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { ProfileMenu } from './ProfileMenu'

const ACCOUNT_HREF = './account.html'

export function AccountBadge({ className = '' }: { className?: string }) {
  const { status, user } = useAuth()
  const t = useT()

  if (status === 'unavailable') return null

  // A fixed-height shell while the session is read, so the header does not
  // jump when the answer arrives a frame later.
  if (status === 'loading') return <span className={`block h-6 ${className}`} />

  if (status === 'signed-in' && user) {
    return <ProfileMenu user={user} className={`inline-block ${className}`} />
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
