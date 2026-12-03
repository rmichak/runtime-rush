"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { LEVELS } from "@/content/levels";
import { api } from "@/lib/client/api";
import { prefersReducedMotion as reducedMotion, useReducedMotion } from "@/lib/client/motion";
import { HINTS, HINT_ORDER, formatClock, formatScore, roundScore } from "@/lib/scoring";
import type { LeaderboardRow } from "@/lib/types";
import { Dmd, type DmdBuffer, type DmdDraw } from "./dmd";
import { FilmLoop } from "./film";
import { Target, type TargetState } from "./level/target";

/** Hides everything right of the wipe line, so a scene sweeps in from the left. */
function wipe(buffer: DmdBuffer, progress: number) {
  if (progress >= 1) return;
  const edge = Math.floor(buffer.cols * progress);
  for (let y = 0; y < buffer.rows; y++) for (let x = edge; x < buffer.cols; x++) buffer.set(x, y, 0);
  for (let y = 0; y < buffer.rows; y++) buffer.set(edge, y, 2);
}

const SCENE_MS = 4400;

/**
 * Attract mode: what the machine shows while nobody is playing. It cycles the
 * pitch, and the first scene is the product itself, a score draining live.
 */
export function AttractDisplay({ champion }: { champion: LeaderboardRow | null }) {
  const draw = useCallback<DmdDraw>(
    (b, time) => {
      const still = reducedMotion();
      const scene = still ? 0 : Math.floor(time / SCENE_MS) % 5;
      const t = still ? 2000 : time % SCENE_MS;

      if (scene === 0) {
        const value = roundScore(100_000 - t * 3.9);
        b.text("HURRY-UP", 2, 1, { shade: 2 });
        b.right(formatClock(20 + t / 1000), 125, 1, { shade: 2 });
        b.center(formatScore(value), 11, { scale: 2 });
        b.center("SOLVE FAST BANK MORE", 25, { shade: 2 });
      } else if (scene === 1) {
        b.center(`${LEVELS.length} LEVELS`, 3, { scale: 2 });
        b.center("FIZZBUZZ TO N-QUEENS", 22, { shade: 2 });
      } else if (scene === 2) {
        b.center("NEED A NUDGE?", 2, { shade: 2 });
        b.center("HINTS COST", 12, { scale: 2 });
      } else if (scene === 3) {
        b.center("GRAND CHAMPION", 1, { shade: 2 });
        if (champion) {
          const name = champion.name.toUpperCase();
          const big = b.measure(name, 2) <= 124;
          b.center(name, big ? 10 : 13, { scale: big ? 2 : 1 });
          b.center(formatScore(champion.score), 25, { shade: 2 });
        } else {
          b.center("OPEN SEAT", 10, { scale: 2 });
          b.center("TAKE THE TOP SPOT", 25, { shade: 2 });
        }
      } else {
        b.center("PICK A CALLSIGN", 2, { shade: 2 });
        if (t % 900 < 600) b.center("PRESS START", 13, { scale: 2 });
      }
      if (!still) wipe(b, t / 380);
    },
    [champion],
  );

  return (
    <Dmd
      cols={128}
      rows={32}
      draw={draw}
      label={`Display cycling the pitch: a hurry-up score draining from 100,000, ${LEVELS.length} levels from your first line of code to expert, hints cost points, the grand champion, press start.`}
    />
  );
}

/** A small display that drains from full to the floor and starts over. */
export function MiniHurryUp() {
  const draw = useCallback<DmdDraw>((b, time) => {
    const cycle = 9000;
    const t = reducedMotion() ? 3000 : time % cycle;
    if (t < 1400) {
      b.center("BALL SAVED", 4, { shade: t % 500 < 300 ? 3 : 1 });
      return;
    }
    const share = Math.max(0.25, 1 - ((t - 1400) / 6200) * 0.75);
    b.center(formatScore(roundScore(100_000 * share)), 1, { scale: 2 });
  }, []);
  // The display takes its width from its container, so it gets one here: its slot shrinks to fit otherwise.
  return (
    <div className="w-[17rem] max-w-full">
      <Dmd cols={84} rows={16} draw={draw} label="A hurry-up value draining from 100,000 down to 25,000." />
    </div>
  );
}

/** Five targets dropping one after another, on a loop. */
export function MiniTargets() {
  const still = useReducedMotion();
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (still) return;
    const timer = window.setInterval(() => setCount((n) => (n >= 7 ? 0 : n + 1)), 620);
    return () => window.clearInterval(timer);
  }, [still]);
  // With motion turned down, show the bank part-way through instead of animating it.
  const down = still ? 3 : count;
  return (
    <div className="flex gap-2" aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => {
        const state: TargetState = i < down ? "down" : "up";
        return <Target key={i} state={state} face={String(i + 1)} hidden={i > 2} />;
      })}
    </div>
  );
}

export function HintPrices() {
  return (
    <ul className="space-y-2">
      {HINT_ORDER.map((kind, i) => (
        <li key={kind} className="flex items-center gap-2.5">
          <span className="lamp lamp-sun size-4" data-lit={i === 0} />
          <span className="condensed font-extrabold uppercase tracking-wide">{HINTS[kind].name}</span>
          <span className="tabular ml-auto font-mono text-sm font-semibold text-flame-700">{Math.round(HINTS[kind].cost * 100)}%</span>
        </li>
      ))}
    </ul>
  );
}

/** A looping clip of a real level's X-ray. */
export function MiniFilm() {
  const frames = useMemo(
    () =>
      LEVELS.find((level) => level.id === "reverse-string")!
        .xray()
        .slice(0, 6)
        .map((frame) => ({ ...frame, note: "" })),
    [],
  );
  return <FilmLoop frames={frames} />;
}

/** The top of the table, read live. Shows nothing invented: an empty table says so. */
export function HighScoreStrip() {
  const [rows, setRows] = useState<LeaderboardRow[] | null>(null);
  useEffect(() => {
    api<{ rows: LeaderboardRow[] }>("/api/leaderboard")
      .then((data) => setRows(data.rows.slice(0, 5)))
      .catch(() => setRows([]));
  }, []);

  if (rows === null) return <div className="min-h-40" aria-busy="true" />;
  if (rows.length === 0) {
    return (
      <p className="max-w-xl text-lg text-cabinet-200">
        Nobody has put up a score yet. Clear one level and the grand champion slot is yours until someone takes it.
      </p>
    );
  }
  return (
    <ol className="max-w-2xl">
      {rows.map((row) => (
        <li key={row.id} className="flex items-baseline gap-4 border-b-2 border-cabinet-600/60 py-2.5 last:border-0">
          <span className={`display w-9 text-xl ${row.place === 1 ? "text-sun-400" : "text-cabinet-300"}`}>{row.place}</span>
          <span className="condensed min-w-0 flex-1 truncate text-xl font-extrabold uppercase tracking-wide">{row.name}</span>
          <span className="label hidden text-cabinet-200 sm:inline">{row.cleared} cleared</span>
          <span className={`tabular condensed text-xl font-extrabold ${row.place === 1 ? "text-sun-400" : "text-cream-50"}`}>{formatScore(row.score)}</span>
        </li>
      ))}
      <li className="pt-4">
        <Link href="/scores" className="link">
          See the whole table
        </Link>
      </li>
    </ol>
  );
}

/** Fetches the leader once for the attract display. */
export function useChampion(): LeaderboardRow | null {
  const [champion, setChampion] = useState<LeaderboardRow | null>(null);
  useEffect(() => {
    api<{ rows: LeaderboardRow[] }>("/api/leaderboard")
      .then((data) => setChampion(data.rows[0] ?? null))
      .catch(() => undefined);
  }, []);
  return champion;
}
