import type { Dictionary } from '../i18n'

/**
 * Romanian.
 *
 * Poker vocabulary stays in English throughout, because that is how Romanian
 * players actually talk: buy-in, bankroll, bounty, range, equity, ROI, ITM,
 * MDF, ICM, EV, flop, turn, river, preflop, showdown, all-in, shove, fold,
 * call, raise, limp, 3-bet, c-bet, big blind, ante, stack, freeroll, satellite,
 * rake, downswing, variance, and the seat names (UTG, LJ, HJ, CO, BTN, SB, BB).
 * Only the surrounding prose is translated.
 */
export const ro: Dictionary = {
  // -------------------------------------------------------------- chrome --
  'Main menu': 'Meniu principal',
  'Questions and suggestions:': 'Întrebări și sugestii:',
  'Privacy': 'Confidențialitate',

  // ------------------------------------------------------- privacy policy --
  // A legal-ish document aimed mostly at Romanian players, so it is
  // translated in full rather than left to fall through to English.
  'Privacy Policy': 'Politica de confidențialitate',
  'Last updated: {date}': 'Ultima actualizare: {date}',
  '8 December 2026': '8 decembrie 2026',
  'The short version': 'Pe scurt',
  'There are no accounts, no analytics, no advertising and no tracking of any kind. The site asks you for nothing and stores nothing about you. What the tools remember, your own browser remembers, on your own device.':
    'Nu există conturi, analytics, reclame sau urmărire de niciun fel. Site-ul nu îți cere nimic și nu stochează nimic despre tine. Ce rețin uneltele, reține browserul tău, pe dispozitivul tău.',
  'Who is behind this': 'Cine se ocupă de site',
  'Poker Tools at snapper.poker is run by one person as a personal project, not by a company. For anything in this policy, write to':
    'Poker Tools, la snapper.poker, e ținut de un singur om, ca proiect personal, nu de o firmă. Pentru orice ține de politica asta, scrie la',
  '.': '.',
  'What the site collects': 'Ce colectează site-ul',
  'Nothing. There is no sign-up, no contact form and no analytics script. No cookies are set. Nothing you type into a calculator is sent anywhere.':
    'Nimic. Nu există înregistrare, formular de contact sau script de analytics. Nu se pun cookie-uri. Nimic din ce scrii într-un calculator nu pleacă nicăieri.',
  'The site also makes no requests to anyone else: there are no third-party fonts, no content delivery networks, no embedded videos and no social buttons. Everything the page loads comes from this domain, so no other company learns that you visited.':
    'Site-ul nu face nici cereri către altcineva: nu are fonturi externe, rețele de distribuție, clipuri încorporate sau butoane de social media. Tot ce încarcă pagina vine de pe acest domeniu, deci nicio altă firmă nu află că ai trecut pe aici.',
  'What your browser keeps': 'Ce păstrează browserul tău',
  'So that the tools are usable, some things are saved in your browser’s own storage. They stay on your device, are readable only by this site, and are never transmitted:':
    'Ca uneltele să fie utilizabile, câteva lucruri se salvează în stocarea browserului tău. Rămân pe dispozitivul tău, pot fi citite doar de acest site și nu sunt transmise niciodată:',
  'Your language choice.': 'Limba pe care ai ales-o.',
  'Whether you have entered the password for a locked tool.':
    'Dacă ai introdus parola pentru o unealtă blocată.',
  'Your work in the tools — ranges you have painted, numbers you have entered, charts and decks you have saved, and your progress through a drill.':
    'Munca ta în unelte — range-urile pe care le-ai pictat, cifrele pe care le-ai introdus, chart-urile și pachetele salvate și progresul prin exerciții.',
  'A copy of your Grind lists, so that your schedule and results are still readable when your account cannot be reached. The stored copy is in the account; this is only a copy of it.':
    'O copie a listelor tale din Grind, ca să poți citi programul și rezultatele și când contul nu poate fi accesat. Copia care se păstrează e cea din cont; asta e doar o copie a ei.',
  'You can delete all of it at any time by clearing site data for snapper.poker in your browser settings. Nothing is kept elsewhere, so there is nothing for anyone to delete on your behalf.':
    'Poți șterge tot, oricând, golind datele site-ului pentru snapper.poker din setările browserului. Nu se păstrează nimic în altă parte, deci nu are cine să șteargă ceva în locul tău.',
  'Files you import': 'Fișierele pe care le imporți',
  'Some tools take a file — a tracker export in the Leak Finder, a chart or quiz deck elsewhere. These are read by your browser and processed on your own machine. They are not uploaded, because there is nowhere to upload them to.':
    'Unele unelte primesc un fișier — un export de tracker în Leak Finder, un chart sau un pachet de quiz în altă parte. Sunt citite de browserul tău și procesate pe mașina ta. Nu se încarcă nicăieri, fiindcă nu există unde.',
  'Hosting': 'Găzduire',
  'The site is hosted on GitHub Pages. To send you the files, GitHub necessarily receives the request your browser makes, which includes your IP address and the page you asked for. That is ordinary web-server logging done by GitHub under their own privacy practices, not something this site collects, reads or has access to.':
    'Site-ul e găzduit pe GitHub Pages. Ca să îți trimită fișierele, GitHub primește inevitabil cererea făcută de browserul tău, care include adresa ta IP și pagina cerută. E logare obișnuită de server web, făcută de GitHub după practicile lor de confidențialitate, nu ceva ce acest site colectează, citește sau poate accesa.',
  'If you email': 'Dacă trimiți un email',
  'Mail sent to the address above sits in a Gmail inbox, so Google processes it as the provider. It is kept only as long as it is useful to keep and is not used for anything other than replying to you.':
    'Mesajele trimise la adresa de mai sus ajung într-un inbox Gmail, deci Google le procesează ca furnizor. Se păstrează doar cât e util și nu sunt folosite pentru altceva decât ca să îți răspund.',
  'Your rights': 'Drepturile tale',
  'If you are in the EU or the UK, the GDPR gives you the right to see what is held about you, to have it corrected or erased, and to complain to your data protection authority. In Romania that is the ANSPDCP.':
    'Dacă ești în UE sau în Marea Britanie, GDPR îți dă dreptul să vezi ce se păstrează despre tine, să ceri corectarea sau ștergerea și să faci plângere la autoritatea de protecție a datelor. În România, aceasta e ANSPDCP.',
  'Children': 'Minori',
  'These are tools for an adult activity and are not aimed at anyone under 18.':
    'Sunt unelte pentru o activitate de adulți și nu se adresează nimănui sub 18 ani.',
  'Changes': 'Modificări',
  'If this ever changes — if accounts, sign-in or anything that collects data is added — this page is updated at the same time, and the date at the top will tell you when.':
    'Dacă lucrurile se schimbă vreodată — dacă apar conturi, autentificare sau orice colectează date — pagina asta se actualizează în același timp, iar data de sus îți spune când.',

  // The same policy, as it reads on a build that has accounts. Both wordings
  // ship; which one a visitor sees is decided by whether sign-in exists.
  'There is no analytics, no advertising and no tracking of any kind. You can sign in with Google if you want to, and nothing on the site asks you to. What the tools remember, your own browser remembers, on your own device.':
    'Nu există analytics, reclame sau urmărire de niciun fel. Poți să te conectezi cu Google dacă vrei, și nimic de pe site nu îți cere asta. Ce rețin uneltele, reține browserul tău, pe dispozitivul tău.',
  'Nothing, unless you choose to sign in. There is no contact form and no analytics script. No advertising or tracking cookies are set. Nothing you type into a calculator is sent anywhere, signed in or not.':
    'Nimic, dacă nu alegi să te conectezi. Nu există formular de contact sau script de analytics. Nu se pun cookie-uri de reclame sau de urmărire. Nimic din ce scrii într-un calculator nu pleacă nicăieri, conectat sau nu.',
  'There are no third-party fonts, no content delivery networks, no embedded videos and no social buttons. Apart from the sign-in described below, everything the page loads comes from this domain.':
    'Nu există fonturi externe, rețele de distribuție, clipuri încorporate sau butoane de social media. În afară de conectarea descrisă mai jos, tot ce încarcă pagina vine de pe acest domeniu.',
  'Signing in': 'Conectarea',
  'Signing in is optional everywhere but Grind, which cannot work without it — the whole point of it is keeping a list somewhere other than one browser. Every calculator and drill works signed out. If you never sign in, nothing in this section happens to you.':
    'Conectarea e opțională oriunde în afară de Grind, care nu poate funcționa fără ea — tot rostul lui e să ții o listă în altă parte decât într-un singur browser. Toate calculatoarele și drill-urile merg deconectat. Dacă nu te conectezi niciodată, nimic din secțiunea asta nu ți se întâmplă.',
  'If you do sign in, Google asks you to approve it and then tells the site three things: your name, your email address and your profile picture. The site never sees your Google password and can read nothing else in your Google account.':
    'Dacă te conectezi, Google îți cere să aprobi și apoi spune site-ului trei lucruri: numele tău, adresa ta de email și poza de profil. Site-ul nu îți vede niciodată parola de Google și nu poate citi nimic altceva din contul tău Google.',
  'The account itself is held by Supabase, which runs the sign-in and stores that record on this site’s behalf. Your profile picture is loaded from Google when it is shown, so Google sees that request.':
    'Contul în sine e ținut de Supabase, care se ocupă de conectare și păstrează înregistrarea în numele acestui site. Poza ta de profil se încarcă de la Google atunci când e afișată, deci Google vede cererea aceea.',
  'What the account is used for is described below, section by section: the leaderboards, your EV balance, and Grind — the schedule and results log. Nothing else is stored on a server. No ranges, charts, numbers or drill progress leave your own browser, whether you are signed in or not.':
    'La ce se folosește contul scrie mai jos, secțiune cu secțiune: clasamentele, balanța de EV și Grind — programul și jurnalul de rezultate. Nimic altceva nu se stochează pe un server. Niciun range, chart, cifră sau progres din drill-uri nu pleacă din browserul tău, conectat sau nu.',
  'To delete an account and everything attached to it, write to':
    'Ca să ștergi un cont și tot ce ține de el, scrie la',
  '. Signing out on its own just ends the session on that device.':
    '. Dacă doar te deconectezi, se încheie sesiunea de pe dispozitivul acela, atât.',
  'Your sign-in session, if you have signed in.': 'Sesiunea ta, dacă te-ai conectat.',
  'You can delete all of it at any time by clearing site data for snapper.poker in your browser settings. The only thing kept anywhere else is the account itself, if you made one.':
    'Poți șterge tot, oricând, golind datele site-ului pentru snapper.poker din setările browserului. Singurul lucru păstrat în altă parte e contul în sine, dacă ți-ai făcut unul.',
  'If this ever changes — if anything new that collects or stores data is added — this page is updated at the same time, and the date at the top will tell you when.':
    'Dacă lucrurile se schimbă vreodată — dacă apare ceva nou care colectează sau stochează date — pagina asta se actualizează în același timp, iar data de sus îți spune când.',

  // ------------------------------------------------------------- account --
  // "Conectare" throughout rather than "autentificare": shorter, and what
  // Romanian sites actually put on the button. The Google button keeps
  // Google's own Romanian wording, because the point of it is recognition.
  'Sign in': 'Conectare',
  'Sign in with Google': 'Conectează-te cu Google',
  'Taking you to Google…': 'Te trimit la Google…',
  'Account': 'Cont',
  'Optional. The tools work without one.': 'Opțional. Uneltele merg și fără.',
  'Accounts are not set up': 'Conturile nu sunt configurate',
  'This build has no account service configured, so there is nothing to sign in to. Every tool still works.':
    'Versiunea asta nu are configurat niciun serviciu de conturi, deci nu ai unde să te conectezi. Toate uneltele merg în continuare.',
  'Checking…': 'Se verifică…',
  'Sign in with your Google account': 'Conectează-te cu contul tău Google',
  'There is nothing to fill in and no password to pick. Google tells the site your name, your email address and your profile picture, and that is the whole account.':
    'Nu ai nimic de completat și nicio parolă de ales. Google spune site-ului numele tău, adresa ta de email și poza de profil, și ăsta e tot contul.',
  'One part of the site needs it: Grind, which keeps your tournament schedule and your results log in your account rather than in one browser. Everything else works exactly the same whether you sign in or not, and its work stays in your own browser either way.':
    'O parte a site-ului are nevoie de el: Grind, care ține programul tău de turnee și jurnalul de rezultate în contul tău, nu într-un singur browser. Tot restul merge exact la fel, fie că te conectezi, fie că nu, iar munca de acolo rămâne în browserul tău în ambele cazuri.',
  'What the site does with this is in the': 'Ce face site-ul cu asta scrie în',
  'privacy policy': 'politica de confidențialitate',
  'Signed in with Google': 'Conectat cu Google',
  'Sign out': 'Deconectare',
  'What this account does': 'Ce face contul ăsta',
  'Right now, not much: it signs you in, and the site knows your name on whatever device you sign in from. Your ranges, charts, saved numbers and drill progress are still kept by your own browser and do not travel with the account yet.':
    'Deocamdată, nu mare lucru: te conectează, iar site-ul îți știe numele pe orice dispozitiv de pe care te conectezi. Range-urile, chart-urile, cifrele salvate și progresul la exerciții rămân ținute de browserul tău și încă nu călătoresc cu contul.',
  'Being signed in changes nothing about how the tools work. If that ever changes, it will say so here.':
    'Faptul că ești conectat nu schimbă nimic la felul în care merg uneltele. Dacă se schimbă vreodată, o să scrie aici.',
  'Deleting the account': 'Ștergerea contului',
  'Write to': 'Scrie la',
  'and the account and everything attached to it is removed. Signing out on its own just ends the session on this device.':
    'și contul și tot ce ține de el se șterg. Dacă doar te deconectezi, se încheie sesiunea de pe dispozitivul ăsta, atât.',

  'Something broke': 'S-a stricat ceva',
  'This page hit an error and stopped. Whatever was on screen is gone, but nothing else was touched.':
    'Pagina a dat de o eroare și s-a oprit. Ce era pe ecran s-a pierdut, dar nimic altceva nu a fost atins.',
  'Try again': 'Încearcă din nou',
  'Reload the page': 'Reîncarcă pagina',
  'Back to the tools': 'Înapoi la unelte',
  'What went wrong': 'Ce a mers prost',
  'If it keeps happening, tell me what you were doing:':
    'Dacă se tot întâmplă, scrie-mi ce făceai:',
  Language: 'Limbă',

  // The deck picker, next to the language switcher in the footer. The deck
  // names describe what you are looking at, so they are translated; the
  // suits themselves are drawn, not written.
  'Card deck': 'Pachetul de cărți',
  Cards: 'Cărți',
  Classic: 'Clasic',
  'Four colour': 'Patru culori',
  'Four full colour': 'Patru culori pline',
  'Two colours, as a live room deals: spades and clubs black, hearts and diamonds red.':
    'Două culori, cum se împarte într-o sală: spades și clubs negre, hearts și diamonds roșii.',
  'A colour per suit on a white card: spades black, hearts red, diamonds blue, clubs green.':
    'Câte o culoare pentru fiecare simbol, pe carte albă: spades negru, hearts roșu, diamonds albastru, clubs verde.',
  'The whole card takes the suit colour, with the rank and pip in white.':
    'Toată cartea ia culoarea simbolului, cu valoarea și semnul în alb.',

  // ----------------------------------------------------------------- home --
  'Poker Tools': 'Poker Tools',
  'Choose a tool to get started': 'Alege un instrument ca să începi',

  // Section names and blurbs
  MDF: 'MDF',
  'Build a defending range, then test it under fire.':
    'Construiește un range de apărare, apoi testează-l sub presiune.',
  Calculators: 'Calculatoare',
  'Put a number on the spot in front of you.':
    'Pune o cifră pe situația din fața ta.',
  Knowledge: 'Teorie',
  'Learn the ranges and the numbers, then drill them.':
    'Învață range-urile și cifrele, apoi exersează-le.',
  'At the table': 'La masă',
  'Small helpers for while you are playing, and after.':
    'Ajutoare mici pentru cât joci, și pentru după.',

  // Tool cards
  'MDF Range Tool': 'MDF Range Tool',
  'Paint your range, pick a bet size, tag hands to call or fold, and track Minimum Defense Frequency.':
    'Pictează-ți range-ul, alege un bet size, marchează mâinile de call sau fold și urmărește Minimum Defense Frequency.',
  'MDF Practice': 'MDF Practice',
  'Gamified drill: defend a preset range on flop, turn, and river vs random bets. Score your fold accuracy.':
    'Exercițiu sub formă de joc: apără un range presetat pe flop, turn și river împotriva unor pariuri aleatorii. Primești punctaj pentru acuratețea fold-urilor.',
  'Equity Calculator': 'Equity Calculator',
  'Calculate preflop equity for a hand or range against one or more opponent ranges.':
    'Calculează equity preflop pentru o mână sau un range împotriva unuia sau mai multor range-uri adverse.',
  'Mystery Bounty': 'Mystery Bounty',
  'Work out what an average bounty is worth in cash and in big blinds, and how much wider it lets you call.':
    'Află cât valorează un bounty mediu în bani și în big blinds, și cu cât mai larg poți da call datorită lui.',
  'Push or Fold': 'Push or Fold',
  'The EV of shoving every hand, in chips, against the ranges behind you — and the solved ranges heads-up.':
    'EV-ul unui shove cu fiecare mână, în chips, împotriva range-urilor din spatele tău — plus range-urile rezolvate heads-up.',
  Bankroll: 'Bankroll',
  'What buy-ins your roll actually supports, from your ROI and field size, at three levels of risk.':
    'Ce buy-in-uri îți susține de fapt bankroll-ul, pornind de la ROI-ul tău și mărimea field-ului, la trei niveluri de risc.',
  'MTT Variance': 'MTT Variance',
  'Simulate a tournament sample: downswings, confidence bands, and risk of ruin, with graphs of every run.':
    'Simulează un eșantion de turnee: downswing-uri, intervale de încredere și risk of ruin, cu grafice pentru fiecare rulare.',
  'Preflop Charts': 'Preflop Charts',
  'MTT ranges by position and stack depth, typed in as strings — then drill yourself on them hand by hand.':
    'Range-uri de MTT după poziție și adâncimea stack-ului, scrise ca text — apoi exersează-le mână cu mână.',
  'Quiz Me': 'Quiz Me',
  'Heuristics, flashcards and questions to drill the numbers. Study the bundled decks or import your own file.':
    'Reguli practice, flashcard-uri și întrebări ca să exersezi cifrele. Studiază pachetele incluse sau importă-ți propriul fișier.',
  Randomizer: 'Randomizer',
  'Generate a random number from 1 to 100. Auto-generates every 15 seconds or roll manually.':
    'Generează un număr aleatoriu de la 1 la 100. Se generează automat la 15 secunde sau manual.',
  'Leak Finder': 'Leak Finder',
  "Import a positional export from PokerTracker, Hold'em Manager or Hand2Note, rank every leak, and track it over time.":
    "Importă un export pe poziții din PokerTracker, Hold'em Manager sau Hand2Note, clasifică fiecare leak și urmărește-l în timp.",

  // Status badges
  Done: 'Gata',
  'In progress': 'În lucru',
  'In review': 'În verificare',
  'Coming soon': 'În curând',

  // ------------------------------------------------------------- bankroll --
  'What you can afford to play, from your edge and the fields you play — not a rule of thumb.':
    'Ce îți permiți să joci, pornind de la edge-ul tău și field-urile în care joci — nu o regulă generală.',
  'Your situation': 'Situația ta',
  'What you can lose': 'Ce îți permiți să pierzi',
  'Your ROI': 'ROI-ul tău',
  'Return on total cost': 'Raportat la costul total',
  'Field size': 'Mărimea field-ului',
  'Typical entrants': 'Număr obișnuit de înscrieri',
  'Paid places': 'Locuri plătite',
  'Top % of field': 'Primele % din field',
  Fee: 'Fee',
  'Rake on the buy-in': 'Rake-ul peste buy-in',
  Over: 'Pe parcursul a',
  'Tournaments the risk covers': 'Turneele pe care se calculează riscul',
  Simulations: 'Simulări',
  'More = steadier': 'Mai multe = mai stabil',
  'Buy-in you play': 'Buy-in-ul pe care îl joci',
  'To check where you stand': 'Ca să vezi unde te afli',
  'What you can play': 'Ce poți juca',
  'biggest buy-in': 'cel mai mare buy-in',
  Aggressive: 'Agresiv',
  Normal: 'Normal',
  Conservative: 'Conservator',
  'Roughly one run in seven ends in rebuilding. For players with income behind them, or who are happy to drop back down.':
    'Cam una din șapte rulări se termină cu reconstruit de la zero. Pentru jucători care au un venit în spate sau cărora nu le pasă să coboare la limite mai mici.',
  'One run in twenty. The usual working compromise between growth and safety.':
    'Una din douăzeci de rulări. Compromisul obișnuit între creștere și siguranță.',
  'One run in a hundred. For players whose poker money has to survive whatever happens.':
    'Una din o sută de rulări. Pentru jucătorii ai căror bani de poker trebuie să reziste orice s-ar întâmpla.',
  'Every buy-in, judged': 'Fiecare buy-in, evaluat',
  'Buy-in': 'Buy-in',
  'Entry cost': 'Cost înscriere',
  'Risk of ruin': 'Risk of ruin',
  Verdict: 'Verdict',
  'Out of range': 'Peste posibilități',
  'Buy-ins deep': 'Buy-in-uri acoperite',
  'Too big': 'Prea mare',
  'For the normal tier': 'Pentru nivelul normal',
  short: 'lipsă',
  'How this is worked out': 'Cum se calculează',

  // ------------------------------------------------------------- variance --
  'Simulate a tournament sample: downswings, confidence bands and risk of ruin.':
    'Simulează un eșantion de turnee: downswing-uri, intervale de încredere și risk of ruin.',
  'Prize-pool portion': 'Partea care intră în premii',
  'Added on top': 'Adăugat peste',
  'Average entrants': 'Număr mediu de înscrieri',
  Tournaments: 'Turnee',
  "25–75% / 5–95% of runs":
    "25–75% / 5–95% dintre rulări",
  "20 individual runs":
    "20 de rulări individuale",
  "Sample size · max {n}":
    "Mărimea eșantionului · maximum {n}",
  "Runs to average · max {n}":
    "Rulări de mediat · maximum {n}",
  "{runs} simulated runs of {tournaments} tournaments.":
    "{runs} rulări simulate a câte {tournaments} turnee.",
  "Median run finished at {median} · a quarter finished below {low} and a quarter above {high}.":
    "Rularea mediană s-a terminat la {median} · un sfert s-au terminat sub {low} și un sfert peste {high}.",
  'Sample size · max 20,000': 'Mărimea eșantionului · maximum 20.000',
  'Runs to average · max 5,000': 'Rulări de mediat · maximum 5.000',
  'For risk of ruin': 'Pentru risk of ruin',
  'Run simulation': 'Rulează simularea',
  Seed: 'Seed',
  'same seed → same run': 'același seed → aceeași rulare',
  'Expected profit': 'Profit așteptat',
  'Std deviation': 'Deviație standard',
  'Chance of loss': 'Șansă de pierdere',
  'Typical downswing': 'Downswing obișnuit',
  'Worst downswing': 'Cel mai rău downswing',
  'Bankroll over time': 'Bankroll în timp',
  'Where the runs finished': 'Unde s-au terminat rulările',
  Median: 'Mediană',
  'Expected value': 'Valoare așteptată',
  'break even': 'prag de rentabilitate',
  'final profit': 'profit final',
  'tournaments played': 'turnee jucate',

  'Play {min}–{max}': 'Joacă {min}–{max}',
  '{min}–{max} an entry once the fee is on': '{min}–{max} pe înscriere, cu fee-ul inclus',
  '{n} buy-ins deep · {roll} covers it': '{n} buy-in-uri acoperite · {roll} ajunge',
  '{pct} risk': 'risc {pct}',
  'Where {amount} puts you': 'Unde te plasează {amount}',
  '{amount} short': 'îți lipsesc {amount}',
  'At this edge that is about {n} more tournaments at your current level before {amount} is a normal-tier game rather than a shot.':
    'Cu edge-ul ăsta înseamnă cam încă {n} turnee la nivelul actual până când {amount} devine un joc de nivel normal, nu o încercare.',
  'Each tier is a promise about how often a {n}-tournament stretch ends in busting the roll.':
    'Fiecare nivel e o promisiune despre cât de des o serie de {n} turnee se termină cu bankroll-ul spart.',
  'The cash each buy-in demands. Anything your {amount} already covers is coloured in; grey is what you cannot afford yet.':
    'Banii ceruți de fiecare buy-in. Ce acoperă deja {amount} apare colorat; gri e ce nu îți permiți încă.',
  'At a {roi}% ROI you lose money every time you register, so no bankroll is big enough — a bigger roll only buys a longer decline. The numbers below assume the ROI you entered is real; fix the edge before sizing the roll.':
    'Cu un ROI de {roi}% pierzi bani de fiecare dată când te înscrii, deci niciun bankroll nu e suficient de mare — unul mai mare doar îți cumpără un declin mai lung. Cifrele de mai jos presupun că ROI-ul introdus e real; repară edge-ul înainte să dimensionezi bankroll-ul.',
  'Enter a bankroll greater than 0.': 'Introdu un bankroll mai mare decât 0.',
  'Field size must be at least 2.': 'Mărimea field-ului trebuie să fie cel puțin 2.',
  'Paid places must be between 0 and 100%.': 'Locurile plătite trebuie să fie între 0 și 100%.',
  'Fee cannot be negative.': 'Fee-ul nu poate fi negativ.',
  'Simulate at least 1 tournament.': 'Simulează cel puțin 1 turneu.',
  'Run at least 1 simulation.': 'Rulează cel puțin 1 simulare.',

  'What grows the roll fastest': 'Ce îți crește rollul cel mai repede',
  'Kelly sizing: the stake that compounds a bankroll quickest. A different question from the tiers above — those ask what keeps you solvent, this asks what makes the roll grow — and the answers need not agree. Worked out exactly from the same payout model, so it does not depend on the horizon or the number of simulations.':
    'Dimensionare Kelly: suma care compune un bankroll cel mai repede. Altă întrebare decât nivelurile de mai sus — acelea întreabă ce te ține solvabil, asta întreabă ce îți face rollul să crească — și răspunsurile nu trebuie să coincidă. Calculată exact din același model de premii, deci nu depinde de orizont și nici de numărul de simulări.',
  'Half Kelly': 'Jumătate de Kelly',
  'Full Kelly': 'Kelly întreg',
  'Growth stops': 'Creșterea se oprește',
  'use this': 'folosește asta',
  'the optimum': 'optimul',
  'the ceiling': 'plafonul',
  'buy-in': 'buy-in',
  'Buy-ins deep: {n}': 'Buy-in-uri acoperite: {n}',
  '{pct} a hundred tournaments': '{pct} la o sută de turnee',
  'Never doubles the roll': 'Nu dublează niciodată rollul',
  'Tournaments to double it: {n}': 'Turnee până la dublare: {n}',
  'Keeps {pct} of the growth for half the stake, and most of the ROI you typed in is a guess.':
    'Păstrează {pct} din creștere la jumătate de sumă, iar ROI-ul pe care l-ai introdus e în mare parte o presupunere.',
  'The fastest this edge can compound a roll. Correct, and unpleasant to live through.':
    'Cel mai repede în care edge-ul ăsta poate compune un roll. Corect, și neplăcut de trăit.',
  'Still a winning player, still unlikely to go broke over a few hundred tournaments, and the roll never gets anywhere.':
    'Tot jucător pe profit, tot puțin probabil să rămâi fără bani în câteva sute de turnee, și rollul nu ajunge niciodată nicăieri.',
  'half': 'jumătate',
  'fastest': 'cel mai rapid',
  'stops': 'se oprește',
  'yours': 'al tău',
  'roll grows': 'rollul crește',
  'roll shrinks': 'rollul scade',
  'Growth against buy-in. The climb to the optimum is gentle and the far side of it is a cliff, which is why every sensible version of this advice errs low: half the right size costs you a fifth of the growth, while double it costs you about two thirds.':
    'Creșterea în funcție de buy-in. Urcarea spre optim e lină, iar partea de dincolo e o prăpastie — de aceea orice variantă rezonabilă a sfatului greșește în jos: jumătate din mărimea corectă te costă o cincime din creștere, iar dublul te costă cam două treimi.',
  'A hundred buy-ins — the rule of thumb — is {amount} here, which this model has growing {pct} a hundred tournaments.':
    'O sută de buy-in-uri — regula populară — înseamnă {amount} aici, iar modelul ăsta o vede crescând {pct} la o sută de turnee.',
  'Flat buy-in counts cannot know your field size or your edge, and both of those move the answer by more than the count does.':
    'O cifră fixă de buy-in-uri nu poate ști cât de mare e field-ul tău sau cât edge ai, iar amândouă mișcă răspunsul mai mult decât cifra însăși.',
  'Growth / 100': 'Creștere / 100',

  "Why not just say 100 buy-ins.":
    "De ce nu pur și simplu 100 de buy-in-uri.",
  "A 180-man turbo and a 5,000-runner major have completely different variance, and a 25% ROI grinder needs far less cushion than a 3% one. A flat number has to be wrong for almost everybody, so this simulates the tournaments you actually play — the same model the MTT Variance tool uses — and reads the answer off the results.":
    "Un turbo de 180 de jucători și un major cu 5.000 de înscrieri au varianță complet diferită, iar un grinder cu 25% ROI are nevoie de mult mai puțină rezervă decât unul cu 3%. O cifră fixă e greșită pentru aproape toată lumea, așa că aici se simulează turneele pe care le joci efectiv — același model folosit de MTT Variance — și răspunsul se citește din rezultate.",
  "What the tiers mean.":
    "Ce înseamnă nivelurile.",
  "Each one is a tolerance for going broke over the stretch you set: {aggressive} for aggressive, {normal} for normal, {conservative} for conservative. The simulation records how far below its starting point every run ever went, and the required bankroll is the point that only the tolerated fraction of runs dipped past.":
    "Fiecare e o toleranță pentru a rămâne fără bani pe intervalul pe care îl setezi: {aggressive} pentru agresiv, {normal} pentru normal, {conservative} pentru conservator. Simularea reține cât de jos sub punctul de plecare a coborât fiecare rulare, iar bankroll-ul necesar e punctul sub care a trecut doar fracțiunea tolerată de rulări.",
  "The horizon matters.":
    "Orizontul contează.",
  "Risk of ruin is not a fixed property of a bankroll — it grows with how long you play, because a longer stretch gives the downswing more chances to happen. Doubling the tournaments raises what you need. Set it to the volume you actually expect to put in.":
    "Risk of ruin nu e o proprietate fixă a unui bankroll — crește cu cât joci mai mult, fiindcă un interval mai lung dă downswing-ului mai multe ocazii să apară. Dublarea numărului de turnee crește cât îți trebuie. Pune volumul pe care chiar te aștepți să îl joci.",
  "What Kelly adds.":
    "Ce aduce Kelly.",
  "The tiers are about survival, and survival is a low bar: a stake can be almost certain not to bust you and still be too big to grow your roll. Kelly asks the other question — which stake compounds fastest — by maximising the expected logarithm of the bankroll rather than its average. The log is the right thing to average because you are compounding one roll and not living many lives: a run that halves and then doubles is back where it started, and only a log notices that.":
    "Nivelurile sunt despre supraviețuire, iar supraviețuirea e un prag jos: o sumă poate fi aproape sigur incapabilă să te rupă și totuși prea mare ca să îți crească rollul. Kelly pune cealaltă întrebare — care sumă compune cel mai repede — maximizând logaritmul așteptat al bankroll-ului, nu media lui. Logaritmul e media corectă fiindcă tu compui un singur roll, nu trăiești multe vieți: o rulare care se înjumătățește și apoi se dublează e exact de unde a plecat, iar doar logaritmul observă asta.",
  "Why it is so much tighter than it sounds.":
    "De ce e mult mai strâns decât pare.",
  "An MTT is a lottery ticket with an edge on it: you lose the whole stake four times in five and your profit arrives in rare lumps. Log utility hates that shape, so the optimal slice of a roll per tournament comes out at a fraction of a percent — which is hundreds of buy-ins, not dozens. It is not caution, it is arithmetic: the same formula on a cash-game session, where the per-hand outcomes are small, allows a far bigger share.":
    "Un MTT e un bilet de loterie cu edge pe el: pierzi toată suma în patru cazuri din cinci, iar profitul vine în bucăți rare. Utilitatea logaritmică detestă forma asta, așa că felia optimă din roll pentru un turneu iese o fracțiune de procent — adică sute de buy-in-uri, nu zeci. Nu e prudență, e aritmetică: aceeași formulă pe o sesiune de cash, unde rezultatele pe mână sunt mici, permite o felie mult mai mare.",
  "Half, not full.":
    "Jumătate, nu întreg.",
  "Overstating your edge is punished far harder than understating it. Believe 40% when the truth is 20% and you keep almost none of the growth you were playing for; believe 10% when the truth is 20% and you keep three quarters of it. Since nobody knows their real ROI to within a few points, the honest play is to size for less than you think you have.":
    "Supraestimarea edge-ului e pedepsită mult mai dur decât subestimarea. Crezi 40% când adevărul e 20% și nu îți rămâne aproape nimic din creșterea pentru care jucai; crezi 10% când adevărul e 20% și păstrezi trei sferturi din ea. Fiindcă nimeni nu își cunoaște ROI-ul real la câteva puncte, varianta onestă e să dimensionezi pentru mai puțin decât crezi că ai.",
  "Tables at once do not change it.":
    "Mesele jucate simultan nu schimbă nimic.",
  "Firing twelve tournaments at the same time stakes twelve times as much at once, but the right size for each one barely moves — they are independent, so the risk grows in proportion while the swings partly cancel. Correlated bets would be another matter; a dozen different lobbies are not correlated.":
    "Dacă tragi douăsprezece turnee în același timp pui de douăsprezece ori mai mult pe masă dintr-o dată, dar mărimea corectă pentru fiecare aproape nu se mișcă — sunt independente, deci riscul crește proporțional, iar oscilațiile se anulează parțial. Pariurile corelate ar fi altă discuție; douăsprezece lobby-uri diferite nu sunt corelate.",
  "It is only as good as your ROI.":
    "Valorează exact cât ROI-ul tău.",
  "Everything here hangs on the edge you type in, and most players guess high. If your ROI came from a few hundred tournaments it is mostly noise — use the low end of what you believe, and remember that the number you enter is over the total cost including the fee.":
    "Totul de aici depinde de edge-ul pe care îl introduci, iar majoritatea jucătorilor îl supraestimează. Dacă ROI-ul tău vine din câteva sute de turnee, e mai mult zgomot statistic — folosește capătul de jos al a ceea ce crezi și ține minte că numărul introdus e raportat la costul total, inclusiv fee-ul.",

  "Fee / rake":
    "Fee / rake",
  "Set your numbers and run a simulation to see the spread of outcomes.":
    "Pune-ți cifrele și rulează o simulare ca să vezi cum se împrăștie rezultatele.",
  "Final profit of every run. Red bars finished below break even.":
    "Profitul final al fiecărei rulări. Barele roșii s-au terminat sub pragul de rentabilitate.",
  "How the model works":
    "Cum funcționează modelul",
  "Simulating…":
    "Se simulează…",
  "5th–95th percentile":
    "Percentila 5–95",
  "Payouts.":
    "Premiile.",
  "The top slice of the field is paid, with the prize for place i proportional to 1/i across the pool. That curve tracks real MTT structures closely: the winner takes about 30% of the pool in a 100-runner event, 18% at 1,000 entrants and 13% at 10,000, with a min-cash near one buy-in.":
    "Se plătește partea de sus a field-ului, premiul pentru locul i fiind proporțional cu 1/i din pool. Curba urmărește îndeaproape structurile reale de MTT: câștigătorul ia cam 30% din pool într-un turneu cu 100 de jucători, 18% la 1.000 de înscrieri și 13% la 10.000, cu un min-cash aproape de un buy-in.",
  "Finishes.":
    "Clasările.",
  "Each tournament draws a finishing position. A break-even player finishes uniformly across the field; a winning player's finishes are skewed toward the top. The skew is solved numerically so the long-run result matches the ROI you entered.":
    "Fiecare turneu extrage o poziție de final. Un jucător pe zero se clasează uniform în field; clasările unui jucător câștigător sunt înclinate spre vârf. Înclinarea e calculată numeric, ca rezultatul pe termen lung să corespundă ROI-ului introdus.",
  "Caveat.":
    "Atenție.",
  "This assumes a fixed field size, a fixed ROI and no re-entries, and it says nothing about whether your ROI estimate is right. Treat the spread as indicative, not a forecast.":
    "Se presupune un field de mărime fixă, un ROI fix și fără re-entry-uri, iar despre cât de corectă e estimarea ta de ROI nu spune nimic. Tratează împrăștierea ca orientativă, nu ca pe o prognoză.",
  "Manual": "Manual",
  "Auto / 15s":
    "Auto / 15s",
  "Roll":
    "Aruncă",
  "Pop out to a corner window":
    "Deschide într-o fereastră de colț",
  "Your browser blocked the pop-up. Allow pop-ups for this site and try again.":
    "Browserul a blocat fereastra. Permite pop-up-urile pentru acest site și încearcă din nou.",

  "What a knockout is really worth — at the start of the phase, and right now.":
    "Cât valorează cu adevărat un knockout — la începutul fazei, și chiar acum.",
  "Tournament":
    "Turneu",
  "Event name":
    "Numele evenimentului",
  "Save event":
    "Salvează evenimentul",
  "Copy report":
    "Copiază raportul",
  "Entries":
    "Înscrieri",
  "Including re-entries":
    "Inclusiv re-entry-urile",
  "Prize pool / entry":
    "Prize pool / înscriere",
  "Buy-in share that plays":
    "Partea din buy-in care intră în joc",
  "Bounty / entry":
    "Bounty / înscriere",
  "Buy-in share for bounties":
    "Partea din buy-in pentru bounty-uri",
  "Fee / entry":
    "Fee / înscriere",
  "Rake":
    "Rake",
  "Bounty phase starts":
    "Faza de bounty începe la",
  "Players left when envelopes begin":
    "Jucători rămași când încep plicurile",
  "Starting stack":
    "Stack de start",
  "Chips":
    "Jetoane",
  "Current big blind":
    "Big blind curent",
  "Top prize":
    "Premiul cel mare",
  "optional":
    "opțional",
  "Value of each top envelope":
    "Valoarea fiecărui plic mare",
  "Saved events":
    "Evenimente salvate",
  "The drum":
    "Urna",
  "Part-way through the phase the start-of-phase average is a fiction. Enter the envelopes still in the drum and every number below switches to what a knockout is worth right now.":
    "La mijlocul fazei, media de la început e o ficțiune. Introdu plicurile rămase în urnă și toate cifrele de mai jos trec la cât valorează un knockout chiar acum.",
  "Using the drum":
    "Se folosește urna",
  "Use the drum":
    "Folosește urna",
  "Paste a table":
    "Lipește un tabel",
  "Read the table":
    "Citește tabelul",
  "Envelope value":
    "Valoarea plicului",
  "How many left":
    "Câte au rămas",
  "Remove this rung":
    "Șterge această treaptă",
  "Enter at least one rung with a value and a count.":
    "Introdu cel puțin o treaptă cu o valoare și un număr.",
  "Average bounty left":
    "Bounty mediu rămas",
  "What you will most likely draw":
    "Ce vei extrage cel mai probabil",
  "What is in the drum":
    "Ce e în urnă",
  "What each rung is worth to a single knockout, and how much of the remaining money it holds.":
    "Cât valorează fiecare treaptă pentru un singur knockout și ce parte din banii rămași conține.",
  "Envelope":
    "Plic",
  "Left":
    "Rămase",
  "Chance per KO":
    "Șansă per KO",
  "Share of the money":
    "Cotă din bani",
  "Will the big one still be there?":
    "Va mai fi acolo cel mare?",
  "Every bust draws an envelope, so the drum and the player count run down together. Drawing envelopes does not make the drum poorer on average — every rung shrinks by the same fraction — but it does make it likelier the big ones are gone.":
    "Fiecare eliminare extrage un plic, deci urna și numărul de jucători scad împreună. Extragerea plicurilor nu sărăcește urna în medie — fiecare treaptă se micșorează cu aceeași fracțiune — dar face tot mai probabil ca cele mari să fi ieșit deja.",
  "Players left":
    "Jucători rămași",
  "Drawn from here":
    "Extrase de aici încolo",
  "Top rung still live":
    "Treapta de sus încă în joc",
  "Average bounty":
    "Bounty mediu",
  "Average excluding the top envelopes":
    "Media fără plicurile mari",
  "Bounty pool":
    "Fondul de bounty",
  "Envelopes drawn":
    "Plicuri extrase",
  "vs your contribution":
    "față de contribuția ta",
  "Regular prize pool":
    "Prize pool obișnuit",
  "As the blinds grow":
    "Pe măsură ce cresc blindurile",
  "The bounty is a fixed amount of cash, so it buys fewer big blinds every level.":
    "Bounty-ul e o sumă fixă de bani, deci cumpără tot mai puține big blinds la fiecare nivel.",
  "Worth to a 30bb stack":
    "Cât valorează pentru un stack de 30bb",
  "What it does to a call":
    "Ce face pentru un call",
  "Someone jams and you are deciding whether to call. You only win a bounty by knocking a player out, so anyone who has you covered brings none.":
    "Cineva dă all-in și tu decizi dacă dai call. Un bounty se câștigă doar eliminând un jucător, deci oricine te acoperă nu aduce niciunul.",
  "Your stack":
    "Stack-ul tău",
  "Their shove":
    "Shove-ul lui",
  "Second jam":
    "Al doilea all-in",
  "none":
    "niciunul",
  "Multiway":
    "Multiway",
  "Dead money":
    "Bani morți",
  "Bubble factor":
    "Bubble factor",
  "1 = chip EV":
    "1 = chip EV",
  "Without bounty":
    "Fără bounty",
  "With bounty":
    "Cu bounty",
  "Equity saved":
    "Equity economisit",
  "Risking":
    "Riști",
  "They are jamming":
    "El dă all-in cu",
  "Calling range":
    "Range de call",
  "Equity vs the jam":
    "Equity vs all-in",
  "call":
    "call",
  "fold":
    "fold",
  "MTT ranges by position and stack depth. Type a range, then drill yourself on it.":
    "Range-uri de MTT după poziție și adâncimea stack-ului. Scrie un range, apoi exersează-l.",
  "Mode:":
    "Mod:",
  "Library":
    "Bibliotecă",
  "Drill":
    "Exercițiu",
  "Both":
    "Ambele",
  "All":
    "Toate",
  "Any":
    "Oricare",
  "{shown} of {total} charts in scope":
    "{shown} din {total} chart-uri în selecție",
  "— the drill deals from these":
    "— exercițiul împarte din acestea",
  "New chart":
    "Chart nou",
  "Import JSON":
    "Importă JSON",
  "Nothing to drill yet. Build a chart in the library first.":
    "Nimic de exersat încă. Construiește întâi un chart în bibliotecă.",
  "Delete every chart saved in this browser":
    "Șterge toate chart-urile salvate în acest browser",
  "Click again to delete":
    "Apasă din nou ca să ștergi",
  "Delete all":
    "Șterge tot",
  "No charts yet. Build one with New chart, or bring a file in with Import JSON.":
    "Niciun chart încă. Construiește unul cu New chart sau adu un fișier cu Import JSON.",
  "Export JSON":
    "Exportă JSON",
  "No charts match these filters. Widen them, or add a chart.":
    "Niciun chart nu se potrivește cu aceste filtre. Lărgește-le sau adaugă un chart.",
  "Range notation":
    "Notația range-urilor",
  "Edit":
    "Editează",
  "Model":
    "Model",
  "Stack":
    "Stack",
  "Action":
    "Acțiune",
  "RFI, vs BTN open…":
    "RFI, vs BTN open…",
  "Save chart":
    "Salvează chart-ul",
  "{n} combos · {pct}%":
    "{n} combos · {pct}%",
  "No charts in scope. Widen the filters above to drill.":
    "Niciun chart în selecție. Lărgește filtrele de mai sus ca să exersezi.",
  "Correct — {hand} is a mix, either answer is fine":
    "Corect — {hand} e un mix, oricare răspuns e bun",
  "Correct":
    "Corect",
  "{hand} is a {action} here":
    "Aici {hand} e {action}",
  "Next hand":
    "Mâna următoare",
  "The chart appears once you answer.":
    "Chart-ul apare după ce răspunzi.",
  "Preflop equity via Monte Carlo — hand vs range, stacks, with or without PKO bounties.":
    "Equity preflop prin Monte Carlo — mână vs range, stack-uri, cu sau fără bounty-uri PKO.",
  "Hero stack":
    "Stack-ul tău",
  "Tournament buy-in used to convert bounties to chips":
    "Buy-in-ul folosit ca să convertească bounty-urile în jetoane",
  "Starting chips at buy-in":
    "Jetoane de start la buy-in",
  "Existing pot":
    "Pot existent",
  "Antes + blinds already in the middle":
    "Ante + blinduri deja în mijloc",
  "Call amount":
    "Suma de call",
  "Showdown pot":
    "Pot la showdown",
  "Iterations":
    "Iterații",
  "Calculating…":
    "Se calculează…",
  "Calculate equity":
    "Calculează equity",
  "Specific hand":
    "Mână anume",
  "Range":
    "Range",
  "Call":
    "Call",
  "Fold":
    "Fold",
  "Calling is":
    "Call-ul e",
  "{ev} chips EV":
    "{ev} jetoane EV",
  "for a {amount} chip call":
    "pentru un call de {amount} jetoane",
  "Chip EV {ev} chips":
    "Chip EV {ev} jetoane",
  "— fold is higher EV than calling.":
    "— fold-ul are EV mai mare decât call-ul.",
  "Bounty amount in buy-in currency":
    "Valoarea bounty-ului în moneda buy-in-ului",
  "not covered":
    "nu îl acoperi",
  "Import a positional report from PokerTracker, Hold’em Manager or Hand2Note and compare every seat to healthy baselines.":
    "Importă un raport pe poziții din PokerTracker, Hold’em Manager sau Hand2Note și compară fiecare poziție cu repere sănătoase.",
  "1 · Import your report":
    "1 · Importă raportul",
  "Example: PT4 CSV":
    "Exemplu: CSV din PT4",
  "Example: HM3 / H2N":
    "Exemplu: HM3 / H2N",
  "Example: overall":
    "Exemplu: general",
  "Analyze report":
    "Analizează raportul",
  "Import file (.csv / .txt)":
    "Importă fișier (.csv / .txt)",
  "Clear":
    "Golește",
  "Whole-game score":
    "Scor pe tot jocul",
  "Download .md":
    "Descarcă .md",
  "Save snapshot":
    "Salvează un instantaneu",
  "Fix these first":
    "Repară-le pe astea întâi",
  "Ranked across every seat by how far off you are, discounted by sample size":
    "Clasate pe toate pozițiile după cât de departe ești, ponderat cu mărimea eșantionului",
  "2 · Stats by position":
    "2 · Statistici pe poziții",
  "Done editing targets":
    "Gata cu editarea reperelor",
  "Edit targets":
    "Editează reperele",
  "Progress":
    "Progres",
  "Saved reports stay in this browser. Compare one to what is loaded now.":
    "Rapoartele salvate rămân în acest browser. Compară unul cu ce e încărcat acum.",
  "Hide changes":
    "Ascunde modificările",
  "Compare":
    "Compară",
  "Paste a report above, or type values into the grid, to see your leaks.":
    "Lipește un raport mai sus, sau scrie valorile în grilă, ca să îți vezi leak-urile.",
  "Defend a preset range on flop, turn, and river vs random bet sizes.":
    "Apără un range presetat pe flop, turn și river împotriva unor bet size-uri aleatorii.",
  "Score":
    "Scor",
  "New session":
    "Sesiune nouă",
  "You will face three streets. Tag combos as fold or call to match the MDF target each time.":
    "Vei juca trei străzi. Marchează combo-urile ca fold sau call ca să atingi ținta MDF de fiecare dată.",
  "Random preset range":
    "Range presetat aleatoriu",
  "Start practice":
    "Începe exercițiul",
  "Street":
    "Stradă",
  "Board":
    "Board",
  "Villain bet":
    "Pariul adversarului",
  "Combo detail":
    "Detalii combo",
  "Submit {street} defense":
    "Trimite apărarea pe {street}",
  "Continue to {street}":
    "Continuă la {street}",
  "See final score":
    "Vezi scorul final",
  "Session complete":
    "Sesiune încheiată",
  "Play again":
    "Joacă din nou",
  "Heuristics, flashcards and questions. Study the bundled decks or import your own file.":
    "Reguli practice, flashcard-uri și întrebări. Studiază pachetele incluse sau importă-ți propriul fișier.",
  "Decks:":
    "Pachete:",
  "Tags:":
    "Etichete:",
  "{n} right":
    "{n} corecte",
  "{n} wrong":
    "{n} greșite",
  "Restart":
    "Reia",
  "Nothing to study with these filters. Widen the deck or tag selection, or import a deck below.":
    "Nimic de studiat cu aceste filtre. Lărgește selecția de pachete sau etichete, ori importă un pachet mai jos.",
  "{right} right · {wrong} wrong":
    "{right} corecte · {wrong} greșite",
  " · {n} replayed":
    " · {n} reluate",
  "Go again":
    "Încă o dată",
  "Import a deck":
    "Importă un pachet",
  "Pick a .json or .md deck file. It is stored in this browser only — to add cards for everyone, edit src/content/quizDecks.json in the repo.":
    "Alege un fișier .json sau .md. Se salvează doar în acest browser — ca să adaugi cărți pentru toată lumea, editează src/content/quizDecks.json în repo.",
  "Choose deck file…":
    "Alege fișierul…",
  "Deck file format":
    "Formatul fișierului",
  "Click to reveal":
    "Apasă ca să vezi răspunsul",
  "Again":
    "Din nou",
  "Got it":
    "Am știut",
  "Next":
    "Următoarea",
  "Load":
    "Încarcă",
  "Delete":
    "Șterge",
  "Cancel":
    "Anulează",
  "Remove":
    "Șterge",
  "Position":
    "Poziție",
  "ITM":
    "ITM",

  "{chips} chips · {envelopes} envelopes · {pool} still in the drum":
    "{chips} jetoane · {envelopes} plicuri · {pool} încă în urnă",
  "{pct}% of the envelopes left":
    "{pct}% din plicurile rămase",
  "Median draw {amount}. A few big envelopes pull the average well above what a normal knockout pays.":
    "Extragerea mediană {amount}. Câteva plicuri mari trag media mult peste cât plătește un knockout obișnuit.",
  "The drum is still rich: a knockout now is worth {ratio}× the untouched average of {average}. The big envelopes are still live.":
    "Urna e încă bogată: un knockout acum valorează {ratio}× media inițială de {average}. Plicurile mari sunt încă în joc.",
  "The drum has been picked over: a knockout now is worth {ratio}× the untouched average of {average}. Bust someone for the chips, not the envelope.":
    "Urna a fost răscolită: un knockout acum valorează {ratio}× media inițială de {average}. Elimină pe cineva pentru jetoane, nu pentru plic.",
  "A knockout is worth about what it always was — {now} against an untouched average of {average}.":
    "Un knockout valorează cam cât a valorat mereu — {now} față de o medie inițială de {average}.",

  "The bounty adds {amount} bb of collectable dead money to the pot whenever you knock them out.":
    "Bounty-ul adaugă {amount} bb de bani morți pe care îi poți încasa de fiecare dată când elimini adversarul.",
  "Why the average is so big.":
    "De ce e media atât de mare.",
  "Every entry funds the bounty pool, but envelopes are only drawn during the bounty phase. With 1,000 entries and the phase starting at 150 players, 1,000 contributions are shared over 149 knockouts — so the average bounty is about 6.7× what each player put in. The later the phase starts, the bigger the average.":
    "Fiecare înscriere alimentează fondul de bounty, dar plicurile se extrag doar în faza de bounty. Cu 1.000 de înscrieri și faza pornind la 150 de jucători, 1.000 de contribuții se împart la 149 de knockout-uri — deci bounty-ul mediu e cam de 6,7× cât a pus fiecare jucător. Cu cât începe mai târziu faza, cu atât media e mai mare.",
  "Chips per unit of cash.":
    "Jetoane per unitate de bani.",
  "Big-blind values convert through the prize-pool share of the buy-in, not the total. Every chip in play is eventually paid out of the regular prize pool, so a 20,000 stack bought by the $500 that reaches it is worth 40 chips per dollar. Using the full buy-in would understate the bounty by the size of the bounty split.":
    "Valorile în big blinds se convertesc prin partea din buy-in care merge în prize pool, nu prin total. Fiecare jeton din joc e plătit până la urmă din prize pool-ul obișnuit, deci un stack de 20.000 cumpărat cu cei $500 care ajung acolo valorează 40 de jetoane pe dolar. Folosirea buy-in-ului întreg ar subestima bounty-ul cu exact partea de bounty.",
  "Average vs typical.":
    "Medie față de tipic.",
  "Mystery structures are top-heavy: a handful of envelopes can hold a large slice of the pool. The average is the right number for EV over many knockouts, but the draw you actually make is usually nearer the typical figure. Enter the announced top prize and how many envelopes are worth it to see both, along with your odds of hitting one. Splitting the same money across more top envelopes leaves the average untouched and pulls the typical draw down.":
    "Structurile mystery sunt concentrate în vârf: câteva plicuri pot conține o felie mare din fond. Media e cifra corectă pentru EV pe multe knockout-uri, dar extragerea pe care o faci efectiv e de obicei mai aproape de valoarea tipică. Introdu premiul cel mare anunțat și câte plicuri au acea valoare ca să le vezi pe amândouă, împreună cu șansele să nimerești unul. Împărțirea acelorași bani în mai multe plicuri mari lasă media neschimbată și trage extragerea tipică în jos.",
  "Drawing envelopes does not empty the drum of value.":
    "Extragerea plicurilor nu golește urna de valoare.",
  "If you do not know which envelopes have gone, every rung shrinks by the same expected fraction, so the average knockout is worth exactly what it was. What changes is the chance the big ones are still in there, which is what the depletion table tracks. Update the counts as envelopes are announced and the average moves for real.":
    "Dacă nu știi care plicuri au ieșit, fiecare treaptă se micșorează cu aceeași fracțiune așteptată, deci knockout-ul mediu valorează exact cât valora. Ce se schimbă e șansa ca cele mari să mai fie acolo, iar asta urmărește tabelul de epuizare. Actualizează numerele pe măsură ce plicurile sunt anunțate și media se mișcă cu adevărat.",
  "Coverage and ICM.":
    "Acoperire și ICM.",
  "A bounty is only winnable if you can eliminate the player holding it, so anyone who covers you contributes nothing to the call and is stripped out. The bubble factor scales only the chips you risk: the bounty is cash that pays regardless of where you finish, so it is not discounted by ICM. That asymmetry is the whole reason bounties loosen bubble play.":
    "Un bounty se poate câștiga doar dacă poți elimina jucătorul care îl are, deci oricine te acoperă nu contribuie cu nimic la call și e scos din calcul. Bubble factor-ul scalează doar jetoanele pe care le riști: bounty-ul e bani care se plătesc indiferent unde termini, deci nu e depreciat de ICM. Asimetria asta e exact motivul pentru care bounty-urile relaxează jocul pe bulă.",

  "every pair from 22 up":
    "toate perechile de la 22 în sus",
  "a run of pairs":
    "un interval de perechi",
  "one exact hand":
    "o mână exactă",
  "K6s through KQs — high card fixed, kicker climbs":
    "de la K6s la KQs — cartea mare fixă, kicker-ul urcă",
  "a run of kickers under one high card":
    "un interval de kickeri sub aceeași carte mare",
  "no suffix means suited and offsuit":
    "fără sufix înseamnă și suited, și offsuit",
  "every hand with an ace on top, AA included":
    "toate mâinile cu as, inclusiv AA",
  "just the suited or offsuit half":
    "doar jumătatea suited sau offsuit",
  "Separate with commas, spaces or new lines. Layers are checked top to bottom, so a hand in two ranges belongs to the upper one.":
    "Separă cu virgule, spații sau linii noi. Straturile se verifică de sus în jos, deci o mână aflată în două range-uri aparține celui de sus.",

  "Card {n}":
    "Cartea {n}",
  "Tap a card slot to open the picker.":
    "Apasă pe un slot ca să deschizi selectorul.",
  "{existing} existing + {players} from players":
    "{existing} existente + {players} de la jucători",
  "Showdown pot = existing pot + sum of all-in contributions (matched to effective stack).":
    "Pot la showdown = pot existent + suma contribuțiilor all-in (limitate la effective stack).",

  "Winrate is below break-even. Review your biggest leaks before moving up.":
    "Winrate-ul e sub pragul de rentabilitate. Uită-te la cele mai mari leak-uri înainte să urci la limite mai mari.",
  "Strong winrate — make sure you are not running above EV; keep studying spots that still cost you bb/100.":
    "Winrate bun — asigură-te că nu alergi peste EV; continuă să studiezi situațiile care încă te costă bb/100.",
  "You open too few pots when folded to you. Raise first-in more, especially from late position.":
    "Deschizi prea puține pot-uri când se dă fold până la tine. Dă raise first-in mai des, mai ales din poziție târzie.",
  "You open very wide when folded to you. Trim the weakest opens from early and middle position.":
    "Deschizi foarte larg când se dă fold până la tine. Taie cele mai slabe deschideri din poziție timpurie și de mijloc.",
  "Very tight limping — fine if you are not limping at all.":
    "Limp foarte strâns — e în regulă dacă nu dai limp deloc.",
  "You limp open too often. Default to raising; limping invites multiway pots and loses initiative.":
    "Dai limp prea des. Implicit dă raise; limp-ul atrage pot-uri multiway și pierde inițiativa.",
  "Low limp-raise frequency is normal unless you use it as a deliberate strategy.":
    "O frecvență mică de limp-raise e normală, dacă nu îl folosești ca strategie deliberată.",
  "You limp-raise too often. This line is easily exploited — tighten your limp-raise range.":
    "Dai limp-raise prea des. Linia asta e ușor de exploatat — strânge range-ul de limp-raise.",
  "Low limp-call frequency is fine.":
    "O frecvență mică de limp-call e în regulă.",
  "You limp-call too much. Either raise your limps or fold dominated hands to raises.":
    "Dai limp-call prea mult. Ori dai raise în loc de limp, ori dai fold la mâinile dominate când vine un raise.",
  "Low limp-fold is normal.":
    "Un limp-fold mic e normal.",
  "You limp and fold too often — dead money. Stop limping weak hands you will not defend.":
    "Dai limp și apoi fold prea des — bani aruncați. Nu mai da limp cu mâini slabe pe care nu le aperi.",
  "You complete the SB too often vs limpers. Raise more to isolate weak limps.":
    "Completezi din SB prea des împotriva limperilor. Dă raise mai mult ca să izolezi limp-urile slabe.",
  "You raise every limp from the SB. Mix in some completes with playable hands.":
    "Dai raise la fiecare limp din SB. Mai completează uneori cu mâini jucabile.",
  "You defend too wide vs SB opens. Fold more offsuit junk.":
    "Aperi prea larg împotriva deschiderilor din SB. Dă fold la mai mult gunoi offsuit.",
  "You fold too much vs SB opens. Defend more suited hands and broadways.":
    "Dai fold prea mult împotriva deschiderilor din SB. Apără mai multe mâini suited și broadway.",
  "You defend the big blind too wide vs steals. Fold more junk offsuit hands.":
    "Aperi big blind-ul prea larg împotriva steal-urilor. Dă fold la mai multe mâini offsuit slabe.",
  "You surrender your big blind too often. Defend more suited hands and broadways vs late opens.":
    "Îți cedezi big blind-ul prea des. Apără mai multe mâini suited și broadway împotriva deschiderilor târzii.",
  "You flat too few opens. Add some suited connectors and pairs in position.":
    "Dai call la prea puține deschideri. Adaugă niște suited connectors și perechi când ești în poziție.",
  "You flat opens too often. 3-bet or fold more — avoid calling dominated offsuit hands.":
    "Dai call la deschideri prea des. Dă mai mult 3-bet sau fold — evită call-ul cu mâini offsuit dominate.",
  "You 3-bet too little. Add light 3-bets vs late-position opens instead of flatting.":
    "Dai prea puțin 3-bet. Adaugă 3-bet-uri light împotriva deschiderilor din poziție târzie în loc de call.",
  "You 3-bet very aggressively. Ensure your range is not too bluff-heavy out of position.":
    "Dai 3-bet foarte agresiv. Asigură-te că range-ul tău nu are prea mult bluff când ești în afara poziției.",
  "You rarely 3-bet vs steals. Add light 3-bets from the blinds vs wide late opens.":
    "Dai rar 3-bet împotriva steal-urilor. Adaugă 3-bet-uri light din blinduri împotriva deschiderilor largi.",
  "You 3-bet steals very often. Balance with more calls or you become easy to 4-bet.":
    "Dai 3-bet la steal-uri foarte des. Echilibrează cu mai multe call-uri, altfel devii ușor de 4-bet-uit.",
  "Low non-all-in 3-bet frequency — add more small 3-bets in position.":
    "Frecvență mică de 3-bet fără all-in — adaugă mai multe 3-bet-uri mici din poziție.",
  "Very high non-all-in 3-bet rate. Make sure sizing and ranges are balanced.":
    "Rată foarte mare de 3-bet fără all-in. Asigură-te că sizing-ul și range-urile sunt echilibrate.",
  "You defend too many opens vs 3-bets. Fold more dominated hands (KJo, ATo).":
    "Aperi prea multe deschideri împotriva 3-bet-urilor. Dă fold la mai multe mâini dominate (KJo, ATo).",
  "You fold too much after opening — exploitable. Continue with suited hands and 4-bet bluff occasionally.":
    "Dai fold prea mult după ce ai deschis — exploatabil. Continuă cu mâini suited și mai dă din când în când 4-bet ca bluff.",
  "You almost never 4-bet. Add value 4-bets with QQ+/AK and some A5s bluffs.":
    "Aproape că nu dai 4-bet. Adaugă 4-bet-uri de valoare cu QQ+/AK și niște bluff-uri cu A5s.",
  "You 4-bet very often. Make sure you are not stacking off light preflop.":
    "Dai 4-bet foarte des. Asigură-te că nu îți bagi tot stack-ul preflop cu mâini slabe.",
  "You fold too few 3-bets vs 4-bets — stacking off light.":
    "Dai fold la prea puține 3-bet-uri când vine 4-bet — îți bagi stack-ul prea ușor.",
  "You fold too many 3-bets vs 4-bets. Continue with strong hands and add 5-bet bluffs.":
    "Dai fold la prea multe 3-bet-uri când vine 4-bet. Continuă cu mâini puternice și adaugă bluff-uri de 5-bet.",
  "You call 4-bets too wide after 3-betting. Fold more bluff-catchers.":
    "Dai call la 4-bet-uri prea larg după ce ai dat 3-bet. Dă fold la mai multe bluff-catchere.",
  "You fold too much to 4-bets after 3-betting — opponents can 4-bet you light.":
    "Dai fold prea mult la 4-bet-uri după ce ai dat 3-bet — adversarii te pot 4-bet-ui cu orice.",
  "You squeeze too rarely. Add squeezes with strong hands and suited blockers vs limp-calls.":
    "Dai squeeze prea rar. Adaugă squeeze-uri cu mâini puternice și blockeri suited împotriva limp-call-urilor.",
  "You squeeze very often. Tighten your squeeze range out of position.":
    "Dai squeeze foarte des. Strânge range-ul de squeeze când ești în afara poziției.",
  "You c-bet too little out of position heads-up. Bet more on boards that favor your range.":
    "Dai prea puțin c-bet în afara poziției heads-up. Pariază mai mult pe board-uri care îți favorizează range-ul.",
  "You c-bet too often OOP. Check more on low, connected boards that favor the caller.":
    "Dai c-bet prea des OOP. Dă check mai mult pe board-uri joase și conectate care favorizează cel care a dat call.",
  "You c-bet too little in position. Leverage position with more flop bets on favorable boards.":
    "Dai prea puțin c-bet din poziție. Profită de poziție cu mai multe pariuri pe flop pe board-uri favorabile.",
  "You c-bet too often IP. Check back more on boards that hit the caller range.":
    "Dai c-bet prea des IP. Dă check back mai mult pe board-uri care lovesc range-ul celui care a dat call.",
  "You float too rarely in position. Call more c-bets with backdoor equity and plan to take the pot later.":
    "Dai float prea rar din poziție. Dă call la mai multe c-bet-uri cu backdoor equity și plănuiește să iei pot-ul mai târziu.",
  "You float too many flop c-bets. Fold more weak hands without a plan for the turn.":
    "Dai float la prea multe c-bet-uri pe flop. Dă fold la mai multe mâini slabe fără plan pentru turn.",
  "You call flop c-bets too wide. Fold more weak hands with no backdoor equity.":
    "Dai call la c-bet-urile de pe flop prea larg. Dă fold la mai multe mâini slabe fără backdoor equity.",
  "You fold too much to flop c-bets — one bet wins your stack. Float more with position and equity.":
    "Dai fold prea mult la c-bet-urile de pe flop — un singur pariu îți ia stack-ul. Dă float mai mult când ai poziție și equity.",
  "You defend too wide vs c-bets in 3-bet pots. Fold more air and weak pairs.":
    "Aperi prea larg împotriva c-bet-urilor în pot-uri de 3-bet. Dă fold la mai mult aer și perechi slabe.",
  "You fold too much to c-bets in 3-bet pots — opponents can barrel you off equity.":
    "Dai fold prea mult la c-bet-uri în pot-uri de 3-bet — adversarii te pot da afară din mâini cu equity.",
  "You fight floats too often — check-raise or barrel more when floated.":
    "Te lupți cu float-urile prea des — dă mai mult check-raise sau mai barelează când ești floatat.",
  "You fold too much when floated. Bet the turn more with your strong hands and bluffs.":
    "Dai fold prea mult când ești floatat. Pariază turn-ul mai mult cu mâinile puternice și cu bluff-urile.",
  "You give up too rarely after c-betting — fine if you barrel well.":
    "Renunți prea rar după ce dai c-bet — e în regulă dacă barelezi bine.",
  "You c-bet and fold too often. Either check more flops or defend more vs raises.":
    "Dai c-bet și apoi fold prea des. Ori dai check pe mai multe flop-uri, ori aperi mai mult împotriva raise-urilor.",
  "You raise flop c-bets too rarely. Add check-raises with strong hands and draws.":
    "Dai raise la c-bet-urile de pe flop prea rar. Adaugă check-raise-uri cu mâini puternice și draw-uri.",
  "You raise flop c-bets too often. Tighten your raising range to value and strong draws.":
    "Dai raise la c-bet-urile de pe flop prea des. Strânge range-ul de raise la valoare și draw-uri puternice.",
  "You check-raise the flop too rarely OOP. Add XR with strong hands and combo draws.":
    "Dai check-raise pe flop prea rar OOP. Adaugă XR cu mâini puternice și combo draw-uri.",
  "You check-raise the flop very often. Balance with more checks and calls.":
    "Dai check-raise pe flop foarte des. Echilibrează cu mai multe check-uri și call-uri.",
  "You rarely raise c-bets in 3-bet pots. Add XR/raises with top pair+ and strong draws.":
    "Dai rar raise la c-bet-uri în pot-uri de 3-bet. Adaugă XR/raise-uri cu top pair+ și draw-uri puternice.",
  "You raise flop c-bets too often in 3-bet pots. Narrow to nutted hands and best draws.":
    "Dai raise la c-bet-urile de pe flop prea des în pot-uri de 3-bet. Restrânge la mâini de nuts și cele mai bune draw-uri.",
  "Low donk-bet turn frequency is normal.":
    "O frecvență mică de donk bet pe turn e normală.",
  "You donk the turn too often. Leading turn is usually a leak — prefer check-call or check-raise.":
    "Dai donk pe turn prea des. Să conduci pe turn e de obicei un leak — preferă check-call sau check-raise.",
  "You give up on the turn too often after c-betting. Double barrel more on good turn cards.":
    "Renunți pe turn prea des după ce ai dat c-bet. Dă double barrel mai mult pe cărți de turn bune.",
  "You barrel the turn very often. Ensure second barrels land on cards that favor your range.":
    "Barelezi turn-ul foarte des. Asigură-te că al doilea barrel cade pe cărți care îți favorizează range-ul.",
  "You float the turn too rarely. Call more with position when you have equity to realize.":
    "Dai float pe turn prea rar. Dă call mai mult din poziție când ai equity de realizat.",
  "You float the turn too often. Fold more marginal hands without river plan.":
    "Dai float pe turn prea des. Dă fold la mai multe mâini marginale fără plan pentru river.",
  "You probe the turn too rarely after checking flop. Bet more when checked to and you have equity.":
    "Dai probe pe turn prea rar după ce ai dat check pe flop. Pariază mai mult când se dă check spre tine și ai equity.",
  "You probe the turn too often. Be selective on cards that favor your range.":
    "Dai probe pe turn prea des. Fii selectiv, pe cărți care îți favorizează range-ul.",
  "You rarely follow turn probes with river bets. Add river barrels when turn card improves your range.":
    "Rar continui probe-urile de pe turn cu pariuri pe river. Adaugă barrel-uri pe river când cartea de turn îți îmbunătățește range-ul.",
  "You probe turn and barrel river too often. Give up more when the river bricks.":
    "Dai probe pe turn și barrel pe river prea des. Renunță mai des când river-ul e o carte moartă.",
  "You call turn barrels too wide. Fold more weak pairs and draws without odds.":
    "Dai call la barrel-urile de pe turn prea larg. Dă fold la mai multe perechi slabe și draw-uri fără cote.",
  "You fold too much to turn barrels. Continue with more pairs and draws that beat bluffs.":
    "Dai fold prea mult la barrel-urile de pe turn. Continuă cu mai multe perechi și draw-uri care bat bluff-urile.",
  "You call turn probes too wide. Fold more weak showdown value.":
    "Dai call la probe-urile de pe turn prea larg. Dă fold la mai multă valoare slabă de showdown.",
  "You fold too much to turn probes. Defend more with pairs and backdoor equity.":
    "Dai fold prea mult la probe-urile de pe turn. Apără mai mult cu perechi și backdoor equity.",
  "You raise turn bets too rarely. Add raises with nutted hands and strong draws.":
    "Dai raise la pariurile de pe turn prea rar. Adaugă raise-uri cu mâini de nuts și draw-uri puternice.",
  "You raise turn bets too often. Most turn raises should be for value or strong combo draws.":
    "Dai raise la pariurile de pe turn prea des. Majoritatea raise-urilor pe turn ar trebui să fie pentru valoare sau combo draw-uri puternice.",
  "You rarely raise turn probes. Add raises with strong hands to punish thin probes.":
    "Dai rar raise la probe-urile de pe turn. Adaugă raise-uri cu mâini puternice ca să pedepsești probe-urile subțiri.",
  "You raise turn probes too often. Reserve raises for value and best draws.":
    "Dai raise la probe-urile de pe turn prea des. Păstrează raise-urile pentru valoare și cele mai bune draw-uri.",
  "Low donk-river frequency is normal.":
    "O frecvență mică de donk pe river e normală.",
  "You donk the river too often. Leading river is usually a leak unless you block-callers.":
    "Dai donk pe river prea des. Să conduci pe river e de obicei un leak, dacă nu folosești block bet-uri.",
  "You value-bet and bluff the river too rarely. Bet more when you have clear value or blockers.":
    "Dai prea rar value bet și bluff pe river. Pariază mai mult când ai valoare clară sau blockeri.",
  "You bet the river too often. Check more marginal hands and give up on missed bluffs.":
    "Pariezi river-ul prea des. Dă check cu mai multe mâini marginale și renunță la bluff-urile ratate.",
  "You call river bets too light — a calling-station leak. Fold more marginal bluff-catchers.":
    "Dai call la pariurile de pe river prea ușor — leak de calling station. Dă fold la mai multe bluff-catchere marginale.",
  "You fold too much to river bets. Call down lighter vs aggressive opponents with blockers.":
    "Dai fold prea mult la pariurile de pe river. Dă call mai ușor împotriva adversarilor agresivi când ai blockeri.",
  "You are playing too tight preflop. Add suited connectors, suited aces, and late-position opens.":
    "Joci prea strâns preflop. Adaugă suited connectors, ași suited și deschideri din poziție târzie.",
  "You are playing too many hands. Tighten up in early position and stop calling with weak offsuit hands.":
    "Joci prea multe mâini. Strânge în poziție timpurie și nu mai da call cu mâini offsuit slabe.",
  "You raise too few pots preflop. Open wider in late position and 3-bet more instead of flatting.":
    "Dai raise la prea puține pot-uri preflop. Deschide mai larg din poziție târzie și dă mai mult 3-bet în loc de call.",
  "You raise a lot preflop. Make sure the extra volume is late-position steals, not loose early opens.":
    "Dai mult raise preflop. Asigură-te că volumul în plus vine din steal-uri din poziție târzie, nu din deschideri largi timpurii.",
  "You pass up too many steal spots. Open more from CO, BTN and SB when it folds to you.":
    "Ratezi prea multe ocazii de steal. Deschide mai mult din CO, BTN și SB când se dă fold până la tine.",
  "You steal very often. Fine vs tight blinds, but expect to get 3-bet if the table is paying attention.":
    "Dai steal foarte des. E în regulă împotriva blindurilor strânse, dar așteaptă-te la 3-bet dacă masa e atentă.",
  "You reach showdown rarely — you are folding too many rivers or barrelling into folds.":
    "Ajungi rar la showdown — ori dai fold pe prea multe river-uri, ori barelezi în fold-uri.",
  "You reach showdown too often. You are calling down too wide; fold more weak bluff-catchers.":
    "Ajungi la showdown prea des. Dai call prea larg; dă fold la mai multe bluff-catchere slabe.",
  "You lose most showdowns you reach. Your calling range is too weak — fold the bottom of it.":
    "Pierzi majoritatea showdown-urilor la care ajungi. Range-ul tău de call e prea slab — renunță la partea de jos.",
  "You win a lot at showdown, which usually means you only get there with the nuts. Call down wider.":
    "Câștigi mult la showdown, ceea ce înseamnă de obicei că ajungi acolo doar cu nuts. Dă call mai larg.",
  "You win too few of the pots you see a flop in. Barrel more and give up less on later streets.":
    "Câștigi prea puține din pot-urile în care vezi flop-ul. Barelează mai mult și renunță mai puțin pe străzile următoare.",
  "You win a lot of flops, often by betting. Watch that you are not folding out worse and value-betting thin.":
    "Câștigi multe flop-uri, deseori pariind. Ai grijă să nu dai afară mâini mai slabe și să nu pariezi valoare prea subțire.",
  "You check and call more than you bet and raise. Take the betting lead more often postflop.":
    "Dai check și call mai mult decât pariezi și dai raise. Preia inițiativa mai des postflop.",
  "Very aggressive postflop. Make sure the extra bets are value and blockers, not pure spew.":
    "Foarte agresiv postflop. Asigură-te că pariurile în plus sunt valoare și blockeri, nu risipă pură.",
  "Within the healthy range.":
    "În intervalul sănătos.",
  "{verb} — {seat} charts":
    "{verb} — chart-uri {seat}",
  "Compare your opens":
    "Compară-ți deschiderile",
  "Compare late-position opens":
    "Compară deschiderile din poziție târzie",
  "Compare your ranges":
    "Compară-ți range-urile",
  "Check the flatting range":
    "Verifică range-ul de call",
  "Check the 3-bet range":
    "Verifică range-ul de 3-bet",
  "Check blind 3-bets":
    "Verifică 3-bet-urile din blinduri",
  "Check the 4-bet range":
    "Verifică range-ul de 4-bet",
  "Check the squeeze range":
    "Verifică range-ul de squeeze",
  "Review the SB limp range":
    "Revizuiește range-ul de limp din SB",
  "Review BB vs limp":
    "Revizuiește BB împotriva limp-ului",
  "Review BB defence":
    "Revizuiește apărarea din BB",
  "Work out the right defend frequency":
    "Calculează frecvența corectă de apărare",
  "Build the flop defending range":
    "Construiește range-ul de apărare pe flop",
  "Build the turn defending range":
    "Construiește range-ul de apărare pe turn",
  "Build the river defending range":
    "Construiește range-ul de apărare pe river",
  "Check equity vs a calling range":
    "Verifică equity împotriva unui range de call",
  "Check float equity":
    "Verifică equity de float",
  "Check raise equity":
    "Verifică equity de raise",
  "Check check-raise equity":
    "Verifică equity de check-raise",
  "Check probe equity":
    "Verifică equity de probe",
  "Check equity vs a betting range":
    "Verifică equity împotriva unui range care pariază",
  "Drill the pot-odds numbers":
    "Exersează cifrele de pot odds",
  "Drill the combo maths":
    "Exersează matematica de combo-uri",
  "Drill the aggression heuristics":
    "Exersează regulile de agresivitate",
  "See what this winrate does over a sample":
    "Vezi ce face winrate-ul ăsta pe un eșantion",
  "OK":
    "OK",
  "Minor leak":
    "Leak minor",
  "Moderate leak":
    "Leak moderat",
  "Major leak":
    "Leak major",
  "No leaks detected — stats are within healthy ranges.":
    "Niciun leak detectat — statisticile sunt în intervale sănătoase.",
  "Solid overall. A few small adjustments will tighten things up.":
    "Solid în ansamblu. Câteva ajustări mici vor strânge lucrurile.",
  "Decent foundation, but several stats need attention.":
    "Bază decentă, dar câteva statistici cer atenție.",
  "Significant leaks detected. Focus on the major issues first.":
    "Leak-uri semnificative detectate. Concentrează-te întâi pe problemele majore.",
  "Hand count unknown — treat as directional only.":
    "Numărul de mâini e necunoscut — tratează asta doar ca orientare.",
  "PT4: Reports → stat report grouped by position → Export → CSV. HM3 and Hand2Note: any positional export with a header row. Count columns are read as sample sizes, dash (-) blanks are skipped, and HM3’s combined “Late” bucket is read as CO.":
    "PT4: Reports → raport de statistici grupat pe poziții → Export → CSV. HM3 și Hand2Note: orice export pe poziții cu un rând de antet. Coloanele Count sunt citite ca mărimi de eșantion, spațiile cu liniuță (-) sunt sărite, iar categoria combinată „Late” din HM3 e citită ca CO.",

  "{leaks} leaks across {seats} seats · weighted by how much sample backs each stat":
    "{leaks} leak-uri pe {seats} poziții · ponderat după cât eșantion susține fiecare statistică",
  "{stats} stats analyzed · {leaks} leaks found":
    "{stats} statistici analizate · {leaks} leak-uri găsite",
  "too low":
    "prea mic",
  "too high":
    "prea mare",
  "{hands} hands · {relevance}":
    "{hands} mâini · {relevance}",
  "Not enough data":
    "Date insuficiente",
  "Low relevance":
    "Relevanță mică",
  "Moderately relevant":
    "Relevanță moderată",
  "Highly relevant":
    "Relevanță mare",

  "Flashcards": "Flashcard-uri",
  "Quiz": "Quiz",
  "Reference": "Referință",

  // ------------------------------------------------------------- roadmap --
  "$0.10 – $1":
    "$0,10 – $1",
  "$400 – $1,200":
    "$400 – $1.200",
  "$1,500 – $4,000":
    "$1.500 – $4.000",
  "$5,000 – $15,000":
    "$5.000 – $15.000",
  "Seven stages, from never having played a hand to beating tournaments over a sample long enough to prove it. The rungs are what you know — buy-ins follow, they do not define it.":
    "Șapte etape, de la a nu fi jucat nicio mână până la a bate turneele pe un eșantion suficient de mare cât să o dovedească. Treptele sunt ce știi — buy-in-urile vin după, nu le definesc.",
  "Seven stages, from the rules of the game to a winning tournament regular":
    "Șapte etape, de la regulile jocului până la un reg de turnee pe plus",
  "You know what beats what, whose turn it is, and what the clock is doing.":
    "Știi ce bate ce, al cui e rândul și ce face ceasul.",
  "Blinds, antes and the clock: why a tournament will not let you wait":
    "Blinduri, ante și ceasul: de ce un turneu nu te lasă să aștepți",
  "You do not yet know that most of a tournament hand is decided before the flop, so you are still thinking about five cards rather than about a range and a stack size.":
    "Încă nu știi că majoritatea unei mâini de turneu se decide înainte de flop, așa că încă te gândești la cinci cărți, nu la un range și la mărimea stack-ului.",
  "The cheapest stage and the one people rush. Every hour here saves ten later, because everything above it is built on this.":
    "Cea mai ieftină etapă și cea pe care oamenii o grăbesc. Fiecare oră de aici economisește zece mai târziu, fiindcă tot ce e deasupra se construiește pe ea.",
  "Preflop by the chart":
    "Preflop după chart",
  "You open, fold and three-bet by seat rather than by feel.":
    "Deschizi, dai fold și 3-betezi după poziție, nu după intuiție.",
  "What to play, and from where":
    "Ce joci, și de unde",
  "Why a hand that is fine on the button is a fold from under the gun":
    "De ce o mână bună de pe BTN e fold din UTG",
  "Three-bet or flat, and what you do when it comes back at you":
    "3-bet sau flat, și ce faci când revine la tine",
  "Your chart assumes a stack you will rarely have. A tournament spends most of its life between 10 and 25 big blinds, where the ranges you just learned stop being the right ones.":
    "Chart-ul tău presupune un stack pe care rar îl vei avea. Un turneu își petrece cea mai mare parte a vieții între 10 și 25 de big blinduri, unde range-urile pe care tocmai le-ai învățat încetează să fie cele corecte.",
  "20–50 tournaments with a chart open":
    "20–50 de turnee cu un chart deschis",
  "1–3 months":
    "1–3 luni",
  "Most players learn ranges here and then abandon them the first time a disciplined session gets boring. Finishing this stage is mostly a test of patience.":
    "Majoritatea jucătorilor învață range-urile aici și apoi le abandonează prima dată când o sesiune disciplinată devine plictisitoare. Să termini etapa asta e mai ales un test de răbdare.",
  "Short stacks and the clock":
    "Stack-uri scurte și ceasul",
  "You can play 8 to 20 big blinds without guessing.":
    "Poți juca de la 8 la 20 de big blinduri fără să ghicești.",
  "When the hand is one decision":
    "Când mâna e o singură decizie",
  "Shove and call ranges by stack depth, seat and table size":
    "Range-uri de shove și call după adâncimea stack-ului, poziție și mărimea mesei",
  "What an ante does to every one of those ranges":
    "Ce face ante-ul fiecăruia dintre acele range-uri",
  "Re-shoving over an open, and why that range is wider than an opening one":
    "Re-shove peste o deschidere, și de ce range-ul acela e mai larg decât unul de deschidere",
  "Why the same hand is a shove at 12bb and a fold at 25bb":
    "De ce aceeași mână e shove la 12bb și fold la 25bb",
  "Dealt a hand at 11 big blinds in the cutoff, you can say push or fold and roughly what the shove is worth.":
    "Cu o mână la 11 big blinduri din CO, poți spune push sau fold și cam cât valorează shove-ul.",
  "Short-stack play is a closed problem with an answer you can look up. Deeper, the hand has three more streets in it, and you have never had to plan one.":
    "Jocul cu stack scurt e o problemă închisă, cu un răspuns pe care îl poți căuta. Mai adânc, mâna mai are trei străzi în ea, și nu ai avut niciodată de plănuit una.",
  "5,000 push-or-fold spots, drilled rather than guessed":
    "5.000 de situații de push-or-fold, exersate, nu ghicite",
  "4–6 h/week":
    "4–6 h/săptămână",
  "The stage that pays back fastest in tournaments, and the one beginners skip because it looks like a lookup table rather than poker.":
    "Etapa care se amortizează cel mai repede în turnee, și cea pe care începătorii o sar fiindcă arată ca un tabel de căutare, nu ca poker.",
  "You can read one street. The turn and the river still arrive as surprises rather than as branches you planned for while betting the flop.":
    "Poți citi o singură stradă. Turn-ul și river-ul încă vin ca surprize, nu ca ramuri pe care le-ai plănuit în timp ce pariai flop-ul.",
  "100–200 tournaments, reviewed afterwards":
    "100–200 de turnee, analizate după",
  "4–8 months":
    "4–8 luni",
  "Frequencies and defence":
    "Frecvențe și apărare",
  "You defend by number, and choose a river before you bet the turn.":
    "Aperi după cifre și alegi river-ul înainte să pariezi turn-ul.",
  "Everything you know still assumes a chip is worth a chip. In a tournament that stops being true exactly when the pots get big.":
    "Tot ce știi presupune în continuare că un jeton valorează cât un jeton. Într-un turneu asta încetează să fie adevărat exact când pot-urile devin mari.",
  "300+ tournaments, with the leaks tracked":
    "300+ de turnee, cu leak-urile urmărite",
  "Where most serious players top out, and there is nothing wrong with that. This is already more than most people at your table understand.":
    "Aici se opresc majoritatea jucătorilor serioși, și nu e nimic greșit în asta. E deja mai mult decât înțeleg cei mai mulți de la masa ta.",
  "What a chip is worth":
    "Cât valorează un jeton",
  "You know when a clear chip-EV call becomes a clear fold.":
    "Știi când un call clar în chip-EV devine un fold clar.",
  "ICM on the bubble, on pay jumps and at a final table":
    "ICM pe bulă, la salturile de premii și la masa finală",
  "Why folding a strong hand can be right with a short stack behind you":
    "De ce poate fi corect să dai fold la o mână puternică având un stack scurt în spate",
  "You can explain to somebody else why a clear chip-EV call can be a clear ICM fold.":
    "Poți explica altcuiva de ce un call clar în chip-EV poate fi un fold clar în ICM.",
  "You play the big spots well now and still cannot say whether you are a winning player, because you have never had a sample long enough to answer it.":
    "Acum joci bine situațiile mari și tot nu poți spune dacă ești un jucător pe plus, fiindcă nu ai avut niciodată un eșantion suficient de mare cât să răspundă.",
  "500+ tournaments, including deep runs":
    "500+ de turnee, inclusiv parcursuri lungi",
  "The point where your opponents study too. Understanding stops being rare, and the edge moves to whoever still applies it while tired.":
    "Punctul în care și adversarii tăi studiază. Înțelegerea încetează să fie rară, iar edge-ul se mută spre cine o aplică și când e obosit.",
  "The winning reg":
    "Reg-ul pe plus",
  "You beat the field over a sample long enough to prove it, and you keep turning up.":
    "Bați field-ul pe un eșantion suficient de mare cât să o dovedească, și continui să te prezinți.",
  "An edge that survives the sample":
    "Un edge care supraviețuiește eșantionului",
  "A schedule you actually keep, and the discipline to skip what is not on it":
    "Un program pe care îl respecți cu adevărat, și disciplina de a sări ce nu e pe el",
  "A bankroll built for tournament variance rather than for a good month":
    "Un bankroll construit pentru varianța de turneu, nu pentru o lună bună",
  "Reading your own results: ROI, sample size, and what neither can tell you yet":
    "Să îți citești propriile rezultate: ROI, mărimea eșantionului, și ce nu îți poate spune încă niciunul",
  "A review habit that survives a bad week":
    "Un obicei de analiză care supraviețuiește unei săptămâni proaste",
  "Knowing which leak to fix first without waiting to be told":
    "Să știi care leak se repară primul, fără să aștepți să îți spună cineva",
  "You can name your ROI, the sample it came from, and say honestly how much of it is edge and how much is run.":
    "Poți spune care e ROI-ul tău, din ce eșantion vine, și cinstit cât din el e edge și cât e noroc.",
  "Nothing structural is missing. From here it is upkeep — the field learns, the formats change, and staying level means never quite stopping.":
    "Nu mai lipsește nimic structural. De aici e întreținere — field-ul învață, formatele se schimbă, iar să ții pasul înseamnă să nu te oprești niciodată de tot.",
  "1,000+ tournaments before the number means anything":
    "1.000+ de turnee până ca cifra să însemne ceva",
  "12+ h/week, usually with a group":
    "12+ h/săptămână, de obicei într-un grup",
  "Ongoing — the sample never really closes":
    "Continuu — eșantionul nu se închide niciodată de tot",
  "$22 – $109, or wherever your edge holds":
    "$22 – $109, sau oriunde ți se menține edge-ul",
  "$15,000+, or 200 buy-ins of whatever you play":
    "$15.000+, sau 200 de buy-in-uri din ce joci",
  "The destination, and the loneliest rung: the work stops being about learning new ideas and becomes about applying old ones on the days you would rather not.":
    "Destinația, și cea mai singuratică treaptă: munca nu mai e despre a învăța idei noi, ci despre a aplica unele vechi în zilele în care nu ai chef.",
  "A winning reg still loses for months":
    "Un reg pe plus pierde în continuare luni întregi",
  "Tournament variance is violent enough that a genuinely profitable player can sit below break-even for hundreds of tournaments. That is why the roll is counted in buy-ins and why the schedule matters more than any single night.":
    "Varianța de turneu e suficient de violentă încât un jucător cu adevărat profitabil să stea sub break-even sute de turnee. De aceea bankroll-ul se numără în buy-in-uri și de aceea programul contează mai mult decât orice seară luată separat.",
  "Reading about board texture teaches you the words. A few hundred tournaments teaches you the pattern. Neither substitutes for the other, and study without volume produces players who can argue but not play.":
    "Cititul despre textura board-ului te învață cuvintele. Câteva sute de turnee te învață tiparul. Niciunul nu îl înlocuiește pe celălalt, iar studiul fără volum produce jucători care pot argumenta, dar nu pot juca.",
  "Moving up should follow understanding and a bankroll, never a heater. Plenty of players sit at buy-ins their game does not support, and plenty of strong players stay low on purpose.":
    "Urcatul ar trebui să urmeze înțelegerii și bankroll-ului, niciodată unei perioade bune. Mulți jucători stau la buy-in-uri pe care jocul lor nu le susține, iar mulți jucători buni rămân jos intenționat.",
  "Most people stop at stage four or five":
    "Majoritatea se opresc la etapa patru sau cinci",
  "Very few players ever really own frequencies, let alone ICM, and fewer still put in the sample that would prove they beat the game. Knowing that in advance turns the climb into a choice rather than a disappointment.":
    "Foarte puțini jucători stăpânesc cu adevărat frecvențele, darămite ICM, și încă mai puțini acumulează eșantionul care ar dovedi că bat jocul. Să știi asta dinainte transformă urcușul într-o alegere, nu într-o dezamăgire.",
  "The idea you own here":
    "Ideea pe care o stăpânești aici",
  "Volume to internalise it":
    "Volum ca să o interiorizezi",
  "What you can explain by the end":
    "Ce poți explica până la final",
  "What you still cannot see":
    "Ce încă nu vezi",
  "Where this usually shows up":
    "Unde se vede de obicei",
  "{stakes} · a roll of {bankroll}":
    "{stakes} · un bankroll de {bankroll}",
  "Context, not the milestone — plenty of players sit above or below the level they understand.":
    "Context, nu reperul — mulți jucători stau peste sau sub nivelul pe care îl înțeleg.",
  "What do you already know?":
    "Ce știi deja?",
  "The road fills in up to what you own. Tap again to clear it.":
    "Drumul se colorează până unde stăpânești. Apasă din nou ca să ștergi.",
  "Pick the last stage you could explain out loud. It stays in this browser.":
    "Alege ultima etapă pe care ai putea-o explica cu voce tare. Rămâne în acest browser.",
  "Six stages of understanding, from the rules to deliberate deviation":
    "Șase etape de înțelegere, de la reguli la deviere deliberată",
  "Six stages of understanding, from the rules to deliberate deviation — what you can explain at each one, and what you still cannot see.":
    "Șase etape de înțelegere, de la reguli la deviere deliberată — ce poți explica la fiecare, și ce încă nu vezi.",
  "The whole climb, measured by what you understand.":
    "Tot drumul, măsurat după cât înțelegi.",
  "The mechanics":
    "Mecanica jocului",
  "How the game runs":
    "Cum funcționează jocul",
  "Hand rankings without stopping to think":
    "Ierarhia mâinilor, fără să te oprești să gândești",
  "The seat names, and why acting last is worth something":
    "Numele pozițiilor și de ce acțiunea ultimă valorează ceva",
  "Pot odds as a fraction you can actually work out":
    "Pot odds ca fracție pe care chiar o poți calcula",
  "You can explain why the button is the best seat without saying \"because it is\".":
    "Poți explica de ce BTN e cea mai bună poziție fără să spui „pentru că așa e”.",
  "~50 hands played slowly, out loud":
    "~50 de mâini jucate rar, cu voce tare",
  "An opening range for every seat, and the reason it differs":
    "Un range de deschidere pentru fiecare poziție, și motivul pentru care diferă",
  "Combos: why AK is 16 hands and AA is only 6":
    "Combo-uri: de ce AK înseamnă 16 mâini, iar AA doar 6",
  "You can write out your opening range from any seat and defend each edge of it.":
    "Poți scrie range-ul de deschidere din orice poziție și poți justifica fiecare margine a lui.",
  "Boards and equity":
    "Board-uri și equity",
  "You can say what a flop did to both ranges, not just to your hand.":
    "Poți spune ce a făcut un flop ambelor range-uri, nu doar mâinii tale.",
  "Whose board is it?":
    "Al cui e board-ul?",
  "Reading a texture for who it favours and why":
    "Să citești o textură după cine e favorizat și de ce",
  "Equity as a number you can estimate, then check":
    "Equity ca număr pe care îl poți estima, apoi verifica",
  "C-betting because the board earns it, not out of habit":
    "Să dai c-bet fiindcă board-ul o merită, nu din obișnuință",
  "Which draws are worth continuing with and which only look like it":
    "Ce draw-uri merită continuate și care doar par că merită",
  "Shown a flop and two ranges, you can name who it favours and roughly by how much.":
    "Dându-ți-se un flop și două range-uri, poți spune pe cine favorizează și aproximativ cu cât.",
  "The first real filter, and where most self-taught players stall — reading a board well is much harder than memorising a chart.":
    "Primul filtru adevărat, și locul unde se blochează majoritatea autodidacților — să citești bine un board e mult mai greu decât să memorezi un chart.",
  "Frequencies":
    "Frecvențe",
  "How often, not just what":
    "Cât de des, nu doar ce",
  "Minimum defence frequency, and when it stops applying":
    "Minimum defence frequency, și când încetează să se aplice",
  "Choosing a river before you bet the turn":
    "Să alegi river-ul înainte să pariezi turn-ul",
  "Blockers: why the hand you hold changes what they can have":
    "Blockeri: de ce mâna pe care o ai schimbă ce poate avea el",
  "Balancing a line, and knowing when balance is a waste of effort":
    "Să echilibrezi o linie, și să știi când echilibrul e efort irosit",
  "You can say what fraction of your range continues against a bet, and why that number.":
    "Poți spune ce fracțiune din range-ul tău continuă împotriva unui pariu, și de ce exact acea cifră.",
  "Chips are not money":
    "Jetoanele nu sunt bani",
  "Bounties, and what they do to a calling range":
    "Bounty-urile, și ce fac unui range de call",
  "Reading a payout structure before you register":
    "Să citești structura de premii înainte să te înscrii",
  "Knowing and doing are different rungs":
    "A ști și a face sunt trepte diferite",
  "You can explain minimum defence frequency perfectly and still fold too much at the table on a bad night. A concept is not yours until it survives being tired, tilted and behind.":
    "Poți explica perfect minimum defence frequency și tot să dai fold prea mult la masă într-o seară proastă. Un concept nu e al tău până nu supraviețuiește oboselii, tilt-ului și faptului că ești pe minus.",
  "Volume is what turns study into knowledge":
    "Volumul transformă studiul în cunoaștere",
  "A rough working ratio is one hour of study for every three or four of play. Players who only play improve for about a year and then stop, because the game keeps moving and they do not.":
    "Un raport practic e o oră de studiu la fiecare trei-patru de joc. Jucătorii care doar joacă progresează vreo un an și apoi se opresc, fiindcă jocul merge înainte, iar ei nu.",
  "Stakes are a consequence, not a rung":
    "Limitele sunt o consecință, nu o treaptă",
  "The mental game is the last thing to close":
    "Mental game-ul e ultimul lucru pe care îl închizi",
  "Roadmap":
    "Roadmap",
  "Start here":
    "Începe de aici",
  "Stage {n}":
    "Etapa {n}",
  "Stakes":
    "Limite",
  "Time here":
    "Timp aici",
  "Volume":
    "Volum",
  "Study":
    "Studiu",
  "Typically {low}–{high} months of playing before you get here at all.":
    "De obicei {low}–{high} luni de joc până să ajungi aici.",
  "How you know you are ready":
    "Cum știi că ești pregătit",
  "The honest part":
    "Partea sinceră",
  "Tools for this stage":
    "Instrumente pentru etapa asta",
  "True at every stage":
    "Adevărat în orice etapă",
  "The parts no single milestone owns, and the ones that decide who keeps going.":
    "Părțile care nu aparțin unei singure etape, și cele care decid cine merge mai departe.",
  "The rules":
    "Regulile",
  "Play money · freerolls":
    "Bani virtuali · freeroll-uri",
  "2–4 weeks":
    "2–4 săptămâni",
  "2–3 h/week":
    "2–3 h/săptămână",
  "100 buy-ins":
    "100 de buy-in-uri",
  "3–5 h/week":
    "3–5 h/săptămână",
  "Micro stakes":
    "Micro stakes",
  "6–12 months":
    "6–12 luni",
  "5–8 h/week":
    "5–8 h/săptămână",
  "$3,000 – $8,000":
    "$3.000 – $8.000",
  "8–12 h/week":
    "8–12 h/săptămână",
  "10–15 h/week":
    "10–15 h/săptămână",
  "Ongoing":
    "Continuu",
  "Study time is not optional":
    "Timpul de studiu nu e opțional",
  "Tilt costs more than any strategic error most players will ever make, and it compounds — a bad session becomes a bad week through decisions made while upset rather than through cards.":
    "Tilt-ul costă mai mult decât orice eroare strategică pe care o va face majoritatea jucătorilor, și se acumulează — o sesiune proastă devine o săptămână proastă prin decizii luate la nervi, nu prin cărți.",

  "Equity you need":
    "Equity de care ai nevoie",
  "Equity you have":
    "Equity pe care o ai",
  "Margin":
    "Marjă",
  "pts":
    "pct",
  "{call} to win {pot}":
    "{call} ca să câștigi {pot}",
  "The bounty drops what you need from {without}% to {with}%.":
    "Bounty-ul scade ce îți trebuie de la {without}% la {with}%.",

  // ------------------------------------------------------------ the table --
  "Accuracy": "Acuratețe",
  "Fast": "Rapid",
  "High": "Ridicată",
  "Max": "Maximă",
  "{n} hands simulated": "{n} mâini simulate",
  // "In" already means "registered" in the Schedule, and one key cannot
  // carry two meanings, so the chips in front of a seat are tagged Bet.
  "Bet": "Bet",
  "No cards picked, so this gives the range that can call, not your own equity.":
    "Fără cărți alese, primești range-ul care poate da call, nu equity-ul tău.",
  "SB {n} · stacks keep their depth":
    "SB {n} · stack-urile își păstrează adâncimea",
  "Stk": "Stk",
  "Knockout pays": "Eliminarea plătește",
  "in big blinds": "în big blinds",
  "in chips": "în chips",
  "Chips in": "Chips băgați",
  "Ante": "Ante",
  "of the big blind": "din big blind",
  "{n} from every seat": "{n} de la fiecare poziție",
  "How that is worked out":
    "Cum se calculează",
  "Bounty in big blinds":
    "Bounty în big blinds",
  "Share of the pot":
    "Partea ta din pot",
  "Less what you call":
    "Minus ce dai call",
  "Bounty, when you win it":
    "Bounty, când îl câștigi",
  "Calling is worth":
    "Call-ul valorează",
  "Your equity":
    "Echitatea ta",
  "You need":
    "Ai nevoie de",
  "Too close":
    "Prea aproape",
  "Spot {n} of {total}":
    "Situația {n} din {total}",
  "Against":
    "Împotriva",
  "Price":
    "Preț",
  "Enough equity":
    "Am destulă echitate",
  "Not enough":
    "Nu am destulă",
  "Right":
    "Corect",
  "Wrong":
    "Greșit",
  "You have {equity}% against that range, and the price asks for {needed}%.":
    "Ai {equity}% împotriva acelui range, iar prețul cere {needed}%.",
  "Call.":
    "Call.",
  "Fold.":
    "Fold.",
  "±{margin} over {n} hands.":
    "±{margin} din {n} mâini.",
  "Next spot":
    "Situația următoare",
  "Start again":
    "Ia-o de la capăt",
  "Nothing to drill.":
    "Nimic de antrenat.",
  "Every answer is worked out by the same simulation the calculator runs, not read off a table, so a spot here can never disagree with the spot you build yourself.":
    "Fiecare răspuns e calculat de aceeași simulare pe care o rulează calculatorul, nu citit dintr-un tabel, așa că o situație de aici nu poate contrazice niciodată spot-ul pe care îl construiești singur.",
  "{position} range":
    "Range {position}",
  "Load the built-in cards":
    "Încarcă programele incluse",
  "{cards} — {n} tournaments, on their next date.":
    "{cards} — {n} turnee, la următoarea lor dată.",
  "Loaded {n} tournaments.":
    "Am încărcat {n} turnee.",
  "Play":
    "Joc",
  "Playing":
    "Îl joc",
  "Skip":
    "Sar",
  "Skipped ({n})":
    "Sărite ({n})",
  "Put it back":
    "Pune-l înapoi",
  "Max reg":
    "Ultima reg",
  "Alarm at the last minute you can still register":
    "Alarmă în ultimul minut în care te mai poți înscrie",
  "Bust":
    "Bust",
  "Busted":
    "Bustuit",
  "How did it finish?":
    "Cum s-a terminat?",
  "What the finish paid":
    "Cât a plătit locul",
  "Heads collected":
    "Capete strânse",
  "Where you went out":
    "Pe ce loc ai ieșit",
  "Leave anything blank that you did not get. This goes to the bankroll tracker as a {amount} entry.":
    "Lasă gol orice nu ai primit. Asta ajunge în tracker-ul de bankroll ca o intrare de {amount}.",
  "Log it":
    "Înregistrează",
  "{name} logged to the bankroll tracker.":
    "{name} a fost trecut în tracker-ul de bankroll.",
  "Reset actions":
    "Resetează acțiunile",
  "Spots":
    "Situații",
  "The table has changed since this ran. Work it out again.":
    "Masa s-a schimbat de când a rulat. Calculează din nou.",
  "chips won, less the call":
    "chips câștigați, minus call-ul",
  "A call breaks even when your share of the pot covers what you put in, so the bar is what you call divided by what the pot pays. A bounty is extra reward on exactly the branch where you win, so it joins the pot on the bottom of that fraction and pulls the bar down.":
    "Un call e la break-even când partea ta din pot acoperă ce ai băgat, deci pragul e cât dai call împărțit la cât plătește potul. Un bounty e recompensă în plus exact pe ramura în care câștigi, așa că se adaugă la pot sub linia de fracție și coboară pragul.",
  "Your equity is the share of the pot you win on average, measured by dealing this spot {n} times. The bounty is added only on the runs you win outright, which is why it is multiplied by how often that happens rather than by your equity.":
    "Equity-ul tău e partea din pot pe care o câștigi în medie, măsurată împărțind situația asta de {n} ori. Bounty-ul se adaugă doar pe rulările în care câștigi direct, de aia e înmulțit cu cât de des se întâmplă asta, nu cu equity-ul tău.",
  "Your hand": "Mâna ta",
  "Click a seat to edit it. Double-click to make it yours.":
    "Dă click pe un loc ca să-l editezi. Dublu click ca să fie al tău.",
  "{n} capturable": "{n} de câștigat",
  "Show amounts as": "Arată sumele ca",
  "Start from":
    "Pornește de la",
  "A table":
    "O masă",
  "Ranges only":
    "Doar range-uri",
  "The table":
    "Masa",
  "The price":
    "Prețul",
  "{n} to call":
    "{n} de call",
  "Prices bounties in chips":
    "Transformă bounty-urile în chips",
  "Chips at buy-in":
    "Chips la buy-in",
  "paint the grid":
    "pictează grila",
  // The range dialog that opens when a seat is given an action on the felt.
  "What are they doing it with? Pick a preset or paint the grid.":
    "Cu ce fac asta? Alege un preset sau pictează grila.",
  "To call":
    "De call",
  "on pot odds alone":
    "doar pe pot odds",
  "A call breaks even when your share of the pot covers what you put in, so the bar is what you call divided by what the pot pays. Nothing but chips is at stake here, which is the whole of the price.":
    "Un call iese pe zero când partea ta din pot acoperă ce ai băgat, deci ștacheta e cât plătești împărțit la cât plătește potul. Aici nu e în joc decât jetoane, și ăsta e tot prețul.",
  "Your equity is the share of the pot you win on average, measured by dealing this spot {n} times.":
    "Echitatea ta e partea din pot pe care o câștigi în medie, măsurată împărțind acest spot de {n} ori.",
  "to break even on this call":
    "ca să ieși pe zero la acest call",
  "With the bounty":
    "Cu bounty-ul",
  "no bounty you can win":
    "niciun bounty pe care îl poți câștiga",
  "{n} dead":
    "{n} bani morți",
  "Give your own seat a range first.":
    "Dă-i mai întâi un range locului tău.",
  "Work out the equity":
    "Calculează equity-ul",
  "Bounties are worth another {pct}% of this pot to you":
    "Bounty-urile mai valorează încă {pct}% din potul ăsta pentru tine",
  "Pick which seat is yours.":
    "Alege care loc e al tău.",
  "Only one seat can be yours.":
    "Doar un singur loc poate fi al tău.",
  "Nobody is in the hand with you — give a seat an action other than fold.":
    "Nimeni nu e în mână cu tine — dă-i unui loc o acțiune diferită de fold.",
  "Nobody is in the hand with you.":
    "Nimeni nu e în mână cu tine.",
  "There is nothing to call — no seat has bet more than you have posted.":
    "Nu ai ce da call — niciun loc nu a pariat mai mult decât ai pus tu.",
  "You are already all in, so there is nothing left to call.":
    "Ești deja all in, deci nu mai ai ce să plătești.",

  // -------------------------------------------------------- calling range --
  "Hands you can call with":
    "Mâinile cu care poți da call",
  "Every hand worth at least {pct}% against this range":
    "Fiecare mână care valorează cel puțin {pct}% împotriva acestui range",
  "{n} of 1,326 combos":
    "{n} din 1.326 de combos",
  "The bounty adds":
    "Bounty-ul adaugă",
  "{n} more combos, from {from}% to {to}%":
    "încă {n} combos, de la {from}% la {to}%",
  "Call on pot odds alone":
    "Call doar pe pot odds",
  "Call only because of the bounty":
    "Call doar din cauza bounty-ului",
  "Too close to separate at this sample":
    "Prea aproape ca să le separi la acest eșantion",
  "Equity per hand from {n} simulated hands, so the edge of the range is fuzzy: {marginal} combos sit close enough to break-even that this sample cannot call it either way. Assumes the pot is settled all-in on this street.":
    "Equity pe mână din {n} mâini simulate, deci marginea range-ului e neclară: {marginal} combos sunt destul de aproape de break-even cât acest eșantion nu le poate decide în niciun fel. Presupune că potul se rezolvă all-in pe strada asta.",

  // ------------------------------------------- the ranges you can call --
  "Ranges you can call against":
    "Range-urile împotriva cărora poți da call",
  "Your hand needs {pct}% to break even here":
    "Mâna ta are nevoie de {pct}% ca să iasă pe zero aici",
  "Strongest range you beat":
    "Cel mai puternic range pe care îl bați",
  "Or any opener at least":
    "Sau orice deschidere de cel puțin",
  "Every top-X% range this wide or wider is a call":
    "Orice range top-X% atât de larg sau mai larg e call",
  "You hold {equity}% against it, and need {need}%":
    "Ai {equity}% împotriva lui și îți trebuie {need}%",
  "Strongest you do not":
    "Cel mai puternic pe care nu îl bați",
  // The count goes after the preposition, not in front of a noun: Romanian
  // wants "de" from twenty up, and "{short} puncte" would be wrong as often
  // as it was right.
  "{equity}% there, {short} short":
    "{equity}% acolo, sub prag cu {short}",
  "Without the bounty":
    "Fără bounty",
  "No range is enough":
    "Niciun range nu ajunge",
  "The bounty drops what you need from {without}% to {with}%":
    "Bounty-ul scade ce îți trebuie de la {without}% la {with}%",
  "No range here is loose enough.":
    "Niciun range de aici nu e destul de larg.",
  "Even against any two cards you hold {equity}%, and this price wants {need}%. Nothing villain could be shoving makes the call pay.":
    "Chiar și împotriva oricăror două cărți ai {equity}%, iar prețul ăsta cere {need}%. Nimic din ce ar putea da villain shove nu face call-ul profitabil.",
  "Your equity against each of the 169 hands villain could hold, from {n} simulated boards; a range is the combo-weighted average of the hands in it, with your own two cards out of the deck. Assumes the pot is settled all-in on this street.":
    "Equity-ul tău împotriva fiecăreia dintre cele 169 de mâini pe care le-ar putea avea villain, pe boarduri simulate: {n}. Un range e media ponderată pe combos a mâinilor din el, cu propriile tale două cărți scoase din pachet. Presupune că potul se rezolvă all-in pe strada asta.",
  "95% confidence half-width":
    "Semi-lățimea intervalului de încredere de 95%",

  // ------------------------------------------------------------- session --
  "Local only — this page is not on the published site. Build with {variable}=true to ship it.":
    "Doar local — pagina asta nu e pe site-ul publicat. Rulează build cu {variable}=true ca să o publici.",
  'Local only — this panel is not on the published site. Build with {variable}=true to ship it.':
    'Doar local — panelul ăsta nu e pe site-ul publicat. Rulează build cu {variable}=true ca să îl publici.',
  "Local only":
    "Doar local",
  "Room": "Camera",
  "Committed by room": "Angajat pe camere",
  "Show": "Arată",
  "These lines are from": "Liniile astea sunt de la",
  "Imported {n} tournaments.": "Am importat {n} turnee.",
  "That is not valid JSON.": "Ăsta nu e JSON valid.",
  "No tournaments in that file.": "Niciun turneu în fișierul ăla.",
  "Your session":
    "Sesiunea ta",
  "What you are playing tonight, and what it did to the roll.":
    "Ce joci în seara asta, și ce a făcut asta bankroll-ului.",
  "The tournaments you registered for, how long late registration has left on each, and an alarm before it closes.":
    "Turneele la care te-ai înscris, cât mai are late reg la fiecare, și o alarmă înainte să se închidă.",
  "Log every result and watch the roll move: profit, ROI, ITM and the worst downswing you have been through.":
    "Notează fiecare rezultat și vezi cum se mișcă bankroll-ul: profit, ROI, ITM și cel mai rău downswing prin care ai trecut.",
  "Untitled":
    "Fără nume",
  "Name":
    "Nume",
  "Date":
    "Data",
  "Site":
    "Camera",
  "Profit":
    "Profit",
  "ROI":
    "ROI",
  "Schedule":
    "Program",
  "What you are registered for, what is still open, and how long you have left to get in. Alarms fire while this tab is open.":
    "La ce ești înscris, ce mai e deschis, și cât timp mai ai să intri. Alarmele sună cât timp acest tab e deschis.",
  "Late reg closing":
    "Se închide late reg",
  "left":
    "rămase",
  "Dismiss":
    "Închide",
  "Registered and open":
    "Înscris și deschis",
  "Committed":
    "Angajat",
  "Local time":
    "Ora locală",
  "Add tournament":
    "Adaugă turneu",
  "Paste a lobby":
    "Lipește un lobby",
  "Day":
    "Zi",
  "Dates":
    "Date",
  "From":
    "De la",
  "To":
    "Până la",
  "Clear filters":
    "Șterge filtrele",
  "Showing {shown} of {total}.":
    "Se afișează {shown} din {total}.",
  "Nothing matches these filters.":
    "Nimic nu se potrivește cu filtrele astea.",
  "Enable notifications":
    "Activează notificările",
  "This browser has no notifications, so alarms sound twice and the banner stays until you dismiss it.":
    "Browserul ăsta nu are notificări, așa că alarmele sună de două ori, iar bannerul rămâne până îl închizi.",
  "Alarms show a notification and sound twice; the banner stays until you dismiss it. They only fire while this tab is open.":
    "Alarmele afișează o notificare și sună de două ori; bannerul rămâne până îl închizi. Funcționează doar cât timp acest tab e deschis.",
  "Without notification permission, alarms still sound twice and show the banner on this page.":
    "Fără permisiunea de notificări, alarmele tot sună de două ori și afișează bannerul în pagină.",
  "Read the lines":
    "Citește liniile",
  "One tournament per line: a start time, a buy-in with a currency symbol, a name, and the late-reg window.":
    "Un turneu pe linie: ora de start, un buy-in cu simbol de monedă, un nume și fereastra de late reg.",
  "Nothing scheduled yet. Add a tournament or paste a few lines from a lobby.":
    "Nimic programat încă. Adaugă un turneu sau lipește câteva linii dintr-un lobby.",
  "Nothing to read.":
    "Nimic de citit.",
  "Added {n} tournaments{skipped}.":
    "Am adăugat {n} turnee{skipped}.",
  " · skipped {n} lines":
    " · am sărit {n} linii",
  "In":
    "Înscris",
  "Starts":
    "Începe",
  "Late reg":
    "Late reg",
  "Closes in":
    "Se închide în",
  "Alarm":
    "Alarmă",
  "Registered":
    "Înscris",
  "Tournament name":
    "Numele turneului",
  "Upcoming":
    "Urmează",
  "Open":
    "Deschis",
  "Closed":
    "Închis",
  "Start time":
    "Ora de start",
  "Late reg minutes":
    "Minute de late reg",
  "min":
    "min",
  "Alarm minutes before close":
    "Minute de alarmă înainte de închidere",
  "off":
    "oprit",
  "Bankroll Tracker":
    "Bankroll Tracker",
  "Log every tournament and the numbers follow: profit, ROI, ITM and the worst run your roll has been through. This is where the ROI the other tools ask for should come from.":
    "Notează fiecare turneu și cifrele vin de la sine: profit, ROI, ITM și cea mai rea perioadă prin care a trecut bankroll-ul tău. De aici ar trebui să vină ROI-ul pe care ți-l cer celelalte instrumente.",
  "from ${amount}":
    "de la ${amount}",
  "on ${amount} staked":
    "la ${amount} investiți",
  "{n} of {total}":
    "{n} din {total}",
  "peak to trough":
    "de la vârf la fund",
  "Average buy-in":
    "Buy-in mediu",
  "best ${amount}":
    "cel mai bun ${amount}",
  "Starting bankroll":
    "Bankroll de start",
  "Export CSV":
    "Exportă CSV",
  "Log a tournament":
    "Notează un turneu",
  "The ones you play":
    "Cele pe care le joci",
  "{played} logged, last on {date}":
    "Notate: {played}, ultima pe {date}.",
  "Forget {name}":
    "Uită {name}",
  "Nightly":
    "Nightly",
  "Cashed":
    "Încasat",
  "Bounties":
    "Bounty-uri",
  "{n} in front":
    "{n} în față",
  "{n} left in the pot":
    "{n} rămași în pot",
  "No bounties":
    "Fără bounty-uri",
  "Add result":
    "Adaugă rezultatul",
  "Cost":
    "Cost",
  "Back":
    "Înapoi",
  "Under 500 tournaments this ROI is mostly noise. Do not size a bankroll off it.":
    "Sub 500 de turnee, ROI-ul ăsta e mai mult zgomot statistic. Nu îți dimensiona bankroll-ul după el.",
  "A few thousand is still thin for MTTs. Treat this as a direction, not a number.":
    "Câteva mii tot puțin înseamnă pentru MTT-uri. Tratează-l ca pe o direcție, nu ca pe o cifră.",
  "Enough to be worth something, though a good or bad run still moves it.":
    "Suficient cât să însemne ceva, deși o perioadă bună sau proastă tot îl mișcă.",
  "A sample big enough that the number means roughly what it says.":
    "Un eșantion destul de mare cât cifra să însemne aproximativ ce spune.",

  // ------------------------------------------------------- the challenge --
  Monthly: 'Lunar',
  Yearly: 'Anual',
  // Not translated: this is what the contest is called, in English, by
  // everybody who plays it.
  'Last Longer': 'Last Longer',
  Field: 'Field',

  // The front door, and the bar above every page. Two of the four category
  // names stay in English: "Challenge" and "Grind" are what Romanian players
  // call them unchanged.
  Tools: 'Unelte',
  Challenge: 'Challenge',
  Menu: 'Meniu',
  'All tools': 'Toate uneltele',
  Soon: 'În curând',
  'Build a range, drill it, and find what is leaking.':
    'Construiește un range, exersează-l și află ce curge.',
  'A points race for your own group, run from a shared link.':
    'O cursă de puncte pentru grupul tău, pornită de la un link trimis mai departe.',
  'The three tools that keep what you put in them — in your account, on every device.':
    'Cele trei unelte care rețin ce pui în ele — în contul tău, pe orice dispozitiv.',
  'Tools for tournament poker: work out the spot, drill the ranges, and keep track of what the grind is actually doing.':
    'Unelte pentru poker de turnee: calculează situația, exersează range-urile și ține socoteala la ce face de fapt grindul.',
  'No account needed': 'Fără cont',
  'Runs in your browser': 'Rulează în browserul tău',
  'Every calculation happens on your own machine. Nothing you type is uploaded, and the tools that remember anything remember it in this browser.':
    'Fiecare calcul se face pe mașina ta. Nimic din ce scrii nu pleacă nicăieri, iar uneltele care rețin ceva rețin în browserul ăsta.',
  'Everything else': 'Tot restul',
  'The full toolbox: preflop charts, the quiz, mystery bounty, push or fold, the roadmap and the rest.':
    'Cutia completă: preflop charts, quiz, mystery bounty, push or fold, roadmap și restul.',
  // The one line each tool gets in the bar and on the front door.
  'Paint a defending range and watch it against the fold target.':
    'Pictează un range de apărare și urmărește-l față de ținta de fold.',
  'Defend a range against random bets, street by street, for a score.':
    'Apără un range împotriva unor pariuri aleatorii, stradă cu stradă, pe puncte.',
  'A number from 1 to 100, for the mixed branch of a strategy.':
    'Un număr de la 1 la 100, pentru ramura mixată a unei strategii.',
  'Rank the leaks in a tracker export, and watch them close.':
    'Clasifică leak-urile dintr-un export de tracker și urmărește-le cum se închid.',
  'How a hand or a range runs against what is up against it.':
    'Cum stă o mână sau un range față de ce are în față.',
  'What buy-ins your roll supports, at three levels of risk.':
    'Ce buy-in-uri suportă rollul tău, la trei niveluri de risc.',
  'How deep a downswing goes, and how long a sample has to be.':
    'Cât de adânc merge un downswing și cât de mare trebuie să fie eșantionul.',
  'Start a leaderboard or join one. Best ten a month, best fifty a year.':
    'Pornește un leaderboard sau intră în unul. Cele mai bune zece pe lună, cele mai bune cincizeci pe an.',
  'Tonight’s card, with an alarm before late registration shuts.':
    'Cardul de diseară, cu o alarmă înainte să se închidă late reg-ul.',
  'Every result you have logged: profit, ROI, ITM, worst stretch.':
    'Fiecare rezultat trecut în registru: profit, ROI, ITM, cea mai urâtă perioadă.',
  'The same results read sideways, by stake, room and month.':
    'Aceleași rezultate citite pe lat: după stake, cameră și lună.',


  // The controls above the table
  Period: 'Perioadă',
  'Open Calculator': 'Deschide calculatorul',
  '${low}–${high} buy-ins only': 'Doar buy-in-uri de ${low}–${high}',
  '· {n} results outside it are not counted':
    '· {n} rămân în afara lui',

  // The points table
  Player: 'Jucător',
  Points: 'Puncte',
  Counting: 'Numărate',
  Best: 'Cel mai bun',
  Cutoff: 'Prag',
  Prize: 'Premiu',
  // The standings column, which is cashes and bounties together.
  Prizes: 'Premii',
  'Total won': 'Total câștigat',
  Place: 'Loc',
  Played: 'Jucate',
  Event: 'Turneu',
  Entered: 'Introdus',
  'Short of the {n} that count, so every result still adds.':
    'Încă nu sunt cele {n} care contează, așa că fiecare rezultat adaugă.',
  'Nothing played in this period.': 'Nimic jucat în perioada asta.',
  'Figures are coloured against the rest of this table: green is the top third of the column, amber the middle, red the bottom. A column where everybody is level stays amber.':
    'Cifrele sunt colorate față de restul tabelului: verde e treimea de sus a coloanei, galben mijlocul, roșu partea de jos. O coloană în care toți sunt la egalitate rămâne galbenă.',
  'Cutoff is the lowest score still counting: once the quota is full, a new result only moves the total if it beats that. Pick a player to see who they are and what their total is made of.':
    'Pragul e cel mai mic scor care încă se numără: odată ce cota e plină, un rezultat nou mișcă totalul doar dacă îl bate. Alege un jucător ca să vezi cine e și din ce e făcut totalul lui.',

  // What it takes tonight
  'What it takes tonight': 'Ce trebuie în seara asta',
  'The standings are what everybody has. This is what it would take to change them: the score your next result has to beat, and how deep you have to run tonight to beat it. Nobody is playing for points once their quota is full — they are playing to evict their own worst score.':
    'Clasamentul e ce are fiecare. Asta e ce ar fi nevoie ca să se schimbe: scorul pe care trebuie să-l bată următorul tău rezultat, și cât de departe trebuie să ajungi în seara asta ca să-l bați. Odată ce cota e plină nimeni nu mai joacă pentru puncte — joacă să-și scoată afară propriul scor cel mai slab.',
  'To move your total': 'Ca să-ți miști totalul',
  'To catch the leader': 'Ca să prinzi liderul',
  'Must beat': 'Trebuie bătut',
  // The column heads are field sizes, so the label is only the preposition.
  'in {field}': 'în {field}',
  'top {pct}': 'top {pct}',
  'any finish': 'orice loc',
  'Level with the lead': 'La egalitate cu liderul',
  'Room left, so every result adds': 'Mai e loc, deci orice rezultat adaugă',
  'Out of reach in a field that size: winning it outright is worth less than the target.':
    'Imposibil într-un field de mărimea asta: să-l câștigi valorează mai puțin decât ținta.',
  'Depth is the real answer and it does not care how big the field is: beat that share of it and the score follows. The three columns are the same thing as a place you can aim at. A dash is a field that size being unable to get you there — winning it outright is worth less than the target, so it takes a bigger field or a dearer game.':
    'Adâncimea e răspunsul adevărat și nu-i pasă cât de mare e field-ul: bate procentul ăla din el și scorul vine după. Cele trei coloane spun același lucru, ca un loc concret pe care poți ținti. O liniuță înseamnă că un field de mărimea aia nu te poate duce acolo — să-l câștigi valorează mai puțin decât ținta, deci e nevoie de un field mai mare sau de un turneu mai scump.',
  // The numeral sits after the noun on purpose: Romanian wants "de" from
  // twenty up, and the count here is 10 in the monthly race and 50 in the
  // yearly one.
  'No bounties are assumed, so every figure here is the hard way round: collect heads and the bar drops by whatever the table below says they are worth. And once a player is counting their full {n}, a new score has to replace their worst one rather than join it — which is why catching somebody costs more than the gap between you.':
    'Nu se presupune niciun bounty, deci fiecare cifră de aici e varianta grea: strânge capete și pragul scade cu cât spune tabelul de mai jos că valorează. Și odată ce un jucător numără deja maximul de scoruri ({n}), un scor nou trebuie să-l înlocuiască pe cel mai slab, nu să i se adauge — de aceea e mai scump să prinzi pe cineva decât diferența dintre voi.',

  // Who has been ahead
  'Who has been ahead': 'Cine a fost în față',
  'Points down the season, one line each. The table says who leads; this says who has led, when it changed hands, and whether the gap is closing. A line holds flat until the night it moved, because that is when it moved.':
    'Punctele pe parcursul sezonului, câte o linie pentru fiecare. Tabelul spune cine conduce; graficul spune cine a condus, când s-a schimbat și dacă diferența se micșorează. O linie stă dreaptă până în seara în care s-a mișcat, pentru că atunci s-a mișcat.',
  'Points over time, one line per player':
    'Punctele în timp, o linie pentru fiecare jucător',
  'points as the table stood that evening':
    'puncte, cum arăta tabelul în seara aceea',
  '{player} — {n} points at the end of this period.':
    '{player} — puncte la finalul perioadei: {n}.',
  '{n} players have led this period: {names}.':
    '{n} jucători au condus în perioada asta: {names}.',
  ', then ': ', apoi ',
  'Hover a line to pick a player out of it.':
    'Trece cu mouse-ul peste o linie ca să vezi jucătorul.',

  // What has been entered
  'What has been entered': 'Ce a fost introdus',
  'Nothing entered for this period yet.':
    'Nimic introdus pentru perioada asta încă.',
  'Outside the ${low}–${high} band, so it scores nothing.':
    'În afara intervalului ${low}–${high}, deci nu dă niciun punct.',
  'Show all {n} entries': 'Arată toate rezultatele ({n})',
  'Show the last {n}': 'Arată ultimele {n}',
  'A struck-through score is a result outside the buy-in band: it is kept on the record, and it counts for nothing.':
    'Un scor tăiat e un rezultat din afara intervalului de buy-in: rămâne în evidență, și nu contează deloc.',

  // How a score is worked out
  'How a score is worked out': 'Cum se calculează un scor',
  'N is the number of entries, R is where you finished, Bty is the bounty money you collected and Bi is the buy-in. Finishing last in the field is worth 100, because N over R is one; everything above that is how far up you got, and the square root is what stops a win in a huge field being worth a hundred times a win in a small one.':
    'N e numărul de înscrieri, R e locul pe care ai terminat, Bty sunt banii din bounty-uri și Bi e buy-in-ul. Să termini ultimul în field valorează 100, pentru că N supra R e unu; tot ce e peste arată cât de sus ai ajuns, iar radicalul e cel care împiedică un win într-un field uriaș să valoreze de o sută de ori mai mult decât un win într-unul mic.',

  // The lookup tables under it
  'At a buy-in of': 'La un buy-in de',
  'everything below is multiplied by {factor}':
    'tot ce e mai jos se înmulțește cu {factor}',
  'By where you finished': 'După locul pe care ai terminat',
  'Won it': 'Câștigat',
  'Field size across the top. A dash is a place deeper than the field had.':
    'Mărimea field-ului e pe orizontală. O liniuță e un loc mai departe decât a avut field-ul.',
  'By how deep you got': 'După cât de departe ai ajuns',
  Depth: 'Adâncime',
  'which is': 'adică',
  '{place} of {field}': '{place} din {field}',
  'Min-cash — top 15%': 'Min-cash — top 15%',
  'One number each, because a depth pays the same whatever the field: N over R is a ratio, so 150th of 1,000 and 2,250th of 15,000 are the same result. A bigger field is worth more only once you get absolutely deeper than a small one lets you.':
    'Un singur număr pentru fiecare, pentru că o adâncime plătește la fel indiferent de field: N supra R e un raport, deci locul 150 din 1000 și locul 2250 din 15000 sunt același rezultat. Un field mai mare valorează mai mult doar când ajungi absolut mai departe decât te lasă unul mic.',
  'What the bounties add': 'Cât adaugă bounty-urile',
  Collected: 'Strânse',
  'about the same as': 'cam ca',
  'less than turning up': 'mai puțin decât prezența',
  'finishing in the top {pct}': 'să termini în top {pct}',
  'Bounties are a ratio to the buy-in, so a knockout schedule scores the same at ${low} as at ${high} for the same effort. Ordinary bounty play sits in the first two rows; the bottom of this table is a mystery hit, and it is worth knowing how far down it reaches.':
    'Bounty-urile sunt un raport față de buy-in, deci un turneu knockout dă aceleași puncte la ${low} ca la ${high} pentru același efort. Jocul obișnuit de bounty stă în primele două rânduri; partea de jos a tabelului e un mystery, și merită știut cât de departe ajunge.',

  // The player window
  'No description yet — still scores all the same.':
    'Încă fără descriere — scorul se adună oricum.',

  // The titles. Left in English like the competition's own names: they are
  // nicknames people will say out loud, not labels to be read.
  'Giant Killer': 'Giant Killer',
  'Bounty Hunter': 'Bounty Hunter',
  'Mr. Consistent': 'Mr. Consistent',
  'One Hit Wonder': 'One Hit Wonder',
  'The best finish in the biggest field anybody played this period. Largest field first, then the highest place in it: {place} of {entrants}.':
    'Cel mai bun loc în cel mai mare field jucat de cineva în perioada asta. Întâi cel mai mare field, apoi cel mai bun loc din el: {place} din {entrants}.',
  'The largest share of a total that came out of the bounty term. Their bounty points over their points: {pct}.':
    'Cea mai mare parte dintr-un total venită din termenul de bounty. Punctele din bounty raportate la punctele totale: {pct}.',
  'The steadiest full quota of counting scores. The spread of those scores over their own average, so it is unevenness relative to their level rather than in points: {pct}. Needs a full quota, and at least one other player with one.':
    'Cea mai constantă cotă plină de scoruri numărate. Împrăștierea lor raportată la propria medie, deci neuniformitate față de nivelul lui, nu în puncte: {pct}. Cere o cotă plină și cel puțin un alt jucător cu una.',
  'The total leaning hardest on a single night. Their best score over their points: {pct}. Needs a full quota, and at least one other player with one.':
    'Totalul care se sprijină cel mai mult pe o singură seară. Cel mai bun scor raportat la punctele totale: {pct}. Cere o cotă plină și cel puțin un alt jucător cu una.',
  '{label} race': 'Clasamentul {label}',
  'The {n} scores counting': 'Scorurile care se numără ({n})',
  'Best score': 'Cel mai bun scor',
  'From bounties': 'Din bounty-uri',
  Nights: 'Seri',
  'Has not contested the Daily Main in this period.':
    'Nu a avut adversari în Daily Main în perioada asta.',


  // What each figure means and how it was worked out, on hover
  'The sum of their best {n} scores this period. Nothing below those {n} counts towards it, however many they played.':
    'Suma scorurilor care se numără ({n}), cele mai bune din perioadă. Ce e sub ele nu intră, oricâte rezultate ar fi jucat.',
  'How many of the {n} that count are filled. Short of {n} every result adds to the total; once there are {n}, a new one has to beat the cutoff to change anything.':
    'Câte dintre scorurile care se numără ({n}) sunt ocupate. Până se umplu, fiecare rezultat adaugă la total; după aceea, unul nou trebuie să bată pragul ca să schimbe ceva.',
  'Every result they entered this period, the ones too far down to count included.':
    'Toate rezultatele introduse în perioada asta, inclusiv cele prea jos ca să se numere.',
  'Their single highest score of the period, and the one the total leans on most.':
    'Cel mai mare scor al perioadei, cel pe care se sprijină cel mai mult totalul.',
  'The lowest score still counting. Once the quota is full a new result only moves the total if it beats this, which makes it the number to beat tonight.':
    'Cel mai mic scor care încă se numără. Odată ce cota e plină, un rezultat nou mișcă totalul doar dacă îl bate — adică e numărul de bătut în seara asta.',
  'How much of their total came out of the bounty term — 25 × (Bty / Bi), scaled by the stake like the rest of the score — over the total itself.':
    'Cât din total a venit din termenul de bounty — 25 × (Bty / Bi), scalat cu stake-ul ca restul scorului — raportat la totalul însuși.',
  'Prize money over every result this period, scoring or not. Bounties are not in it and the buy-in is not taken off.':
    'Banii din premii pe toate rezultatele perioadei, punctate sau nu. Bounty-urile nu sunt incluse și buy-in-ul nu e scăzut.',
  'Bounty money collected over the same results, counted as money rather than as the points it bought.':
    'Banii din bounty-uri pe aceleași rezultate, numărați ca bani, nu ca punctele pe care i-au adus.',
  'Prize and bounties added together: what the period was worth. Rounded to whole dollars that add up to each other, so the two halves and this always agree.':
    'Premiile și bounty-urile adunate: cât a valorat perioada. Rotunjite la dolari întregi care se potrivesc, așa că cele două jumătăți și suma sunt mereu de acord.',
  'Nights of the Daily Main they outlasted everybody else who was contesting it.':
    'Serile de Daily Main în care a rezistat mai mult decât toți ceilalți înscriși.',
  'Nights of the Main they were in with at least one other player. A night somebody played alone is not a last longer, so it is not counted.':
    'Serile de Main în care a fost cu cel puțin un alt jucător. O seară jucată singur nu e un last longer, deci nu se numără.',
  'Nights won over nights contested.': 'Serile câștigate raportate la serile cu adversari.',
  'The highest they have finished in the Main itself, whether or not they won the night.':
    'Cel mai sus a terminat în Main, indiferent dacă a câștigat seara.',
  'Prize money from the nights they won the last longer, not from every night they played.':
    'Banii din premii din serile în care a câștigat last longer-ul, nu din toate serile jucate.',

  // The last longer
  'A side contest in the $54 Daily Main on GGPoker: everybody in it plays the same tournament, and whoever busts last takes the night. No formula and no argument — you know who won before you go to bed.':
    'O competiție secundară în $54 Daily Main de pe GGPoker: toți cei înscriși joacă același turneu, iar cine iese ultimul ia seara. Fără formulă și fără discuții — știi cine a câștigat înainte să te culci.',
  'Nobody has contested the Main in this period. A night with one entrant is not a last longer, so it is not counted.':
    'Nimeni nu a avut adversari în Main în perioada asta. O seară cu un singur înscris nu e un last longer, deci nu se numără.',
  Won: 'Câștigate',
  'Win rate': 'Rată de câștig',
  Deepest: 'Cel mai departe',
  '{n} nights contested': 'Seri cu adversari ({n})',
  'In it': 'Înscriși',
  'Lasted longest': 'A rezistat cel mai mult',
  'Show all {n} nights': 'Arată toate serile ({n})',
  'Position is where the winner finished in the Main itself, and the money is what the prize pool paid them for it: cashes only, with the buy-in not taken off and the bounties counted separately. The last longer is its own competition, but the night still counts towards the points tables.':
    'Poziția e locul pe care a terminat câștigătorul în Main, iar banii sunt ce i-a plătit prize pool-ul pentru el: doar cash-uri, fără buy-in-ul scăzut și cu bounty-urile numărate separat. Last longer-ul e competiția lui, dar seara contează oricum pentru clasamentele de puncte.',

  // The score calculator, on its own page
  'Score calculator': 'Calculator de scor',
  'What a result is worth, before you play it. Put the tournament in and see the score broken out term by term — whether the dearer game is worth it, and how deep you would have to go in the cheap one to match it.':
    'Cât valorează un rezultat, înainte să-l joci. Pune turneul și vezi scorul desfăcut termen cu termen — dacă merită turneul mai scump, și cât de departe ar trebui să ajungi în cel ieftin ca să-l egalezi.',
  'N — the size of the field': 'N — mărimea field-ului',
  'R — where you finished': 'R — locul pe care ai terminat',
  'Bi — what the seat cost': 'Bi — cât a costat locul',
  'Bty — heads collected, in money': 'Bty — capete strânse, în bani',
  'Money in': 'Banii în',
  Currency: 'Monedă',
  'Counted at $1 = {rate}, taken on {date}. Heads over the buy-in is a ratio, so the currency drops out of that term; the band and the stake multiplier are in dollars, so the buy-in is turned into dollars first — {converted} here.':
    'Socotit la $1 = {rate}, curs luat pe {date}. Capetele raportate la buy-in sunt un raport, deci moneda dispare din termenul ăla; intervalul și multiplicatorul de stake sunt în dolari, așa că buy-in-ul e trecut întâi în dolari — {converted} aici.',
  'A {bi} buy-in is {usd}, outside the ${low}–${high} band, so a result like this would not be in the challenge at all. The score below is what the arithmetic gives, not what you would be credited.':
    'Un buy-in de {bi} înseamnă {usd}, în afara intervalului ${low}–${high}, deci un rezultat ca ăsta nu ar intra deloc în challenge. Scorul de mai jos e ce dă aritmetica, nu ce ți s-ar credita.',
  'Finish — 100 × √(N / R)': 'Clasare — 100 × √(N / R)',
  'Bounty — 25 × (Bty / Bi)': 'Bounty — 25 × (Bty / Bi)',
  'Stake — ⁴√(Bi / 5)': 'Stake — ⁴√(Bi / 5)',
  'A ${bi} buy-in is outside the ${low}–${high} band, so a result like this would not be in the challenge at all. The score below is what the arithmetic gives, not what you would be credited.':
    'Un buy-in de ${bi} e în afara intervalului ${low}–${high}, deci un rezultat ca ăsta nu ar intra deloc în challenge. Scorul de mai jos e ce dă aritmetica, nu ce ți s-ar credita.',
  'Nobody finishes below the size of the field, so this is being scored as last.':
    'Nimeni nu termină mai jos de mărimea field-ului, deci e punctat ca ultimul loc.',
  'That finishing depth alone is worth {low} at the bottom of the band and {high} at the top, before bounties.':
    'Doar adâncimea asta de clasare valorează {low} la capătul de jos al intervalului și {high} la cel de sus, înainte de bounty-uri.',

  // Months, for the period picker
  January: 'Ianuarie',
  February: 'Februarie',
  March: 'Martie',
  April: 'Aprilie',
  May: 'Mai',
  June: 'Iunie',
  July: 'Iulie',
  August: 'August',
  September: 'Septembrie',
  October: 'Octombrie',
  November: 'Noiembrie',
  December: 'Decembrie',

  // What is on the live site and what is not, which only shows locally
  'Viewing as': 'Vezi ca',
  Local: 'Local',
  Deployed: 'Publicat',

  // ----------------------------------------------------------------- misc --
  Save: 'Salvează',
  Reset: 'Resetează',
  Import: 'Importă',
  Export: 'Exportă',
  Close: 'Închide',
  Copy: 'Copiază',
  Download: 'Descarcă',
  'Add a rung': 'Adaugă o treaptă',
  Overall: 'General',
  Preflop: 'Preflop',
  Postflop: 'Postflop',
  Winrate: 'Winrate',

  // Grind: the schedule, the tracker and the stats, and their front door.
  // The name stays in English. It is what Romanian players call it too.
  "Your tournament schedule, your results, and what they add up to — kept in your account, so they are the same on every device you open them on.":
    "Programul tău de turnee, rezultatele tale și cât fac ele la un loc — ținute în contul tău, deci aceleași pe orice dispozitiv de pe care le deschizi.",
  "Your tournament schedule, your results, and what they add up to — kept in your account.":
    "Programul tău de turnee, rezultatele tale și cât fac ele la un loc — ținute în contul tău.",
  "Tonight\u2019s card: what you are playing, what you have passed on, and an alarm before late registration shuts.":
    "Cardul de diseară: ce joci, ce ai lăsat să treacă și o alarmă înainte să se închidă late reg-ul.",
  "Every result you have logged, and what it adds up to \u2014 profit, ROI, ITM, and the worst stretch you have sat through.":
    "Fiecare rezultat notat și cât fac toate la un loc \u2014 profit, ROI, ITM și cea mai rea perioadă prin care ai trecut.",
  "Stats":
    "Statistici",
  "The same results read sideways: which stakes you are beating, which rooms earn their hours, and how this month compares.":
    "Aceleași rezultate citite din lateral: ce stake-uri bați, ce camere își merită orele și cum arată luna asta față de restul.",
  "Nothing logged yet?":
    "Încă nimic notat?",
  "Fill it with demo data":
    "Umple-o cu date demo",
  "to see what the pages look like with six months behind them.":
    "ca să vezi cum arată paginile cu șase luni în spate.",
  "Where this is kept":
    "Unde se păstrează",
  "Everything you put in here is stored against your account, {email}, and is readable by nobody else. Clearing your browser’s data no longer takes it with it, and it is the same list on your phone as on this screen.":
    "Tot ce pui aici se păstrează pe contul tău, {email}, și nu poate fi citit de nimeni altcineva. Ștergerea datelor din browser nu le mai ia cu ea, iar pe telefon e aceeași listă ca pe ecranul ăsta.",
  "Grind is the only part of this site that stores anything away from your own machine. Every other tool still works out its answer in the browser and forgets it, signed in or not.":
    "Grind e singura parte a site-ului care păstrează ceva în afara mașinii tale. Toate celelalte unelte își calculează răspunsul în browser și îl uită, conectat sau nu.",
  "A backup is still worth taking. It is the one copy that is neither in this browser nor on somebody else’s computer, and it is also how you would move a results log somewhere this site is not.":
    "Un backup merită în continuare făcut. E singura copie care nu stă nici în browserul ăsta, nici pe calculatorul altcuiva, și e și modul în care ai muta un jurnal de rezultate acolo unde site-ul ăsta nu există.",
  "Sign in to use these":
    "Conectează-te ca să le folosești",
  "These are the only tools on the site that keep anything, and what they keep — a schedule you mark up, a results log built over a year — is worth more than the browser it was typed into. So it goes in your account instead: the same list on your phone as on this screen, and still there after you clear your cache.":
    "Sunt singurele unelte de pe site care rețin ceva, iar ce rețin — un program pe care îl bifezi, un jurnal de rezultate construit într-un an — valorează mai mult decât browserul în care a fost scris. Așa că stă în contul tău: aceeași listă pe telefon ca pe ecranul ăsta, și tot acolo după ce golești cache-ul.",
  "If you have been keeping results in this browser already, they are moved up the first time you sign in. Nothing else on the site asks for an account.":
    "Dacă ții deja rezultate în browserul ăsta, sunt urcate la prima conectare. Nimic altceva pe site nu cere un cont.",
  "These three keep what you put into them in your account, and this build of the site has no accounts set up — so there is nowhere to keep it.":
    "Cele trei rețin ce pui în ele în contul tău, iar versiunea asta a site-ului nu are conturi configurate — deci nu există unde să se păstreze.",

  // Backup and restore
  "Backup":
    "Backup",
  "Everything here is kept against your account. This writes the lot \u2014 results, schedule, saved tournaments and bankrolls \u2014 to a single file you can keep somewhere of your own, and reads one back.":
    "Tot ce e aici se păstrează pe contul tău. Asta scrie tot \u2014 rezultate, program, turnee salvate și bankroll-uri \u2014 într-un singur fișier pe care îl poți ține la tine, și citește unul înapoi.",
  "In here now":
    "Acum înăuntru",
  "Results":
    "Rezultate",
  "Saved tournaments":
    "Turnee salvate",
  "Bankrolls":
    "Bankroll-uri",
  "Download backup":
    "Descarcă backup",
  "Restore from a file":
    "Restaurează dintr-un fișier",
  "Nothing to back up yet \u2014 there is nothing in your account.":
    "Încă nu e nimic de salvat \u2014 nu e nimic în contul tău.",
  "{n} rows written to {name}.":
    "Rânduri scrise în {name}: {n}.",
  "{name}, taken {date}":
    "{name}, luat pe {date}",
  "Restoring replaces all four stores in your account with these. What is in there now is gone, so download a backup of it first if you have not.":
    "Restaurarea înlocuiește toate cele patru depozite din contul tău cu astea. Ce e acum acolo dispare, așa că descarcă întâi un backup dacă nu ai unul.",
  "Close any Schedule or Tracker tab you have open before you do: one still holding the old data writes it back the next time you change anything there.":
    "Închide orice tab de Program sau de Tracker ai deschis înainte s-o faci: unul care încă ține datele vechi le scrie înapoi la prima modificare făcută acolo.",
  "Replace everything":
    "Înlocuiește tot",
  "Restoring\u2026":
    "Se restaurează\u2026",
  "Restored {n} rows from {name}.":
    "Restaurat din {name}. Rânduri: {n}.",
  "Restored {n} of {wanted} rows \u2014 your account refused the rest rather than storing them. Reload to see what is actually there.":
    "Rânduri restaurate: {n} din {wanted} \u2014 contul tău le-a refuzat pe restul în loc să le stocheze. Reîncarcă pagina ca să vezi ce e de fapt acolo.",
  "That file could not be read.":
    "Fișierul nu a putut fi citit.",
  "That file is not readable as JSON.":
    "Fișierul nu se poate citi ca JSON.",
  "That file is not a Grind backup.":
    "Fișierul nu e un backup Grind.",
  "That file is not a Grind backup — it has no Grind marker in it.":
    "Fișierul nu e un backup Grind — nu are marcajul Grind în el.",
  "That backup does not say which version it is.":
    "Backup-ul nu spune ce versiune e.",
  "That backup was written by a newer version of Grind, so this one would drop part of it. Update first.":
    "Backup-ul a fost scris de o versiune mai nouă de Grind, deci asta ar pierde o parte din el. Actualizează întâi.",
  // ----------------------------------------------------------- push or fold --
  // "Shove", "fold", "call", "range", "stack", "blockers", "equity" and "EV"
  // stay as they are: a Romanian player who says "arunc" at the table is
  // talking about something else. "Spot" stays too — it is what the group
  // chat calls it, and "situație" would be a second name for the same thing.
  'Short-stacked, the hand is one decision. This puts a number on it: every starting hand, against the ranges you think are behind you, in chips or in prize money.':
    'Cu stack scurt, mâna e o singură decizie. Aici îi pui un număr: fiecare mână de start, împotriva range-urilor pe care crezi că le au cei din spatele tău, în chips sau în bani din premiu.',
  'I am shoving': 'Dau shove',
  'I am facing a shove': 'Primesc un shove',
  'Chip EV': 'Chip EV',
  'Prize money': 'Bani din premiu',

  Players: 'Jucători',
  'Stack (bb)': 'Stack (bb)',
  'Ante (bb)': 'Ante (bb)',
  'Ante posted by': 'Ante pus de',
  'No ante': 'Fără ante',
  'Big blind': 'Big blind',
  'Every seat': 'Fiecare loc',
  'Every seat has your stack unless you give it one of its own.':
    'Fiecare loc are stack-ul tău, dacă nu îi dai unul al lui.',

  Hero: 'Hero',
  'Shoving from': 'Shove de pe',
  'Who is behind, and what they call with': 'Cine e în spate și cu ce dă call',
  'calls {pct}%': 'dă call cu {pct}%',
  'Edit range': 'Editează range-ul',
  'Load a preset…': 'Încarcă un preset…',
  'Load a preset range': 'Încarcă un range presetat',
  'Solve this spot': 'Rezolvă spot-ul',
  'Finds the pair of ranges neither player can improve on, and loads the solved calling range above.':
    'Găsește perechea de range-uri pe care niciunul dintre jucători nu o poate îmbunătăți și încarcă mai sus range-ul de call rezolvat.',
  'One player behind only. With more than one there is no single solved answer without saying how the seats behind coordinate, and prize money does not settle that either.':
    'Doar un jucător în spate. Cu mai mulți nu există un singur răspuns rezolvat fără să spui cum se coordonează locurile din spate, iar banii nu rezolvă nici ei asta.',

  'The shove': 'Shove-ul',
  'You are in': 'Tu ești pe',
  'Shove from': 'Shove de pe',
  'Your stack (bb)': 'Stack-ul tău (bb)',
  'Their stack (bb)': 'Stack-ul lui (bb)',
  'What {seat} is shoving': 'Cu ce dă shove {seat}',
  '{pct}% of hands': '{pct}% din mâini',

  'Solved: {seat} shoves {shove}% and {caller} calls {call}%. The calling range on the left is now the solved one. The chart below is the best answer to that range, so it reads a shade wider than {shove}% — the hands a solve plays only part of the time are exactly the ones sitting on break-even.':
    'Rezolvat: {seat} dă shove cu {shove}% și {caller} dă call cu {call}%. Range-ul de call din stânga e acum cel rezolvat. Graficul de mai jos e cel mai bun răspuns la range-ul ăla, deci arată un pic mai larg decât {shove}% — mâinile pe care o soluție le joacă doar o parte din timp sunt exact cele aflate la break-even.',

  Shove: 'Shove',
  '{combos} combos': '{combos} combo-uri',
  'In the middle': 'În pot',
  'what getting through wins': 'cât câștigi dacă trece',
  'shortest stack in the hand': 'cel mai scurt stack din mână',
  'Thinnest shove': 'Cel mai subțire shove',
  'best fold {hand}': 'cel mai bun fold {hand}',
  'every hand shoves': 'orice mână dă shove',
  '{seat} shoving {stack}bb': '{seat} dă shove cu {stack}bb',
  'Each cell shows the EV of shoving, in big blinds, against folding.':
    'Fiecare celulă arată EV-ul unui shove, în big blinds, față de fold.',

  '{hand} in detail': '{hand} în detaliu',
  'Shove EV': 'EV shove',
  'Everybody folds': 'Toți dau fold',
  Called: 'Primești call',
  'Equity when called': 'Equity când primești call',
  'Too close to call: {ev}bb is inside what the equity table itself can resolve, so as far as these numbers can tell this hand is break-even.':
    'Prea la limită: {ev}bb intră în marja tabelului de equity, așa că din câte spun cifrele astea mâna e la break-even.',
  'Shove. It beats folding by {ev}bb, and it gets through uncalled {fold}% of the time.':
    'Shove. Bate fold-ul cu {ev}bb și trece fără call în {fold}% din cazuri.',
  'Fold. Shoving costs {ev}bb against passing.':
    'Fold. Shove-ul costă {ev}bb față de pas.',

  'Equity needed': 'Equity necesar',
  'into {pot}bb': 'într-un pot de {pot}bb',
  'Already in': 'Deja în pot',
  'blind and ante': 'blind și ante',
  '{caller} against {shover} shoving {shove}bb':
    '{caller} împotriva unui shove de {shove}bb de la {shover}',
  'Each cell shows equity against the shoving range.':
    'Fiecare celulă arată equity împotriva range-ului de shove.',
  Equity: 'Equity',
  Needed: 'Necesar',
  'Call EV': 'EV call',

  // The grid legend. The action names are already in the dictionary from the
  // other pages and stay in English anyway; only this one is prose.
  shove: 'shove',
  'too close to call': 'prea la limită',

  'What this assumes': 'Ce presupune',
  'Chips, not prize money. Near a bubble or a pay jump this shoves wider than you should — switch to prize money to see by how much.':
    'Chips, nu bani din premiu. Lângă un bubble sau un salt de premiu asta dă shove mai larg decât ar trebui — comută pe bani ca să vezi cu cât.',
  'The hand ends heads-up. With more than one player behind, whoever calls first gets the pot to themselves — overcalls are not costed, so a loose table reads a little better here than it plays.':
    'Mâna se termină heads-up. Cu mai mulți jucători în spate, cine dă call primul ia potul doar pentru el — overcall-urile nu sunt socotite, deci o masă loose arată aici un pic mai bine decât se joacă.',
  'Blockers count. Every frequency on this page is worked out with your own two cards already out of the deck.':
    'Blockerii contează. Fiecare frecvență din pagina asta e calculată cu propriile tale două cărți deja scoase din pachet.',
  'Equities come from a table of all 169 hands against each other, built from {boards} boards and accurate to ±{margin}%. Hands inside that margin are ringed rather than decided.':
    'Equity-urile vin dintr-un tabel cu toate cele 169 de mâini una împotriva alteia, construit din {boards} board-uri și precis până la ±{margin}%. Mâinile care intră în marja asta sunt încercuite, nu decise.',

  // What the seat is doing, for the range dialog's heading.
  'calls a shove with': 'dă call la un shove cu',
  shoves: 'dă shove cu',

  '{hand}: shoving beats folding by {ev}bb. Everybody folds {fold}% of the time; when called, {equity}% equity.':
    '{hand}: shove-ul bate fold-ul cu {ev}bb. Toți dau fold în {fold}% din cazuri; când primești call, {equity}% equity.',
  '{hand}: {equity}% against the shove, needing {needed}%. Calling beats folding by {ev}bb.':
    '{hand}: {equity}% împotriva shove-ului, cu {needed}% necesar. Call-ul bate fold-ul cu {ev}bb.',

  // ------------------------------------------- push or fold, in prize money --
  // "ICM", "bubble", "payout", "pool", "premium", "equity" and "pot odds"
  // stay English: they are the words Romanian players use for them, and a
  // translation would be a second name for the same idea.
  'The money': 'Banii',
  'Payout structure': 'Structura de payout',
  'Winner takes all': 'Câștigătorul ia tot',
  'Heads-up, 65/35': 'Heads-up, 65/35',
  'Three-handed, 50/30/20': 'În trei, 50/30/20',
  'Six-handed final table': 'Masă finală de șase',
  'Nine-handed final table': 'Masă finală de nouă',
  'On the bubble': 'Pe bulă',
  'Satellite, seats only': 'Satelit, doar locuri',

  'Load a structure…': 'Încarcă o structură…',
  'What each place pays': 'Cât plătește fiecare loc',
  'Best place first, separated by slashes, spaces or commas.':
    'Primul loc întâi, separate prin slash, spații sau virgule.',
  '{typed} places typed but only {players} seats dealt in, so the first {places} of them are in play: a pool of {pool}.':
    'Ai scris {typed} locuri, dar sunt doar {players} jucători la masă, deci primele {places} contează: un pool de {pool}.',
  '{places} of {players} paid, a pool of {pool}. Any units will do — percentages, buy-ins or cash — so long as they are all the same.':
    '{places} din {players} plătiți, un pool de {pool}. Orice unitate merge — procente, buy-in-uri sau bani — atât timp cât sunt toate la fel.',
  'Two players and two prizes make prize money a straight line in chips, so there is nothing here for ICM to bend and every premium below is zero. That is the right answer, not a broken one: heads-up for the title, chips are the money. Deal a third stack in to see a premium appear.':
    'Doi jucători și două premii fac din bani o linie dreaptă în chips, deci ICM nu are ce să îndoaie aici și orice premium de mai jos e zero. Ăsta e răspunsul corect, nu unul stricat: heads-up pentru titlu, chips-urile sunt banii. Mai bagă un stack în joc ca să apară un premium.',
  'The stacks not in the hand': 'Stack-urile care nu sunt în mână',
  'They have folded, but what they hold still decides what every finish is worth, so the money changes with them.':
    'Au dat fold, dar cât au în față decide în continuare cât valorează fiecare loc, deci banii se schimbă odată cu ele.',
  'Finds the pair of ranges neither player can improve on in prize money, with both sides paying their own risk premium.':
    'Găsește perechea de range-uri pe care niciun jucător nu o poate îmbunătăți în bani, cu risk premium de ambele părți.',
  'Solved in money: {seat} shoves {shove}% and {caller} calls {call}%. Both sides have their own risk premium, which is why the shove can be wider than the chip answer while the call is much tighter — a caller who has more to lose is what pays for the extra shoves.':
    'Rezolvat în bani: {seat} dă shove cu {shove}% și {caller} dă call cu {call}%. Fiecare parte are propriul risk premium, de aceea shove-ul poate fi mai larg decât răspunsul în chips în timp ce call-ul e mult mai strâns — un jucător care are mai multe de pierdut e exact ce plătește shove-urile în plus.',
  'chips would shove {pct}%': 'în chips ai da shove cu {pct}%',
  'chips would call {pct}%': 'în chips ai da call cu {pct}%',
  'Folding is worth': 'Fold-ul valorează',
  'of the prize pool, as it stands': 'din pool, așa cum stau lucrurile',
  'points of the pool': 'puncte din pool',
  'chips: {pct}%': 'chips: {pct}%',
  'equity risked per equity won': 'equity riscat pentru fiecare equity câștigat',
  '{premium} points more than the chips ask': 'cu {premium} puncte mai mult decât cer chips-urile',
  '{premium} points less than the chips ask': 'cu {premium} puncte mai puțin decât cer chips-urile',
  'Each cell shows what shoving gains over folding, in points of the prize pool.':
    'Fiecare celulă arată cât câștigă shove-ul față de fold, în puncte din pool.',
  'Each cell shows equity against the shoving range. The money asks for {needed}% where the chips ask for {chips}%.':
    'Fiecare celulă arată equity-ul împotriva range-ului de shove. Banii cer {needed}%, chips-urile cer {chips}%.',
  '{hand}: shoving is worth {ev} points of the prize pool more than folding. Everybody folds {fold}% of the time; when called, {equity}% equity.':
    '{hand}: shove-ul valorează cu {ev} puncte din pool mai mult decât fold-ul. Toți dau fold în {fold}% din cazuri; când primești call, {equity}% equity.',
  '{hand}: {equity}% against the shove. The money asks for {needed}%, the chips for {chips}%.':
    '{hand}: {equity}% împotriva shove-ului. Banii cer {needed}%, chips-urile {chips}%.',
  'Too close to call: {ev} points is inside what the equity table itself can resolve, so as far as these numbers can tell this hand is break-even.':
    'Prea aproape ca să decizi: {ev} puncte intră în marja tabelului de equity, deci din câte spun cifrele astea mâna e la break-even.',
  'Shove. Folding is worth {fold} of the pool and shoving is worth {total}, so it gains {ev}.':
    'Shove. Fold-ul valorează {fold} din pool, shove-ul valorează {total}, deci câștigi {ev}.',
  'Fold. Shoving gives up {ev} points of the pool, whatever it does to your stack.':
    'Fold. Shove-ul pierde {ev} puncte din pool, indiferent ce face cu stack-ul tău.',
  'Chips agree: {ev}bb.': 'Chips-urile sunt de acord: {ev}bb.',
  'Chips disagree — they shove it, for {ev}bb. This is a hand the prize ladder takes away from you.':
    'Chips-urile nu sunt de acord — ele dau shove, pentru {ev}bb. E o mână pe care scara premiilor ți-o ia.',
  'Chips disagree — they fold it, at {ev}bb. The pay jumps make it a shove anyway.':
    'Chips-urile nu sunt de acord — ele dau fold, la {ev}bb. Salturile de premiu o fac shove oricum.',
  'Too close to call: {equity}% against a price of {needed}% is inside what the equity table itself can resolve, so this hand is break-even as far as these numbers can tell.':
    'Prea aproape ca să decizi: {equity}% față de un preț de {needed}% intră în marja tabelului de equity, deci mâna e la break-even din câte spun cifrele astea.',
  'Call. It clears the price the ladder sets, not just the pot odds.':
    'Call. Trece de prețul pus de scara premiilor, nu doar de pot odds.',
  'Fold. The pot odds are there — {equity}% against {chips}% — but the money wants {needed}%, and busting costs more than the pot pays.':
    'Fold. Pot odds-urile sunt acolo — {equity}% față de {chips}% — dar banii cer {needed}%, iar ieșirea din turneu costă mai mult decât plătește potul.',
  'Fold. It is short of the price in chips, let alone in money.':
    'Fold. Nu ajunge la preț nici în chips, darămite în bani.',
  'The table is the tournament. ICM values every stack still in play, so the seats dealt in are treated as the whole field left. At a final table that is exactly true; three tables out it is not, and the premium will read high.':
    'Masa e turneul. ICM evaluează fiecare stack rămas în joc, deci locurile împărțite sunt tratate ca tot ce a mai rămas din field. La o masă finală asta e exact adevărat; cu trei mese rămase nu e, iar premium-ul va părea mai mare decât e.',
  'Folding gives the blinds to the big blind. The hand carries on without you and anybody left might win it, so this is the one honest shortcut in here. Heads-up it is exact; multiway it is the baseline everything else is measured against.':
    'Fold-ul dă blindurile la big blind. Mâna continuă fără tine și o poate câștiga oricine a rămas, deci ăsta e singurul compromis asumat de aici. Heads-up e exact; multiway e reperul față de care se măsoară tot restul.',
  'Malmuth–Harville, the model every tournament tool uses: your chance of winning is your share of the chips, and each place after that is the same question asked again. It knows nothing about position, skill or the blinds going up.':
    'Malmuth–Harville, modelul folosit de orice tool de turnee: șansa ta de a câștiga e cota ta din chips, iar fiecare loc de după e aceeași întrebare pusă din nou. Nu știe nimic despre poziție, skill sau blindurile care cresc.',
  'The ranges behind you are whatever you say they are, and a range worked out from chips is too wide for a bubble — the seat behind has a premium too. Solve the spot instead of charting it and both sides get one.':
    'Range-urile din spatele tău sunt cele pe care le spui tu, iar un range calculat în chips e prea larg pentru un bubble — și locul din spate are un premium. Rezolvă spot-ul în loc să îl desenezi și îl primesc amândoi.',

  // ------------------------------------------- push or fold, the drill --
  // "Push", "fold", "shove", "stack", "chart" and "spot" stay English here
  // too: the drill asks the same question the chart answers, in the same
  // words the table uses.
  'The chart': 'Chart-ul',
  'Drill me': 'Antrenează-mă',
  'Every hand, worked out, with the answer on screen.':
    'Fiecare mână, calculată, cu răspunsul pe ecran.',
  '{total} spots, one at a time, with the answer withheld until you have given yours.':
    '{total} de spot-uri, unul câte unul, cu răspunsul ascuns până îl dai pe al tău.',
  'Hand {n} of {total}': 'Mâna {n} din {total}',
  'Everyone before you has folded. It is on you.':
    'Toți de dinaintea ta au dat fold. E pe tine.',
  Pot: 'Pot',
  'to act': 'urmează',
  None: 'Fără',
  '{ante}bb, big blind': '{ante}bb, big blind',
  '{ante}bb, all seats': '{ante}bb, toate locurile',
  'Everybody has your stack. Behind you:': 'Toți au stack-ul tău. În spatele tău:',
  Push: 'Push',
  'The chart shoves {hand} here, for {ev}bb.':
    'Chart-ul dă shove cu {hand} aici, pentru {ev}bb.',
  'The chart folds {hand} here: shoving it is worth {ev}bb.':
    'Chart-ul dă fold cu {hand} aici: shove-ul valorează {ev}bb.',
  'Everybody folds {foldOut}% of the time. When you are called you have {equity}% against the caller.':
    'Toți dau fold în {foldOut}% din cazuri. Când primești call ai {equity}% împotriva celui care dă call.',
  'See how it went': 'Vezi cum a fost',
  'How it went': 'Cum a fost',
  Answered: 'Răspunse',
  '{edge} of the {answered} spots came from the handful of hands nearest the line in their own spot, which is where the money is and where the mistakes are.':
    '{edge} din cele {answered} de spot-uri au venit din mâinile cele mai aproape de limită în spot-ul lor, adică de unde vin și banii și greșelile.',
  'By stack depth': 'După adâncimea stack-ului',
  'By seat': 'După loc',
  '{correct} of {asked}': '{correct} din {asked}',
  'Up to 6bb': 'Până la 6bb',
  '7 to 10bb': '7–10bb',
  '11 to 15bb': '11–15bb',
  'Over 15bb': 'Peste 15bb',
  'What you got wrong': 'Ce ai greșit',
  'Nothing. Every one of them was right.': 'Nimic. Toate au fost corecte.',
  'In the order you were asked, with what shoving was worth in each one.':
    'În ordinea în care ți-au fost puse, cu cât valora shove-ul în fiecare.',
  'push, {ev}bb': 'push, {ev}bb',
  'fold, {ev}bb': 'fold, {ev}bb',
  '{seat}, {stack}bb, {players}-handed{ante}': '{seat}, {stack}bb, {players} jucători{ante}',
  ', ante': ', ante',
  'Every answer comes from the same engine the chart runs, against the same ranges, so a hand marked wrong here is a hand the chart folds. A run of {total} is drawn across the stack depths and table sizes the tool covers, leaning on the hands nearest the line — and it is kept as you go, so you can come back to it.':
    'Fiecare răspuns vine din același motor pe care îl rulează chart-ul, împotriva acelorași range-uri, așa că o mână marcată greșit aici e o mână pe care chart-ul o dă fold. O serie de {total} e trasă prin adâncimile de stack și mărimile de masă pe care le acoperă unealta, înclinând spre mâinile cele mai aproape de limită — și se păstrează pe măsură ce mergi, ca să te poți întoarce la ea.',


  // -------------------------------------------------------- leaderboards --
  // The feature keeps its English name, like the tools around it. In prose a
  // leaderboard is a "clasament", which is the word a Romanian player would
  // use for the thing; "screenshot" stays, because that is what it is called.
  'MTT Leaderboard': 'MTT Leaderboard',
  'A points race for your own group.': 'O cursă de puncte pentru grupul tău.',
  'Start a leaderboard or join one. Everybody enters their own results with a screenshot as proof: best ten scores in a month, best fifty in a year.':
    'Pornește un clasament sau intră într-unul. Fiecare își introduce propriile rezultate, cu un screenshot ca dovadă: cele mai bune zece scoruri într-o lună, cele mai bune cincizeci într-un an.',
  'Start a points race for your own group, or join one. Everybody enters their own tournament results with a screenshot as proof, and the table scores them — on how deep you ran in how big a field, with a bit on top for bounties.':
    'Pornește o cursă de puncte pentru grupul tău sau intră într-una. Fiecare își introduce propriile rezultate de turneu, cu un screenshot ca dovadă, iar clasamentul le punctează — după cât de departe ai ajuns într-un field cât de mare, plus un pic pentru bounty-uri.',
  'Leaderboards are not available here': 'Clasamentele nu sunt disponibile aici',
  'A leaderboard needs accounts, so that a result belongs to the player who entered it, and this build has no account service set up.':
    'Un clasament are nevoie de conturi, ca un rezultat să aparțină jucătorului care l-a introdus, iar versiunea asta nu are configurat un serviciu de conturi.',
  'Sign in to start or join one': 'Conectează-te ca să pornești unul sau să intri într-unul',
  'Reading a public leaderboard needs nothing. Starting one, joining one and entering results need an account, so that your results are yours.':
    'Ca să citești un clasament public nu ai nevoie de nimic. Ca să pornești unul, să intri într-unul și să introduci rezultate ai nevoie de cont, ca rezultatele tale să fie ale tale.',
  'Your leaderboards': 'Clasamentele tale',
  'You are not in one yet. Start one below, or open an invite link somebody sent you.':
    'Nu ești încă în niciunul. Pornește unul mai jos sau deschide un link de invitație primit de la cineva.',
  'Start a leaderboard': 'Pornește un clasament',
  'You are its organiser and its first player. A result counts as soon as its player enters it; as organiser you can take a result out, or a player.':
    'Ești organizatorul și primul lui jucător. Un rezultat contează din clipa în care jucătorul îl introduce; ca organizator poți scoate un rezultat sau un jucător.',
  'Public leaderboards': 'Clasamente publice',
  'There are no public leaderboards yet.': 'Nu există încă niciun clasament public.',
  'How it is scored': 'Cum se punctează',
  'Every leaderboard is scored the same way. N is the number of entries, R is where you finished, Bty is the bounty money you collected and Bi is the buy-in. Only ${low} to ${high} buy-ins score. The monthly table counts your best {monthly} scores of the month; the yearly one counts your best {yearly} of those.':
    'Toate clasamentele se punctează la fel. N e numărul de înscrieri, R e locul pe care ai terminat, Bty sunt banii strânși din bounty-uri și Bi e buy-in-ul. Punctează doar buy-in-urile de la ${low} la ${high}. Clasamentul lunar numără cele mai bune {monthly} scoruri ale lunii; cel anual numără cele mai bune {yearly} dintre acestea.',
  'Loading…': 'Se încarcă…',
  '1 player': '1 jucător',
  '{n} players': '{n} jucători',
  'Public': 'Public',
  'Private': 'Privat',
  'Friday night crew': 'Gașca de vineri seara',
  'What it is': 'Despre ce e',
  'Who it is for, what is at stake, anything the players should know.':
    'Pentru cine e, ce e în joc, orice ar trebui să știe jucătorii.',
  'Who can join': 'Cine poate intra',
  'Only people you send the invite link to can see it or join.':
    'Doar cei cărora le trimiți linkul de invitație îl pot vedea sau pot intra.',
  'Listed on this page. Anybody can read the table, and anybody signed in can join.':
    'Apare pe pagina asta. Oricine poate citi clasamentul, și oricine e conectat poate intra.',
  'Your player name': 'Numele tău de jucător',
  'What everybody in the leaderboard sees you as. It does not have to be your real name.':
    'Cum te vede toată lumea din clasament. Nu trebuie să fie numele tău real.',
  'Starting…': 'Se pornește…',
  'Start the leaderboard': 'Pornește clasamentul',
  'Give it a name of at least 3 characters.': 'Dă-i un nume de cel puțin 3 caractere.',
  'A name can be 60 characters at most.': 'Numele poate avea cel mult 60 de caractere.',
  'A description can be 500 characters at most.':
    'Descrierea poate avea cel mult 500 de caractere.',
  'A player name needs at least 2 characters.':
    'Numele de jucător are nevoie de cel puțin 2 caractere.',
  'A player name can be 24 characters at most.':
    'Numele de jucător poate avea cel mult 24 de caractere.',
  'Join this leaderboard': 'Intră în clasamentul ăsta',
  'Pick the name you will play under. Once you are in, you enter your own results, each with a screenshot as proof.':
    'Alege numele sub care joci. Odată intrat, îți introduci singur rezultatele, fiecare cu un screenshot ca dovadă.',
  'Joining needs an account, so that the results you enter are yours. Sign in and you will be brought straight back here.':
    'Ca să intri ai nevoie de cont, ca rezultatele pe care le introduci să fie ale tale. Conectează-te și ești adus direct înapoi aici.',
  'Join': 'Intră',
  'Joining…': 'Intri…',
  'You have been invited to a private leaderboard. The table and its players are shown once you are in.':
    'Ai fost invitat într-un clasament privat. Clasamentul și jucătorii lui se văd după ce intri.',
  'Enter a result': 'Introdu un rezultat',
  'You are playing as {name}.': 'Joci ca {name}.',
  'A result counts as soon as you add it, and needs a screenshot.':
    'Un rezultat contează din clipa în care îl adaugi și are nevoie de un screenshot.',
  'Add a result': 'Adaugă un rezultat',
  'Played on': 'Jucat pe',
  'Bounty Hunters $11': 'Bounty Hunters $11',
  'You finished': 'Ai terminat pe locul',
  'Buy-in ($)': 'Buy-in ($)',
  'Bounties won ($)': 'Bounty-uri câștigate ($)',
  'Prize ($)': 'Premiu ($)',
  'Screenshot': 'Screenshot',
  'The lobby or results screen showing the tournament, the field and where you finished. Only the players in this leaderboard can open it. It is scaled down before it is stored.':
    'Lobby-ul sau ecranul cu rezultate, în care se văd turneul, field-ul și locul pe care ai terminat. Îl pot deschide doar jucătorii din clasamentul ăsta. E micșorat înainte să fie stocat.',
  'Fill in the entries, your place and the buy-in to see what it scores.':
    'Completează înscrierile, locul tău și buy-in-ul ca să vezi cât punctează.',
  'This result scores': 'Rezultatul ăsta face',
  'points.': 'puncte.',
  'That buy-in is outside the ${low}–${high} band, so the result is kept on the record and scores nothing.':
    'Buy-in-ul ăsta e în afara intervalului ${low}–${high}, așa că rezultatul rămâne în evidență și nu punctează nimic.',
  'Adding…': 'Se adaugă…',
  'Add the result': 'Adaugă rezultatul',
  'Added. It is on the table now.': 'Adăugat. E deja în clasament.',
  'Pick the day it was played.': 'Alege ziua în care s-a jucat.',
  'That day has not happened yet.': 'Ziua aia nu a venit încă.',
  'Say which tournament it was.': 'Spune ce turneu a fost.',
  'A tournament name can be 80 characters at most.':
    'Numele turneului poate avea cel mult 80 de caractere.',
  'A site name can be 40 characters at most.':
    'Numele site-ului poate avea cel mult 40 de caractere.',
  'Enter how many played: at least 2.': 'Introdu câți au jucat: cel puțin 2.',
  'That field is too large to be a real one.': 'Field-ul ăsta e prea mare ca să fie real.',
  'Enter where you finished: 1 is a win.':
    'Introdu locul pe care ai terminat: 1 înseamnă că ai câștigat.',
  'You cannot finish below the size of the field.':
    'Nu poți termina mai jos decât mărimea field-ului.',
  'Enter the buy-in.': 'Introdu buy-in-ul.',
  'That buy-in is too large.': 'Buy-in-ul ăsta e prea mare.',
  'Enter the bounties as a number, or leave it empty.':
    'Introdu bounty-urile ca număr sau lasă câmpul gol.',
  'That is too much in bounties.': 'E prea mult din bounty-uri.',
  'Enter the prize as a number, or leave it empty.':
    'Introdu premiul ca număr sau lasă câmpul gol.',
  'That prize is too large.': 'Premiul ăsta e prea mare.',
  'Add a screenshot of the result as proof.': 'Adaugă un screenshot al rezultatului, ca dovadă.',
  'The proof has to be a picture: a screenshot or a photo.':
    'Dovada trebuie să fie o imagine: un screenshot sau o poză.',
  'That file is empty.': 'Fișierul ăsta e gol.',
  'That picture is too large. Use one under 25 MB.':
    'Imaginea e prea mare. Folosește una sub 25 MB.',
  'That picture could not be opened. Try a PNG or a JPEG.':
    'Imaginea nu a putut fi deschisă. Încearcă un PNG sau un JPEG.',
  'That picture could not be made small enough to store. Try a tighter screenshot.':
    'Imaginea nu a putut fi micșorată destul ca să fie stocată. Încearcă un screenshot mai strâns.',
  'Best {n} scores count': 'Contează cele mai bune {n} scoruri',
  'Every result in this period, newest entry first. Each one was entered by the player it belongs to, with a screenshot as proof, and counts from the moment it is in. The organiser can take one out.':
    'Toate rezultatele din perioada asta, cel mai nou introdus primul. Fiecare a fost introdus de jucătorul căruia îi aparține, cu un screenshot ca dovadă, și contează din clipa în care a intrat. Organizatorul poate scoate unul.',
  'Proof': 'Dovadă',
  'View': 'Vezi',
  'Remove this result?': 'Scoți rezultatul ăsta?',
  '{place} of {entrants}': 'locul {place} din {entrants}',
  'Screenshot submitted as proof of this result':
    'Screenshot trimis ca dovadă pentru rezultatul ăsta',
  'The last part is the stake. Only ${low} to ${high} buy-ins score, and inside that band a dearer game is worth a little more — a fourth root, so the whole band is {spread}x end to end. Because finishing points go as the square root of the field, that is the same as finishing {deeper}x deeper — a ${high} result matches a ${low} one that got that much further up the field. A good night at the bottom of the band still beats an ordinary one at the top, which is the point.':
    'Ultima parte e stake-ul. Punctează doar buy-in-urile de la ${low} la ${high}, iar în intervalul ăsta un turneu mai scump valorează puțin mai mult — un radical de ordinul patru, deci tot intervalul e de {spread}x de la un capăt la altul. Pentru că punctele de clasare merg cu radicalul din field, e același lucru cu a termina de {deeper}x mai departe — un rezultat la ${high} egalează unul la ${low} care a urcat cu atât mai sus în field. O seară bună la capătul de jos al intervalului tot bate una obișnuită la capătul de sus, și asta e ideea.',
  'Ties share a rank, so two players level on points are both first and the next is third. Alphabetical within a tie, because the rules give no tiebreak and inventing one here would quietly decide who won.':
    'Egalii împart locul, deci doi jucători la aceleași puncte sunt amândoi primii și următorul e al treilea. Alfabetic la egalitate, pentru că regulile nu dau un departajator, iar unul inventat aici ar decide pe ascuns cine a câștigat.',
  'Organiser': 'Organizator',
  'You': 'Tu',
  'joined {date}': 'intrat pe {date}',
  'Remove this player and all their results?': 'Scoți jucătorul ăsta și toate rezultatele lui?',
  'Invite players': 'Invită jucători',
  'This leaderboard is private. Anybody who has this link can see it and join, so send it only to the people you want in.':
    'Clasamentul ăsta e privat. Oricine are linkul ăsta îl poate vedea și poate intra, așa că trimite-l doar celor pe care îi vrei înăuntru.',
  'This leaderboard is public: it is listed, and anybody signed in can join. This is its address.':
    'Clasamentul ăsta e public: apare în listă, și oricine e conectat poate intra. Asta e adresa lui.',
  'Invite link': 'Link de invitație',
  'Copy link': 'Copiază linkul',
  'Copied': 'Copiat',
  'End this leaderboard': 'Închide clasamentul ăsta',
  'Deleting it removes the table, every result and every screenshot, for everybody in it. It cannot be brought back.':
    'Ștergerea scoate clasamentul, toate rezultatele și toate screenshot-urile, pentru toți cei din el. Nu mai poate fi adus înapoi.',
  'Delete this leaderboard': 'Șterge clasamentul ăsta',
  'Delete it for everybody, for good?': 'Îl ștergi pentru toată lumea, definitiv?',
  'Leave this leaderboard': 'Ieși din clasamentul ăsta',
  'Leaving takes your name off the table and deletes the results and screenshots you entered here. It cannot be undone, though you can join again and start from nothing.':
    'Dacă ieși, numele tău dispare din clasament și se șterg rezultatele și screenshot-urile pe care le-ai introdus aici. Nu se poate anula, deși poți intra din nou și o iei de la zero.',
  'Leave': 'Ieși',
  'Leave, and delete your results here?': 'Ieși și îți ștergi rezultatele de aici?',
  'All leaderboards': 'Toate clasamentele',
  'This link does not lead to a leaderboard': 'Linkul ăsta nu duce la un clasament',
  'The address is missing the part that says which one. Check the link you were sent, or pick one from the list.':
    'Din adresă lipsește partea care spune care anume. Verifică linkul primit sau alege unul din listă.',
  'The leaderboard could not be loaded': 'Clasamentul nu a putut fi încărcat',
  'This leaderboard is private, or it is not there': 'Clasamentul ăsta e privat sau nu există',
  'If somebody invited you, open the invite link they sent: it carries a code that this address is missing or has wrong.':
    'Dacă te-a invitat cineva, deschide linkul de invitație trimis: are un cod care din adresa asta lipsește sau e greșit.',
  'If you are already in it, sign in to see it.':
    'Dacă ești deja în el, conectează-te ca să îl vezi.',
  'You need to be signed in to do that.': 'Trebuie să fii conectat ca să faci asta.',
  'You have reached the limit of 10 leaderboards. Delete one to start another.':
    'Ai ajuns la limita de 10 clasamente. Șterge unul ca să pornești altul.',
  'That leaderboard does not exist, or the invite link is not valid.':
    'Clasamentul ăsta nu există sau linkul de invitație nu e valid.',
  'That leaderboard is full.': 'Clasamentul ăsta e plin.',
  'Somebody in this leaderboard already plays under that name. Pick another.':
    'Cineva din clasamentul ăsta joacă deja sub numele ăsta. Alege altul.',
  'Leaderboards have not been switched on for this site yet.':
    'Clasamentele nu au fost încă pornite pe site-ul ăsta.',
  'Leaderboards need accounts, and this build has none set up.':
    'Clasamentele au nevoie de conturi, iar versiunea asta nu are niciunul configurat.',
  'You are not allowed to do that, or it was already gone.':
    'Nu ai voie să faci asta, sau nu mai era acolo.',
  'That did not work. Check your connection and try again.':
    'Nu a mers. Verifică-ți conexiunea și încearcă din nou.',
  'N entries, R where you finished, Bty the bounty money, Bi the buy-in — and only ${low} to ${high} buy-ins score at all.':
    'N înscrierile, R locul pe care ai terminat, Bty banii din bounty-uri, Bi buy-in-ul — și punctează doar buy-in-urile de la ${low} la ${high}.',
  'The table of what each finish is worth is on every leaderboard. Find one, or start your own, on the':
    'Tabelul cu cât valorează fiecare loc e pe fiecare clasament. Găsește unul, sau pornește-l pe al tău, pe',
  'leaderboards page': 'pagina clasamentelor',
  'One thing: it lets you start and join leaderboards, where the results and screenshots you enter are stored under this account so the other players can see them.':
    'Un singur lucru: te lasă să pornești clasamente și să intri în ele, iar rezultatele și screenshot-urile pe care le introduci acolo se stochează sub contul ăsta, ca să le vadă ceilalți jucători.',
  'Open the leaderboards': 'Deschide clasamentele',
  'Everything else is unchanged. Your ranges, charts, saved numbers and drill progress are still kept by your own browser and do not travel with the account.':
    'Restul e neschimbat. Range-urile, chart-urile, cifrele salvate și progresul din drill-uri sunt ținute tot de browserul tău și nu călătoresc cu contul.',
  'There is no analytics, no advertising and no tracking of any kind. The calculators and drills ask you for nothing, and what they remember, your own browser remembers, on your own device. Two things are stored on a server, and both need you to sign in first: a leaderboard you join, which the other players can see, and Grind — your tournament schedule and your results log, which nobody but you can see.':
    'Nu există analytics, reclame sau urmărire de niciun fel. Calculatoarele și drill-urile nu îți cer nimic, iar ce rețin ele, reține browserul tău, pe dispozitivul tău. Două lucruri se stochează pe un server și amândouă îți cer să te conectezi întâi: un clasament în care intri, pe care îl văd și ceilalți jucători, și Grind — programul tău de turnee și jurnalul de rezultate, pe care nu îl vede nimeni în afară de tine.',
  'There are no third-party fonts, no content delivery networks, no embedded videos and no social buttons. Apart from the sign-in and the leaderboards described below, everything the page loads comes from this domain.':
    'Nu există fonturi de la terți, rețele de livrare de conținut, videoclipuri încorporate sau butoane sociale. În afară de conectarea și de clasamentele descrise mai jos, tot ce încarcă pagina vine de pe acest domeniu.',
  'You can delete all of it at any time by clearing site data for snapper.poker in your browser settings. The only things kept anywhere else are the account itself, if you made one, what you have put into leaderboards, and the Grind lists described below.':
    'Poți șterge tot, oricând, golind datele site-ului pentru snapper.poker din setările browserului. Singurele lucruri păstrate în altă parte sunt contul în sine, dacă ți-ai făcut unul, ce ai pus în clasamente și listele din Grind descrise mai jos.',
  'Some tools take a file — a tracker export in the Leak Finder, a chart or quiz deck elsewhere. These are read by your browser and processed on your own machine, and are not uploaded. The only files the site ever uploads are a screenshot you attach to a leaderboard result and a profile picture you choose.':
    'Unele unelte primesc un fișier — un export de tracker în Leak Finder, un chart sau un deck de quiz în altă parte. Acestea sunt citite de browserul tău și procesate pe calculatorul tău, și nu sunt încărcate nicăieri. Singurele fișiere pe care site-ul le încarcă vreodată sunt un screenshot pe care îl atașezi la un rezultat dintr-un clasament și o poză de profil aleasă de tine.',
  'Leaderboards': 'Clasamente',
  'Leaderboards are the one part of the site that keeps what you give it on a server. They need an account, and nothing in this section happens unless you start or join one.':
    'Clasamentele sunt singura parte a site-ului care ține pe un server ce îi dai. Au nevoie de cont, și nimic din secțiunea asta nu se întâmplă dacă nu pornești unul sau nu intri într-unul.',
  'When you start a leaderboard, its name and description are stored. When you join one, the player name you choose is stored and shown to everybody who can see that leaderboard: anybody at all if it is public, only its players if it is private. Your Google name, email address and picture are never shown to other players.':
    'Când pornești un clasament, se stochează numele și descrierea lui. Când intri într-unul, numele de jucător pe care îl alegi se stochează și se arată tuturor celor care pot vedea clasamentul: oricui, dacă e public, doar jucătorilor lui, dacă e privat. Numele tău de la Google, adresa de email și poza nu se arată niciodată altor jucători.',
  'Each result you enter is stored with the details you typed and the screenshot you attached. The details appear on the table. The screenshot can be opened only by the players in that leaderboard, never by the public. It is scaled down and re-encoded in your browser before it is sent, which also drops any hidden data the original file carried.':
    'Fiecare rezultat pe care îl introduci se stochează cu detaliile scrise de tine și cu screenshot-ul atașat. Detaliile apar în clasament. Screenshot-ul poate fi deschis doar de jucătorii din acel clasament, niciodată de public. E micșorat și recodat în browserul tău înainte să fie trimis, ceea ce elimină și orice date ascunse avea fișierul original.',
  'Look at what a screenshot shows before you attach it. A poker client usually shows your screen name, and sometimes a balance, and everybody in the leaderboard will be able to see it.':
    'Uită-te ce arată un screenshot înainte să îl atașezi. Un client de poker arată de obicei numele tău de ecran, uneori și un sold, iar toți cei din clasament îl vor putea vedea.',
  'All of this is held by Supabase, alongside the account. You can remove any result you entered; leave a leaderboard, which deletes your results and screenshots in it; or delete a leaderboard you started, which deletes everything in it. The organiser of a leaderboard can also remove a result or a player. For anything else, write to':
    'Toate astea sunt ținute de Supabase, alături de cont. Poți scoate orice rezultat introdus de tine; poți ieși dintr-un clasament, ceea ce îți șterge rezultatele și screenshot-urile din el; sau poți șterge un clasament pornit de tine, ceea ce șterge tot ce e în el. Organizatorul unui clasament poate și el să scoată un rezultat sau un jucător. Pentru orice altceva, scrie la',
  'In practice, the personal data that exists here is your account, if you made one, what you have entered into leaderboards, and any email you have sent. Everything else is on your own device, where it is yours to delete.':
    'În practică, datele personale care există aici sunt contul tău, dacă ți-ai făcut unul, ce ai introdus în clasamente și orice email ai trimis. Tot restul e pe dispozitivul tău, unde e al tău să îl ștergi.',
  'In practice, the personal data that exists here is your account, if you made one, and any email you have sent. Everything else is on your own device, where it is yours to delete.':
    'În practică, datele personale care există aici sunt contul tău, dacă ți-ai făcut unul, și orice email ai trimis. Tot restul e pe dispozitivul tău, unde e al tău să îl ștergi.',
  'In practice, the only personal data that exists here is any email you have sent. Everything else is on your own device, where it is yours to delete.':
    'În practică, singurele date personale care există aici sunt emailurile pe care le-ai trimis. Tot restul e pe dispozitivul tău, unde e al tău să îl ștergi.',
  'You have joined': 'Ești înscris',
  // Player profiles: the picture and the one line beside a name on a
  // clasament. "Profil" and "poză" rather than anything borrowed; the poker
  // words stay English as everywhere else here.
  'Your profile': 'Profilul tău',
  'Your line': 'Rândul tău',
  'Add a picture': 'Adaugă o poză',
  'Change picture': 'Schimbă poza',
  'Saving…': 'Se salvează…',
  'Saved.': 'Salvat.',
  'Picture updated.': 'Poza a fost schimbată.',
  'Back to your initials.': 'Înapoi la inițialele tale.',
  'Only plays Sundays.': 'Joacă doar duminica.',
  'Too long by {n}': 'Prea lung cu {n}',
  '{n} left': '{n} rămase',
  'The face and the line beside your name on a leaderboard. Both are optional — without them you show up with your initials, and you rank exactly the same.':
    'Fața și rândul de lângă numele tău într-un clasament. Ambele sunt opționale — fără ele apari cu inițialele tale și stai exact la fel în clasament.',
  'Cropped square and shrunk to 256 pixels in your browser before it is sent, so only the pixels go — not where the photo was taken.':
    'Decupată pătrat și micșorată la 256 de pixeli în browserul tău înainte să fie trimisă, așa că pleacă doar pixelii — nu locul unde a fost făcută poza.',
  'A profile is optional and separate from all of that: a picture and one line, both written by you, shown beside your name wherever you appear on a leaderboard. You can change or remove either whenever you like.':
    'Un profil e opțional și separat de toate astea: o poză și un rând, scrise de tine, arătate lângă numele tău oriunde apari într-un clasament. Poți schimba sau șterge oricare dintre ele oricând.',
  'A profile picture is the one thing here stored somewhere public: anybody who has its address can open it, in or out of the leaderboard, because a table draws every face on it at once. It is cropped square, shrunk and re-encoded in your browser before it is sent, so only the pixels go — not the camera, the timestamp or the place a photo was taken. Choose a picture you are happy for strangers to see.':
    'Poza de profil e singurul lucru de aici ținut într-un loc public: oricine are adresa ei o poate deschide, din clasament sau din afara lui, fiindcă un tabel desenează toate fețele din el dintr-odată. E decupată pătrat, micșorată și recodată în browserul tău înainte să fie trimisă, așa că pleacă doar pixelii — nu camera, ora sau locul unde a fost făcută poza. Alege o poză pe care nu te deranjează să o vadă și străinii.',
  // What can go wrong with a profile picture, and the one error code that
  // says the second migration has not been run.
  'Profiles have not been switched on for this site yet.':
    'Profilurile nu au fost activate încă pentru acest site.',
  'Choose a picture.': 'Alege o poză.',
  'That has to be a picture: a PNG, a JPEG or a WebP.':
    'Trebuie să fie o poză: PNG, JPEG sau WebP.',
  'That picture could not be prepared in this browser.':
    'Poza nu a putut fi pregătită în browserul ăsta.',
  'That picture could not be made small enough to store. Try another one.':
    'Poza nu a putut fi micșorată destul ca să fie stocată. Încearcă alta.',

  // ------------------------------------------------------------------ EV --
  // The currency itself keeps its name: "EV" is what a Romanian player
  // says too, and so is "drill". What is translated is everything said
  // around them — including, plainly, that it cannot be withdrawn.
  "EV is what the drills and quizzes on this site pay you for playing them well. It is a number attached to your account, so it needs one: nothing in this section happens unless you sign in.":
    "EV e ceea ce îți plătesc drill-urile și quiz-urile de pe site pentru că le joci bine. E un număr atașat contului tău, deci are nevoie de unul: nimic din secțiunea asta nu se întâmplă dacă nu te conectezi.",
  "EV is not money. It cannot be bought, cashed out, converted into anything, or sent to another account, and there is no function on the server that could do any of those — not as a rule we follow, but as something the database has no way to express.":
    "EV nu sunt bani. Nu pot fi cumpărați, retrași, transformați în altceva sau trimiși altui cont, și nu există nicio funcție pe server care să poată face vreuna dintre aceste lucruri — nu ca regulă pe care o respectăm, ci ca ceva ce baza de date nu are cum să exprime.",
  "What is stored is your balance, the totals you have earned and spent, and one line for every round you finish: which drill or quiz it was, how many hands or questions, how many you got right, the win rate it worked out at, what it paid, how long it took, and the reason if it paid nothing. Nothing about the hands or the cards themselves is kept, and nothing you typed into any other tool is sent here.":
    "Se stochează soldul tău, totalurile câștigate și cheltuite, și o linie pentru fiecare rundă terminată: care drill sau quiz a fost, câte mâini sau întrebări, câte ai nimerit, win rate-ul la care a ieșit, cât a plătit, cât a durat, și motivul dacă nu a plătit nimic. Nimic despre mâinile sau cărțile în sine nu se păstrează, și nimic din ce ai scris în alt instrument nu ajunge aici.",
  "A round you finish before signing in is kept in this browser until you do, and then sent. Clearing the site data drops anything still waiting.":
    "O rundă terminată înainte de conectare rămâne în browserul ăsta până te conectezi, apoi e trimisă. Dacă ștergi datele site-ului, se pierde ce mai aștepta.",
  "EV, earned by playing the drills well. It is not money and cannot be withdrawn.":
    "EV, câștigat jucând bine drill-urile. Nu sunt bani și nu pot fi retrași.",
  "Saved. It will be paid for in EV once the site can be reached.":
    "Salvat. Va fi plătită în EV imediat ce site-ul poate fi contactat.",
  "Saved. Sign in and this round will be paid for in EV.":
    "Salvat. Conectează-te și runda asta va fi plătită în EV.",
  "Too quick through the spots to be paid for.":
    "Prea repede prin situații ca să fie plătită.",
  "That is all the EV this drill pays today.":
    "Atât EV plătește drill-ul ăsta azi.",
  "This drill is not paying EV at the moment.":
    "Drill-ul ăsta nu plătește EV momentan.",
  "+{paid} EV, which is the most this drill pays today.":
    "+{paid} EV, care e maximul pe care îl plătește drill-ul ăsta azi.",
  "Worth no EV this time. Every spot cost you.":
    "Zero EV de data asta. Fiecare situație te-a costat.",

  // ---------------------------------------------------------- the circuit --
  // The chrome, the figures and the refusals. The town names and the names of
  // the businesses are left in English on purpose: a circuit is a list of
  // real places, and "Las Vegas" is not translated by anybody.
  'The Circuit': 'The Circuit',
  'Drill well, get paid, and buy your way from a Bucharest home game to the WSOP. It is bought with EV, which you earn by playing the drills well and which is worth nothing anywhere else.':
    'Exersează bine, încasează, și cumpără-ți drumul de la un home game din București până la WSOP. Se cumpără cu EV, pe care îi câștigi jucând bine drill-urile și care nu valorează nimic în altă parte.',
  'How it works': 'Cum funcționează',
  'EV is invented. It cannot be bought, cashed out, or moved between accounts, and it is worth nothing anywhere else.':
    'EV sunt inventați. Nu pot fi cumpărați, retrași sau mutați între conturi, și nu valorează nimic în altă parte.',
  'Sign in to play': 'Conectează-te ca să joci',
  'The Circuit is not available here': 'The Circuit nu e disponibil aici',
  'The Circuit could not be loaded': 'The Circuit nu a putut fi încărcat',
  'The Circuit has not been switched on for this site yet.':
    'The Circuit nu a fost activat încă pentru acest site.',

  'Cash': 'Bani',
  'Net worth': 'Avere',
  'Town': 'Oraș',
  'Rank': 'Rang',
  'Takings': 'Încasări',
  'In the till': 'În casă',
  'Collect': 'Încasează',
  'Collecting…': 'Se încasează…',
  'Form and rank': 'Formă și rang',
  'Form': 'Formă',
  'Businesses': 'Afaceri',
  'The road': 'Drumul',
  'Who is ahead': 'Cine e în față',
  'Nobody has played yet.': 'Încă nu a jucat nimeni.',
  'A player': 'Un jucător',
  // 'You' is already above, from the leaderboard.
  'Here': 'Aici',
  'Passed': 'Trecut',
  'Travel': 'Pleacă',
  'Go back': 'Întoarce-te',
  'Buy': 'Cumpără',
  'Upgrade': 'Îmbunătățește',
  'Pays': 'Plătește',
  'Costs': 'Costă',
  'EV/hour': 'EV/oră',
  'Level {level}': 'Nivel {level}',
  'As big as it goes.': 'Atât de mare cât se poate.',
  'Earned': 'Câștigat',
  'Hands': 'Mâini',

  // The ranks. Kept short, because they sit in a row of five chips.
  'Rail': 'Rail',
  'Reg': 'Reg',
  'Crusher': 'Crusher',
  'Pro': 'Pro',
  'Governor': 'Guvernator',

  '{rate} EV an hour, for up to {hours} hours away.':
    '{rate} EV pe oră, pentru cel mult {hours} ore de absență.',
  'Your last ten paid sessions ran at {edge} bb/100.':
    'Ultimele zece sesiuni plătite au mers la {edge} bb/100.',
  'Everything you own is paying at this rate until you drill again.':
    'Tot ce ai plătește la rata asta până exersezi din nou.',
  'That is what your businesses are paying on.':
    'Asta e rata la care plătesc afacerile tale.',
  '{amount} EV more in net worth.': 'Încă {amount} EV avere.',
  '{bb} EV a big blind': '{bb} EV un big blind',
  '{bb} EV a big blind here': '{bb} EV un big blind aici',
  'And {edge} bb/100 more over your last {sessions} sessions.':
    'Și încă {edge} bb/100 peste ultimele {sessions} sesiuni.',

  // What a drill says when the round is over.

  // The refusals the database raises.
  'You cannot afford that yet.': 'Nu-ți permiți încă.',
  'Not enough EV for that yet. Go and drill.':
    'Încă nu ai destui EV pentru asta. Du-te și exersează.',
  'That business is in a town you have not reached.':
    'Afacerea asta e într-un oraș la care n-ai ajuns.',
  'That one is as big as it goes.': 'Asta e atât de mare cât se poate.',
  'You have not built up enough to move there yet.':
    'Încă nu ai strâns destul ca să te muți acolo.',
  'That town wants to see you playing better than this first. Go and drill.':
    'Orașul ăla vrea să te vadă jucând mai bine înainte. Du-te și exersează.',

  // ------------------------------------------- the door in front of Grind --
  // The one gate on the site that asks for an account rather than a
  // password, so it explains itself rather than just refusing.
  'This screen keeps what you put into it in your account, and this build of the site has no accounts set up — so there is nowhere to keep it. Nothing is wrong with your browser.':
    'Ecranul ăsta ține ce pui în el în contul tău, iar versiunea asta a site-ului nu are conturi configurate — deci nu există unde să se păstreze. Browserul tău nu are nimic.',
  'One moment…': 'O clipă…',
  'So this one asks you to sign in. What you log is kept in your account instead of in this browser, which means it is still there on your phone, and still there after you clear your cache or replace the laptop.':
    'Așa că ăsta îți cere să te conectezi. Ce notezi se ține în contul tău, nu în browserul ăsta, adică îl ai și pe telefon, și după ce golești cache-ul sau schimbi laptopul.',
  'If you have been keeping results in this browser already, they are moved up the first time you sign in. Nothing else on the site asks for an account, and nothing else stores anything on a server.':
    'Dacă ții deja rezultate în browserul ăsta, sunt urcate la prima conectare. Nimic altceva pe site nu cere un cont și nimic altceva nu stochează ceva pe un server.',
  'This is the one number on the site that has to be measured rather than remembered: your real ROI, off every tournament you have actually played. That is a log built over a year, and a log is worth more than the browser it was typed into.':
    'E singura cifră de pe site care trebuie măsurată, nu ținută minte: ROI-ul tău real, din toate turneele jucate efectiv. Asta e un jurnal construit într-un an, iar un jurnal valorează mai mult decât browserul în care a fost scris.',
  'This reads your results log sideways — by stake, by room, by month — so it is only ever as good as the log behind it, and the log lives in your account.':
    'Asta citește jurnalul tău de rezultate din lateral — pe stake, pe cameră, pe lună — deci e exact atât de bun cât e jurnalul din spate, iar jurnalul stă în contul tău.',
  'Tonight’s card is something you mark up over an evening and come back to tomorrow, and busting out of a tournament here writes the result straight into your log.':
    'Cardul de diseară e ceva ce bifezi pe parcursul serii și la care te întorci mâine, iar când ieși dintr-un turneu de aici rezultatul intră direct în jurnal.',
  'Your schedule, your results and what they add up to. These are the only tools on the site that keep anything, which makes where they keep it the whole question.':
    'Programul tău, rezultatele tale și cât fac ele la un loc. Sunt singurele unelte de pe site care rețin ceva, așa că unde rețin e toată întrebarea.',
  'This fills your results log with six months of invented tournaments so the Grind screens have something to draw. It writes into the same log the real results go in.':
    'Asta umple jurnalul tău de rezultate cu șase luni de turnee inventate, ca ecranele din Grind să aibă ce desena. Scrie în același jurnal în care intră rezultatele reale.',

  // ----------------------------------- what the account did with the list --
  '{n} saved in your account': 'Salvate în contul tău: {n}',
  '{n} in your account': 'În contul tău: {n}',
  '{n} moved up out of this browser into your account':
    'Mutate din browserul ăsta în contul tău: {n}',
  'Showing the copy this browser kept. Nothing will save until your account can be reached again.':
    'Se afișează copia păstrată de browserul ăsta. Nimic nu se salvează până când contul poate fi accesat din nou.',
  'Saved {sent} results but your account reports {stored}. Something was refused rather than stored — reload to see what is actually there before adding more.':
    'S-au salvat {sent} rezultate, dar contul raportează {stored}. Ceva a fost refuzat, nu stocat — reîncarcă pagina ca să vezi ce e de fapt acolo înainte să mai adaugi.',
  'Your account could not be reached, so these are read off the copy this browser kept. Anything logged elsewhere since is missing from them.':
    'Contul nu a putut fi accesat, așa că astea sunt citite din copia păstrată de browserul ăsta. Ce ai notat în altă parte de atunci lipsește din ele.',
  'You are not signed in any more. Sign in again and your work is still there.':
    'Nu mai ești conectat. Conectează-te din nou și munca ta e tot acolo.',
  'That list is as long as it goes. Delete something to add something.':
    'Lista e atât de lungă cât se poate. Șterge ceva ca să adaugi ceva.',
  'Something in that list is not a record this can store.':
    'Ceva din lista aia nu e o înregistrare care se poate stoca.',
  'That file is not a backup this can read.':
    'Fișierul ăla nu e un backup care se poate citi.',
  'Grind has not been switched on for this site yet.':
    'Grind nu a fost încă activat pentru acest site.',
  'Grind needs an account, and this build has none set up.':
    'Grind are nevoie de un cont, iar versiunea asta nu are niciunul configurat.',
  'Could not reach your account. Check your connection.':
    'Contul nu a putut fi accesat. Verifică-ți conexiunea.',

  // ----------------------------------------- Grind, on the privacy policy --
  'Grind: your schedule and results': 'Grind: programul și rezultatele tale',
  'Grind is the Schedule, the Bankroll Tracker and Stats. It is the only part of this site that stores your own work on a server, and the only part that cannot be used without signing in — because the thing it is for is keeping a list that outlives the browser you typed it into.':
    'Grind înseamnă Programul, Bankroll Tracker-ul și Statisticile. E singura parte a site-ului care stochează munca ta pe un server și singura care nu se poate folosi fără conectare — pentru că exact la asta e: să ții o listă care trăiește mai mult decât browserul în care ai scris-o.',
  'What is stored is exactly what you put in: the tournaments on your schedule, the results you log — date, name, room, buy-in, fee, cash, bounties, finishing position and your own notes — the tournaments you have saved for picking again, and the starting bankroll you have set for each room. Nothing is added to it and nothing is worked out from it anywhere but in your own browser.':
    'Se stochează exact ce pui tu: turneele din programul tău, rezultatele notate — data, numele, camera, buy-in-ul, taxa, premiul, bounty-urile, locul și notițele tale — turneele salvate ca să le alegi din nou și bankroll-ul de start pus pentru fiecare cameră. Nu se adaugă nimic la ele și nu se calculează nimic din ele în altă parte decât în browserul tău.',
  'It is readable by your account and by nobody else. That is enforced by the database itself rather than by the page: a request carrying this site’s public key can read only rows belonging to whoever is signed in. Nothing in Grind is public, shared, aggregated or shown to another player, and there is nothing on the site that lists it.':
    'Poate fi citit de contul tău și de nimeni altcineva. Asta o impune baza de date, nu pagina: o cerere care vine cu cheia publică a site-ului poate citi doar rândurile celui care e conectat. Nimic din Grind nu e public, partajat, agregat sau arătat altui jucător, și nu există nimic pe site care să îl listeze.',
  'If you had been keeping results in this browser before Grind asked for an account, they are moved up into it the first time you sign in, once. The front door at grind.html will write the lot out to a file you keep yourself, and read one back; deleting your account deletes all of it.':
    'Dacă țineai rezultate în browserul ăsta înainte ca Grind să ceară un cont, sunt mutate în el la prima conectare, o singură dată. Pagina de la grind.html scrie tot într-un fișier pe care îl ții tu, și citește unul înapoi; dacă îți ștergi contul, se șterge tot.',
  // ------------------------------------------ reading a folder of GG files --
  'Import GG summaries': 'Importă sumare GG',
  'Import a folder': 'Importă un folder',
  'Reading…': 'Se citește…',
  'No .txt files in there. GG writes one per tournament.':
    'Nu sunt fișiere .txt acolo. GG scrie câte unul pentru fiecare turneu.',
  '{count} of {read} files are ready to add':
    '{count} din {read} fișiere sunt gata de adăugat',
  '${cost} staked, ${back} back — a profit of ${profit}.':
    '${cost} investiți, ${back} înapoi — un profit de ${profit}.',
  'Add {count} results': 'Adaugă {count} rezultate',

  // Why a file was left out. Lower case: each one is read after a count and a
  // multiplication sign, as the tail of "3 × …", not as a sentence.
  'not a GG tournament summary': 'nu e un sumar de turneu GG',
  'no buy-in line to price it from': 'nu are linia de buy-in din care să fie prețuit',
  'no start date to file it under': 'nu are data de start sub care să fie trecut',
  'not in the log’s currency': 'nu e în moneda jurnalului',
  'already in the log': 'deja în jurnal',
  '{count} left out': '{count} lăsate deoparte',

  // The three things the files cannot settle.
  '{count} bounty events: GG reports prize and bounty as one figure, so the whole return is logged as bounty. Profit and ROI are exact; ITM counts only non-bounty cashes.':
    '{count} turnee cu bounty: GG raportează premiul și bounty-ul ca o singură sumă, așa că tot ce vine înapoi e trecut ca bounty. Profitul și ROI-ul sunt exacte; ITM numără doar cash-urile fără bounty.',
  '{count} rows had re-entries, and are charged one buy-in per entry.':
    '{count} rânduri au avut re-entry și sunt taxate cu un buy-in pentru fiecare intrare.',
  '{count} day-one flights advanced to a later stage that is also in this batch. GG reprints the buy-in on both, so those entries are counted twice — worth checking after the import.':
    '{count} flight-uri de Day 1 au avansat într-o etapă care e și ea în lotul ăsta. GG retipărește buy-in-ul pe amândouă, așa că intrările alea sunt numărate de două ori — merită verificat după import.',
  // ------------------------------------------------- yuan, into the log --
  'Yuan per dollar': 'Yuani pe dolar',
  '{count} rows are in ¥ and will be converted at this rate.':
    '{count} rânduri sunt în ¥ și vor fi convertite la cursul ăsta.',
  '{count} rows are in ¥ and stay out until this has a rate in it.':
    '{count} rânduri sunt în ¥ și rămân pe dinafară până pui un curs aici.',
  'Starts at the rate this site carries, read {date}. That is right for recent play and wrong for a year ago, so set what you were actually charged — each converted row writes the rate it used into its note.':
    'Pornește de la cursul pe care îl are site-ul, luat pe {date}. E corect pentru ce ai jucat recent și greșit pentru acum un an, așa că pune cât ai plătit de fapt — fiecare rând convertit își scrie în notiță cursul folosit.',
  // --------------------------------- narrowing the results table down --
  "Every room": "Toate camerele",
  "Buy-in from": "Buy-in de la",
  "Buy-in to": "Buy-in până la",
  "any": "oricât",
  "Finished": "Final",
  "Anywhere": "Oriunde",
  "Final table": "Masă finală",
  "In the money": "În premii",
  "No cash": "Fără premiu",
  "{total} results": "Rezultate: {total}",
  "{found} of {total} results": "{found} din {total} rezultate",
  "No result matches that. Widen it, or clear the filters.":
    "Niciun rezultat nu se potrivește. Lărgește căutarea sau șterge filtrele.",
  "Showing {first}–{last} of {total}": "Se afișează {first}–{last} din {total}",
  "Previous": "Înapoi",
  "{page} of {pages}": "{page} din {pages}",
  // ------------------------------------- Kelly sizing from the log itself --
  "Quarter Kelly": "Kelly un sfert",
  "Runners": "Jucători",
  "Paid places %": "Locuri plătite %",
  "All rooms": "Toate camerele",
  "if it were one account": "dacă ar fi un singur cont",
  "Kelly sizing from your own numbers: the roll on each account, and the {roi} ROI this log measures over {count} tournaments at a {fee} fee. Per room, because a seat has to be paid for out of the account you are sitting at.":
    "Sizing Kelly din cifrele tale: rollul de pe fiecare cont și ROI-ul de {roi} pe care îl măsoară acest jurnal pe {count} turnee, la un fee de {fee}. Pe camere, pentru că un loc se plătește din contul la care stai.",
  "The log records neither, so these are the one assumption here. A bigger field swings harder and Kelly answers with a smaller seat.":
    "Jurnalul nu înregistrează niciuna dintre ele, așa că aici sunt singura presupunere. Un field mai mare are varianță mai mare, iar Kelly răspunde cu un buy-in mai mic.",
  "This log is not showing a profit, so Kelly stakes nothing: at a negative edge every size loses money and the slowest way to lose it is not to play. That is a verdict on the sample, not on you — {count} tournaments at this ROI is still well inside a normal downswing.":
    "Jurnalul nu arată profit, așa că Kelly nu pariază nimic: cu edge negativ orice sumă pierde bani, iar cel mai lent mod de a-i pierde este să nu joci. E un verdict despre eșantion, nu despre tine — {count} turnee la acest ROI încap încă într-un downswing normal.",
  'Quarter Kelly is the column to read. Full Kelly is the fastest-growing seat only if that ROI is exactly right, and measured over {count} tournaments it is a range several points wide — staking the top of it is how a winning player goes broke. Past "growth stops" the roll does not compound at all, however long you play.':
    "Coloana de citit este Kelly un sfert. Kelly întreg este buy-in-ul care crește rollul cel mai repede doar dacă acel ROI este exact, iar măsurat pe {count} turnee este un interval de câteva puncte — a paria capătul lui de sus este felul în care un jucător câștigător ajunge pe zero. Peste „creșterea se oprește” rollul nu mai compune deloc, oricât ai juca.",

  // ------------------------------- what the ITM rate can and cannot judge --
  "{n} of {known} judged · {rest} bounty": "{n} din {known} evaluate · {rest} bounty",
  "{rest} of these were bounty events, and GG reports prize and bounty as a single figure — so there is no way to tell a cash from a pile of knockouts. They are left out of the ITM rate entirely, top and bottom, which is why it reads over {known} tournaments rather than {total}. Profit and ROI use all {total}: those are exact.":
    "{rest} dintre acestea au fost turnee bounty, iar GG raportează premiul și bounty-ul ca o singură sumă — deci nu există nicio cale de a deosebi un cash de o grămadă de knockout-uri. Sunt scoase complet din rata ITM, de la numărător și de la numitor, de aceea se citește pe {known} turnee și nu pe {total}. Profitul și ROI-ul folosesc toate cele {total}: acelea sunt exacte.",
  // ------------------------- the Tracker's room table and add-result form --
  "Money by room": "Banii pe camere",
  "Each room is its own account, and $40 on one of them will not buy a seat on another. Put what you keep in each one here; everything above is the lot added together.":
    "Fiecare cameră este un cont separat, iar $40 pe una dintre ele nu cumpără un loc pe alta. Pune aici ce ții în fiecare; tot ce este mai sus este totalul lor adunat.",
  "Started with": "A început cu",
  "On the account": "În cont",
  "Starting bankroll on {room}": "Bankroll de start pe {room}",
  "from ${amount} across {n} rooms": "de la ${amount} pe {n} camere",
  "Your old starting bankroll had no room attached, so it is sitting under “No room” rather than being guessed at. Move it to the rooms you actually keep it on — the total does not change.":
    "Vechiul tău bankroll de start nu avea nicio cameră atașată, așa că stă la „Fără cameră” în loc să fie ghicit. Mută-l pe camerele pe care îl ții efectiv — totalul nu se schimbă.",
  "More has been staked on {rooms} than was ever on the account, so money arrived there that this log does not know about — a deposit, a transfer in from another room, or results tagged with the wrong one. The combined total hides this completely.":
    "Pe {rooms} s-a pariat mai mult decât a fost vreodată în cont, deci au ajuns acolo bani despre care acest jurnal nu știe — un depozit, un transfer din altă cameră sau rezultate etichetate cu camera greșită. Totalul combinat ascunde complet asta.",
  "Give it a buy-in or a cash amount, so there is a result to log.":
    "Pune un buy-in sau o sumă încasată, ca să existe un rezultat de înregistrat.",
  "Nothing stored yet.": "Nimic salvat încă.",
  "Bounty, cannot tell": "Bounty, nu se poate ști",
  // ------------------------- a race set up before its month has started --
  "to come": "urmează",

  // The range builder, and the saved-range picker the other tools show.
  "Ranges": "Range-uri",
  "Build a range by painting it or by typing it, name it, and it is yours in every tool on the site that asks for one. The text is the range — paste it to anybody and they have exactly what you have.": "Construiește un range pictându-l sau scriindu-l, dă-i un nume, și îl ai în fiecare tool de pe site care cere unul. Textul este range-ul — trimite-l oricui și are exact ce ai tu.",
  "Paint it": "Pictează-l",
  "{pct}% of hands · {combos} combos": "{pct}% din mâini · {combos} combo-uri",
  "Or type it": "Sau scrie-l",
  "The notation every tool uses: 77+, AJs+, KQo, A5s-A2s, Ax. Add a frequency with a colon — AKs:50 is in half the time. Equilab’s AKs[50] and a solver’s AKs:0.5 read the same.": "Notația folosită de toate tool-urile: 77+, AJs+, KQo, A5s-A2s, Ax. Adaugă o frecvență cu două puncte — AKs:50 intră jumătate din timp. AKs[50] din Equilab și AKs:0.5 de la un solver se citesc la fel.",
  "Could not read: {tokens}": "Nu am putut citi: {tokens}",
  "Start from a built-in": "Pornește de la unul predefinit",
  "Loads it into the grid and the box, where you can change it and save it as your own.": "Îl încarcă în grilă și în casetă, unde îl poți modifica și salva ca al tău.",
  "Save over it": "Salvează peste el",
  "Save it": "Salvează-l",
  "BTN open": "BTN open",
  "Save changes": "Salvează modificările",
  "Save range": "Salvează range-ul",
  "New": "Nou",
  "Paint or type a range first.": "Pictează sau scrie mai întâi un range.",
  "Your ranges ({n})": "Range-urile tale ({n})",
  "Nothing saved yet. The ones you save show up here and in every range picker on the site.": "Încă nimic salvat. Cele pe care le salvezi apar aici și în fiecare selector de range de pe site.",
  "Duplicate": "Duplică",
  "Saved": "Salvat",
  "Really delete?": "Chiar ștergi?",
  "Yours:": "Ale tale:",
  "Load a saved range…": "Încarcă un range salvat…",
  "Untitled range": "Range fără nume",
  "Load a range…": "Încarcă un range…",
  "Your ranges": "Range-urile tale",
  "Load preset range…": "Încarcă un range predefinit…",
}
