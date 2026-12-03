"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { useCallback, type CSSProperties } from "react";
import { LEVELS, levelIndex, levelsInTier } from "@/content/levels";
import { TIERS } from "@/content/tiers";
import type { Level } from "@/content/types";
import { prefersReducedMotion } from "@/lib/client/motion";
import { play } from "@/lib/client/sound";
import { formatClock, formatScore, rankTitle } from "@/lib/scoring";
import type { LevelRecord } from "@/lib/types";
import { CoinDoor, nextLevelId } from "./coin-door";
import { Dmd, type DmdDraw } from "./dmd";
import { useSession } from "./session";
import { ZONE_KEY, ZONE_LAMP, ZONE_TEXT } from "./zone";

type LaneState = "cleared" | "next" | "open" | "locked";

/** One insert on the playfield: a level, as a lamp on its lane. */
function Insert({ level, state, record }: { level: Level; state: LaneState; record?: LevelRecord }) {
  const number = levelIndex(level.id) + 1;
  const lamp = (
    <span
      className={`lamp relative z-10 size-16 ${ZONE_LAMP[level.tier]}`}
      data-lit={state === "cleared"}
      data-flash={state === "next"}
    >
      {state === "locked" ? <Lock size={20} strokeWidth={2.75} aria-hidden /> : <span className="display text-2xl">{number}</span>}
    </span>
  );
  const body = (
    <>
      {lamp}
      <span className={`heading mt-3 text-[1.0625rem] leading-tight ${state === "locked" ? "text-cabinet-300" : "text-cream-50"}`}>
        {level.title}
      </span>
      {state === "cleared" && record ? (
        <>
          <span className="tabular condensed mt-1 text-lg font-extrabold text-sun-400">{formatScore(record.best)}</span>
          <span className="mt-1.5 flex items-center gap-1" role="img" aria-label={`${record.lamps} of 3 lamps`}>
            {[1, 2, 3].map((n) => (
              <span key={n} className="lamp lamp-sun size-3" data-lit={record.lamps >= n} />
            ))}
            <span className="tabular ml-1.5 text-[0.8125rem] text-cabinet-200" aria-label={`best time ${formatClock(record.bestSeconds)}`}>
              {formatClock(record.bestSeconds)}
            </span>
          </span>
        </>
      ) : state === "next" ? (
        <span className="label mt-1.5 rounded-full bg-sun-400 px-2.5 py-1 text-[0.75rem] text-ink">Play next</span>
      ) : state === "open" ? (
        <span className="label mt-1.5 text-[0.75rem] text-cabinet-200">Open</span>
      ) : (
        <span className="label mt-1.5 text-[0.75rem] text-cabinet-300">Locked</span>
      )}
    </>
  );

  const shape = "relative flex flex-col items-center px-2 pb-2 text-center";
  // The lane the ball rolls along, drawn behind the lamps.
  const lane = "before:absolute before:inset-x-0 before:top-[1.85rem] before:h-1.5 before:rounded-full before:bg-cabinet-700";
  if (state === "locked") {
    return (
      <li className={`${shape} ${lane}`} aria-label={`Level ${number}, ${level.title}: locked`}>
        {body}
      </li>
    );
  }
  return (
    <li className={`relative ${lane}`}>
      <Link
        href={`/play/${level.id}`}
        onClick={() => play("coin")}
        aria-label={`Level ${number}, ${level.title}${state === "cleared" && record ? `: cleared, best ${formatScore(record.best)}` : state === "next" ? ": play next" : ""}`}
        className={`${shape} group rounded-2xl pt-0 transition-transform duration-150 hover:-translate-y-1`}
      >
        {body}
      </Link>
    </li>
  );
}

/** The player's numbers on the table's own display: the score stays put, the rest take turns beneath it. */
function StatusDisplay({ name, total, lines }: { name: string; total: number; lines: string }) {
  const draw = useCallback<DmdDraw>(
    (b, time) => {
      const turns = lines.split("|");
      b.center(name.toUpperCase(), 1, { shade: 2 });
      b.center(formatScore(total), 10, { scale: 2 });
      b.center(turns[prefersReducedMotion() ? 0 : Math.floor(time / 2600) % turns.length], 25, { shade: 2 });
    },
    [name, total, lines],
  );
  return <Dmd cols={128} rows={32} draw={draw} label={`${name}, your score is ${formatScore(total)}.`} />;
}

export function Playfield() {
  const { me } = useSession();

  if (me === null) {
    return <main className="grid min-h-[60vh] place-items-center text-cabinet-200">Setting up the table</main>;
  }

  if (!me.user) {
    return (
      <main className="mx-auto grid w-full max-w-5xl items-start gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2">
        <div>
          <h1 className="heading text-[clamp(2.2rem,6vw,3.25rem)]">The playfield is dark</h1>
          <p className="mt-4 max-w-[46ch] text-xl text-cabinet-200">
            Pick a callsign and the first lamp lights up. Clear a level and the next one opens, all the way from
            FizzBuzz to N-Queens.
          </p>
        </div>
        <CoinDoor />
      </main>
    );
  }

  const progress = me.progress;
  const cleared = Object.keys(progress).length;
  const nextId = cleared === LEVELS.length ? null : nextLevelId(progress);
  const lamps = Object.values(progress).reduce((sum, record) => sum + record.lamps, 0);
  const rank = rankTitle(cleared, LEVELS.length);

  const stateOf = (level: Level): LaneState => {
    if (progress[level.id]) return "cleared";
    if (level.id === nextId) return "next";
    return "locked";
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div>
          <h1 className="lettering origin-left -rotate-2 text-[clamp(2.4rem,6vw,3.5rem)]">Playfield</h1>
          <p className="mt-6 max-w-[52ch] text-lg text-cabinet-200">
            {nextId
              ? "Lit lamps are cleared and can be replayed for a better score. The flashing lamp is your next level."
              : "Every lamp is lit. Replay any level to push your score higher."}
          </p>
        </div>
        <div className="w-full md:w-[26rem]">
          <StatusDisplay
            name={me.user.name}
            total={me.total}
            lines={[
              `${cleared} OF ${LEVELS.length} CLEARED`,
              `${lamps} OF ${LEVELS.length * 3} LAMPS`,
              `RANK ${rank.toUpperCase()}`,
              me.place ? `TABLE PLACE ${me.place}` : "NOT ON THE TABLE YET",
            ].join("|")}
          />
          {/* The display takes turns showing these. Here they are all at once for anyone not watching it. */}
          <dl className="sr-only">
            <dt>Cleared</dt>
            <dd>
              {cleared} of {LEVELS.length}
            </dd>
            <dt>Lamps</dt>
            <dd>
              {lamps} of {LEVELS.length * 3}
            </dd>
            <dt>Rank</dt>
            <dd>{rank}</dd>
            <dt>Table place</dt>
            <dd>{me.place ?? "Unranked"}</dd>
          </dl>
        </div>
      </div>

      <div className="mt-10 space-y-6">
        {TIERS.map((tier) => {
          const levels = levelsInTier(tier.id);
          const done = levels.filter((level) => progress[level.id]).length;
          const dark = done === 0 && !levels.some((level) => level.id === nextId);
          return (
            <section
              key={tier.id}
              aria-labelledby={`zone-${tier.id}`}
              className="apron apron-keyed px-5 py-6 sm:px-7"
              // The pinstripe takes the zone's colour once the player has reached the zone.
              style={dark ? undefined : ({ "--key": ZONE_KEY[tier.id] } as CSSProperties)}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h2 id={`zone-${tier.id}`} className={`display text-2xl ${dark ? "text-cabinet-300" : ZONE_TEXT[tier.id]}`}>
                  {tier.name}
                </h2>
                <p className="label text-cabinet-200">
                  {tier.difficulty} · <span className="tabular">{formatScore(tier.base)}</span> a level ·{" "}
                  <span className="tabular">
                    {done} of {levels.length}
                  </span>{" "}
                  cleared
                </p>
              </div>
              <ol className="mt-6 grid grid-cols-2 gap-y-7 sm:grid-cols-3 lg:grid-cols-6">
                {levels.map((level) => (
                  <Insert key={level.id} level={level} state={stateOf(level)} record={progress[level.id]} />
                ))}
              </ol>
            </section>
          );
        })}
      </div>
    </main>
  );
}
