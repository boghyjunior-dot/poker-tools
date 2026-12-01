import { useMemo, useState } from 'react'
import { BackToMenu } from '../BackToMenu'
import { Footer } from '../Footer'
import { formatMoney } from '../../lib/formatNumber'
import { useT } from '../../lib/i18n'
import {
  analyzeBankroll,
  classifyBuyIns,
  ruinRiskAt,
  shotAt,
  TIER_DEFINITIONS,
  type RiskTier,
} from '../../lib/bankroll'
import { analyzeKelly, growthAtBuyIn, type KellyStake } from '../../lib/kelly'
import { GrowthCurve } from './GrowthCurve'

interface FormState {
  bankroll: string
  roiPct: string
  fieldSize: string
  itmPct: string
  feePct: string
  tournaments: string
  samples: string
  currentBuyIn: string
}

const DEFAULTS: FormState = {
  bankroll: '5000',
  roiPct: '20',
  fieldSize: '1000',
  itmPct: '15',
  feePct: '8',
  tournaments: '500',
  samples: '2000',
  currentBuyIn: '22',
}

const TIER_STYLES: Record<RiskTier, { border: string; badge: string; text: string }> = {
  aggressive: {
    border: 'border-rose-800/60',
    badge: 'bg-rose-900/60 text-rose-300',
    text: 'text-rose-300',
  },
  normal: {
    border: 'border-amber-800/60',
    badge: 'bg-amber-900/60 text-amber-300',
    text: 'text-amber-300',
  },
  conservative: {
    border: 'border-emerald-800/60',
    badge: 'bg-emerald-900/60 text-emerald-300',
    text: 'text-emerald-300',
  },
}

/**
 * The three stakes worth naming, left to right in the order the curve below
 * them runs: the one to use, the one that is optimal, and the one where the
 * growth it was all for has gone.
 */
const KELLY_CARDS = [
  {
    id: 'half',
    label: 'Half Kelly',
    badge: 'use this',
    tone: 'emerald',
    note: '',
  },
  {
    id: 'full',
    label: 'Full Kelly',
    badge: 'the optimum',
    tone: 'indigo',
    note: 'The fastest this edge can compound a roll. Correct, and unpleasant to live through.',
  },
  {
    id: 'zeroGrowth',
    label: 'Growth stops',
    badge: 'the ceiling',
    tone: 'rose',
    note: 'Still a winning player, still unlikely to go broke over a few hundred tournaments, and the roll never gets anywhere.',
  },
] as const satisfies readonly {
  id: 'half' | 'full' | 'zeroGrowth'
  label: string
  badge: string
  tone: 'emerald' | 'indigo' | 'rose'
  note: string
}[]

const KELLY_STYLES: Record<'emerald' | 'indigo' | 'rose', { border: string; badge: string; text: string }> = {
  emerald: {
    border: 'border-emerald-800/60',
    badge: 'bg-emerald-900/60 text-emerald-300',
    text: 'text-emerald-300',
  },
  indigo: {
    border: 'border-indigo-800/60',
    badge: 'bg-indigo-900/60 text-indigo-300',
    text: 'text-indigo-300',
  },
  rose: {
    border: 'border-rose-800/60',
    badge: 'bg-rose-900/60 text-rose-300',
    text: 'text-rose-300',
  },
}

function Panel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-slate-800 bg-slate-900/60 p-5 ${className}`}>
      {children}
    </section>
  )
}

function Field({
  label,
  emoji,
  value,
  onChange,
  hint,
  suffix,
}: {
  label: string
  emoji?: string
  value: string
  onChange: (value: string) => void
  hint?: string
  suffix?: string
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-slate-300">
        {emoji && (
          <span aria-hidden="true" className="mr-1">
            {emoji}
          </span>
        )}
        {label}
      </span>
      <span className="relative">
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-md border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
            {suffix}
          </span>
        )}
      </span>
      {hint && <span className="text-[11px] leading-tight text-slate-500">{hint}</span>}
    </label>
  )
}

const num = (value: string) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

const pct = (value: number) => `${(value * 100).toFixed(1)}%`

/** Money on this page is cash you check against an account, so it gets a symbol. */
const money = (value: number) => `$${formatMoney(value)}`

/**
 * Log growth per tournament, restated as the roll's change over a hundred of
 * them.
 *
 * Per tournament the number is 0.04% and reads as nothing at all. Compounded
 * over a block of a hundred it reads as the thing it is, and compounding is
 * the whole reason Kelly is the criterion here — so the conversion is
 * exponential rather than a multiplication by a hundred.
 */
const per100 = (growth: number) => (Number.isFinite(growth) ? Math.exp(100 * growth) - 1 : 0)

/** A rate with its sign kept, since the sign is the point. */
const signedPct = (value: number) => {
  const shown = value * 100
  if (Math.abs(shown) < 0.05) return '0%'
  return `${shown > 0 ? '+' : '−'}${Math.abs(shown).toFixed(1)}%`
}

export function BankrollPage() {
  const t = useT()
  const [form, setForm] = useState<FormState>(DEFAULTS)
  const set = (key: keyof FormState) => (value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const bankroll = num(form.bankroll)
  const roiPct = num(form.roiPct)
  const fieldSize = Math.floor(num(form.fieldSize))
  const itmPct = num(form.itmPct)
  const feePct = num(form.feePct)
  const tournaments = Math.floor(num(form.tournaments))
  const samples = Math.floor(num(form.samples))
  const currentBuyIn = num(form.currentBuyIn)

  const error = useMemo(() => {
    if (!(bankroll > 0)) return 'Enter a bankroll greater than 0.'
    if (!(fieldSize >= 2)) return 'Field size must be at least 2.'
    if (!(itmPct > 0 && itmPct <= 100)) return 'Paid places must be between 0 and 100%.'
    if (feePct < 0) return 'Fee cannot be negative.'
    if (!(tournaments >= 1)) return 'Simulate at least 1 tournament.'
    if (!(samples >= 1)) return 'Run at least 1 simulation.'
    return null
  }, [bankroll, fieldSize, itmPct, feePct, tournaments, samples])

  const result = useMemo(() => {
    if (error) return null
    return analyzeBankroll({
      bankroll,
      roiPct,
      fieldSize,
      itmPct,
      feePct,
      tournaments,
      samples,
      seed: 1,
    })
  }, [error, bankroll, roiPct, fieldSize, itmPct, feePct, tournaments, samples])

  const verdicts = useMemo(
    () => (result ? classifyBuyIns(result, bankroll, feePct) : []),
    [result, bankroll, feePct],
  )

  /**
   * Kelly is exact and asks nothing of the simulation, so it is kept apart
   * from `result` — and it deliberately ignores `tournaments`, because the
   * growth-maximising size is a property of the games and not of how long
   * you intend to sit in them.
   */
  const kelly = useMemo(() => {
    if (error) return null
    return analyzeKelly({ bankroll, roiPct, fieldSize, itmPct, feePct })
  }, [error, bankroll, roiPct, fieldSize, itmPct, feePct])

  const current = useMemo(() => {
    if (!result || currentBuyIn <= 0) return null
    const buyInsDeep = bankroll / currentBuyIn
    const risk = ruinRiskAt(result.lossDistribution, buyInsDeep)
    let tier: RiskTier | null = null
    for (const candidate of ['conservative', 'normal', 'aggressive'] as const) {
      if (risk <= TIER_DEFINITIONS[candidate].ruinTolerance) {
        tier = candidate
        break
      }
    }
    return { buyInsDeep, risk, tier, shot: shotAt(result, bankroll, currentBuyIn, 'normal') }
  }, [result, bankroll, currentBuyIn])

  const losing = result !== null && result.evPerTournament <= 0

  return (
    <div className="min-h-screen px-4 py-6">
      <div className="mx-auto w-full max-w-4xl">
        <BackToMenu href="./home.html" className="mb-3" />
        <h1 className="text-3xl font-bold text-white">Bankroll</h1>
        <p className="mb-6 text-sm text-slate-400">
          {t('What you can afford to play, from your edge and the fields you play — not a rule of thumb.')}
        </p>

        <div className="flex flex-col gap-4">
          <Panel>
            <h2 className="mb-3 text-sm font-semibold text-white">{t('Your situation')}</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Field label={t('Bankroll')} emoji="🏦" value={form.bankroll} onChange={set('bankroll')} hint={t('What you can lose')} />
              <Field label={t('Your ROI')} emoji="📈" value={form.roiPct} onChange={set('roiPct')} suffix="%" hint={t('Return on total cost')} />
              <Field label={t('Field size')} emoji="👥" value={form.fieldSize} onChange={set('fieldSize')} hint={t('Typical entrants')} />
              <Field label={t('Paid places')} emoji="🏆" value={form.itmPct} onChange={set('itmPct')} suffix="%" hint={t('Top % of field')} />
              <Field label={t('Fee')} emoji="🧾" value={form.feePct} onChange={set('feePct')} suffix="%" hint={t('Rake on the buy-in')} />
              <Field
                label={t('Over')} emoji="🎟️"
                value={form.tournaments}
                onChange={set('tournaments')}
                hint={t('Tournaments the risk covers')}
              />
              <Field label={t('Simulations')} emoji="🔁" value={form.samples} onChange={set('samples')} hint={t('More = steadier')} />
              <Field
                label={t('Buy-in you play')} emoji="🎯"
                value={form.currentBuyIn}
                onChange={set('currentBuyIn')}
                hint={t('To check where you stand')}
              />
            </div>

            {error && (
              <p className="mt-4 rounded-md border border-rose-900/60 bg-rose-950/30 p-3 text-xs text-rose-300">
                {t(error)}
              </p>
            )}
          </Panel>

          {losing && (
            <p className="rounded-md border border-rose-900/60 bg-rose-950/30 p-4 text-sm text-rose-300">
              {t(
                'At a {roi}% ROI you lose money every time you register, so no bankroll is big enough — a bigger roll only buys a longer decline. The numbers below assume the ROI you entered is real; fix the edge before sizing the roll.',
                { roi: roiPct },
              )}
            </p>
          )}

          {result && !losing && (
            <>
              <Panel>
                <h2 className="mb-1 text-sm font-semibold text-white">{t('What you can play')}</h2>
                <p className="mb-4 text-xs text-slate-500">
                  {t(
                    'Each tier is a promise about how often a {n}-tournament stretch ends in busting the roll.',
                    { n: tournaments.toLocaleString('en-US') },
                  )}
                </p>

                <div className="grid gap-3 sm:grid-cols-3">
                  {result.tiers.map((tier) => {
                    const styles = TIER_STYLES[tier.id]
                    return (
                      <div
                        key={tier.id}
                        className={`rounded-lg border bg-slate-950/40 p-4 ${styles.border}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold text-white">{t(tier.label)}</h3>
                          <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${styles.badge}`}>
                            {t('{pct} risk', { pct: pct(tier.ruinTolerance) })}
                          </span>
                        </div>
                        <p className="mt-2 text-3xl font-bold text-white">
                          {money(tier.maxBuyIn)}
                        </p>
                        <p className={`text-xs ${styles.text}`}>{t('biggest buy-in')}</p>
                        <p className="mt-2 text-sm text-slate-300">
                          {t('Play {min}–{max}', { min: money(tier.minBuyIn), max: money(tier.maxBuyIn) })}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {t('{min}–{max} an entry once the fee is on', { min: money(tier.minEntryCost), max: money(tier.maxEntryCost) })}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {t('{n} buy-ins deep · {roll} covers it', { n: tier.requiredBuyIns.toFixed(0), roll: money(bankroll) })}
                        </p>
                        <p className="mt-2 text-[11px] leading-relaxed text-slate-500">{t(tier.blurb)}</p>
                      </div>
                    )
                  })}
                </div>
              </Panel>

              {kelly && kelly.hasEdge && (
                <Panel>
                  <h2 className="mb-1 text-sm font-semibold text-white">
                    {t('What grows the roll fastest')}
                  </h2>
                  <p className="mb-4 text-xs text-slate-500">
                    {t(
                      'Kelly sizing: the stake that compounds a bankroll quickest. A different question from the tiers above — those ask what keeps you solvent, this asks what makes the roll grow — and the answers need not agree. Worked out exactly from the same payout model, so it does not depend on the horizon or the number of simulations.',
                    )}
                  </p>

                  <div className="grid gap-3 sm:grid-cols-3">
                    {KELLY_CARDS.map((card) => {
                      const stake: KellyStake = kelly[card.id]
                      const styles = KELLY_STYLES[card.tone]
                      return (
                        <div
                          key={card.id}
                          className={`rounded-lg border bg-slate-950/40 p-4 ${styles.border}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-semibold text-white">{t(card.label)}</h3>
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-semibold ${styles.badge}`}
                            >
                              {t(card.badge)}
                            </span>
                          </div>
                          <p className="mt-2 text-3xl font-bold text-white">
                            {money(stake.buyIn)}
                          </p>
                          <p className={`text-xs ${styles.text}`}>{t('buy-in')}</p>
                          <p className="mt-2 text-sm text-slate-300">
                            {/* Count last: Romanian needs "de" from twenty up,
                                and these are always in the hundreds. */}
                            {t('Buy-ins deep: {n}', { n: stake.buyInsDeep.toFixed(0) })}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {t('{pct} a hundred tournaments', {
                              pct: signedPct(per100(stake.growth)),
                            })}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {stake.doubling === null
                              ? t('Never doubles the roll')
                              : t('Tournaments to double it: {n}', {
                                  n: stake.doubling.toLocaleString('en-US'),
                                })}
                          </p>
                          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                            {card.id === 'half'
                              ? t(
                                  'Keeps {pct} of the growth for half the stake, and most of the ROI you typed in is a guess.',
                                  { pct: pct(kelly.half.growthShare) },
                                )
                              : t(card.note)}
                          </p>
                        </div>
                      )
                    })}
                  </div>

                  <div className="mt-4 rounded-lg border border-slate-800 bg-slate-950/40 p-3">
                    <GrowthCurve
                      result={kelly}
                      currentBuyIn={currentBuyIn}
                      labels={{
                        half: t('half'),
                        kelly: t('fastest'),
                        stops: t('stops'),
                        yours: t('yours'),
                        grows: t('roll grows'),
                        shrinks: t('roll shrinks'),
                      }}
                    />
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                      {t(
                        'Growth against buy-in. The climb to the optimum is gentle and the far side of it is a cliff, which is why every sensible version of this advice errs low: half the right size costs you a fifth of the growth, while double it costs you about two thirds.',
                      )}
                    </p>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-400">
                    {t(
                      'A hundred buy-ins — the rule of thumb — is {amount} here, which this model has growing {pct} a hundred tournaments.',
                      {
                        amount: money(bankroll / 100),
                        pct: signedPct(
                          per100(
                            growthAtBuyIn(kelly.outcomes, bankroll, feePct, bankroll / 100),
                          ),
                        ),
                      },
                    )}{' '}
                    {t(
                      'Flat buy-in counts cannot know your field size or your edge, and both of those move the answer by more than the count does.',
                    )}
                  </p>
                </Panel>
              )}

              {current && (
                <Panel>
                  <h2 className="mb-3 text-sm font-semibold text-white">
                    {t('Where {amount} puts you', { amount: money(currentBuyIn) })}
                  </h2>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2.5">
                      <p className="text-[11px] uppercase tracking-wide text-slate-500">{t('Buy-ins deep')}</p>
                      <p className="mt-0.5 text-lg font-semibold text-white">
                        {current.buyInsDeep.toFixed(0)}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2.5">
                      <p className="text-[11px] uppercase tracking-wide text-slate-500">{t('Risk of ruin')}</p>
                      <p
                        className={`mt-0.5 text-lg font-semibold ${
                          current.tier ? TIER_STYLES[current.tier].text : 'text-rose-400'
                        }`}
                      >
                        {pct(current.risk)}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2.5">
                      <p className="text-[11px] uppercase tracking-wide text-slate-500">{t('Verdict')}</p>
                      <p
                        className={`mt-0.5 text-lg font-semibold ${
                          current.tier ? TIER_STYLES[current.tier].text : 'text-rose-400'
                        }`}
                      >
                        {current.tier ? t(TIER_DEFINITIONS[current.tier].label) : t('Too big')}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2.5">
                      <p className="text-[11px] uppercase tracking-wide text-slate-500">
                        {t('For the normal tier')}
                      </p>
                      <p className="mt-0.5 text-lg font-semibold text-white">
                        {money(current.shot.needed)}
                      </p>
                      {current.shot.shortfall > 0 && (
                        <p className="text-[11px] text-slate-500">
                          {t('{amount} short', { amount: money(current.shot.shortfall) })}
                        </p>
                      )}
                    </div>
                  </div>

                  {current.shot.shortfall > 0 && current.shot.tournaments !== null && (
                    <p className="mt-3 text-xs text-slate-400">
                      {t(
                        'At this edge that is about {n} more tournaments at your current level before {amount} is a normal-tier game rather than a shot.',
                        {
                          n: current.shot.tournaments.toLocaleString('en-US'),
                          amount: money(currentBuyIn),
                        },
                      )}
                    </p>
                  )}
                </Panel>
              )}

              <Panel>
                <h2 className="text-sm font-semibold text-white">{t('Every buy-in, judged')}</h2>
                <p className="mb-3 text-xs text-slate-500">
                  {t(
                    'The cash each buy-in demands. Anything your {amount} already covers is coloured in; grey is what you cannot afford yet.',
                    { amount: money(bankroll) },
                  )}
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-sm">
                    <thead>
                      <tr className="border-b border-slate-800 text-left text-[11px] uppercase tracking-wide text-slate-500">
                        <th className="pb-2 font-medium">{t('Buy-in')}</th>
                        <th className="pb-2 font-medium">{t('Entry cost')}</th>
                        <th className="pb-2 font-medium">Roll needed · aggressive</th>
                        <th className="pb-2 font-medium">· normal</th>
                        <th className="pb-2 font-medium">· conservative</th>
                        <th className="pb-2 font-medium">{t('Risk of ruin')}</th>
                        <th className="pb-2 font-medium">{t('Growth / 100')}</th>
                        <th className="pb-2 font-medium">{t('Verdict')}</th>
                      </tr>
                    </thead>
                    <tbody className="text-slate-300">
                      {verdicts.map((verdict) => (
                        <tr
                          key={verdict.buyIn}
                          className="border-b border-slate-800/60 last:border-0"
                        >
                          <td className="py-2 tabular-nums text-white">
                            {money(verdict.buyIn)}
                          </td>
                          <td className="py-2 tabular-nums text-slate-500">
                            {money(verdict.entryCost)}
                          </td>
                          {(['aggressive', 'normal', 'conservative'] as const).map((id) => (
                            <td
                              key={id}
                              className={`py-2 tabular-nums ${
                                verdict.bankrollNeeded[id] <= bankroll
                                  ? TIER_STYLES[id].text
                                  : 'text-slate-600'
                              }`}
                            >
                              {money(verdict.bankrollNeeded[id])}
                            </td>
                          ))}
                          <td className="py-2 tabular-nums">{pct(verdict.ruinRisk)}</td>
                          <td className="py-2 tabular-nums">
                            {kelly ? (
                              (() => {
                                const growth = per100(
                                  growthAtBuyIn(
                                    kelly.outcomes,
                                    bankroll,
                                    feePct,
                                    verdict.buyIn,
                                  ),
                                )
                                return (
                                  <span
                                    className={
                                      growth > 0.0005
                                        ? 'text-emerald-300'
                                        : growth < -0.0005
                                          ? 'text-rose-400'
                                          : 'text-slate-500'
                                    }
                                  >
                                    {signedPct(growth)}
                                  </span>
                                )
                              })()
                            ) : (
                              <span className="text-slate-600">—</span>
                            )}
                          </td>
                          <td
                            className={`py-2 ${
                              verdict.tier ? TIER_STYLES[verdict.tier].text : 'text-slate-600'
                            }`}
                          >
                            {verdict.tier ? t(TIER_DEFINITIONS[verdict.tier].label) : t('Out of range')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>
            </>
          )}

          <Panel>
            <details>
              <summary className="cursor-pointer text-xs text-slate-500 hover:text-slate-300">
                {t('How this is worked out')}
              </summary>
              <div className="mt-3 space-y-2 text-xs leading-relaxed text-slate-400">
                <p>
                  <span className="text-slate-300">{t('Why not just say 100 buy-ins.')}</span>{' '}
                  {t(
                    'A 180-man turbo and a 5,000-runner major have completely different variance, and a 25% ROI grinder needs far less cushion than a 3% one. A flat number has to be wrong for almost everybody, so this simulates the tournaments you actually play — the same model the MTT Variance tool uses — and reads the answer off the results.',
                  )}
                </p>
                <p>
                  <span className="text-slate-300">{t('What the tiers mean.')}</span>{' '}
                  {t(
                    'Each one is a tolerance for going broke over the stretch you set: {aggressive} for aggressive, {normal} for normal, {conservative} for conservative. The simulation records how far below its starting point every run ever went, and the required bankroll is the point that only the tolerated fraction of runs dipped past.',
                    {
                      aggressive: pct(TIER_DEFINITIONS.aggressive.ruinTolerance),
                      normal: pct(TIER_DEFINITIONS.normal.ruinTolerance),
                      conservative: pct(TIER_DEFINITIONS.conservative.ruinTolerance),
                    },
                  )}
                </p>
                <p>
                  <span className="text-slate-300">{t('What Kelly adds.')}</span>{' '}
                  {t(
                    'The tiers are about survival, and survival is a low bar: a stake can be almost certain not to bust you and still be too big to grow your roll. Kelly asks the other question — which stake compounds fastest — by maximising the expected logarithm of the bankroll rather than its average. The log is the right thing to average because you are compounding one roll and not living many lives: a run that halves and then doubles is back where it started, and only a log notices that.',
                  )}
                </p>
                <p>
                  <span className="text-slate-300">{t('Why it is so much tighter than it sounds.')}</span>{' '}
                  {t(
                    'An MTT is a lottery ticket with an edge on it: you lose the whole stake four times in five and your profit arrives in rare lumps. Log utility hates that shape, so the optimal slice of a roll per tournament comes out at a fraction of a percent — which is hundreds of buy-ins, not dozens. It is not caution, it is arithmetic: the same formula on a cash-game session, where the per-hand outcomes are small, allows a far bigger share.',
                  )}
                </p>
                <p>
                  <span className="text-slate-300">{t('Half, not full.')}</span>{' '}
                  {t(
                    'Overstating your edge is punished far harder than understating it. Believe 40% when the truth is 20% and you keep almost none of the growth you were playing for; believe 10% when the truth is 20% and you keep three quarters of it. Since nobody knows their real ROI to within a few points, the honest play is to size for less than you think you have.',
                  )}
                </p>
                <p>
                  <span className="text-slate-300">{t('Tables at once do not change it.')}</span>{' '}
                  {t(
                    'Firing twelve tournaments at the same time stakes twelve times as much at once, but the right size for each one barely moves — they are independent, so the risk grows in proportion while the swings partly cancel. Correlated bets would be another matter; a dozen different lobbies are not correlated.',
                  )}
                </p>
                <p>
                  <span className="text-slate-300">{t('The horizon matters.')}</span>{' '}
                  {t(
                    'Risk of ruin is not a fixed property of a bankroll — it grows with how long you play, because a longer stretch gives the downswing more chances to happen. Doubling the tournaments raises what you need. Set it to the volume you actually expect to put in.',
                  )}
                </p>
                <p>
                  <span className="text-slate-300">{t('It is only as good as your ROI.')}</span>{' '}
                  {t(
                    'Everything here hangs on the edge you type in, and most players guess high. If your ROI came from a few hundred tournaments it is mostly noise — use the low end of what you believe, and remember that the number you enter is over the total cost including the fee.',
                  )}
                </p>
              </div>
            </details>
          </Panel>
        </div>

        <Footer />
      </div>
    </div>
  )
}
