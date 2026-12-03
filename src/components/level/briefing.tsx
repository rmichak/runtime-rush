"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useCallback, type CSSProperties } from "react";
import { numberOf } from "@/content/levels";
import { tierOf } from "@/content/tiers";
import { prefersReducedMotion } from "@/lib/client/motion";
import type { Level } from "@/content/types";
import { BALL_SAVE_SECONDS, FLOOR, drainSeconds, formatClock, formatScore, isWarmup } from "@/lib/scoring";
import type { LevelRecord } from "@/lib/types";
import { Dmd, type DmdDraw } from "../dmd";
import { SoundToggle } from "../top-rail";
import { ZONE_KEY, ZONE_LAMP } from "../zone";
import { PrepPanel } from "./prep-panel";

interface BriefingProps {
  level: Level;
  /** The player's best on this level, if they have cleared it before. */
  record?: LevelRecord;
  launching: boolean;
  /** Set when the last launch failed. */
  error: string | null;
  onLaunch: () => void;
}

/**
 * The ball is in the plunger lane. Nothing is timed yet, so this is where a
 * player reads up. The problem itself is only shown once they launch.
 */
export function Briefing({ level, record, launching, error, onLaunch }: BriefingProps) {
  const tier = tierOf(level.tier);
  const number = numberOf(level);
  const warmup = isWarmup(level);
  const hidden = level.tests.filter((test) => test.hidden).length;
  const drainMinutes = Math.round(drainSeconds(level.parSeconds) / 60);

  const draw = useCallback<DmdDraw>(
    (b, time) => {
      b.text("BALL READY", 2, 0, { shade: prefersReducedMotion() || Math.floor(time / 600) % 2 === 0 ? 3 : 2 });
      b.text(warmup ? "NO CLOCK" : "CLOCK STOPPED", 2, 9, { shade: 2 });
      b.right(formatScore(tier.base), b.cols - 3, 1, { scale: 2 });
    },
    [tier.base, warmup],
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b-2 border-ink bg-cabinet-900">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-2.5">
          <Link href="/play" className="label flex items-center gap-1.5 rounded-full py-2 pr-2 text-cabinet-200 transition-colors hover:text-sun-400">
            <ArrowLeft size={17} strokeWidth={3} aria-hidden />
            Playfield
          </Link>
          <div className="flex min-w-0 items-center gap-3">
            <span className={`lamp size-9 ${ZONE_LAMP[level.tier]}`} data-lit={Boolean(record)} data-flash={!record}>
              <span className="display text-sm">{number}</span>
            </span>
            <div className="min-w-0">
              <h1 className="heading truncate text-xl sm:text-2xl">{level.title}</h1>
              <p className="label text-[0.75rem] text-cabinet-200">
                {tier.name} · {tier.difficulty}
              </p>
            </div>
          </div>
          <div className="order-last w-full sm:order-none sm:ml-auto sm:w-[26.125rem] xl:w-[31.125rem]">
            <Dmd cols={160} rows={16} draw={draw} label={`Ball ready. The clock is stopped. This level is worth up to ${formatScore(tier.base)}.`} />
          </div>
          <div className="ml-auto flex items-center sm:ml-0">
            <SoundToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 items-start gap-6 px-4 py-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:py-10">
        <section
          className="apron apron-keyed px-6 py-7 sm:px-8 lg:sticky lg:top-6"
          style={{ "--key": ZONE_KEY[level.tier] } as CSSProperties}
          aria-labelledby="launch-heading"
        >
          <h2 id="launch-heading" className="display text-[clamp(1.7rem,4vw,2.25rem)] text-sun-400">
            Ready when you are
          </h2>
          <p className="mt-3 text-xl leading-snug text-cream-50">{level.blurb}</p>
          <p className="mt-3 text-cabinet-200">
            {warmup
              ? "Nothing on First Ball is timed, and every hint is free. The lesson and the task appear when you launch."
              : "Nothing is timed on this screen. The full problem appears when you launch, and that is when the clock starts."}
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-y-2 border-cabinet-700 py-5">
            <div>
              <dt className="label text-cabinet-200">Worth up to</dt>
              <dd className="tabular condensed text-2xl font-extrabold text-sun-400">{formatScore(tier.base)}</dd>
            </div>
            <div>
              <dt className="label text-cabinet-200">Targets</dt>
              <dd className="tabular condensed text-2xl font-extrabold">
                {level.tests.length}
                <span className="ml-2 text-base font-semibold text-cabinet-200">{hidden} hidden</span>
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="label text-cabinet-200">The clock</dt>
              <dd className="mt-0.5 text-[1.0625rem] text-cream-50">
                {warmup ? (
                  "There is none. The level is worth its full value however long you take, and a missed submit costs nothing."
                ) : (
                  <>
                    Full value for the first {BALL_SAVE_SECONDS} seconds, then it drains to {formatScore(tier.base * FLOOR)} over about{" "}
                    {drainMinutes} minutes.
                  </>
                )}
              </dd>
            </div>
            {record && (
              <div className="col-span-2">
                <dt className="label text-cabinet-200">Your best so far</dt>
                <dd className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="tabular condensed text-2xl font-extrabold">{formatScore(record.best)}</span>
                  <span className="flex items-center gap-1" role="img" aria-label={`${record.lamps} of 3 lamps`}>
                    {[1, 2, 3].map((n) => (
                      <span key={n} className="lamp lamp-sun size-3.5" data-lit={record.lamps >= n} />
                    ))}
                  </span>
                  <span className="tabular text-cabinet-200">in {formatClock(record.bestSeconds)}</span>
                </dd>
              </div>
            )}
          </dl>

          <p role="alert" className={`mt-4 font-semibold text-flame-400 ${error ? "" : "hidden"}`}>
            {error}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <button type="button" className="btn btn-sun w-full py-4 text-lg sm:w-auto sm:px-12" onClick={onLaunch} disabled={launching}>
              {launching ? "Launching" : record ? "Launch again" : "Launch the ball"}
            </button>
            {!warmup && (
              <Link href={`/practice/${level.id}`} className="font-semibold text-cream-50 underline decoration-cream-50/40 underline-offset-4 hover:decoration-cream-50">
                Practise it first, unscored
              </Link>
            )}
          </div>
        </section>

        <section className="rule-card px-6 py-7 sm:px-8" aria-labelledby="prep-heading">
          <h2 id="prep-heading" className="display text-[clamp(1.5rem,3.6vw,2rem)]">
            Read up first
          </h2>
          <div className="mt-3">
            <PrepPanel
              level={level}
              techniqueOpen={Boolean(record)}
              intro="What this level expects you to know already. Open anything that feels shaky. Take as long as you like."
            />
          </div>
        </section>
      </main>
    </div>
  );
}
