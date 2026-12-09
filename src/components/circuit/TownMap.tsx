/**
 * The road, and what each town will take to get into.
 *
 * Every town is listed, including the ones a long way off, because a ladder
 * you cannot see the top of is not a ladder. A locked town says what it is
 * waiting for — and says both things when it is waiting for both, since
 * "another nine hundred dollars" and "play better than this" are different
 * problems and somebody stuck on both deserves to know.
 *
 * The gates here are the page's own reading of the same rules
 * `circuit_travel` enforces. Pressing the button is a request; the database
 * decides.
 */

import { useT } from "../../lib/i18n";
import { formatEv } from "../../lib/ev";
import {
  TOWN_COPY,
  townGate,
  type CircuitState,
  type TownId,
  type TownRow,
} from "../../lib/circuit";
import { QUIET_BUTTON } from "../leaderboard/challengeStyles";
import { artFor } from "./townArt";

function Row({
  town,
  here,
  state,
  busy,
  onTravel,
}: {
  town: TownRow;
  here: TownRow | undefined;
  state: CircuitState;
  busy: boolean;
  onTravel: () => void;
}) {
  const t = useT();
  const copy = TOWN_COPY[town.town as TownId];
  const gate = townGate(town, here, state.netWorth, state.rollingEdge);
  const isHere = here !== undefined && town.town === here.town;
  const behind = here !== undefined && town.sort < here.sort;

  const art = artFor(town.town);

  return (
    <li
      className={`overflow-hidden rounded-lg border px-4 py-3 ${
        isHere
          ? "border-indigo-700/70 bg-indigo-950/30"
          : gate.open
            ? "border-slate-800 bg-slate-950/40"
            : "border-slate-900 bg-slate-950/20"
      }`}
    >
      <div className="flex items-start gap-3">
        {/*
          The town, beside its own row rather than behind it. Behind was the
          first try and it did not work: the rows are about fifty pixels
          tall, so the picture came through as a thin horizontal slice, and
          the scrim needed to keep the text readable took care of the rest.

          Full colour where you are, dimmed where you could go, grey where
          you cannot — so a locked town still shows you what you are saving
          for. Decorative, so no alt text and hidden from screen readers:
          everything it says is in the words next to it. Lazy, because five
          of the six are below the fold and the last two are months away.
        */}
        {art !== undefined && (
          <img
            src={art}
            alt=""
            aria-hidden="true"
            loading="lazy"
            className={`hidden h-14 w-24 shrink-0 rounded object-cover sm:block ${
              isHere
                ? "opacity-100 ring-1 ring-indigo-700/70"
                : gate.open
                  ? "opacity-60"
                  : "opacity-30 grayscale"
            }`}
          />
        )}

        <div className="min-w-0 grow">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <span className={gate.open ? "text-white" : "text-slate-500"}>
                  {copy !== undefined ? t(copy.name) : town.town}
                </span>
                {isHere && (
                  <span className="rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                    {t("Here")}
                  </span>
                )}
                {behind && (
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    {t("Passed")}
                  </span>
                )}
              </p>
              <p className="text-[11px] text-slate-500">
                {copy !== undefined ? t(copy.venue) : null}
                <span className="text-slate-600">
                  {" · "}
                  {t("{bb} EV a big blind", { bb: formatEv(town.bbValue) })}
                </span>
              </p>
            </div>

            {!isHere && gate.open && (
              <button
                type="button"
                className={QUIET_BUTTON}
                disabled={busy}
                onClick={onTravel}
              >
                {behind ? t("Go back") : t("Travel")}
              </button>
            )}
          </div>

          {!gate.open && (
            <p className="mt-1.5 text-[11px] leading-relaxed text-amber-400/80">
              {gate.needsNetWorth > 0 &&
                t("{amount} EV more in net worth.", {
                  amount: formatEv(gate.needsNetWorth),
                })}
              {gate.needsNetWorth > 0 && gate.needsEdge > 0 ? " " : null}
              {gate.needsEdge > 0 &&
                t(
                  "And {edge} bb/100 more over your last {sessions} sessions.",
                  {
                    edge: gate.needsEdge.toFixed(1),
                    sessions: String(town.gateSessions),
                  },
                )}
            </p>
          )}

          {isHere && copy !== undefined && (
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
              {t(copy.blurb)}
            </p>
          )}
        </div>
      </div>
    </li>
  );
}

export function TownMap({
  towns,
  state,
  busy,
  onTravel,
}: {
  towns: readonly TownRow[];
  state: CircuitState;
  busy: boolean;
  onTravel: (town: string) => void;
}) {
  const here = towns.find((town) => town.town === state.town);
  return (
    <ul className="flex flex-col gap-2">
      {towns.map((town) => (
        <Row
          key={town.town}
          town={town}
          here={here}
          state={state}
          busy={busy}
          onTravel={() => {
            onTravel(town.town);
          }}
        />
      ))}
    </ul>
  );
}
