/**
 * What the site does with people's data, which is currently very little.
 *
 * Written to describe what is true today rather than what might be true
 * later: a policy that promises less than it does is useless, and one that
 * claims processing that is not happening is worse.
 *
 * Which is why several passages below are conditional on whether this build
 * has a Supabase project behind it. That is not cleverness for its own sake.
 * Accounts are an optional, build-time addition: a build without the
 * variables makes no request to anybody and has nothing to sign in to, and
 * telling that visitor their data goes to Google and Supabase would be a
 * false statement about the site they are looking at. A visitor should read
 * a description of the site in front of them, so the page reads the same
 * switch the sign-in button does.
 *
 * Leaderboards are conditional for the same reason, and they matter more:
 * they are the one feature that puts what a visitor types, and a picture
 * they attach, on a server where other people can see it. A build that has
 * them says so in detail; a build that does not says nothing about them.
 *
 * Anything that changes what is collected has to change this page in the
 * same commit, and the date below is the one to bump when it does.
 */

import { BackToMenu } from './BackToMenu'
import { Footer } from './Footer'
import { FEATURE_CIRCUIT_ENABLED } from '../lib/featureFlags'
import { authIsConfigured } from '../lib/supabase'
import { useT } from '../lib/i18n'

const CONTACT_EMAIL = 'snapper.gto@gmail.com'
const UPDATED = '8 December 2026'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-slate-400">{children}</div>
    </section>
  )
}

function Mail() {
  return (
    <a
      href={`mailto:${CONTACT_EMAIL}`}
      className="text-slate-300 underline decoration-slate-700 underline-offset-2 transition-colors hover:text-slate-100 hover:decoration-slate-500"
    >
      {CONTACT_EMAIL}
    </a>
  )
}

export function PrivacyPage() {
  const t = useT()
  const accounts = authIsConfigured()
  // The leaderboards ship on every build, so what is left to ask is
  // whether this one has anywhere to sign in to.
  const boards = accounts
  // The Circuit, likewise: the page, and an account for it to belong to.
  const circuit = accounts && FEATURE_CIRCUIT_ENABLED
  // Grind ships on every build too, and it is the one part of the site that
  // cannot be used without signing in — so on a build with nowhere to sign
  // in to there is nothing of it to describe.
  const grind = accounts

  return (
    <div className="min-h-screen px-4 py-6">
      <div className="mx-auto w-full max-w-3xl">
        <BackToMenu href="./home.html" className="mb-3" />
        <h1 className="text-3xl font-bold text-white">{t('Privacy Policy')}</h1>
        <p className="mb-6 text-sm text-slate-400">
          {t('Last updated: {date}', { date: t(UPDATED) })}
        </p>

        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-emerald-800/60 bg-emerald-950/20 p-5">
            <h2 className="text-sm font-semibold text-white">{t('The short version')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {boards
                ? t(
                    'There is no analytics, no advertising and no tracking of any kind. The calculators and drills ask you for nothing, and what they remember, your own browser remembers, on your own device. Two things are stored on a server, and both need you to sign in first: a leaderboard you join, which the other players can see, and Grind — your tournament schedule and your results log, which nobody but you can see.',
                  )
                : accounts
                ? t(
                    'There is no analytics, no advertising and no tracking of any kind. You can sign in with Google if you want to, and nothing on the site asks you to. What the tools remember, your own browser remembers, on your own device.',
                  )
                : t(
                    'There are no accounts, no analytics, no advertising and no tracking of any kind. The site asks you for nothing and stores nothing about you. What the tools remember, your own browser remembers, on your own device.',
                  )}
            </p>
          </section>

          <Section title={t('Who is behind this')}>
            <p>
              {t(
                'Poker Tools at snapper.poker is run by one person as a personal project, not by a company. For anything in this policy, write to',
              )}{' '}
              <Mail />
              {t('.')}
            </p>
          </Section>

          <Section title={t('What the site collects')}>
            <p>
              {accounts
                ? t(
                    'Nothing, unless you choose to sign in. There is no contact form and no analytics script. No advertising or tracking cookies are set. Nothing you type into a calculator is sent anywhere, signed in or not.',
                  )
                : t(
                    'Nothing. There is no sign-up, no contact form and no analytics script. No cookies are set. Nothing you type into a calculator is sent anywhere.',
                  )}
            </p>
            <p>
              {boards
                ? t(
                    'There are no third-party fonts, no content delivery networks, no embedded videos and no social buttons. Apart from the sign-in and the leaderboards described below, everything the page loads comes from this domain.',
                  )
                : accounts
                ? t(
                    'There are no third-party fonts, no content delivery networks, no embedded videos and no social buttons. Apart from the sign-in described below, everything the page loads comes from this domain.',
                  )
                : t(
                    'The site also makes no requests to anyone else: there are no third-party fonts, no content delivery networks, no embedded videos and no social buttons. Everything the page loads comes from this domain, so no other company learns that you visited.',
                  )}
            </p>
          </Section>

          {accounts && (
            <Section title={t('Signing in')}>
              <p>
                {t(
                  'Signing in is optional everywhere but Grind, which cannot work without it — the whole point of it is keeping a list somewhere other than one browser. Every calculator and drill works signed out. If you never sign in, nothing in this section happens to you.',
                )}
              </p>
              <p>
                {t(
                  'If you do sign in, Google asks you to approve it and then tells the site three things: your name, your email address and your profile picture. The site never sees your Google password and can read nothing else in your Google account.',
                )}
              </p>
              <p>
                {t(
                  'The account itself is held by Supabase, which runs the sign-in and stores that record on this site’s behalf. Your profile picture is loaded from Google when it is shown, so Google sees that request.',
                )}
              </p>
              <p>
                {t(
                  'What the account is used for is described below, section by section: the leaderboards, your EV balance, and Grind — the schedule and results log. Nothing else is stored on a server. No ranges, charts, numbers or drill progress leave your own browser, whether you are signed in or not.',
                )}
              </p>
              <p>
                {t('To delete an account and everything attached to it, write to')} <Mail />
                {t('. Signing out on its own just ends the session on that device.')}
              </p>
            </Section>
          )}

          <Section title={t('What your browser keeps')}>
            <p>
              {t(
                'So that the tools are usable, some things are saved in your browser’s own storage. They stay on your device, are readable only by this site, and are never transmitted:',
              )}
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li>{t('Your language choice.')}</li>
              <li>{t('Whether you have entered the password for a locked tool.')}</li>
              {accounts && <li>{t('Your sign-in session, if you have signed in.')}</li>}
              <li>
                {t(
                  'Your work in the tools — ranges you have painted, numbers you have entered, charts and decks you have saved, and your progress through a drill.',
                )}
              </li>
              {grind && (
                <li>
                  {t(
                    'A copy of your Grind lists, so that your schedule and results are still readable when your account cannot be reached. The stored copy is in the account; this is only a copy of it.',
                  )}
                </li>
              )}
            </ul>
            <p>
              {boards
                ? t(
                    'You can delete all of it at any time by clearing site data for snapper.poker in your browser settings. The only things kept anywhere else are the account itself, if you made one, what you have put into leaderboards, and the Grind lists described below.',
                  )
                : accounts
                ? t(
                    'You can delete all of it at any time by clearing site data for snapper.poker in your browser settings. The only thing kept anywhere else is the account itself, if you made one.',
                  )
                : t(
                    'You can delete all of it at any time by clearing site data for snapper.poker in your browser settings. Nothing is kept elsewhere, so there is nothing for anyone to delete on your behalf.',
                  )}
            </p>
          </Section>

          <Section title={t('Files you import')}>
            <p>
              {boards
                ? t(
                    'Some tools take a file — a tracker export in the Leak Finder, a chart or quiz deck elsewhere. These are read by your browser and processed on your own machine, and are not uploaded. The only files the site ever uploads are a screenshot you attach to a leaderboard result and a profile picture you choose.',
                  )
                : t(
                    'Some tools take a file — a tracker export in the Leak Finder, a chart or quiz deck elsewhere. These are read by your browser and processed on your own machine. They are not uploaded, because there is nowhere to upload them to.',
                  )}
            </p>
          </Section>

          <Section title={t('Hosting')}>
            <p>
              {t(
                'The site is hosted on GitHub Pages. To send you the files, GitHub necessarily receives the request your browser makes, which includes your IP address and the page you asked for. That is ordinary web-server logging done by GitHub under their own privacy practices, not something this site collects, reads or has access to.',
              )}
            </p>
          </Section>

          {boards && (
            <Section title={t('Leaderboards')}>
              <p>
                {t(
                  'Leaderboards are the one part of the site that keeps what you give it on a server. They need an account, and nothing in this section happens unless you start or join one.',
                )}
              </p>
              <p>
                {t(
                  'When you start a leaderboard, its name and description are stored. When you join one, the player name you choose is stored and shown to everybody who can see that leaderboard: anybody at all if it is public, only its players if it is private. Your Google name, email address and picture are never shown to other players.',
                )}
              </p>
              <p>
                {t(
                  'A profile is optional and separate from all of that: a picture and one line, both written by you, shown beside your name wherever you appear on a leaderboard. You can change or remove either whenever you like.',
                )}
              </p>
              <p>
                {t(
                  'A profile picture is the one thing here stored somewhere public: anybody who has its address can open it, in or out of the leaderboard, because a table draws every face on it at once. It is cropped square, shrunk and re-encoded in your browser before it is sent, so only the pixels go — not the camera, the timestamp or the place a photo was taken. Choose a picture you are happy for strangers to see.',
                )}
              </p>
              <p>
                {t(
                  'Each result you enter is stored with the details you typed and the screenshot you attached. The details appear on the table. The screenshot can be opened only by the players in that leaderboard, never by the public. It is scaled down and re-encoded in your browser before it is sent, which also drops any hidden data the original file carried.',
                )}
              </p>
              <p>
                {t(
                  'Look at what a screenshot shows before you attach it. A poker client usually shows your screen name, and sometimes a balance, and everybody in the leaderboard will be able to see it.',
                )}
              </p>
              <p>
                {t(
                  'All of this is held by Supabase, alongside the account. You can remove any result you entered; leave a leaderboard, which deletes your results and screenshots in it; or delete a leaderboard you started, which deletes everything in it. The organiser of a leaderboard can also remove a result or a player. For anything else, write to',
                )}{' '}
                <Mail />
                {t('.')}
              </p>
            </Section>
          )}

          {accounts && (
            <Section title={t('EV')}>
              <p>
                {t(
                  'EV is what the drills and quizzes on this site pay you for playing them well. It is a number attached to your account, so it needs one: nothing in this section happens unless you sign in.',
                )}
              </p>
              <p>
                {t(
                  'EV is not money. It cannot be bought, cashed out, converted into anything, or sent to another account, and there is no function on the server that could do any of those — not as a rule we follow, but as something the database has no way to express.',
                )}
              </p>
              <p>
                {t(
                  'What is stored is your balance, the totals you have earned and spent, and one line for every round you finish: which drill or quiz it was, how many hands or questions, how many you got right, the win rate it worked out at, what it paid, how long it took, and the reason if it paid nothing. Nothing about the hands or the cards themselves is kept, and nothing you typed into any other tool is sent here.',
                )}
              </p>
              <p>
                {t(
                  'A round you finish before signing in is kept in this browser until you do, and then sent. Clearing the site data drops anything still waiting.',
                )}
              </p>
            </Section>
          )}

          {grind && (
            <Section title={t('Grind: your schedule and results')}>
              <p>
                {t(
                  'Grind is the Schedule, the Bankroll Tracker and Stats. It is the only part of this site that stores your own work on a server, and the only part that cannot be used without signing in — because the thing it is for is keeping a list that outlives the browser you typed it into.',
                )}
              </p>
              <p>
                {t(
                  'What is stored is exactly what you put in: the tournaments on your schedule, the results you log — date, name, room, buy-in, fee, cash, bounties, finishing position and your own notes — the tournaments you have saved for picking again, and the starting bankroll you have set for each room. Nothing is added to it and nothing is worked out from it anywhere but in your own browser.',
                )}
              </p>
              <p>
                {t(
                  'It is readable by your account and by nobody else. That is enforced by the database itself rather than by the page: a request carrying this site’s public key can read only rows belonging to whoever is signed in. Nothing in Grind is public, shared, aggregated or shown to another player, and there is nothing on the site that lists it.',
                )}
              </p>
              <p>
                {t(
                  'If you had been keeping results in this browser before Grind asked for an account, they are moved up into it the first time you sign in, once. The front door at grind.html will write the lot out to a file you keep yourself, and read one back; deleting your account deletes all of it.',
                )}
              </p>
            </Section>
          )}

          {circuit && (
            <Section title={t('The Circuit')}>
              <p>
                {t(
                  'The Circuit is a game, and it keeps your game on a server. It needs an account, and nothing in this section happens unless you sign in and play it.',
                )}
              </p>
              <p>
                {t(
                  'What is stored is your play money, the businesses you have bought, which town you are in, your rank, and a list of the drill rounds you have finished — for each one: which drill, how many hands, the win rate it worked out at, what it paid and how long it took. Nothing about the hands themselves is stored, and nothing you typed into any other tool is sent here.',
                )}
              </p>
              <p>
                {t(
                  'A round you finish before signing in is kept in this browser until you do, and then sent. Clearing the site data drops anything still waiting.',
                )}
              </p>
              <p>
                {t(
                  'The game has a table of who is ahead, which shows your play-money net worth, your rank and your town to anybody who opens the page, next to the player name and profile you already chose to show on a leaderboard. If you have never joined a leaderboard you have chosen no name, and none is shown: your row appears without one. Your Google name, email address and picture are never shown.',
                )}
              </p>
              <p>
                {t(
                  'The money is not money. It cannot be bought, cashed out or moved between accounts, and it is worth nothing anywhere. To have a game deleted, write to',
                )}{' '}
                <Mail />
                {t('.')}
              </p>
            </Section>
          )}

          <Section title={t('If you email')}>
            <p>
              {t(
                'Mail sent to the address above sits in a Gmail inbox, so Google processes it as the provider. It is kept only as long as it is useful to keep and is not used for anything other than replying to you.',
              )}
            </p>
          </Section>

          <Section title={t('Your rights')}>
            <p>
              {t(
                'If you are in the EU or the UK, the GDPR gives you the right to see what is held about you, to have it corrected or erased, and to complain to your data protection authority. In Romania that is the ANSPDCP.',
              )}
            </p>
            <p>
              {boards
                ? t(
                    'In practice, the personal data that exists here is your account, if you made one, what you have entered into leaderboards, and any email you have sent. Everything else is on your own device, where it is yours to delete.',
                  )
                : accounts
                ? t(
                    'In practice, the personal data that exists here is your account, if you made one, and any email you have sent. Everything else is on your own device, where it is yours to delete.',
                  )
                : t(
                    'In practice, the only personal data that exists here is any email you have sent. Everything else is on your own device, where it is yours to delete.',
                  )}
            </p>
          </Section>

          <Section title={t('Children')}>
            <p>
              {t(
                'These are tools for an adult activity and are not aimed at anyone under 18.',
              )}
            </p>
          </Section>

          <Section title={t('Changes')}>
            <p>
              {accounts
                ? t(
                    'If this ever changes — if anything new that collects or stores data is added — this page is updated at the same time, and the date at the top will tell you when.',
                  )
                : t(
                    'If this ever changes — if accounts, sign-in or anything that collects data is added — this page is updated at the same time, and the date at the top will tell you when.',
                  )}
            </p>
          </Section>
        </div>

        <Footer />
      </div>
    </div>
  )
}
