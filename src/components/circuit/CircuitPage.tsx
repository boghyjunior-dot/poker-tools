/**
 * The Circuit: the game the drills pay for.
 *
 * Everything on this page is priced in EV, which is not money. It cannot
 * be bought, cashed out or
 * moved between accounts, and the page says that out loud rather than leaving
 * anybody to work it out — a site with a real-money leaderboard on it cannot
 * afford to be coy about which of its numbers are invented.
 *
 * The page owns no rules. It loads the world and the player's game, draws
 * them, and sends five requests: collect, buy, travel, and the two reads. The
 * database decides what each of those is worth; see
 * `supabase/migrations/0003_circuit.sql`, as amended by 0005, which moved
 * the purse into the EV wallet. When a request is refused the page
 * reloads rather than patching its own copy, because the refusal usually
 * means its copy was the thing that was wrong.
 */

import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { formatEv } from '../../lib/ev'
import { explainError } from '../../lib/challenges'
import {
  ASSET_COPY,
  TOWN_COPY,
  RANK_NAMES,
  levelsByAsset,
  type BoardRow,
  type CircuitState,
  type TownId,
} from '../../lib/circuit'
import {
  buy,
  collect,
  loadBoard,
  loadState,
  loadWorld,
  travel,
  type CircuitWorld,
} from '../../lib/circuitStore'
import { supabaseUrl } from '../../lib/supabase'
import { CIRCUIT_VARIABLE, FEATURE_CIRCUIT_PUBLISHED } from '../../lib/featureFlags'
import { BackToMenu } from '../BackToMenu'
import { Footer } from '../Footer'
import { LocalOnlyBanner } from '../LocalOnlyBanner'
import { Panel, PanelTitle, Problem, SignInToContinue } from '../leaderboard/challengeUi'
import { AssetCard } from './AssetCard'
import { BoardPanel } from './BoardPanel'
import { CollectPanel } from './CollectPanel'
import { TownBackdrop } from './TownBackdrop'
import { TownMap } from './TownMap'
import { FormMeter, RankTrack, Stat } from './circuitMeters'

/**
 * The game as the page has it: loading, loaded, or not.
 *
 * One value rather than four pieces of state, so there is no render in which
 * the page holds a player's money and an error message at the same time.
 */
type Game =
  | { phase: 'loading' }
  | { phase: 'failed'; message: string }
  | { phase: 'ready'; world: CircuitWorld; state: CircuitState }

/** The world and the player's game, together, because the page needs both. */
function fetchGame(): Promise<[CircuitWorld, CircuitState]> {
  return Promise.all([loadWorld(), loadState()])
}

/**
 * The game, loaded.
 *
 * Keyed on the account so that signing in loads it and signing out forgets
 * it, rather than leaving one player's money on screen for the next one.
 */
function useGame(key: string | null) {
  const [game, setGame] = useState<Game>({ phase: 'loading' })

  useEffect(() => {
    if (key === null) return
    let stale = false
    fetchGame().then(
      ([world, state]) => {
        if (!stale) setGame({ phase: 'ready', world, state })
      },
      (error: unknown) => {
        if (!stale) setGame({ phase: 'failed', message: explainError(error) })
      },
    )
    return () => {
      stale = true
    }
  }, [key])

  return { game, setGame }
}

/**
 * The board.
 *
 * Separate from the game and allowed to stay empty: it is the least important
 * thing on the page, and `loadBoard` swallows its own failures for that
 * reason. Nothing here blocks a purchase.
 */
function useBoard(key: string | null) {
  const [board, setBoard] = useState<BoardRow[]>([])

  useEffect(() => {
    if (key === null) return
    let stale = false
    loadBoard().then(
      (rows) => {
        if (!stale) setBoard(rows)
      },
      () => {
        // loadBoard does not reject. This is here so that a future one
        // cannot take the page down by starting to.
      },
    )
    return () => {
      stale = true
    }
  }, [key])

  return { board, setBoard }
}

/** What the player has, across the top. */
function Wallet({ state }: { state: CircuitState }) {
  const t = useT()
  const town = TOWN_COPY[state.town as TownId]

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      <Stat label="EV" value={formatEv(state.balance)} tone="money" />
      <Stat label="Net worth" value={formatEv(state.netWorth)} />
      <Stat
        label="Town"
        value={town !== undefined ? t(town.name) : state.town}
        hint={town !== undefined ? t(town.venue) : undefined}
      />
      <Stat
        label="Rank"
        value={t(RANK_NAMES[state.rank] ?? RANK_NAMES[0])}
        hint={t('{bb} EV a big blind here', { bb: formatEv(state.bbValue) })}
      />
    </div>
  )
}

/** What the game is, in four sentences, for somebody who has just arrived. */
function HowItWorks() {
  const t = useT()
  return (
    <Panel>
      <PanelTitle>{t('How it works')}</PanelTitle>
      <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-400">
        <li>
          {t(
            'Play a drill. Every decision is priced in big blinds against what the tool says was right, and the round pays you its win rate at the stake your town plays.',
          )}
        </li>
        <li>
          {t(
            'Buy businesses. They pay by the hour whether you are here or not, up to a limit — so the game wants a visit a day, not a day of your attention.',
          )}
        </li>
        <li>
          {t(
            'Your form is the win rate of your last ten sessions, and it multiplies everything you own. Stop drilling and the businesses keep running at a quarter speed.',
          )}
        </li>
        <li>
          {t(
            'Towns ask for money and for a standard of play. Nobody idles their way to Vegas.',
          )}
        </li>
      </ul>
      <p className="mt-3 text-[11px] leading-relaxed text-slate-600">
        {t(
          'EV is invented. It cannot be bought, cashed out, or moved between accounts, and it is worth nothing anywhere else.',
        )}
      </p>
    </Panel>
  )
}

export function CircuitPage() {
  const t = useT()
  const { status, user, error: authError } = useAuth()
  const key = status === 'signed-in' ? (user?.id ?? null) : null
  const { game, setGame } = useGame(key)
  const { board, setBoard } = useBoard(key)
  const [busy, setBusy] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  /**
   * Do one thing, then load the game again.
   *
   * Loading again rather than adjusting the local copy is deliberate: a
   * purchase changes cash, the holding, the income rate, the cap, net worth
   * and possibly the rank, and working all of that out again here would be a
   * second implementation of the game, free to drift from the first.
   *
   * The button stays disabled until the new figures are in rather than until
   * the request comes back, so that a second press cannot buy a second level
   * off a price that has already been paid.
   */
  const act = useCallback(
    async (id: string, run: () => Promise<unknown>) => {
      setBusy(id)
      setProblem(null)
      try {
        await run()
      } catch (failed) {
        setProblem(explainError(failed))
      }
      try {
        const [world, state] = await fetchGame()
        setGame({ phase: 'ready', world, state })
      } catch (failed) {
        setGame({ phase: 'failed', message: explainError(failed) })
      }
      setBoard(await loadBoard())
      setBusy(null)
    },
    [setGame, setBoard],
  )

  const state = game.phase === 'ready' ? game.state : null
  const world = game.phase === 'ready' ? game.world : null
  const levels = state !== null ? levelsByAsset(state.holdings) : new Map<string, number>()
  const here = world?.towns.find((town) => town.town === state?.town)

  return (
    <div className="min-h-screen px-4 py-6">
      <TownBackdrop town={state?.town} />
      <div className="mx-auto w-full max-w-3xl">
        <BackToMenu className="mb-3" href="./home.html" />
        <h1 className="text-3xl font-bold text-white">{t('The Circuit')}</h1>
        <p className="mb-5 max-w-2xl text-sm text-slate-400">
          {t(
            'Drill well, get paid, and buy your way from a Bucharest home game to the WSOP. It is bought with EV, which you earn by playing the drills well and which is worth nothing anywhere else.',
          )}
        </p>

        <LocalOnlyBanner
          published={FEATURE_CIRCUIT_PUBLISHED}
          variable={CIRCUIT_VARIABLE}
          className="mb-4"
        />

        <div className="flex flex-col gap-4">
          {status === 'unavailable' ? (
            <Panel>
              <PanelTitle>{t('The Circuit is not available here')}</PanelTitle>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {t(
                  'The game keeps your money on the server, so that it is the same game on your phone as on your computer and so that nobody can simply type themselves a fortune. That needs an account service, and this build has none set up.',
                )}
              </p>
            </Panel>
          ) : status === 'signed-out' ? (
            <>
              <Panel>
                <PanelTitle>{t('Sign in to play')}</PanelTitle>
                <p className="mb-4 mt-2 text-sm leading-relaxed text-slate-400">
                  {t(
                    'Your money, your businesses and your rank live on the server rather than in this browser, so they survive a cleared cache and follow you between devices. Drill away without signing in if you like — the rounds you finish are kept and paid for once you do.',
                  )}
                </p>
                <SignInToContinue error={authError} />
              </Panel>
              <HowItWorks />
            </>
          ) : (
            <>
              {game.phase === 'failed' && (
                <Panel>
                  <PanelTitle>{t('The Circuit could not be loaded')}</PanelTitle>
                  <Problem message={game.message} />
                </Panel>
              )}

              {game.phase === 'loading' && (
                <Panel>
                  <p className="text-sm text-slate-500">{t('Loading…')}</p>
                </Panel>
              )}

              {state !== null && world !== null && (
                <>
                  <Panel>
                    <Wallet state={state} />
                  </Panel>

                  {problem !== null && <Problem message={problem} className="" />}

                  <Panel>
                    <PanelTitle>{t('Takings')}</PanelTitle>
                    <div className="mt-3">
                      <CollectPanel
                        state={state}
                        busy={busy === 'collect'}
                        onCollect={() => {
                          void act('collect', () => collect())
                        }}
                      />
                    </div>
                  </Panel>

                  <Panel>
                    <PanelTitle>{t('Form and rank')}</PanelTitle>
                    <div className="mt-3 grid gap-5 sm:grid-cols-2">
                      <FormMeter form={state.form} rollingEdge={state.rollingEdge} />
                      <RankTrack
                        rank={state.rank}
                        lifetimeEarned={state.lifetimeEarned}
                        lifetimeHands={state.lifetimeHands}
                      />
                    </div>
                  </Panel>

                  <Panel>
                    <PanelTitle>{t('Businesses')}</PanelTitle>
                    <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500">
                      {t(
                        'Each level costs more than the last and pays less than the last cost, so a fifth level is always worse value than a first. Spread out, and move town.',
                      )}
                    </p>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {world.assets
                        .filter((asset) => ASSET_COPY[asset.assetId] !== undefined)
                        .map((asset) => {
                          const town = world.towns.find((row) => row.town === asset.town)
                          const reachable =
                            here !== undefined && town !== undefined && town.sort <= here.sort
                          return (
                            <AssetCard
                              key={asset.assetId}
                              asset={asset}
                              level={levels.get(asset.assetId) ?? 0}
                              balance={state.balance}
                              reachable={reachable}
                              busy={busy !== null}
                              onBuy={() => {
                                void act(asset.assetId, () => buy(asset.assetId))
                              }}
                            />
                          )
                        })}
                    </div>
                  </Panel>

                  <Panel>
                    <PanelTitle>{t('The road')}</PanelTitle>
                    <p className="mb-3 mt-1 max-w-2xl text-xs leading-relaxed text-slate-500">
                      {t(
                        'A town sets what a big blind is worth, so the same drill pays more the further along you are. Each one wants a net worth and a standard of play before it will have you.',
                      )}
                    </p>
                    <TownMap
                      towns={world.towns}
                      state={state}
                      busy={busy !== null}
                      onTravel={(town) => {
                        void act(`travel:${town}`, () => travel(town))
                      }}
                    />
                  </Panel>

                  <Panel>
                    <PanelTitle>{t('Who is ahead')}</PanelTitle>
                    <BoardPanel rows={board} baseUrl={supabaseUrl()} me={user?.id ?? null} />
                  </Panel>

                  <HowItWorks />
                </>
              )}
            </>
          )}
        </div>

        <Footer />
      </div>
    </div>
  )
}
