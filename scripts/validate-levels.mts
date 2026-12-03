/**
 * Proves every level is playable before it ships.
 *
 *   npm run validate              # all levels
 *   npm run validate -- --tier 3  # one zone of the main table
 *   npm run validate -- --table trees  # one side table (or first-ball)
 *   npm run validate -- two-sum   # named levels
 *
 * For each level it checks that:
 *   - the reference solution in solutions/<id>.py passes every test (real Python)
 *   - the starter code does NOT pass (a level that clears itself is broken)
 *   - the test run is fast enough for the browser
 *   - demo() and xray() return well-formed frames
 *   - the written content is complete
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prepProblem } from "../src/content/primers/ids";
import { PATTERNS } from "../src/content/tiers";
import type { Level } from "../src/content/types";
import { checkFilm } from "./lib/frames.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

interface HarnessResult {
  fatal: string | null;
  results: { ok: boolean; args: string; expected: string; got: string | null; error: string | null; ms: number }[];
}

function runPython(level: Level, code: string): { out: HarnessResult; seconds: number } {
  const started = Date.now();
  const proc = spawnSync("python3", [path.join(here, "run_harness.py")], {
    input: JSON.stringify({ code, fn: level.fn, tests: level.tests, mode: level.comparator ?? "exact", io: level.io ?? null }),
    encoding: "utf8",
    timeout: 60_000,
    maxBuffer: 64 * 1024 * 1024,
  });
  const seconds = (Date.now() - started) / 1000;
  if (proc.status !== 0) {
    throw new Error(`python3 failed: ${proc.stderr || proc.error?.message || "timed out"}`);
  }
  return { out: JSON.parse(proc.stdout) as HarnessResult, seconds };
}

function validate(level: Level): string[] {
  const problems: string[] = [];

  // Written content
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(level.id)) problems.push(`id "${level.id}" is not a slug`);
  if (level.io?.call === "ops") {
    if (!/^[A-Z][A-Za-z0-9]*$/.test(level.fn)) problems.push(`fn "${level.fn}" is not a CamelCase class name`);
    if (!level.starter.includes(`class ${level.fn}`)) problems.push(`starter does not define class ${level.fn}`);
  } else {
    if (!/^[a-z_][a-z0-9_]*$/.test(level.fn)) problems.push(`fn "${level.fn}" is not a snake_case name`);
    if (!level.starter.includes(`def ${level.fn}(`)) problems.push(`starter does not define ${level.fn}()`);
  }
  // Levels off the main table carry their own reading list.
  if (level.table && level.table !== "main") {
    if (!level.prep || level.prep.length < 2 || level.prep.length > 4) problems.push("needs a prep list of 2-4 manual pages");
    if (level.prep && new Set(level.prep).size !== level.prep.length) problems.push("prep lists a page twice");
    for (const id of level.prep ?? []) {
      const problem = prepProblem(id, level);
      if (problem) problems.push(`prep: ${problem}`);
    }
    if ((level.table === "first-ball") !== (level.tier === 0)) problems.push("tier 0 is for First Ball levels, and only for them");
  } else if (level.tier === 0) {
    problems.push("tier 0 is for First Ball levels, and only for them");
  }
  if (level.statement.length < 80) problems.push("statement is too short");
  // First Ball levels are tiny on purpose: one idea, a couple of checks, nothing hidden unless it helps.
  const warmup = level.tier === 0;
  if (level.examples.length < (warmup ? 1 : 2)) problems.push(`needs at least ${warmup ? 1 : 2} examples`);
  if (level.constraints.length < 1) problems.push("needs at least 1 constraint");
  if (level.tests.length < (warmup ? 1 : 5)) problems.push(`needs at least ${warmup ? 1 : 5} tests`);
  if (level.tests.length > 12) problems.push(`has ${level.tests.length} tests (max 12)`);
  const visible = level.tests.filter((t) => !t.hidden).length;
  if (visible < (warmup ? 1 : 2) || visible > 4) problems.push(`has ${visible} visible tests (need ${warmup ? 1 : 2}-4)`);
  if (!warmup && level.tests.length - visible < 2) problems.push("needs at least 2 hidden tests");
  if (level.tests.some((t) => !t.label)) problems.push("every test needs a label");
  if (level.tests.some((t) => (t.args === undefined) === (t.argsPy === undefined))) problems.push("each test needs exactly one of args / argsPy");
  if (level.tests.some((t) => (t.expected === undefined) === (t.expectedPy === undefined))) problems.push("each test needs exactly one of expected / expectedPy");
  if (!PATTERNS.some((p) => p.id === level.pattern)) problems.push(`unknown pattern "${level.pattern}"`);
  if (level.hints.nudge.length < 30) problems.push("nudge is too short");
  if (level.hints.blueprint.length < 3 || level.hints.blueprint.length > 6) problems.push("blueprint needs 3-6 steps");
  if (level.parSeconds < 60 || level.parSeconds > 2400) problems.push("parSeconds out of range 60..2400");
  for (const field of ["summary", "time", "space", "interviewTip"] as const) {
    if (!level.debrief[field]) problems.push(`debrief.${field} is empty`);
  }
  const prose = [level.statement, level.blurb, level.hints.nudge, ...level.hints.blueprint, level.debrief.summary, level.debrief.interviewTip].join(" ");
  if (/[—–]/.test(prose)) problems.push("prose contains an em or en dash; use plain punctuation");

  // Big numbers silently lose precision in JSON
  const unsafe = (v: unknown): boolean =>
    typeof v === "number" ? !Number.isSafeInteger(v) && Number.isInteger(v) : Array.isArray(v) ? v.some(unsafe) : false;
  if (level.tests.some((t) => unsafe(t.args) || unsafe(t.expected))) problems.push("a test uses an integer too big for JSON; write it with argsPy / expectedPy");

  // Reference solution passes
  const solutionPath = path.join(root, "solutions", `${level.id}.py`);
  if (!existsSync(solutionPath)) {
    problems.push(`missing solutions/${level.id}.py`);
  } else {
    const { out, seconds } = runPython(level, readFileSync(solutionPath, "utf8"));
    if (out.fatal) problems.push(`reference solution crashed: ${out.fatal}`);
    out.results.forEach((r, i) => {
      if (!r.ok) problems.push(`reference fails test ${i + 1} (${level.tests[i].label}): expected ${r.expected}, got ${r.error ?? r.got}`);
    });
    // The browser's Python is a few times slower than this one.
    if (seconds > 1.5) problems.push(`reference takes ${seconds.toFixed(1)}s here; too slow for the browser (keep under 1.5s)`);
  }

  // Starter must not clear the level
  const starter = runPython(level, level.starter).out;
  if (!starter.fatal && starter.results.length > 0 && starter.results.every((r) => r.ok)) {
    problems.push("the starter code already passes every test");
  }

  checkFilm("demo", level.demo, problems);
  checkFilm("xray", level.xray, problems);
  return problems;
}

/** File and export name for every table that is not the main one. */
const TABLE_FILES: Record<string, string> = {
  "first-ball": "firstBall",
  "linked-lists": "linkedLists",
  trees: "trees",
  search: "search",
  numbers: "numbers",
  dp: "dp",
  graphs: "graphs",
  backtracking: "backtracking",
  design: "design",
};

const args = process.argv.slice(2);
const tierFlag = args.indexOf("--tier");
const tableFlag = args.indexOf("--table");
const wantTier = tierFlag >= 0 ? Number(args[tierFlag + 1]) : null;
const wantTable = tableFlag >= 0 ? args[tableFlag + 1] : null;
const wantIds = args.filter((a, i) => !a.startsWith("--") && (tierFlag < 0 || i !== tierFlag + 1) && (tableFlag < 0 || i !== tableFlag + 1));

// With --tier N or --table X only that one file is loaded, so a half-written file
// somewhere else cannot break the run.
let LEVELS: Level[];
if (wantTable) {
  if (!TABLE_FILES[wantTable]) {
    console.error(`Unknown table. Use one of: ${Object.keys(TABLE_FILES).join(", ")}`);
    process.exit(2);
  }
  const mod = (await import(`../src/content/levels/${wantTable}.ts`)) as Record<string, Level[]>;
  LEVELS = mod[TABLE_FILES[wantTable]];
  const stray = LEVELS.filter((l) => l.table !== wantTable).map((l) => l.id);
  if (stray.length) {
    console.error(`these levels do not set table: "${wantTable}": ${stray.join(", ")}`);
    process.exit(1);
  }
} else if (wantTier) {
  const mod = (await import(`../src/content/levels/tier${wantTier}.ts`)) as Record<string, Level[]>;
  LEVELS = mod[`tier${wantTier}`];
} else {
  LEVELS = (await import("../src/content/levels")).LEVELS;
}

const ids = new Set<string>();
const dupes = LEVELS.filter((l) => (ids.has(l.id) ? true : (ids.add(l.id), false))).map((l) => l.id);
if (dupes.length) {
  console.error(`duplicate level ids: ${dupes.join(", ")}`);
  process.exit(1);
}

const chosen = LEVELS.filter((l) => (wantTier ? l.tier === wantTier : true) && (wantIds.length ? wantIds.includes(l.id) : true));
if (chosen.length === 0) {
  console.error("no levels matched");
  process.exit(1);
}

let failed = 0;
for (const level of chosen) {
  const problems = validate(level);
  if (problems.length) {
    failed++;
    console.log(`FAIL  ${(level.table ?? "main").padEnd(12)} tier ${level.tier}  ${level.id}`);
    for (const p of problems) console.log(`        - ${p}`);
  } else {
    console.log(`ok    ${(level.table ?? "main").padEnd(12)} tier ${level.tier}  ${level.id}`);
  }
}
console.log(`\n${chosen.length - failed}/${chosen.length} levels valid`);
process.exit(failed ? 1 : 0);
