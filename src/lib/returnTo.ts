/**
 * Getting somebody back to where they were once they have signed in.
 *
 * Google always returns the browser to the account page — one fixed address,
 * for the reasons given in `auth.ts`. That is fine when signing in was the
 * point, and wrong when it was a step: somebody who opened an invite link
 * and pressed "sign in to join" should land back on the invitation, not on a
 * page telling them their own name.
 *
 * So the page they left writes its address down first, and the account page
 * reads it once and goes there. Session storage, because it is this tab's
 * and survives the round trip to Google and back. The rules about what may
 * be written and read are in `challenges.ts`, where they are tested; this is
 * only the storage.
 */

import { RETURN_KEY, readReturn, writeReturn } from './challenges'

/** Note where to come back to. `to` is a page of this site: `./name.html?…`. */
export function rememberReturn(to: string): void {
  try {
    const value = writeReturn(to, Date.now())
    if (value !== null) window.sessionStorage.setItem(RETURN_KEY, value)
  } catch {
    // Storage switched off. They land on the account page, which has a
    // link back to the tools; nothing is lost but a click.
  }
}

/** Where to go back to, if anywhere. Reading it clears it: it is used once. */
export function takeReturn(): string | null {
  try {
    const raw = window.sessionStorage.getItem(RETURN_KEY)
    if (raw === null) return null
    window.sessionStorage.removeItem(RETURN_KEY)
    return readReturn(raw, Date.now())
  } catch {
    return null
  }
}

/** This page's own address, in the form `rememberReturn` accepts. */
export function thisPage(): string {
  const file = window.location.pathname.split('/').pop() || 'index.html'
  return `./${file}${window.location.search}`
}
