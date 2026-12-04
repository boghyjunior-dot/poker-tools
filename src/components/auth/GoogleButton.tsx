/**
 * The "Sign in with Google" button.
 *
 * Google's branding rules are specific about this one: their four-colour G,
 * unaltered, on a plain white or plain black field, with one of their
 * sanctioned labels beside it. White is used here even though the site is
 * dark, because it is the version people have learned to recognise and the
 * point of the button is to be recognised instantly.
 *
 * The label is a prop because the same control is "Sign in" on the account
 * page and "Sign up" when nobody has an account yet, and Google allows both
 * wordings. Everything else about it is fixed.
 */

import { useT } from '../../lib/i18n'

/** Google's G, at the 18px grid their asset pack is drawn on. */
function GoogleG() {
  return (
    <svg viewBox="0 0 18 18" aria-hidden="true" className="h-[18px] w-[18px] shrink-0">
      <path
        fill="#4285F4"
        d="M17.64 9.2045c0-.6381-.0573-1.2518-.1636-1.8409H9v3.4814h4.8436c-.2086 1.125-.8427 2.0782-1.7959 2.7164v2.2581h2.9087c1.7018-1.5668 2.6836-3.874 2.6836-6.615z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.4673-.806 5.9564-2.1805l-2.9087-2.2581c-.8059.54-1.8368.859-3.0477.859-2.344 0-4.3282-1.5831-5.036-3.7104H.9573v2.3318C2.4382 15.9832 5.4818 18 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.71c-.18-.54-.2822-1.1168-.2822-1.71s.1023-1.17.2823-1.71V4.9582H.9573A8.9965 8.9965 0 0 0 0 9c0 1.4523.3477 2.8268.9573 4.0418L3.964 10.71z"
      />
      <path
        fill="#EA4335"
        d="M9 3.5795c1.3214 0 2.5077.4541 3.4405 1.346l2.5813-2.5814C13.4632.8918 11.426 0 9 0 5.4818 0 2.4382 2.0168.9573 4.9582L3.964 7.29C4.6718 5.1627 6.6559 3.5795 9 3.5795z"
      />
    </svg>
  )
}

export function GoogleButton({
  onClick,
  label = 'Sign in with Google',
  busy = false,
  className = '',
}: {
  onClick: () => void
  label?: string
  busy?: boolean
  className?: string
}) {
  const t = useT()

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={`inline-flex items-center justify-center gap-3 rounded-md bg-white px-4 py-2.5 text-sm font-medium text-[#1f1f1f] shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      <GoogleG />
      <span>{busy ? t('Taking you to Google…') : t(label)}</span>
    </button>
  )
}
