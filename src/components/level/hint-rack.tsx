"use client";

import { ScanLine } from "lucide-react";
import { useEffect, useState } from "react";
import { PATTERNS, patternOf, tierOf } from "@/content/tiers";
import type { Level } from "@/content/types";
import { prefersReducedMotion, useReducedMotion } from "@/lib/client/motion";
import { play } from "@/lib/client/sound";
import { CLEAN_GLASS_BONUS, HINTS, HINT_ORDER, formatScore, hintPrice, type HintKind } from "@/lib/scoring";
import { inline } from "./prose";

/** Every technique except the warm-up's, which is not one. */
const BOARD = PATTERNS.filter((p) => p.id !== "basics");

/**
 * The pattern board: one lamp per technique. Buying the Pattern Lamp sends a
 * light chasing around the board until it settles on the right one.
 */
function PatternBoard({ level, animate: wantsChase }: { level: Level; animate: boolean }) {
  const target = BOARD.findIndex((p) => p.id === level.pattern);
  // With motion turned down the answer is lit at once, with no chase.
  const animate = !useReducedMotion() && wantsChase;
  const [lit, setLit] = useState<number | null>(animate ? null : target);
  const [settled, setSettled] = useState(!animate);

  useEffect(() => {
    if (!animate) return;
    // A fixed route that visits lamps all over the board, then lands on the answer.
    const route = Array.from({ length: 16 }, (_, i) => (target + 4 + i * 7) % BOARD.length).filter((i) => i !== target);
    route.push(target);
    const timers = route.map((index, step) =>
      window.setTimeout(
        () => {
          setLit(index);
          play("lamp", step);
          if (step === route.length - 1) {
            setSettled(true);
            play("coin");
          }
        },
        // The chase slows down as it comes in to land.
        step * 85 + step * step * 6,
      ),
    );
    return () => timers.forEach(window.clearTimeout);
  }, [animate, target]);

  const pattern = patternOf(level.pattern);
  // A First Ball level has no technique to find on the board, only the idea it teaches.
  if (target < 0) {
    return (
      <p className={`text-[1.0625rem] font-medium ${wantsChase ? "rise" : ""}`}>
        <strong className="condensed uppercase tracking-wide">{pattern.name}.</strong> {pattern.gist}
      </p>
    );
  }
  return (
    <div>
      <ul className="grid grid-cols-3 gap-x-2 gap-y-2.5 sm:grid-cols-5">
        {BOARD.map((p, i) => (
          <li key={p.id} className="flex flex-col items-center gap-1 text-center">
            <span className="lamp lamp-sun size-6" data-lit={lit === i} />
            <span className={`label text-[0.75rem] leading-tight ${lit === i && settled ? "text-ink" : "text-ink-soft"}`}>{p.name}</span>
          </li>
        ))}
      </ul>
      <p aria-live="polite" className={`mt-4 min-h-12 text-[1.0625rem] font-medium ${settled ? "rise" : "invisible"}`}>
        <strong className="condensed uppercase tracking-wide">{pattern.name}.</strong> {pattern.gist}
      </p>
    </div>
  );
}

interface HintRackProps {
  level: Level;
  bought: HintKind[];
  /** The hint bought a moment ago, which gets its reveal animation. */
  fresh: HintKind | null;
  busy: boolean;
  /** Why the last purchase did not go through, shown where the player is looking. */
  error: string | null;
  /** Hints cost nothing: on First Ball, and in practice. */
  free?: boolean;
  /** Practice mode, where nothing is scored at all. */
  practice?: boolean;
  onBuy: (kind: HintKind) => void;
  onOpenXray: () => void;
}

/** Four hints for sale. The button states the price, and one press buys the hint and opens it. */
export function HintRack({ level, bought, fresh, busy, error, free = false, practice = false, onBuy, onOpenXray }: HintRackProps) {
  // The hint whose button was pressed last, so its lamp can flash while the purchase is on its way.
  const [asked, setAsked] = useState<HintKind | null>(null);
  const base = tierOf(level.tier).base;

  // A hint that was just bought opens below its row, which can be off the bottom of the panel.
  useEffect(() => {
    if (!fresh) return;
    document.getElementById(`hint-${fresh}`)?.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [fresh]);

  return (
    <div>
      <p className="text-ink-soft">
        {practice
          ? "Every hint is free in practice. Try the level on your own first, then open whatever helps."
          : free
            ? `Hints are free on First Ball. Clear a level without one and you still earn a ${formatScore(base * CLEAN_GLASS_BONUS)} bonus.`
            : `Each hint takes a cut of this level's ${formatScore(base)}. Clear the level with none and you keep a ${formatScore(base * CLEAN_GLASS_BONUS)} bonus.`}
      </p>
      <p role="alert" className={`mt-3 font-semibold text-flame-700 ${error ? "" : "hidden"}`}>
        {error}
      </p>
      <ul className="mt-4 space-y-3">
        {HINT_ORDER.map((kind) => {
          const owned = bought.includes(kind);
          const buying = busy && asked === kind;
          const price = hintPrice(level, kind);
          const cost = formatScore(price);
          return (
            <li key={kind} id={`hint-${kind}`} className="scroll-mb-4 rounded-xl border-2 border-ink bg-white">
              <div className="flex items-center gap-3 px-3.5 py-3">
                <span className="lamp lamp-sun size-7" data-lit={owned} data-flash={buying} />
                <div className="min-w-0 flex-1">
                  <h3 className="condensed text-lg leading-tight font-extrabold uppercase tracking-wide">{HINTS[kind].name}</h3>
                  <p className="text-[0.9375rem] leading-snug text-ink-soft">{HINTS[kind].pitch}</p>
                </div>
                {owned ? (
                  <span className="label text-jade-700">{free ? "Open" : "Paid"}</span>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    className="btn btn-sm btn-cream"
                    aria-label={free ? `Open the ${HINTS[kind].name}, free` : `Buy the ${HINTS[kind].name} for ${cost}`}
                    onClick={() => {
                      setAsked(kind);
                      onBuy(kind);
                    }}
                  >
                    {buying ? "Opening" : free ? "Open, free" : `Buy for ${cost}`}
                  </button>
                )}
              </div>

              {owned && (
                <div className="border-t-2 border-ink/15 px-3.5 py-3.5">
                  {kind === "nudge" && <p className={`text-[1.0625rem] font-medium ${fresh === kind ? "rise" : ""}`}>{inline(level.hints.nudge)}</p>}
                  {kind === "pattern" && <PatternBoard level={level} animate={fresh === kind} />}
                  {kind === "xray" && (
                    <div className="relative overflow-hidden">
                      {fresh === kind && (
                        <span
                          aria-hidden
                          className="pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-cabinet-300/70 to-transparent"
                          style={{ animation: "scan 900ms var(--ease-out-expo) both" }}
                        />
                      )}
                      <button type="button" className="btn btn-sun btn-sm" onClick={onOpenXray}>
                        <ScanLine size={16} strokeWidth={2.5} aria-hidden />
                        Watch the X-ray
                      </button>
                    </div>
                  )}
                  {kind === "blueprint" && (
                    <ol className="list-decimal space-y-2 pl-5 text-[1.0625rem] font-medium marker:font-extrabold marker:text-flame-600">
                      {level.hints.blueprint.map((step, i) => (
                        <li key={i} className={fresh === kind ? "rise" : ""} style={fresh === kind ? { animationDelay: `${i * 260}ms` } : undefined}>
                          {inline(step)}
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
