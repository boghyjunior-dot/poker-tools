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

- **Site URL**: `https://www.snapper.poker`
- **Redirect URLs**, one line each:
  - `https://www.snapper.poker/account.html`
  - `http://localhost:5174/account.html`

`/account.html` is the only address the site ever asks to be returned to, from
whichever page the person started on — see `callbackUrl` in
[`src/lib/auth.ts`](../src/lib/auth.ts). One entry to keep right beats a
wildcard wide enough to cover twenty pages.

> **Why www and not the apex.** `snapper.poker` 301s to
> `www.snapper.poker`, because that is what the custom domain in the
> repository's GitHub Pages settings says. So everybody is on the www host
> by the time they press the button, and the address the site asks to be
> returned to is `https://www.snapper.poker/account.html`.
>
> This bit once, on the day it went live. The apex was listed here and in
> `public/CNAME` while Pages served www; Supabase refused the unlisted www
> address and fell back to the Site URL, which was still a localhost one —
> so signing in on the live site landed people on their own machine.
>
> Everything agrees on www now: `public/CNAME`, the `SITE` constant in
> `vite.config.ts`, every canonical link and the sitemap. Move back to the
> apex and all of those have to move with both fields above, or this
> happens again.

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

One thing: MTT Leaderboards. The tools still keep everything in the browser,
and nothing about them is synced.

A leaderboard is rows in three tables and screenshots in one private bucket,
and a profile is one more table and one public bucket. Two scripts set all of
it up. That is step 6.

## 6. Switch the leaderboards on

Two halves, and it needs both.

**The database.** Open the Supabase dashboard, go to **SQL Editor**, and run
both of these, in this order, pasting the whole of each:

1. [`supabase/migrations/0001_mtt_leaderboard.sql`](../supabase/migrations/0001_mtt_leaderboard.sql)
2. [`supabase/migrations/0002_player_profiles.sql`](../supabase/migrations/0002_player_profiles.sql)

Once each. Both are written to be safe to run again, so a second run after an
edit does no harm.

Nothing checks that you did this, because nothing in the browser can: the
pages simply ask, and say "leaderboards have not been switched on for this
site yet" when the API answers that it has never heard of the tables. If you
see that sentence on the live site, this step has not happened on this
project — it is the only thing that causes it.

0001 creates:

- `challenges`, `challenge_members` and `challenge_results`, with row-level
  security on from the first statement. Who may read or write a row is decided
  there and nowhere else — the code in the browser only asks.
- Three functions the site calls: `create_challenge`, `join_challenge` and
  `challenge_invite`. Leaderboards and memberships are only ever made through
  these, which is where the limits live (ten leaderboards per person, five
  hundred players per leaderboard, one player per name).
- A private storage bucket called `proofs`, 3 MB a file, images only. A
  screenshot is readable by the members of its leaderboard and nobody else,
  public leaderboards included.

0002 creates:

- `profiles`, one row per account: a quote and the path of an avatar, both
  optional. Readable by anyone and writable only by its owner. A profile
  belongs to the person rather than to a leaderboard, so it follows them into
  every board they join.
- A **public** storage bucket called `avatars`, 512 KB a file, images only.
  Public on purpose, and the one thing here that is: a table draws every
  player's face at once, and signing a URL per row would be a request per
  row. The site crops and shrinks a picture to 256px in the browser first, so
  only the pixels are uploaded.

Leaderboards work without 0002 — a player with no profile has always shown up
as initials, and that is what everybody looks like until it is run.

To check it took: **Table Editor** shows the four tables, each marked as
having RLS enabled, and **Storage** shows `proofs` marked private and
`avatars` marked public.

**The site.** The pages are held back by a build flag, like every other
unfinished thing here. In
[`.github/workflows/static.yml`](../.github/workflows/static.yml) the Build
step sets

    VITE_PUBLISH_CHALLENGE: 'true'

and that is what puts `leaderboard.html`, `challenge.html` and
`calculator.html` into the build. Delete the line and push to take them back
off.

If the flag is on and the script has not been run, nothing breaks: the pages
load and say leaderboards have not been switched on yet.

## 7. Switch The Circuit on

The minigame, which is the one page that pays people for using the others. Two
halves again.

**The database.** Same place, same way, once:

3. [`supabase/migrations/0003_circuit.sql`](../supabase/migrations/0003_circuit.sql)

It needs 0001 to have been run first — the board shows a player under the name
they chose for a leaderboard, so it reads `challenge_members`. 0002 is
optional in the same way it is for leaderboards: without it there are no
avatars and no quotes, and the board draws initials.

0003 creates:

- `circuit_towns` and `circuit_catalogue`, which are the game itself: the six
  towns with their blind values and unlock gates, and the businesses with
  their prices and incomes. Both are readable by anybody and writable by
  nobody, which is the point — **a price is a row here, never a number the
  browser sends**. Rebalancing the game means editing this file and running it
  again; the seed is written as `on conflict do update` for exactly that.
- `circuit_players`, `circuit_holdings` and `circuit_sessions`: one player's
  money, what they own, and every drill round they have claimed. No role is
  granted insert or update on any of the three.
- Five functions, which are the only way anything moves: `circuit_state`,
  `circuit_record`, `circuit_collect`, `circuit_buy` and `circuit_travel`,
  plus `circuit_board` for the table of who is ahead. This is where the limits
  live — a round must have taken at least a second and a half a decision, a
  win rate above 10 bb/100 is impossible, and a day is capped at twenty paid
  rounds and four thousand hands.

The server cannot verify a hand it did not deal, and does not pretend to. What
it can do, and does, is own every figure that decides what a claim is worth.

To check it took: **Table Editor** shows the five tables with RLS enabled, and
`circuit_towns` has six rows in it.

**The site.** In the same Build step,

    VITE_PUBLISH_CIRCUIT: 'true'

puts `circuit.html` into the build. Worth knowing before setting it: the game
is fed by the drills, and two of those are themselves held back — MDF Practice
runs only in the dev server, and Push or Fold sits behind
`VITE_PUBLISH_IN_REVIEW`. On the live site today the equity drill would be the
only thing paying.

### Things worth knowing afterwards

- **Deleting a user.** Removing somebody under **Authentication → Users**
  removes their memberships and results with them, and the leaderboards they
  organised. Their screenshots are files, which the database cannot delete on
  its own: clear `proofs/<leaderboard id>/<user id>/` under **Storage** as
  well.
- **Orphaned screenshots.** The site deletes a screenshot before the result
  it belongs to. If that request fails the result still goes, and the file is
  left behind — unreachable, since nothing links to it and the bucket is
  private, but still stored. A folder under `proofs` whose leaderboard no
  longer exists is safe to delete.
- **The privacy page.** It describes leaderboards only on a build that has
  them — see [`src/components/PrivacyPage.tsx`](../src/components/PrivacyPage.tsx).
  Anything that changes what is stored has to change that page in the same
  commit.

## If something goes wrong

- **`redirect_uri_mismatch` on Google's page** — the authorized redirect URI
  on the Google client is not exactly Supabase's callback. Copy it again from
  the Supabase provider page.
- **A page says leaderboards or profiles are not switched on** — the SQL has
  not been run against this project, or it stopped partway. Run each script
  again and watch the editor's output: it runs the whole file as one, so one
  failing statement leaves everything after it undone, and the half that did
  run looks like success from the outside.
- **`permission denied for table …` (`42501`)** — the table is there and its
  policies are there, but the role has no grant on it. Row-level security and
  grants are separate: policies pick rows, grants decide whether the role may
  read the table at all. Both scripts end with their `grant` lines, so this
  means the run stopped before them.
- **Supabase says the redirect is not allowed** — the address in step 3 does
  not match where you actually are. Usually www versus the apex, or a missing
  localhost line.
- **Button does nothing, console mentions no project** — the variables are
  absent or only one of the two is set. Half a configuration is read as none,
  on purpose; see `readConfig` in [`src/lib/supabase.ts`](../src/lib/supabase.ts).
- **Changes seem not to apply** — Google's own documentation warns that OAuth
  client settings can take anywhere from five minutes to a few hours.

## 8. Switch EV on
The currency the drills pay in. One file, once:

1. Open the SQL editor in your Supabase project.
2. Paste [`supabase/migrations/0004_ev.sql`](../supabase/migrations/0004_ev.sql) and run it.

It needs 0001 for accounts and nothing else. 0003 is optional: if you have
already run it, any purse it created is swept into the new wallet once, so
nobody loses a balance.

0004 creates:

- **`ev_rates`** — what each drill, game and exercise pays, and what it is
  capped at per day. One row per source, readable by anybody and writable by
  nobody. **Retuning the economy is an update to these rows**, not a deploy:
  `unit` is the number worth turning first.
- **`ev_wallets`** — a balance per account, and the lifetime totals.
- **`ev_ledger`** — every round and every spend, refusals included, which is
  both the audit trail and what the daily cap is counted from.
- **`ev_award`** and **`ev_wallet`** — the only two functions a browser may
  call. Neither takes a user: they read `auth.uid()`, so a page cannot name
  somebody else's wallet.

EV cannot be withdrawn, converted or transferred, and that is structural
rather than a promise — there is no function in 0004 that could, and the one
helper that moves EV off a balance is revoked from every client role.

If a drill says nothing about EV after a round, check that the page is signed
in and that the source's row in `ev_rates` has `enabled` set.

## 9. Put The Circuit on EV
Only if you run The Circuit. One file, once, after both 0003 and 0004:

1. Open the SQL editor in your Supabase project.
2. Paste [`supabase/migrations/0005_circuit_on_ev.sql`](../supabase/migrations/0005_circuit_on_ev.sql) and run it.

0003 gave the game its own purse. This retires it: buying a business spends
EV, the idle drip pays EV, and the game's standing — rank, hands, form, net
worth — is read off the EV ledger instead of its own bookkeeping. Anything
left in the old purse is swept into the wallet before the column is dropped.

It also drops `circuit_record`, the function 0003 used to pay drills. The
drills have paid through `ev_award` since 0004, so it had no callers; it
did still have a grant, and a mint nobody calls is worth removing rather
than leaving.

The drip gets a `circuit` row in `ev_rates` with mode `drip`, which means
the game prices it and `ev_rates` only caps it. Turn `daily_cap` down to
slow the idle economy without touching the drills, or clear `enabled` to
stop it paying at all while leaving the game playable as a sink.
