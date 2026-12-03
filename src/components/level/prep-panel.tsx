"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { prepFor, techniquePageFor } from "@/content/prep";
import type { Level } from "@/content/types";
import { PrimerFold } from "../primer";

interface PrepPanelProps {
  level: Level;
  /** True once the Pattern Lamp is lit or the level is cleared: the technique page may be shown. */
  techniqueOpen: boolean;
  /** Shown above the list. The briefing and the in-level tab say different things here. */
  intro?: string;
}

/**
 * What to read for a level: the background it assumes. The page that teaches
 * the level's own technique stays shut until the player has paid for that
 * knowledge or earned it, so reading up never replaces a hint.
 */
export function PrepPanel({ level, techniqueOpen, intro }: PrepPanelProps) {
  const pages = prepFor(level);
  const technique = techniquePageFor(level);
  return (
    <div>
      <p className="text-ink-soft">
        {intro ?? "The background this level leans on. Reading is free, but the clock is running while you do it."}
      </p>
      <ul className="mt-4 space-y-3">
        {pages.map((primer) => (
          <li key={primer.id}>
            <PrimerFold primer={primer} />
          </li>
        ))}
        {technique && (
          <li>
            {techniqueOpen ? (
              <PrimerFold primer={technique} tag="The technique" />
            ) : (
              <p className="flex items-start gap-3 rounded-xl border-2 border-dashed border-ink/35 px-4 py-3 text-[0.9375rem] text-ink-soft">
                <Lock size={18} strokeWidth={2.75} aria-hidden className="mt-0.5 flex-none" />
                <span>
                  One more page covers the technique this level is built around. It opens here when you light the Pattern
                  Lamp or clear the level.
                </span>
              </p>
            )}
          </li>
        )}
      </ul>
      <p className="mt-5 text-[0.9375rem] text-ink-soft">
        Every page is in{" "}
        <Link href="/manual" target="_blank" className="font-semibold text-ink underline decoration-ink/40 underline-offset-4 hover:decoration-ink">
          the manual
        </Link>
        , which opens in a new tab.
      </p>
    </div>
  );
}
