"use client";

import { ScanLine } from "lucide-react";
import { useEffect, useState } from "react";
import { PATTERNS, patternOf, tierOf } from "@/content/tiers";
import type { Level } from "@/content/types";
import { useReducedMotion } from "@/lib/client/motion";
import { play } from "@/lib/client/sound";
import { HINTS, HINT_ORDER, formatScore, hintCost, type HintKind } from "@/lib/scoring";
import { inline } from "./prose";

/**
 * The pattern board: one lamp per technique. Buying the Pattern Lamp sends a
 * light chasing around the board until it settles on the right one.
 */
function PatternBoard({ level, animate: wantsChase }: { level: Level; animate: boolean }) {
  const target = PATTERNS.findIndex((p) => p.id === level.pattern);
  // With motion turned down the answer is lit at once, with no chase.
  const animate = !useReducedMotion() && wantsChase;
  const [lit, setLit] = useState<number | null>(animate ? null : target);
  const [settled, setSettled] = useState(!animate);

  useEffect(() => {
    if (!animate) return;
    // A fixed route that visits lamps all over the board, then lands on the answer.
    const route = Array.from({ length: 16 }, (_, i) => (target + 4 + i * 7) % PATTERNS.length).filter((i) => i !== target);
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
  return (
    <div>
      <ul className="grid grid-cols-3 gap-x-2 gap-y-2.5 sm:grid-cols-5">
        {PATTERNS.map((p, i) => (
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
  onBuy: (kind: HintKind) => void;
  onOpenXray: () => void;
}

/** Four hints for sale. The first press arms a hint and shows its price; the second spends the points. */
export function HintRack({ level, bought, fresh, busy, onBuy, onOpenXray }: HintRackProps) {
  const [armed, setArmed] = useState<HintKind | null>(null);
  const base = tierOf(level.tier).base;

  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(null), 5000);
    return () => window.clearTimeout(timer);
  }, [armed]);

  return (
    <div>
      <p className="text-ink-soft">
        Each hint takes a cut of this level&apos;s {formatScore(base)}. Clear the level with none and you keep a{" "}
        {formatScore(base * 0.1)} bonus.
      </p>
      <ul className="mt-4 space-y-3">
        {HINT_ORDER.map((kind) => {
          const owned = bought.includes(kind);
          const isArmed = armed === kind;
          const cost = formatScore(hintCost(base, kind));
          return (
            <li key={kind} className="rounded-xl border-2 border-ink bg-white">
              <div className="flex items-center gap-3 px-3.5 py-3">
                <span className="lamp lamp-sun size-7" data-lit={owned} data-flash={isArmed} />
                <div className="min-w-0 flex-1">
                  <h3 className="condensed text-lg leading-tight font-extrabold uppercase tracking-wide">{HINTS[kind].name}</h3>
                  <p className="text-[0.9375rem] leading-snug text-ink-soft">{HINTS[kind].pitch}</p>
                </div>
                {owned ? (
                  <span className="label text-jade-700">Paid</span>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    className={`btn btn-sm ${isArmed ? "btn-flame" : "btn-cream"}`}
                    aria-label={isArmed ? `Spend ${cost} on the ${HINTS[kind].name}` : `Buy the ${HINTS[kind].name} for ${cost}`}
                    onClick={() => {
                      if (isArmed) {
                        setArmed(null);
                        onBuy(kind);
                      } else {
                        setArmed(kind);
                        play("tick");
                      }
                    }}
                  >
                    {isArmed ? `Spend ${cost}` : `Buy for ${cost}`}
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
