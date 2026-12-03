"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { PRIMERS, PRIMER_GROUPS, primersInGroup, type Primer } from "@/content/primers";
import { PrimerBody } from "./primer";

/** The contents page: every concept, grouped, with its one-line summary. */
export function ManualIndex() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <h1 className="lettering origin-left -rotate-2 text-[clamp(2.4rem,6vw,3.5rem)]">The manual</h1>
      <p className="mt-6 max-w-[58ch] text-lg text-cabinet-200">
        Short pages on the ideas the levels are built from. Each one explains the idea in plain words, shows it in
        Python, animates it, and links to more reading. None of them solves a level. Read them any time: nothing here is
        timed.
      </p>

      <div className="mt-10 space-y-10">
        {PRIMER_GROUPS.map((group) => (
          <section key={group.id} aria-labelledby={`group-${group.id}`}>
            <h2 id={`group-${group.id}`} className="display text-2xl text-sun-400">
              {group.name}
            </h2>
            <p className="mt-1 text-cabinet-200">{group.pitch}</p>
            <ul className="mt-4 border-t-2 border-cabinet-600/60">
              {primersInGroup(group.id).map((primer) => (
                <li key={primer.id} className="border-b-2 border-cabinet-600/60">
                  <Link
                    href={`/manual/${primer.id}`}
                    className="group grid items-baseline gap-x-8 gap-y-1 py-4 transition-colors hover:bg-cabinet-800/60 sm:grid-cols-[15rem_1fr_auto] sm:px-3"
                  >
                    <span className="condensed text-xl font-extrabold uppercase tracking-wide text-cream-50 group-hover:text-sun-400">
                      {primer.title}
                    </span>
                    <span className="text-[1.0625rem] text-cabinet-200">{primer.gist}</span>
                    <ArrowRight size={18} strokeWidth={3} aria-hidden className="hidden self-center text-cabinet-300 group-hover:text-sun-400 sm:block" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}

/** One page of the manual, with the pages either side of it. */
export function ManualPage({ primerId }: { primerId: string }) {
  const at = PRIMERS.findIndex((page) => page.id === primerId);
  const primer: Primer = PRIMERS[at];
  const previous = PRIMERS[at - 1];
  const next = PRIMERS[at + 1];
  const group = PRIMER_GROUPS.find((entry) => entry.id === primer.group)!;
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
      <nav aria-label="Breadcrumb" className="label flex flex-wrap items-center gap-x-2 text-cabinet-200">
        <Link href="/manual" className="flex items-center gap-1.5 py-2 transition-colors hover:text-sun-400">
          <ArrowLeft size={16} strokeWidth={3} aria-hidden />
          The manual
        </Link>
        <span aria-hidden>/</span>
        <span>{group.name}</span>
      </nav>

      <article className="rule-card mt-3 px-6 py-8 sm:px-10 sm:py-10">
        <h1 className="display text-[clamp(1.9rem,5vw,2.75rem)]">{primer.title}</h1>
        <p className="mt-3 text-xl leading-snug font-medium text-ink">{primer.gist}</p>
        <div className="mt-6 border-t-2 border-ink/15 pt-6">
          <PrimerBody primer={primer} />
        </div>
      </article>

      <nav aria-label="More pages" className="mt-6 grid gap-3 sm:grid-cols-2">
        {previous ? (
          <Link href={`/manual/${previous.id}`} className="apron px-5 py-4 transition-colors hover:bg-cabinet-800">
            <span className="label flex items-center gap-1.5 text-cabinet-200">
              <ArrowLeft size={15} strokeWidth={3} aria-hidden />
              Previous
            </span>
            <span className="condensed mt-1 block text-xl font-extrabold uppercase tracking-wide">{previous.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/manual/${next.id}`} className="apron px-5 py-4 text-right transition-colors hover:bg-cabinet-800">
            <span className="label flex items-center justify-end gap-1.5 text-cabinet-200">
              Next
              <ArrowRight size={15} strokeWidth={3} aria-hidden />
            </span>
            <span className="condensed mt-1 block text-xl font-extrabold uppercase tracking-wide">{next.title}</span>
          </Link>
        )}
      </nav>
    </main>
  );
}
