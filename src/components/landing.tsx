"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { LEVELS, levelsInTier, levelsOnTable } from "@/content/levels";
import { SIDE_TABLES } from "@/content/tables";
import { PRIMER_GROUPS, primersInGroup } from "@/content/primers";
import { TIERS } from "@/content/tiers";
import { formatScore } from "@/lib/scoring";
import { AttractDisplay, HighScoreStrip, HintPrices, MiniFilm, MiniHurryUp, MiniTargets, useChampion } from "./attract";
import { CoinDoor } from "./coin-door";
import { ZONE_LAMP, ZONE_TEXT } from "./zone";

/** A backglass starburst, drawn once and scattered around the title. */
function Burst({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 64 64" className={`pointer-events-none absolute ${className}`} aria-hidden>
      <path
        d="M32 2 37 22 55 12 44 30 62 34 44 39 54 56 36 45 31 62 27 44 9 55 20 37 2 32 20 27 10 9 28 20Z"
        fill="var(--color-sun-400)"
        stroke="var(--color-ink)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChaseLights() {
  return (
    <div className="chase px-3" aria-hidden>
      {Array.from({ length: 60 }, (_, i) => (
        <span key={i} />
      ))}
    </div>
  );
}

/** One line of the instruction card: a working miniature beside the rule it shows. */
function Rule({ title, children, demo }: { title: string; children: ReactNode; demo: ReactNode }) {
  return (
    <div className="grid items-center gap-x-10 gap-y-4 border-t-2 border-ink/15 py-7 first:border-0 first:pt-2 md:grid-cols-[17rem_1fr]">
      {/* On a phone the words come first and the demonstration follows them. */}
      <div className="order-last md:order-none md:justify-self-start">{demo}</div>
      <div>
        <h3 className="heading text-2xl">{title}</h3>
        <p className="mt-2 max-w-[62ch] text-[1.0625rem] text-ink-soft">{children}</p>
      </div>
    </div>
  );
}

export function Landing() {
  const champion = useChampion();
  return (
    <main>
      {/* Backglass */}
      <section className="relative overflow-hidden border-b-2 border-ink">
        <div className="sunburst absolute inset-0" aria-hidden />
        <div className="relative mx-auto grid max-w-6xl items-center gap-x-12 gap-y-10 px-4 pb-14 pt-12 sm:px-6 lg:grid-cols-[1.12fr_0.88fr] lg:pb-20 lg:pt-16">
          <div className="relative">
            <Burst className="-left-3 -top-7 size-12 rotate-12 sm:size-14" />
            <Burst className="right-6 top-24 hidden size-9 -rotate-6 sm:block" />
            <h1 className="lettering origin-left -rotate-3 text-[clamp(3.4rem,11vw,6rem)]">
              Runtime
              <br />
              <span className="lettering-sun">Rush</span>
            </h1>
            <p className="mt-9 max-w-[34rem] text-xl leading-snug font-medium text-cream-50">
              Classic interview problems in Python, played like pinball. Your score drains while you think, hints cost
              points, and the tutor will never just hand you the answer.
            </p>
            <div className="mt-8 max-w-[33.125rem]">
              <AttractDisplay champion={champion} />
            </div>
          </div>
          <CoinDoor />
        </div>
        <div className="relative pb-3">
          <ChaseLights />
        </div>
      </section>

      {/* The instruction card */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="rule-card px-6 py-9 sm:px-10 sm:py-11">
          <h2 className="display text-[clamp(1.9rem,4.5vw,2.75rem)]">How the table plays</h2>
          <div className="mt-5">
            <Rule
              title="Read up, then launch"
              demo={
                <ul className="space-y-2">
                  {PRIMER_GROUPS.map((group) => (
                    <li key={group.id} className="flex items-baseline gap-2.5">
                      <span className="condensed font-extrabold uppercase tracking-wide">{group.name}</span>
                      <span className="tabular ml-auto font-mono text-sm font-semibold text-flame-700">
                        {primersInGroup(group.id).length} pages
                      </span>
                    </li>
                  ))}
                  <li className="pt-1">
                    <Link href="/manual" className="font-semibold text-ink underline decoration-ink/40 underline-offset-4 hover:decoration-ink">
                      Open the manual
                    </Link>
                  </li>
                </ul>
              }
            >
              Every level opens on a briefing that lists what it expects you to know, with a short page on each idea:
              plain words, Python you can run, and an animation. Nothing is timed until you launch, and no page solves
              a level for you.
            </Rule>
            <Rule title="The hurry-up" demo={<MiniHurryUp />}>
              Every level starts at full value. After a 20 second ball save, the value drains toward a quarter. Clear
              the level and you bank whatever is left, so a fast solve is a big one.
            </Rule>
            <Rule title="Tests are drop targets" demo={<MiniTargets />}>
              Run your code and each passing test knocks a target down. Some targets stay hidden until you submit.
              Drop them all to clear the level.
            </Rule>
            <Rule title="A nudge costs you" demo={<HintPrices />}>
              There are four kinds of hint, from a one-line nudge to the whole plan in plain English. Each takes a cut
              of the level&apos;s value, and clearing with none earns a bonus.
            </Rule>
            <Rule
              title="The Operator never plays your ball"
              demo={
                <figure className="space-y-2 text-[0.9375rem]">
                  <p className="ml-6 rounded-xl rounded-br-sm border-2 border-ink bg-cabinet-700 px-3 py-2 font-medium text-cream-50">
                    just give me the code
                  </p>
                  <p className="mr-6 rounded-xl rounded-bl-sm border-2 border-ink bg-white px-3 py-2 font-medium">
                    Not my ball to play. What does your loop do when the number is 15?
                  </p>
                  <figcaption className="label text-[0.75rem] text-ink-soft">Sample exchange</figcaption>
                </figure>
              }
            >
              Ask the built-in tutor about the problem, an error message, or Python itself. It asks good questions
              back. It will not write your solution, however you phrase the request.
            </Rule>
            <Rule title="See the problem move" demo={<MiniFilm />}>
              Every level has a step-through animation of what the problem is asking. Pay for the X-ray and you can
              watch the technique itself run, pointer by pointer.
            </Rule>
          </div>
        </div>
      </section>

      {/* The climb */}
      <section className="border-y-2 border-ink bg-cabinet-900">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <h2 className="heading text-[clamp(2rem,5vw,3rem)]">From your first line of code to expert</h2>
          <p className="mt-3 max-w-[62ch] text-lg text-cabinet-200">
            {LEVELS.length} levels. First Ball starts from nothing for people who have never programmed. The main table climbs five zones from
            FizzBuzz to N-Queens, one level at a time, and side tables drill one topic each. Practice mode opens every level with no clock and no
            score.
          </p>
          <ol className="mt-10">
            {TIERS.map((tier) => (
              <li
                key={tier.id}
                className="grid items-baseline gap-x-8 gap-y-2 border-t-2 border-cabinet-600/60 py-6 md:grid-cols-[19rem_1fr]"
              >
                <div className="flex items-center gap-4">
                  <span className={`lamp size-11 ${ZONE_LAMP[tier.id]}`} data-lit="true">
                    {tier.id > 0 && <span className="display text-lg">{tier.id}</span>}
                  </span>
                  <div>
                    <h3 className={`display text-2xl ${ZONE_TEXT[tier.id]}`}>{tier.name}</h3>
                    <p className="label mt-1 text-cabinet-200">
                      {tier.id === 0 ? "Untimed, free hints" : tier.difficulty} · <span className="tabular">{formatScore(tier.base)}</span> a level
                    </p>
                  </div>
                </div>
                <p className="text-lg leading-relaxed text-cream-50">
                  {(tier.id === 0 ? levelsOnTable("first-ball") : levelsInTier(tier.id)).map((level) => level.title).join(" · ") || tier.pitch}
                </p>
              </li>
            ))}
            {SIDE_TABLES.some((table) => levelsOnTable(table.id).length > 0) && (
              <li className="grid items-baseline gap-x-8 gap-y-2 border-t-2 border-cabinet-600/60 py-6 md:grid-cols-[19rem_1fr]">
                <div className="flex items-center gap-4">
                  <span className="lamp lamp-sun size-11" data-lit="true" />
                  <div>
                    <h3 className="display text-2xl text-sun-400">Side tables</h3>
                    <p className="label mt-1 text-cabinet-200">Open after Plunger Lane</p>
                  </div>
                </div>
                <p className="text-lg leading-relaxed text-cream-50">
                  {SIDE_TABLES.filter((table) => levelsOnTable(table.id).length > 0)
                    .map((table) => `${table.name} (${levelsOnTable(table.id).length})`)
                    .join(" · ")}
                </p>
              </li>
            )}
          </ol>
        </div>
      </section>

      {/* The table */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <h2 className="heading text-[clamp(2rem,5vw,3rem)]">High scores</h2>
        <div className="mt-6">
          <HighScoreStrip />
        </div>
      </section>

      {/* The close */}
      <section className="relative overflow-hidden border-t-2 border-ink bg-sun-400 text-ink">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-10 gap-y-6 px-4 py-12 sm:px-6">
          <h2 className="display text-[clamp(1.8rem,4.6vw,3rem)]">The clock starts when you launch</h2>
          <a href="#start" className="btn btn-flame px-9 text-base">
            Press start
          </a>
        </div>
      </section>
    </main>
  );
}
