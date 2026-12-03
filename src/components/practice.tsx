"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { useState } from "react";
import { LEVELS, tableOf } from "@/content/levels";
import { getTable } from "@/content/tables";
import { PATTERNS, TIERS, tierOf } from "@/content/tiers";
import type { Level, PatternId, TierId } from "@/content/types";
import { play } from "@/lib/client/sound";
import { CoinDoor } from "./coin-door";
import { useSession } from "./session";
import { ZONE_LAMP, ZONE_TEXT } from "./zone";

/**
 * Techniques in teaching order, each with the levels that use it, easiest
 * first. A technique sorts by its easiest level, so First Ball's comes first;
 * ties keep the order the game lists them in.
 */
const BY_PATTERN: { id: PatternId; name: string; gist: string; levels: Level[] }[] = PATTERNS.map((pattern) => ({
  ...pattern,
  levels: LEVELS.filter((level) => level.pattern === pattern.id).sort((a, b) => a.tier - b.tier),
}))
  .filter((group) => group.levels.length > 0)
  .sort((a, b) => a.levels[0].tier - b.levels[0].tier);

/**
 * Practice mode: every level, grouped by the technique it trains, with no
 * clock, no score and no locks. It is where a player drills one idea until it
 * sticks, or tries a side table before it opens.
 */
export function Practice() {
  const { me } = useSession();
  const [tier, setTier] = useState<TierId | "all">("all");

  if (me === null) return <main className="grid min-h-[60vh] place-items-center text-cabinet-200">Setting up the practice table</main>;

  const groups = BY_PATTERN.map((group) => ({ ...group, levels: group.levels.filter((level) => tier === "all" || level.tier === tier) })).filter(
    (group) => group.levels.length > 0,
  );

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <h1 className="lettering origin-left -rotate-2 text-[clamp(2.4rem,6vw,3.5rem)]">Practice</h1>
      <p className="mt-6 max-w-[60ch] text-lg text-cabinet-200">
        Every level, grouped by the technique it trains. No clock, no score, no locks, and every hint is free. Drill one idea until it sticks,
        then take it to the playfield for points.
      </p>

      {!me.user && (
        <div className="mt-8 max-w-lg">
          <CoinDoor next="/practice" />
        </div>
      )}

      <div role="group" aria-label="Show levels of one difficulty" className="mt-8 flex flex-wrap gap-2">
        {(["all", ...TIERS.map((t) => t.id)] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={tier === value}
            onClick={() => setTier(value)}
            className={`label rounded-full border-2 px-3.5 py-2 transition-colors ${
              tier === value ? "border-ink bg-sun-400 text-ink" : "border-cabinet-600 text-cabinet-200 hover:border-cabinet-300 hover:text-cream-50"
            }`}
          >
            {value === "all" ? "Every level" : tierOf(value).difficulty}
          </button>
        ))}
      </div>

      <div className="mt-8 space-y-10">
        {groups.map((group) => (
          <section key={group.id} aria-labelledby={`pattern-${group.id}`}>
            <h2 id={`pattern-${group.id}`} className="display text-2xl text-sun-400">
              {group.name}
            </h2>
            <p className="mt-1 text-cabinet-200">{group.gist}</p>
            <ul className="mt-4 border-t-2 border-cabinet-600/60">
              {group.levels.map((level) => {
                const solves = me.practice[level.id] ?? 0;
                const cleared = Boolean(me.progress[level.id]);
                const where = tableOf(level) === "main" ? tierOf(level.tier).name : getTable(tableOf(level)).name;
                return (
                  <li key={level.id} className="border-b-2 border-cabinet-600/60">
                    <Link
                      href={`/practice/${level.id}`}
                      onClick={() => play("coin")}
                      className="group grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-1 py-3.5 transition-colors hover:bg-cabinet-800/60 sm:px-3"
                    >
                      <span className={`lamp size-5 ${ZONE_LAMP[level.tier]}`} data-lit={cleared || solves > 0} aria-hidden />
                      <span className="min-w-0">
                        <span className="condensed block text-lg font-extrabold uppercase tracking-wide text-cream-50 group-hover:text-sun-400">
                          {level.title}
                        </span>
                        <span className="block text-[0.9375rem] text-cabinet-200">
                          <span className={ZONE_TEXT[level.tier]}>{tierOf(level.tier).difficulty}</span> · {where}
                          {solves > 0 && (
                            <>
                              {" "}
                              · <Check size={13} strokeWidth={3} aria-hidden className="inline align-[-0.1em]" /> solved {solves === 1 ? "once" : `${solves} times`}
                            </>
                          )}
                          {cleared && " · cleared for score"}
                        </span>
                      </span>
                      <ArrowRight size={18} strokeWidth={3} aria-hidden className="text-cabinet-300 group-hover:text-sun-400" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
