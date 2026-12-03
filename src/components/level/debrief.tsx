"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { primerForPattern } from "@/content/primers";
import { patternOf } from "@/content/tiers";
import type { Level } from "@/content/types";
import { prefersReducedMotion } from "@/lib/client/motion";
import { play } from "@/lib/client/sound";
import { formatClock, formatScore, isWarmup, type ScoreSheet } from "@/lib/scoring";
import { Dmd, type DmdDraw } from "../dmd";
import { FilmViewer } from "../film";

/** What POST /api/attempt/clear returns. */
export interface ClearResult {
  sheet: ScoreSheet;
  previousBest: number | null;
  isBest: boolean;
  total: number;
  place: number;
  nextLevelId: string | null;
}

interface Line {
  label: string;
  amount: number;
  sign: "" | "+" | "-";
}

function tallyLines(sheet: ScoreSheet): Line[] {
  const lines: Line[] = [{ label: "HURRY-UP", amount: sheet.hurryUp, sign: "" }];
  if (sheet.hintCost) lines.push({ label: sheet.hints.length === 1 ? "1 HINT" : `${sheet.hints.length} HINTS`, amount: sheet.hintCost, sign: "-" });
  if (sheet.missCost) lines.push({ label: sheet.misses === 1 ? "1 MISS" : `${sheet.misses} MISSES`, amount: sheet.missCost, sign: "-" });
  if (sheet.skillShot) lines.push({ label: "SKILL SHOT", amount: sheet.skillShot, sign: "+" });
  if (sheet.cleanGlass) lines.push({ label: "CLEAN GLASS", amount: sheet.cleanGlass, sign: "+" });
  return lines;
}

const LINE_MS = 950;
const COUNT_MS = 1400;

/**
 * The end-of-ball bonus count. The display reads each line of the score sheet
 * in turn, then counts the total up, the way a machine pays out a bonus.
 */
function BonusCount({ sheet, onDone }: { sheet: ScoreSheet; onDone: () => void }) {
  const lines = useMemo(() => tallyLines(sheet), [sheet]);
  const startRef = useRef<number | null>(null);
  const spokenRef = useRef(-1);
  const doneRef = useRef(false);

  const draw = useCallback<DmdDraw>(
    (b, time) => {
      const still = prefersReducedMotion();
      startRef.current ??= time;
      const t = still ? Infinity : time - startRef.current;
      const step = Math.floor(t / LINE_MS);
      if (step < lines.length) {
        const line = lines[step];
        if (spokenRef.current !== step) {
          spokenRef.current = step;
          play("bonus", step);
        }
        b.center(line.label, 3, { shade: 2 });
        b.center(`${line.sign}${formatScore(line.amount)}`, 14, { scale: 2 });
        return;
      }
      const into = t - lines.length * LINE_MS;
      const share = Math.min(1, into / COUNT_MS);
      // Ease out, and keep the trailing zero a real score always has.
      const shown = Math.round((sheet.total * (1 - (1 - share) ** 3)) / 10) * 10;
      b.center("TOTAL", 3, { shade: 2 });
      b.center(formatScore(shown), 14, { scale: 2, shade: share >= 1 && !still && Math.floor(into / 320) % 2 === 1 ? 2 : 3 });
      if (share >= 1 && !doneRef.current) {
        doneRef.current = true;
        onDone();
      }
    },
    [lines, sheet.total, onDone],
  );

  return <Dmd cols={128} rows={32} draw={draw} label={`Bonus count. Total for this level: ${formatScore(sheet.total)}.`} />;
}

interface DebriefProps {
  level: Level;
  result: ClearResult;
  onReplay: () => void;
}

const VERDICT = { 3: "Jackpot", 2: "Nice shot", 1: "Cleared" } as const;

/** What a practice solve looks like: no score, the lesson, and the way back. */
export function PracticeDone({ level, seconds, solves, onAgain }: { level: Level; seconds: number; solves: number | null; onAgain: () => void }) {
  const primaryRef = useRef<HTMLAnchorElement>(null);
  const pattern = patternOf(level.pattern);
  const primer = primerForPattern(level.pattern);
  useEffect(() => {
    primaryRef.current?.focus();
  }, []);
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="practice-title" className="fixed inset-0 z-50 overflow-y-auto bg-cabinet-950/95">
      <div className="sunburst pointer-events-none absolute inset-x-0 top-0 h-[30rem]" aria-hidden />
      <div className="relative mx-auto max-w-3xl px-4 py-10 sm:py-14">
        <h2 id="practice-title" className="lettering pop -rotate-2 text-center text-[clamp(2.6rem,9vw,4.25rem)]">
          Solved
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-center text-lg text-cream-50">
          Every target went down in {formatClock(seconds)}.{" "}
          {solves === null ? "" : solves === 1 ? "That is your first practice solve of this one." : `You have solved this one ${solves} times in practice.`} Practice is
          never scored, so the high-score table is unchanged.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-4">
          <Link ref={primaryRef} href="/practice" className="btn btn-sun px-8 text-base" onClick={() => play("coin")}>
            Pick another
          </Link>
          <button type="button" className="btn" onClick={onAgain}>
            Practice this again
          </button>
          <Link href={`/play/${level.id}`} className="link font-semibold">
            Play it for score
          </Link>
        </div>

        <article className="rule-card mt-12 px-6 py-8 sm:px-9">
          <h3 className="display text-2xl">Why it works</h3>
          <p className="mt-3 text-[1.0625rem]">{level.debrief.summary}</p>
          <dl className="mt-6 grid gap-x-8 gap-y-4 border-y-2 border-ink/15 py-5 sm:grid-cols-3">
            <div>
              <dt className="label text-ink-soft">Pattern</dt>
              <dd className="condensed text-lg font-extrabold uppercase tracking-wide">{pattern.name}</dd>
              {primer && (
                <dd className="mt-0.5">
                  <Link
                    href={`/manual/${primer.id}`}
                    target="_blank"
                    className="text-[0.9375rem] font-semibold text-ink underline decoration-ink/40 underline-offset-4 hover:decoration-ink"
                  >
                    Read the manual page
                    <span className="sr-only"> on {primer.title} (opens in a new tab)</span>
                  </Link>
                </dd>
              )}
            </div>
            <div>
              <dt className="label text-ink-soft">Time</dt>
              <dd className="font-mono text-lg font-semibold">{level.debrief.time}</dd>
            </div>
            <div>
              <dt className="label text-ink-soft">Extra space</dt>
              <dd className="font-mono text-lg font-semibold">{level.debrief.space}</dd>
            </div>
          </dl>
          <h3 className="heading mt-6 text-xl">{isWarmup(level) ? "What you can do now" : "In the interview"}</h3>
          <p className="mt-2 text-[1.0625rem]">{level.debrief.interviewTip}</p>
        </article>
      </div>
    </div>
  );
}

/** Takes over the screen when a level is cleared: the payout, then what to learn from it. */
export function Debrief({ level, result, onReplay }: DebriefProps) {
  const { sheet } = result;
  const [counted, setCounted] = useState(false);
  const primaryRef = useRef<HTMLAnchorElement>(null);
  const pattern = patternOf(level.pattern);
  const primer = primerForPattern(level.pattern);
  const xray = useMemo(() => level.xray(), [level]);
  const finish = useCallback(() => setCounted(true), []);

  useEffect(() => {
    primaryRef.current?.focus();
  }, []);

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="debrief-title" className="fixed inset-0 z-50 overflow-y-auto bg-cabinet-950/95">
      <div className="sunburst sunburst-high pointer-events-none absolute inset-x-0 top-0 h-[36rem]" aria-hidden />
      <div className="relative mx-auto max-w-3xl px-4 py-10 sm:py-14">
        <h2 id="debrief-title" className="lettering lettering-sun pop -rotate-2 text-center text-[clamp(2.8rem,10vw,5rem)]">
          {VERDICT[sheet.lamps]}
        </h2>

        <div className="mx-auto mt-9 max-w-[33.125rem]">
          <BonusCount sheet={sheet} onDone={finish} />
        </div>

        <div className="mt-6 flex items-center justify-center gap-3" role="img" aria-label={`${sheet.lamps} of 3 lamps lit`}>
          {[1, 2, 3].map((n) => (
            <span key={n} className="lamp lamp-sun size-9" data-lit={counted && sheet.lamps >= n} style={{ transitionDelay: `${n * 140}ms` }} />
          ))}
        </div>

        <dl className="mx-auto mt-7 grid max-w-xl grid-cols-3 gap-4 text-center">
          <div>
            <dt className="label text-cabinet-200">Your time</dt>
            <dd className="tabular condensed text-2xl font-extrabold">{formatClock(sheet.elapsedSeconds)}</dd>
          </div>
          <div>
            <dt className="label text-cabinet-200">{result.isBest ? (result.previousBest === null ? "First clear" : "New best") : "Your best"}</dt>
            <dd className={`tabular condensed text-2xl font-extrabold ${result.isBest ? "text-sun-400" : ""}`}>
              {formatScore(result.isBest ? sheet.total : (result.previousBest ?? sheet.total))}
            </dd>
          </div>
          <div>
            <dt className="label text-cabinet-200">Table place</dt>
            <dd className="tabular condensed text-2xl font-extrabold">{result.place}</dd>
          </div>
        </dl>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-4">
          {result.nextLevelId ? (
            <Link ref={primaryRef} href={`/play/${result.nextLevelId}`} className="btn btn-sun px-8 text-base" onClick={() => play("coin")}>
              Next level
            </Link>
          ) : (
            <Link ref={primaryRef} href="/scores" className="btn btn-sun px-8 text-base">
              See the high scores
            </Link>
          )}
          <button type="button" className="btn" onClick={onReplay}>
            Replay for a better score
          </button>
          <Link href="/play" className="link font-semibold">
            Back to the playfield
          </Link>
        </div>

        <article className="rule-card mt-12 px-6 py-8 sm:px-9">
          <h3 className="display text-2xl">Why it works</h3>
          <p className="mt-3 text-[1.0625rem]">{level.debrief.summary}</p>

          <dl className="mt-6 grid gap-x-8 gap-y-4 border-y-2 border-ink/15 py-5 sm:grid-cols-3">
            <div>
              <dt className="label text-ink-soft">Pattern</dt>
              <dd className="condensed text-lg font-extrabold uppercase tracking-wide">{pattern.name}</dd>
              {primer && (
                <dd className="mt-0.5">
                  <Link
                    href={`/manual/${primer.id}`}
                    target="_blank"
                    className="text-[0.9375rem] font-semibold text-ink underline decoration-ink/40 underline-offset-4 hover:decoration-ink"
                  >
                    Read the manual page
                    <span className="sr-only"> on {primer.title} (opens in a new tab)</span>
                  </Link>
                </dd>
              )}
            </div>
            <div>
              <dt className="label text-ink-soft">Time</dt>
              <dd className="font-mono text-lg font-semibold">{level.debrief.time}</dd>
            </div>
            <div>
              <dt className="label text-ink-soft">Extra space</dt>
              <dd className="font-mono text-lg font-semibold">{level.debrief.space}</dd>
            </div>
          </dl>

          <h3 className="heading mt-6 text-xl">{isWarmup(level) ? "What you can do now" : "In the interview"}</h3>
          <p className="mt-2 text-[1.0625rem]">{level.debrief.interviewTip}</p>

          <details className="mt-7 border-t-2 border-ink/15 pt-5">
            <summary className="condensed cursor-pointer text-lg font-extrabold uppercase tracking-wide">
              Watch the X-ray, free now that you have cleared it
            </summary>
            <div className="mt-5">
              <FilmViewer frames={xray} name={`X-ray of ${level.title}`} />
            </div>
          </details>
        </article>
      </div>
    </div>
  );
}
