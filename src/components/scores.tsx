"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { LEVELS } from "@/content/levels";
import { api } from "@/lib/client/api";
import { prefersReducedMotion } from "@/lib/client/motion";
import { formatScore, rankTitle } from "@/lib/scoring";
import type { LeaderboardRow } from "@/lib/types";
import { Dmd, type DmdDraw } from "./dmd";
import { useSession } from "./session";

interface Table {
  rows: LeaderboardRow[];
  players: number;
  me: LeaderboardRow | null;
}

/** The champion's name and score on the big display, the way a machine shows off its high score. */
function ChampionDisplay({ champion }: { champion: LeaderboardRow | null }) {
  const draw = useCallback<DmdDraw>(
    (b, time) => {
      const still = prefersReducedMotion();
      b.center("GRAND CHAMPION", 1, { shade: 2 });
      if (!champion) {
        b.center("OPEN SEAT", 10, { scale: 2 });
        b.center("CLEAR A LEVEL TO TAKE IT", 25, { shade: 2 });
        return;
      }
      const name = champion.name.toUpperCase();
      const big = b.measure(name, 2) <= b.cols - 4;
      // The name and the score trade places every few seconds.
      const showScore = !still && Math.floor(time / 2600) % 2 === 1;
      if (showScore) b.center(formatScore(champion.score), 10, { scale: 2 });
      else b.center(name, big ? 10 : 13, { scale: big ? 2 : 1 });
      b.center(showScore ? name : formatScore(champion.score), 25, { shade: 2 });
    },
    [champion],
  );
  return (
    <Dmd
      cols={128}
      rows={32}
      draw={draw}
      label={champion ? `Grand champion: ${champion.name}, ${formatScore(champion.score)}` : "The grand champion seat is open."}
    />
  );
}

export function Scores() {
  const { me } = useSession();
  const [table, setTable] = useState<Table | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(
    () =>
      api<Table>("/api/leaderboard")
        .then(setTable)
        .catch(() => setFailed(true)),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const myId = me?.user?.id ?? null;
  const onTable = table?.rows.some((row) => row.id === myId) ?? false;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="grid items-end gap-x-10 gap-y-6 md:grid-cols-[1fr_26rem]">
        <div>
          <h1 className="lettering origin-left -rotate-2 text-[clamp(2.4rem,6vw,3.5rem)]">High scores</h1>
          <p className="mt-6 max-w-[48ch] text-lg text-cabinet-200">
            Your score is the sum of your best result on every level you have cleared. Replay a level faster, or with
            fewer hints, and the better result replaces the old one.
          </p>
        </div>
        <ChampionDisplay champion={table?.rows[0] ?? null} />
      </div>

      <div className="mt-10">
        {failed ? (
          <div className="apron p-7">
            <p className="text-lg">The table would not load.</p>
            <button
              type="button"
              className="btn btn-sun mt-4"
              onClick={() => {
                setFailed(false);
                void load();
              }}
            >
              Try again
            </button>
          </div>
        ) : table === null ? (
          <div className="apron min-h-64 p-7 text-cabinet-200" aria-busy="true">
            Reading the table
          </div>
        ) : table.rows.length === 0 ? (
          <div className="apron p-7 sm:p-9">
            <h2 className="display text-2xl text-sun-400">Nobody is on the table yet</h2>
            <p className="mt-3 max-w-[50ch] text-lg text-cabinet-200">
              The first player to clear a level takes the top spot. It only takes one FizzBuzz.
            </p>
            <Link href={`/play/${LEVELS[0].id}`} className="btn btn-sun mt-6">
              Play the first level
            </Link>
          </div>
        ) : (
          <div className="apron overflow-hidden">
            <table className="w-full border-collapse text-left">
              <caption className="sr-only">
                Top {table.rows.length} of {table.players} players by total score
              </caption>
              <thead>
                <tr className="label border-b-2 border-ink text-cabinet-200">
                  <th scope="col" className="w-14 py-3 pl-5 font-[inherit] sm:w-16 sm:pl-7">
                    Place
                  </th>
                  <th scope="col" className="px-3 py-3 font-[inherit]">
                    Player
                  </th>
                  <th scope="col" className="hidden px-3 py-3 font-[inherit] sm:table-cell">
                    Rank
                  </th>
                  <th scope="col" className="hidden px-3 py-3 text-right font-[inherit] sm:table-cell">
                    Cleared
                  </th>
                  <th scope="col" className="py-3 pr-5 text-right font-[inherit] sm:pr-7">
                    Score
                  </th>
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row) => {
                  const mine = row.id === myId;
                  return (
                    <tr key={row.id} className={`border-b-2 border-cabinet-700 last:border-0 ${mine ? "bg-cabinet-700" : ""}`}>
                      <td className={`display py-3 pl-5 text-xl sm:pl-7 ${row.place === 1 ? "text-sun-400" : row.place <= 3 ? "text-cream-50" : "text-cabinet-300"}`}>
                        {row.place}
                      </td>
                      <td className="condensed max-w-0 px-3 py-3 text-lg font-extrabold uppercase tracking-wide sm:text-xl">
                        {/* The name gives way on a narrow screen. The badge never does. */}
                        <span className="flex items-center gap-2.5">
                          <span className="truncate">{row.name}</span>
                          {mine && <span className="label shrink-0 rounded-full bg-sun-400 px-2 py-0.5 text-[0.75rem] text-ink">You</span>}
                        </span>
                      </td>
                      <td className="label hidden px-3 py-3 text-cabinet-200 sm:table-cell">{rankTitle(row.cleared, LEVELS.length)}</td>
                      <td className="tabular hidden px-3 py-3 text-right text-cabinet-200 sm:table-cell">
                        {row.cleared} of {LEVELS.length}
                      </td>
                      <td className={`tabular condensed py-3 pr-5 text-right text-xl font-extrabold sm:pr-7 ${row.place === 1 ? "text-sun-400" : ""}`}>
                        {formatScore(row.score)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {table && table.rows.length > 0 && (
          <p className="mt-5 text-cabinet-200">
            {table.me && !onTable ? (
              <>
                You are in place <strong className="tabular text-cream-50">{table.me.place}</strong> of {table.players} with{" "}
                <strong className="tabular text-cream-50">{formatScore(table.me.score)}</strong>.
              </>
            ) : me?.user && !table.me ? (
              <>
                You are not on the table yet.{" "}
                <Link href="/play" className="link">
                  Clear a level to get on it
                </Link>
                .
              </>
            ) : !me?.user && me !== null ? (
              <>
                <Link href="/#start" className="link">
                  Pick a callsign
                </Link>{" "}
                to put your own name up here.
              </>
            ) : (
              <>
                {table.players} {table.players === 1 ? "player" : "players"} on the table.
              </>
            )}
          </p>
        )}
      </div>
    </main>
  );
}
