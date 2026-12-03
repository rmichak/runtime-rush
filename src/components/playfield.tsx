"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { useCallback, type CSSProperties } from "react";
import { LEVELS, levelsInTier, levelsOnTable, numberOf } from "@/content/levels";
import { SIDE_TABLES, getTable, type Table } from "@/content/tables";
import { ZONES, tierOf } from "@/content/tiers";
import type { Level } from "@/content/types";
import { continueLevel, isUnlocked, tableOpen } from "@/content/unlock";
import { prefersReducedMotion } from "@/lib/client/motion";
import { play } from "@/lib/client/sound";
import { formatClock, formatScore, rankTitle } from "@/lib/scoring";
import type { LevelRecord, Progress } from "@/lib/types";
import { CoinDoor } from "./coin-door";
import { Dmd, type DmdDraw } from "./dmd";
import { useSession } from "./session";
import { ZONE_KEY, ZONE_LAMP, ZONE_TEXT } from "./zone";

type LaneState = "cleared" | "next" | "open" | "locked";

/** One insert on the playfield: a level, as a lamp on its lane. */
function Insert({ level, state, record }: { level: Level; state: LaneState; record?: LevelRecord }) {
  const number = numberOf(level);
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
      <li className={`${shape} ${lane}`} aria-label={`Level ${number}, ${level.title}, ${tierOf(level.tier).difficulty}: locked`}>
        {body}
      </li>
    );
  }
  return (
    <li className={`relative ${lane}`}>
      <Link
        href={`/play/${level.id}`}
        onClick={() => play("coin")}
        aria-label={`Level ${number}, ${level.title}, ${tierOf(level.tier).difficulty}${state === "cleared" && record ? `: cleared, best ${formatScore(record.best)}` : state === "next" ? ": play next" : ""}`}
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

/** Every level on one table, as lamps on a lane. */
function Lane({ levels, stateOf, progress, columns }: { levels: Level[]; stateOf: (level: Level) => LaneState; progress: Progress; columns: string }) {
  return (
    <ol className={`mt-6 grid gap-y-7 ${columns}`}>
      {levels.map((level) => (
        <Insert key={level.id} level={level} state={stateOf(level)} record={progress[level.id]} />
      ))}
    </ol>
  );
}

const countCleared = (levels: Level[], progress: Progress) => levels.filter((level) => progress[level.id]).length;

/** For a player with nothing cleared yet: two ways in, one for people who have never written code. */
function StartHere() {
  const warmup = levelsOnTable("first-ball");
  const climb = levelsOnTable("main");
  return (
    <section aria-labelledby="start-here" className="mt-10">
      <h2 id="start-here" className="display text-2xl text-sun-400">
        Where do you want to start?
      </h2>
      <div className="mt-4 grid gap-5 md:grid-cols-2">
        {warmup.length > 0 && (
          <div className="apron apron-keyed flex flex-col px-6 py-6" style={{ "--key": ZONE_KEY[0] } as CSSProperties}>
            <h3 className="heading text-2xl">I have never written code</h3>
            <p className="mt-2 flex-1 text-[1.0625rem] text-cabinet-200">
              First Ball teaches one small idea per level, from your first line of code to writing a loop. Nothing is timed and every hint is
              free.
            </p>
            <Link href={`/play/${warmup[0].id}`} className="btn btn-sun mt-5 self-start" onClick={() => play("coin")}>
              Start First Ball
            </Link>
          </div>
        )}
        <div className="apron apron-keyed flex flex-col px-6 py-6" style={{ "--key": ZONE_KEY[1] } as CSSProperties}>
          <h3 className="heading text-2xl">I know some Python</h3>
          <p className="mt-2 flex-1 text-[1.0625rem] text-cabinet-200">
            The climb starts at {climb[0].title} and ends at {climb[climb.length - 1].title}. The clock runs, hints cost points, and eight side
            tables open once you clear Plunger Lane.
          </p>
          <Link href={`/play/${climb[0].id}`} className="btn btn-sun mt-5 self-start" onClick={() => play("coin")}>
            Start the climb
          </Link>
        </div>
      </div>
    </section>
  );
}

/** One side table: its own short lane, shut until Plunger Lane is cleared. */
function SideTable({ table, progress, stateOf }: { table: Table; progress: Progress; stateOf: (level: Level) => LaneState }) {
  const levels = levelsOnTable(table.id);
  const open = tableOpen(table.id, progress);
  const done = countCleared(levels, progress);
  return (
    <section
      aria-labelledby={`table-${table.id}`}
      className="apron apron-keyed px-5 py-6 sm:px-7"
      style={open && done > 0 ? ({ "--key": "var(--color-sun-400)" } as CSSProperties) : undefined}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 id={`table-${table.id}`} className={`display text-xl ${open ? "text-cream-50" : "text-cabinet-300"}`}>
          {table.name}
        </h3>
        <p className="label text-cabinet-200">
          <span className="tabular">
            {done} of {levels.length}
          </span>{" "}
          cleared
        </p>
      </div>
      <p className="mt-1 text-[0.9375rem] text-cabinet-200">{table.pitch}</p>
      <Lane levels={levels} stateOf={stateOf} progress={progress} columns="grid-cols-2 sm:grid-cols-3" />
    </section>
  );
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
          <h1 className="lettering origin-left -rotate-2 text-[clamp(2.4rem,6vw,3.5rem)]">The playfield is dark</h1>
          <p className="mt-6 max-w-[46ch] text-xl text-cabinet-200">
            Pick a callsign and the first lamp lights up. Brand new to code? First Ball starts from nothing. Already know some Python? The climb
            runs from FizzBuzz to N-Queens, and eight side tables open along the way.
          </p>
        </div>
        <CoinDoor />
      </main>
    );
  }

  const progress = me.progress;
  const cleared = Object.keys(progress).length;
  const allDone = LEVELS.every((level) => progress[level.id]);
  const next = allDone ? null : continueLevel(progress);
  const lamps = Object.values(progress).reduce((sum, record) => sum + record.lamps, 0);
  const rank = rankTitle(cleared, LEVELS.length);
  const warmup = levelsOnTable("first-ball");
  const onWarmup = cleared === 0 || countCleared(warmup, progress) > 0;
  const sideTables = SIDE_TABLES.filter((table) => levelsOnTable(table.id).length > 0);
  const sidesOpen = sideTables.length > 0 && tableOpen(sideTables[0].id, progress);

  const stateOf = (level: Level): LaneState => {
    if (progress[level.id]) return "cleared";
    if (level.id === next?.id) return "next";
    return isUnlocked(level, progress) ? "open" : "locked";
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div>
          <h1 className="lettering origin-left -rotate-2 text-[clamp(2.4rem,6vw,3.5rem)]">Playfield</h1>
          <p className="mt-6 max-w-[52ch] text-lg text-cabinet-200">
            {next
              ? "Lit lamps are cleared and can be replayed for a better score. The flashing lamp is your next level."
              : "Every lamp is lit. Replay any level to push your score higher."}{" "}
            <Link href="/practice" className="font-semibold text-cream-50 underline decoration-cream-50/40 underline-offset-4 hover:decoration-cream-50">
              Practice mode
            </Link>{" "}
            opens every level with no clock and no score.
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

      {cleared === 0 && <StartHere />}

      {warmup.length > 0 && (
        <details open={onWarmup} className="group mt-10">
          <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-4 gap-y-1 [&::-webkit-details-marker]:hidden">
            <h2 className="display text-2xl text-cream-50">{getTable("first-ball").name}</h2>
            <span className="label text-cabinet-200">
              Warm-up for brand-new programmers ·{" "}
              <span className="tabular">
                {countCleared(warmup, progress)} of {warmup.length}
              </span>{" "}
              cleared · <span className="underline decoration-cabinet-200/50 underline-offset-4 group-open:hidden">Show</span>
              <span className="hidden underline decoration-cabinet-200/50 underline-offset-4 group-open:inline">Hide</span>
            </span>
          </summary>
          <section
            aria-label={getTable("first-ball").name}
            className="apron apron-keyed mt-4 px-5 py-6 sm:px-7"
            style={{ "--key": ZONE_KEY[0] } as CSSProperties}
          >
            <p className="text-[0.9375rem] text-cabinet-200">{getTable("first-ball").pitch}</p>
            <Lane levels={warmup} stateOf={stateOf} progress={progress} columns="grid-cols-2 sm:grid-cols-5" />
          </section>
        </details>
      )}

      <h2 className="display mt-12 text-2xl text-cream-50">{getTable("main").name}</h2>
      <p className="mt-1 text-cabinet-200">{getTable("main").pitch}</p>
      <div className="mt-5 space-y-6">
        {ZONES.map((tier) => {
          const levels = levelsInTier(tier.id);
          const done = countCleared(levels, progress);
          const dark = done === 0 && !levels.some((level) => level.id === next?.id);
          return (
            <section
              key={tier.id}
              aria-labelledby={`zone-${tier.id}`}
              className="apron apron-keyed px-5 py-6 sm:px-7"
              // The pinstripe takes the zone's colour once the player has reached the zone.
              style={dark ? undefined : ({ "--key": ZONE_KEY[tier.id] } as CSSProperties)}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h3 id={`zone-${tier.id}`} className={`display text-2xl ${dark ? "text-cabinet-300" : ZONE_TEXT[tier.id]}`}>
                  {tier.name}
                </h3>
                <p className="label text-cabinet-200">
                  {tier.difficulty} · <span className="tabular">{formatScore(tier.base)}</span> a level ·{" "}
                  <span className="tabular">
                    {done} of {levels.length}
                  </span>{" "}
                  cleared
                </p>
              </div>
              <Lane levels={levels} stateOf={stateOf} progress={progress} columns="grid-cols-2 sm:grid-cols-3 lg:grid-cols-6" />
            </section>
          );
        })}
      </div>

      {sideTables.length > 0 && (
        <>
          <h2 className="display mt-12 text-2xl text-cream-50">Side tables</h2>
          <p className="mt-1 max-w-[62ch] text-cabinet-200">
            {sidesOpen
              ? "One topic each, cleared in order. They count toward your score like any other level. A lamp's colour shows its difficulty."
              : "One topic each, cleared in order. They open once every Plunger Lane level is cleared. Until then you can practise any of them unscored."}
          </p>
          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            {sideTables.map((table) => (
              <SideTable key={table.id} table={table} progress={progress} stateOf={stateOf} />
            ))}
          </div>
        </>
      )}
    </main>
  );
}
