"use client";

import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import type { Primer } from "@/content/primers";
import { FilmViewer } from "./film";
import { Prose, inline } from "./level/prose";

const KEYWORDS =
  "def|return|if|elif|else|for|while|in|not|and|or|import|from|as|class|pass|break|continue|None|True|False|lambda|with|try|except|finally|raise|is|del|yield|assert";
// Order matters: comments, then strings, then keywords, then numbers.
const TOKEN = new RegExp(`(#.*$)|((?:[fr]|rb|br)?"(?:[^"\\\\]|\\\\.)*"|(?:[fr]|rb|br)?'(?:[^'\\\\]|\\\\.)*')|\\b(${KEYWORDS})\\b|\\b(\\d+(?:\\.\\d+)?)\\b`, "g");

/** One line of Python with the same colours the editor uses. */
function highlight(line: string, key: number): ReactNode {
  const out: ReactNode[] = [];
  let last = 0;
  for (const match of line.matchAll(TOKEN)) {
    const at = match.index;
    if (at > last) out.push(line.slice(last, at));
    const [whole, comment, string, keyword] = match;
    const tone = comment ? "text-cabinet-300 italic" : string ? "text-jade" : keyword ? "font-semibold text-sun-400" : "text-plasma";
    out.push(
      <span key={at} className={tone}>
        {whole}
      </span>,
    );
    last = at + whole.length;
  }
  if (last < line.length) out.push(line.slice(last));
  return (
    <span key={key} className="block min-h-[1.5em]">
      {out}
    </span>
  );
}

/** A read-only block of Python, syntax-highlighted. */
export function PythonCode({ code }: { code: string }) {
  const lines = useMemo(() => code.split("\n").map(highlight), [code]);
  return (
    <pre className="overflow-x-auto rounded-lg border-2 border-ink bg-cabinet-950 px-3 py-3 font-mono text-[0.75rem] leading-normal text-cream-50 sm:px-3.5 sm:text-[0.8125rem]">
      <code>{lines}</code>
    </pre>
  );
}

/** Everything on one manual page except its title: explanation, examples, animation, traps, further reading. */
export function PrimerBody({ primer }: { primer: Primer }) {
  const frames = useMemo(() => primer.film?.() ?? null, [primer]);
  return (
    <div className="text-[1.0625rem]">
      <Prose text={primer.body} />

      <div className="mt-6 space-y-4">
        {primer.snippets.map((snippet) => (
          <figure key={snippet.caption}>
            <figcaption className="label mb-1.5 text-[0.75rem] text-ink-soft">{snippet.caption}</figcaption>
            <PythonCode code={snippet.code} />
          </figure>
        ))}
      </div>

      {frames && (
        <div className="mt-7">
          <h3 className="heading mb-3 text-xl">See it move</h3>
          <div className="rounded-xl border-2 border-ink/20 bg-white px-4 py-4">
            <FilmViewer frames={frames} name={`${primer.title}, step by step`} />
          </div>
        </div>
      )}

      <h3 className="heading mt-7 text-xl">Watch out</h3>
      <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-flame-600">
        {primer.pitfalls.map((pitfall) => (
          <li key={pitfall}>{inline(pitfall)}</li>
        ))}
      </ul>

      <h3 className="heading mt-7 text-xl">Read more</h3>
      <ul className="mt-3 space-y-2">
        {primer.links.map((link) => (
          <li key={link.href}>
            <a
              href={link.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-ink underline decoration-ink/40 underline-offset-4 hover:decoration-ink"
            >
              {link.label}
              <ArrowUpRight size={16} strokeWidth={2.5} aria-hidden />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A manual page folded into one row. It opens in place, so reading never leaves the level. */
export function PrimerFold({ primer, tag }: { primer: Primer; tag?: string }) {
  return (
    <details className="group rounded-xl border-2 border-ink bg-cream-50 open:bg-white">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline gap-x-2.5">
            <span className="condensed text-lg leading-tight font-extrabold uppercase tracking-wide">{primer.title}</span>
            {tag && <span className="label rounded-full bg-sun-400 px-2 py-0.5 text-[0.75rem]">{tag}</span>}
          </span>
          <span className="mt-0.5 block text-[0.9375rem] leading-snug text-ink-soft">{primer.gist}</span>
        </span>
        <ChevronDown size={22} strokeWidth={3} aria-hidden className="flex-none transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="border-t-2 border-ink/15 px-4 pb-5 pt-4">
        <PrimerBody primer={primer} />
      </div>
    </details>
  );
}
