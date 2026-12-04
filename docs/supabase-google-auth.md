# Google sign-in, through Supabase

Everything in the code is done. What is left is account admin — creating two
projects and pasting four values between them. Until those values exist the
site builds and deploys exactly as it did before: no sign-in button on the
menu, the account page says accounts are not set up, and the browser contacts
neither Supabase nor Google.

Nothing here requires hosting to move. The site stays on GitHub Pages.

---

## How the flow actually runs

Worth having in your head, because it is what the URLs below are for:

1. Someone clicks the button on `/account.html`.
2. The browser goes to Supabase, which sends it on to Google.
3. Google asks them to approve, then returns the browser to **Supabase's own
   callback** — not to this site.
4. Supabase makes the session and returns the browser to `/account.html`
   carrying a one-time code, which the page trades for a session.

So Google only ever needs to know about **Supabase's** address, and Supabase
only ever needs to know about **this site's** address. Mixing those two up is
the usual reason a first attempt fails.

---

## 1. Create the Supabase project

<https://supabase.com/dashboard> → New project. Any region close to your
players; the free tier is fine for this.

From **Project Settings → API** copy:

- the **Project URL** — `https://<ref>.supabase.co`
- the **anon** / **publishable** key

Both are public values. They ship inside the JavaScript bundle on purpose:
the key names the project, and what a holder of it can do is decided by
row-level security in the database. The **service role** key is the dangerous
one — it must never go in this repo, in a `VITE_` variable, or anywhere near
the browser.

## 2. Create the Google OAuth client

<https://console.cloud.google.com> → **Google Auth Platform**. You will be
asked to make a project if you have none; this is a console registration and
costs nothing. It does not mean anything is hosted at Google.

**Branding / audience.** Fill in the app name, your support email and the
site's home page. Set the audience to **External**. The scopes needed are
`email`, `profile` and `openid`, which Google treats as non-sensitive — so no
app verification is required. While the app is in *Testing* only the accounts
you list as test users can sign in, so move it to *In production* when you
want it open.

**The client.** Clients → Create client → **Web application**. The one field
that matters:

> **Authorized redirect URIs** — the callback shown on Supabase's Google
> provider page, which looks like
> `https://<ref>.supabase.co/auth/v1/callback`

Copy that string from the Supabase dashboard rather than typing it from here,
so a typo cannot cost you an afternoon. You do **not** need to list
`snapper.poker` as an authorized JavaScript origin: with this flow Google
never redirects to this site, only to Supabase.

Google then gives you a **client ID** and a **client secret**. The secret is
shown once.

## 3. Join the two together

Supabase dashboard → **Authentication → Sign In / Providers → Google**:
enable it, paste the client ID and client secret, save.

Then **Authentication → URL Configuration**:

- **Site URL**: `https://snapper.poker`
- **Redirect URLs**, one line each:
  - `https://snapper.poker/account.html`
  - `http://localhost:5174/account.html`

`/account.html` is the only address the site ever asks to be returned to, from
whichever page the person started on — see `callbackUrl` in
[`src/lib/auth.ts`](../src/lib/auth.ts). One entry to keep right beats a
wildcard wide enough to cover twenty pages.

> **The www redirect.** `snapper.poker` currently 301s to `www.snapper.poker`.
> If a visitor ends up on the www host, the return address becomes
> `https://www.snapper.poker/account.html` and Supabase will refuse it as
> unlisted. Either add that line too, or fix the redirect so the apex is what
> people land on. Worth settling before you turn this on.

## 4. Put the two values where the build can see them

**Locally** — copy `.env.example` to `.env.local` and fill it in. `.env.local`
is ignored by git.

```
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<the anon / publishable key>
```

Restart `npm run dev` afterwards; Vite reads these once at startup.

**On the live site** — GitHub → repository **Settings → Secrets and variables
→ Actions → New repository secret**, twice, with those same two names. The
deploy workflow already passes them to the build. They are secrets only so
that the dashboard is the single place they live; both end up in the public
bundle regardless.

Push, or re-run the workflow, and the sign-in button appears.

## 5. Check it

With the variables set locally, `npm run dev` and open
<http://localhost:5174/account.html>. You should get the Google button, a
consent screen, and a return to the same page showing your name, email and
picture. Then open `/home.html` — the badge in the corner should know who you
are, because the session is in this origin's storage and every page reads it.

Sign out, and the badge goes back to "Sign in".

---

## What an account currently does

Signs you in. That is all, and the interface says so in as many words.

There is no table, no sync and no row-level security policy yet, because
nothing is written to the database — the tools still keep everything in the
browser. That is a deliberate stopping point: sign-in is the part that needs
external setup, and it is worth having working and verified before anything
depends on it.

When data does start moving, two things have to happen in the same change:

- **Row-level security on, before the first table.** A table without a policy
  and a public anon key is a table anyone can read. Supabase warns about this;
  the warning is correct.
- **The privacy page updated.** It already has a sign-in section that appears
  only on a configured build — see
  [`src/components/PrivacyPage.tsx`](../src/components/PrivacyPage.tsx) — and
  it currently states that nothing of yours is stored on a server. That
  sentence stops being true the moment the first row is written.

## If something goes wrong

- **`redirect_uri_mismatch` on Google's page** — the authorized redirect URI
  on the Google client is not exactly Supabase's callback. Copy it again from
  the Supabase provider page.
- **Supabase says the redirect is not allowed** — the address in step 3 does
  not match where you actually are. Usually www versus the apex, or a missing
  localhost line.
- **Button does nothing, console mentions no project** — the variables are
  absent or only one of the two is set. Half a configuration is read as none,
  on purpose; see `readConfig` in [`src/lib/supabase.ts`](../src/lib/supabase.ts).
- **Changes seem not to apply** — Google's own documentation warns that OAuth
  client settings can take anywhere from five minutes to a few hours.
