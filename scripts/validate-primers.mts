/**
 * Checks the manual: the concept pages players read before a level.
 *
 *   npm run validate:primers                 # every page, plus the set-wide checks
 *   npm run validate:primers -- python       # only the pages in one file
 *   npm run validate:primers -- --links      # also request every "read more" link
 *
 * For each page it checks that the writing is complete and plain, that every
 * code snippet really runs under Python, and that its animation can be drawn.
 * Run over the whole set, it also checks that all fifteen patterns have a
 * page and that each level's reading list is sound.
 */
import { spawnSync } from "node:child_process";
import type { Primer, PrimerGroup, PrimerId } from "../src/content/primers/types";
import type { PatternId } from "../src/content/types";
import { checkFilm } from "./lib/frames.mjs";

const EXPECTED: Record<PrimerGroup, PrimerId[]> = {
  python: ["functions", "conditionals", "loops", "arithmetic", "strings", "lists"],
  structures: ["dicts", "sets", "stacks", "queues", "heaps", "grids"],
  techniques: [
    "big-o",
    "recursion",
    "hashing",
    "two-pointers",
    "sliding-window",
    "binary-search",
    "sorting",
    "greedy",
    "prefix-sums",
    "dynamic-programming",
    "graph-search",
    "backtracking",
  ],
};

/** Which page teaches which pattern. Pages not listed here teach none. */
const PATTERN_OF: Partial<Record<PrimerId, PatternId>> = {
  loops: "loops",
  strings: "strings",
  arithmetic: "math",
  stacks: "stack",
  heaps: "heap",
  hashing: "hashmap",
  "two-pointers": "twopointers",
  "sliding-window": "window",
  "binary-search": "binarysearch",
  sorting: "sorting",
  greedy: "greedy",
  "prefix-sums": "prefix",
  "dynamic-programming": "dp",
  "graph-search": "graph",
  backtracking: "backtracking",
};

const FILM_OPTIONAL: PrimerId[] = ["functions", "conditionals", "arithmetic", "big-o"];
const LINK_HOSTS = ["docs.python.org", "wiki.python.org", "en.wikipedia.org"];

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

function runSnippet(code: string): string | null {
  const proc = spawnSync("python3", ["-I", "-c", code], { encoding: "utf8", timeout: 5000 });
  if (proc.error) return proc.error.message;
  if (proc.status !== 0) return proc.stderr.trim().split("\n").slice(-1)[0] || `exit ${proc.status}`;
  return null;
}

function validate(primer: Primer, group: PrimerGroup): string[] {
  const problems: string[] = [];
  if (primer.group !== group) problems.push(`group is "${primer.group}" but the page lives in ${group}.ts`);
  if (!EXPECTED[group].includes(primer.id)) problems.push(`"${primer.id}" does not belong in ${group}.ts`);
  if (!primer.title.trim()) problems.push("no title");
  if (primer.title.length > 28) problems.push(`title is ${primer.title.length} chars (max 28)`);

  if (primer.gist.length < 40 || primer.gist.length > 170) problems.push(`gist is ${primer.gist.length} chars (want 40-170)`);
  const bodyWords = words(primer.body);
  if (bodyWords < 90 || bodyWords > 260) problems.push(`body is ${bodyWords} words (want 90-260)`);

  const prose = [primer.title, primer.gist, primer.body, ...primer.pitfalls, ...primer.snippets.map((s) => s.caption), ...primer.links.map((l) => l.label)].join("\n");
  if (/[—–]/.test(prose)) problems.push("prose contains an em or en dash; use plain punctuation");
  if (/\p{Extended_Pictographic}/u.test(prose)) problems.push("prose contains an emoji");

  if (primer.snippets.length < 1 || primer.snippets.length > 4) problems.push(`${primer.snippets.length} snippets (want 1-4)`);
  primer.snippets.forEach((snippet, i) => {
    const where = `snippet ${i + 1} ("${snippet.caption}")`;
    if (!snippet.caption.trim()) problems.push(`snippet ${i + 1}: no caption`);
    if (snippet.caption.length > 40) problems.push(`${where}: caption is ${snippet.caption.length} chars (max 40)`);
    const lines = snippet.code.split("\n");
    if (lines.length > 14) problems.push(`${where}: ${lines.length} lines (max 14)`);
    const widest = Math.max(...lines.map((line) => line.length));
    if (widest > 68) problems.push(`${where}: a line is ${widest} columns wide (max 68)`);
    if (/\t/.test(snippet.code)) problems.push(`${where}: uses tabs; indent with four spaces`);
    const failure = runSnippet(snippet.code);
    if (failure) problems.push(`${where}: does not run: ${failure}`);
  });

  if (primer.pitfalls.length < 2 || primer.pitfalls.length > 4) problems.push(`${primer.pitfalls.length} pitfalls (want 2-4)`);
  primer.pitfalls.forEach((pitfall, i) => {
    if (pitfall.length > 220) problems.push(`pitfall ${i + 1} is ${pitfall.length} chars (max 220)`);
  });

  if (primer.links.length < 1 || primer.links.length > 3) problems.push(`${primer.links.length} links (want 1-3)`);
  for (const link of primer.links) {
    let host = "";
    try {
      host = new URL(link.href).host;
    } catch {
      problems.push(`link "${link.label}" is not a URL`);
      continue;
    }
    if (!link.href.startsWith("https://")) problems.push(`link "${link.label}" is not https`);
    if (!LINK_HOSTS.includes(host)) problems.push(`link "${link.label}" points at ${host}; use one of ${LINK_HOSTS.join(", ")}`);
    if (!link.label.trim()) problems.push(`link to ${link.href} has no label`);
  }

  if (primer.film) checkFilm("film", primer.film, problems, 12);
  else if (!FILM_OPTIONAL.includes(primer.id)) problems.push("needs a film: a short animation of the idea");

  const wantPattern = PATTERN_OF[primer.id];
  if (primer.pattern !== wantPattern) problems.push(`pattern is ${JSON.stringify(primer.pattern)} but should be ${JSON.stringify(wantPattern)}`);
  return problems;
}

async function linkProblem(href: string): Promise<string | null> {
  try {
    const response = await fetch(href, { redirect: "follow", headers: { "User-Agent": "runtime-rush-link-check" } });
    if (!response.ok) return `HTTP ${response.status}`;
    const anchor = new URL(href).hash.slice(1);
    if (anchor) {
      const html = await response.text();
      if (!html.includes(`id="${anchor}"`) && !html.includes(`id='${anchor}'`) && !html.includes(`name="${anchor}"`)) return `no #${anchor} on the page`;
    }
    return null;
  } catch (error) {
    return (error as Error).message;
  }
}

const args = process.argv.slice(2);
const checkLinks = args.includes("--links");
const only = args.filter((arg) => !arg.startsWith("--")) as PrimerGroup[];
const groups = (only.length ? only : (Object.keys(EXPECTED) as PrimerGroup[])).filter((group) => group in EXPECTED);
if (only.length && groups.length !== only.length) {
  console.error(`Unknown file. Use one of: ${Object.keys(EXPECTED).join(", ")}`);
  process.exit(2);
}

let failed = 0;
let total = 0;
const seen = new Map<PrimerId, Primer>();

for (const group of groups) {
  const loaded = (await import(`../src/content/primers/${group}.ts`)) as Record<string, Primer[]>;
  const pages = loaded[group];
  if (!Array.isArray(pages)) {
    console.error(`FAIL  ${group}.ts does not export an array named "${group}"`);
    failed++;
    continue;
  }
  for (const primer of pages) {
    total++;
    const problems = validate(primer, group);
    if (seen.has(primer.id)) problems.push("duplicate id");
    seen.set(primer.id, primer);
    if (checkLinks) {
      for (const link of primer.links) {
        const problem = await linkProblem(link.href);
        if (problem) problems.push(`link "${link.label}" (${link.href}): ${problem}`);
      }
    }
    if (problems.length) {
      failed++;
      console.log(`FAIL  ${group.padEnd(10)}  ${primer.id}`);
      for (const problem of problems) console.log(`        - ${problem}`);
    } else {
      console.log(`ok    ${group.padEnd(10)}  ${primer.id}`);
    }
  }
  const missing = EXPECTED[group].filter((id) => !seen.has(id));
  if (missing.length) {
    failed++;
    console.log(`FAIL  ${group}.ts is missing: ${missing.join(", ")}`);
  }
  const order = pages.map((p) => p.id).join(",");
  if (!missing.length && order !== EXPECTED[group].join(",")) {
    failed++;
    console.log(`FAIL  ${group}.ts: pages must be exported in this order: ${EXPECTED[group].join(", ")}`);
  }
}

// Set-wide checks only make sense when every file was loaded.
if (!only.length) {
  const { LEVELS } = await import("../src/content/levels");
  const { PREP } = await import("../src/content/prep");
  const prepProblems: string[] = [];
  for (const level of LEVELS) {
    const list = PREP[level.id];
    if (!list) {
      prepProblems.push(`${level.id}: no reading list`);
      continue;
    }
    if (list.length < 2 || list.length > 4) prepProblems.push(`${level.id}: ${list.length} pages (want 2-4)`);
    if (new Set(list).size !== list.length) prepProblems.push(`${level.id}: lists a page twice`);
    for (const id of list) {
      const primer = seen.get(id);
      if (!primer) {
        prepProblems.push(`${level.id}: unknown page "${id}"`);
        continue;
      }
      // A reading list is background. It must not hand over what the Pattern Lamp sells.
      if (primer.group === "techniques" && primer.pattern) prepProblems.push(`${level.id}: "${id}" is a technique page and cannot be pre-reading`);
      if (level.tier > 1 && primer.pattern === level.pattern) prepProblems.push(`${level.id}: "${id}" teaches this level's own pattern`);
    }
  }
  for (const id of Object.keys(PREP)) {
    if (!LEVELS.some((level) => level.id === id)) prepProblems.push(`reading list for unknown level "${id}"`);
  }
  if (prepProblems.length) {
    failed++;
    console.log("FAIL  reading lists (src/content/prep.ts)");
    for (const problem of prepProblems) console.log(`        - ${problem}`);
  } else {
    console.log(`ok    reading lists for ${LEVELS.length} levels`);
  }
}

console.log(`\n${total} pages checked, ${failed === 0 ? "all valid" : `${failed} with problems`}`);
process.exit(failed === 0 ? 0 : 1);
