"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Lock, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { numberOf } from "@/content/levels";
import { patternOf, tierOf } from "@/content/tiers";
import type { Level, TestCase } from "@/content/types";
import { api, ApiError } from "@/lib/client/api";
import { prefersReducedMotion } from "@/lib/client/motion";
import { python, usePythonStatus } from "@/lib/client/python";
import { play } from "@/lib/client/sound";
import { BALL_SAVE_SECONDS, HINTS, formatClock, formatScore, hintPrice, isWarmup, missPrice, worthNow, type HintKind } from "@/lib/scoring";
import type { Attempt, RunOutcome, TestResult } from "@/lib/types";
import { Dmd, type DmdDraw } from "../dmd";
import { FilmViewer } from "../film";
import { useSession } from "../session";
import { SoundToggle } from "../top-rail";
import { ZONE_LAMP } from "../zone";
import { Debrief, PracticeDone, type ClearResult } from "./debrief";
import { HintRack } from "./hint-rack";
import { OperatorChat } from "./operator-chat";
import { PrepPanel } from "./prep-panel";
import { Prose, inline } from "./prose";
import { Target, type TargetState } from "./target";

const CodeEditor = dynamic(() => import("./code-editor"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-cabinet-300">Loading the editor</div>,
});

type Tab = "problem" | "prep" | "explainer" | "hints" | "operator";
const TABS: { id: Tab; label: string }[] = [
  { id: "problem", label: "Problem" },
  { id: "prep", label: "Prep" },
  { id: "explainer", label: "Explainer" },
  { id: "hints", label: "Hints" },
  { id: "operator", label: "Operator" },
];

const sleep = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

/** The latest run in words, for the tutor to read. */
function describeRun(outcome: RunOutcome | null, tests: TestCase[]): string {
  if (!outcome) return "";
  if (outcome.fatal) return `The code did not run:\n${outcome.fatal}`;
  const passed = outcome.results.filter((r) => r.ok).length;
  const lines = [`${passed} of ${outcome.results.length} tests passed.`];
  outcome.results.forEach((r, i) => {
    if (r.ok) return;
    const test = tests[i];
    lines.push(
      `Failed test ${i + 1} (${test?.label ?? "unlabelled"}${test?.hidden ? ", hidden from the player" : ""}): args ${r.args}; expected ${r.expected}; ${r.error ? `raised ${r.error}` : `got ${r.got}`}`,
    );
  });
  return lines.slice(0, 5).join("\n");
}

function ResultDetail({ level, test, result, index }: { level: Level; test: TestCase; result: TestResult | undefined; index: number }) {
  if (!result) {
    return (
      <p className="text-cabinet-200">
        Target {index + 1} checks <strong className="text-cream-50">{test.label}</strong>.{" "}
        {test.hidden ? "It is hidden: it only runs when you submit." : "Run your code to try it."}
      </p>
    );
  }
  if (test.hidden) {
    return (
      <p className="text-cabinet-200">
        Hidden target {index + 1} checks <strong className="text-cream-50">{test.label}</strong>.{" "}
        {result.ok ? "It dropped." : result.error ? `Your code raised ${result.error.split("\n")[0]}` : "Your code returned the wrong value."}
      </p>
    );
  }
  const row = "grid grid-cols-[5.5rem_1fr] gap-3 py-1";
  return (
    <dl className="font-mono text-[0.9375rem]">
      <div className={row}>
        <dt className="label self-center text-cabinet-300">Call</dt>
        <dd className="break-all text-cream-50">
          {level.fn}({result.args})
        </dd>
      </div>
      <div className={row}>
        <dt className="label self-center text-cabinet-300">Expected</dt>
        <dd className="break-all text-jade">{result.expected}</dd>
      </div>
      <div className={row}>
        <dt className="label self-center text-cabinet-300">{result.error ? "Error" : "Returned"}</dt>
        <dd className={`break-all whitespace-pre-wrap ${result.ok ? "text-jade" : "text-flame-400"}`}>{result.error ?? result.got}</dd>
      </div>
      {result.stdout && (
        <div className={row}>
          <dt className="label self-start pt-0.5 text-cabinet-300">Printed</dt>
          <dd className="max-h-24 overflow-y-auto whitespace-pre-wrap break-all text-cabinet-200">{result.stdout}</dd>
        </div>
      )}
    </dl>
  );
}

export interface LevelPlayProps {
  level: Level;
  userId: string;
  /** The attempt the server has running. Its clock is already ticking. */
  started: Attempt;
  /** Server time minus this browser's time, in milliseconds. */
  clockOffset: number;
  /** The code that last cleared this level, if the player has cleared it. */
  savedSolution: string | null;
  alreadyCleared: boolean;
  /** Leave this attempt and go back to the briefing for a fresh one. */
  onReplay: () => void;
  /**
   * Practice mode: no clock, no score, every hint free, nothing sent to the
   * server but a note that the level was solved. Any level can be practised.
   */
  practice?: boolean;
}

/** A level in play: the clock is running, unless this is practice. */
export function LevelPlay({ level, userId, started, clockOffset, savedSolution, alreadyCleared, onReplay, practice = false }: LevelPlayProps) {
  const levelId = level.id;
  const tier = tierOf(level.tier);
  const number = numberOf(level);
  const warmup = isWarmup(level);
  // On First Ball and in practice a hint costs nothing.
  const free = practice || warmup;
  const { refresh } = useSession();
  const pythonStatus = usePythonStatus();
  // Practice keeps its own draft, so practising never pre-fills a scored attempt.
  const draftKey = `${practice ? "rr_practice" : "rr_draft"}:${userId}:${levelId}`;

  const [attempt, setAttempt] = useState<Attempt>(started);
  // Bring back whatever the player had typed last time.
  const [code, setCode] = useState(() => window.localStorage.getItem(draftKey) || level.starter);
  const [tab, setTab] = useState<Tab>("problem");
  const [film, setFilm] = useState<"demo" | "xray">("demo");
  const [outcome, setOutcome] = useState<RunOutcome | null>(null);
  const [ranTests, setRanTests] = useState<TestCase[]>([]);
  const [revealed, setRevealed] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [busy, setBusy] = useState<"run" | "submit" | "hint" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [hintError, setHintError] = useState<string | null>(null);
  const [cleared, setCleared] = useState<ClearResult | null>(null);
  const [solved, setSolved] = useState<{ seconds: number; solves: number | null } | null>(null);
  const [fresh, setFresh] = useState<HintKind | null>(null);
  const [nudging, setNudging] = useState(false);
  const [spoken, setSpoken] = useState("");

  // The display and the tutor read these without re-rendering the screen.
  const attemptRef = useRef<Attempt>(started);
  const flashRef = useRef<{ text: string; until: number } | null>(null);
  const codeRef = useRef(code);
  const outcomeRef = useRef<{ outcome: RunOutcome | null; tests: TestCase[] }>({ outcome: null, tests: [] });
  useEffect(() => {
    attemptRef.current = attempt;
    codeRef.current = code;
    outcomeRef.current = { outcome, tests: ranTests };
  });

  const demoFrames = useMemo(() => level.demo(), [level]);
  const xrayFrames = useMemo(() => level.xray(), [level]);

  const flash = useCallback((text: string, ms = 2200) => {
    flashRef.current = { text, until: Date.now() + ms };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => window.localStorage.setItem(draftKey, code), 400);
    return () => window.clearTimeout(timer);
  }, [code, draftKey]);

  // A spoken version of the display for screen readers, refreshed now and then.
  useEffect(() => {
    if (cleared || solved) return;
    const say = () => {
      const elapsed = (Date.now() + clockOffset - attempt.startedAt) / 1000;
      setSpoken(
        practice
          ? `Practice. Time ${formatClock(elapsed)}.`
          : `Level value ${formatScore(worthNow(level, attempt.hints, attempt.misses, elapsed))}. Time ${formatClock(elapsed)}.`,
      );
    };
    const first = window.setTimeout(say, 0);
    const timer = window.setInterval(say, 20_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [attempt, cleared, solved, clockOffset, level, practice]);

  const draw = useCallback<DmdDraw>(
    (b) => {
      const current = attemptRef.current;
      const message = flashRef.current;
      if (message && Date.now() < message.until) {
        const big = b.measure(message.text, 2) <= b.cols - 4;
        if (Math.floor((message.until - Date.now()) / 260) % 2 === 0 || prefersReducedMotion()) {
          b.center(message.text, big ? 1 : 4, { scale: big ? 2 : 1 });
        }
        return;
      }
      const elapsed = (Date.now() + clockOffset - current.startedAt) / 1000;
      if (practice) {
        b.text("PRACTICE", 2, 0, { shade: 3 });
        b.text("NO SCORE", 2, 9, { shade: 2 });
        b.right(formatClock(elapsed), b.cols - 3, 1, { scale: 2 });
        return;
      }
      if (warmup) {
        b.text("WARM-UP", 2, 0, { shade: 3 });
        b.text("NO CLOCK", 2, 9, { shade: 2 });
        b.right(formatScore(worthNow(level, current.hints, current.misses, elapsed)), b.cols - 3, 1, { scale: 2 });
        return;
      }
      const saving = elapsed < BALL_SAVE_SECONDS;
      b.text(saving ? "BALL SAVE" : "HURRY-UP", 2, 0, { shade: saving && (prefersReducedMotion() || Math.floor(elapsed * 2) % 2 === 0) ? 3 : 2 });
      b.text(formatClock(elapsed), 2, 9, { shade: 2 });
      b.right(formatScore(worthNow(level, current.hints, current.misses, elapsed)), b.cols - 3, 1, { scale: 2 });
    },
    [clockOffset, level, practice, warmup],
  );

  const execute = useCallback(
    async (kind: "run" | "submit") => {
      if (busy || cleared || solved) return;
      setBusy(kind);
      setNotice(null);
      setSelected(null);
      setRevealed(0);
      play("coin");
      const tests = kind === "run" ? level.tests.filter((t) => !t.hidden) : level.tests;
      const result = await python.run({ code: codeRef.current, fn: level.fn, tests, mode: level.comparator ?? "exact", io: level.io });
      setOutcome(result);
      setRanTests(tests);

      if (result.fatal) {
        play("tilt");
        flash(result.timedOut ? "TILT: TOO SLOW" : "TILT");
      } else {
        for (let i = 0; i < result.results.length; i++) {
          await sleep(result.results.length > 6 ? 110 : 150);
          setRevealed(i + 1);
          play(result.results[i].ok ? "target" : "miss", i);
        }
      }
      const firstFail = result.results.findIndex((r) => !r.ok);
      const allDown = !result.fatal && result.results.length === tests.length && firstFail === -1;
      if (firstFail >= 0) setSelected(level.tests.indexOf(tests[firstFail]));

      try {
        if (practice && kind === "submit" && allDown) {
          play("jackpot");
          const seconds = (Date.now() - attemptRef.current.startedAt) / 1000;
          const solves = await api<{ solves: number }>("/api/practice/done", { levelId })
            .then((data) => data.solves)
            .catch(() => null);
          setSolved({ seconds, solves });
          void refresh();
        } else if (practice && kind === "submit") {
          if (!result.fatal) flash("NOT YET");
          setNotice("Not every target went down. In practice that costs nothing: pick a red target to see why.");
        } else if (kind === "submit" && allDown) {
          const data = await api<ClearResult>("/api/attempt/clear", { levelId, code: codeRef.current });
          play("jackpot");
          setCleared(data);
          void refresh();
        } else if (kind === "submit") {
          const data = await api<{ attempt: Attempt }>("/api/attempt/miss", { levelId });
          setAttempt(data.attempt);
          const cost = missPrice(level);
          if (!result.fatal) flash(cost ? `MISS -${formatScore(cost)}` : "MISS");
          setNotice(
            cost
              ? `That submit missed, which cost ${formatScore(cost)}. Run is free: use it to check the visible targets first.`
              : "That submit missed. On First Ball a miss costs nothing, so look at the red target and try again.",
          );
        } else if (allDown) {
          flash("READY TO SUBMIT");
          setNotice("Every visible target is down. Submit to try the hidden ones and bank the level.");
        }
      } catch (error) {
        setNotice(error instanceof ApiError ? error.message : "The machine jammed. Try that again.");
      }
      setBusy(null);
    },
    [busy, cleared, solved, flash, level, levelId, practice, refresh],
  );

  const run = useCallback(() => void execute("run"), [execute]);
  const submit = useCallback(() => void execute("submit"), [execute]);

  const buy = useCallback(
    async (kind: HintKind) => {
      if (busy) return;
      if (practice) {
        // Nothing to pay for, so nothing to tell the server.
        setAttempt((current) => (current.hints.includes(kind) ? current : { ...current, hints: [...current.hints, kind] }));
        setFresh(kind);
        play("nudge");
        if (kind === "xray") {
          setFilm("xray");
          window.setTimeout(() => setTab("explainer"), 650);
        }
        return;
      }
      setBusy("hint");
      setHintError(null);
      try {
        const data = await api<{ attempt: Attempt }>("/api/attempt/hint", { levelId, kind });
        setAttempt(data.attempt);
        setFresh(kind);
        play("nudge");
        const price = hintPrice(level, kind);
        flash(price ? `${HINTS[kind].name.toUpperCase()} -${formatScore(price)}` : HINTS[kind].name.toUpperCase());
        // Buying a hint shoves the cabinet. That is what a nudge is.
        setNudging(true);
        window.setTimeout(() => setNudging(false), 560);
        if (kind === "xray") {
          setFilm("xray");
          window.setTimeout(() => setTab("explainer"), 950);
        }
      } catch (error) {
        setHintError(error instanceof ApiError ? error.message : "The machine jammed, so nothing was spent. Try that again.");
      }
      setBusy(null);
    },
    [busy, flash, level, levelId, practice],
  );

  const getChatContext = useCallback(
    () => ({ code: codeRef.current, lastRun: describeRun(outcomeRef.current.outcome, outcomeRef.current.tests), practice }),
    [practice],
  );

  const bought = attempt.hints;
  const xrayOpen = bought.includes("xray") || alreadyCleared;
  const finished = cleared !== null || solved !== null;
  const resultFor = (test: TestCase): TestResult | undefined => {
    const at = ranTests.indexOf(test);
    return at >= 0 && at < revealed ? outcome?.results[at] : undefined;
  };
  const stateFor = (test: TestCase): TargetState => {
    const result = resultFor(test);
    return result ? (result.ok ? "down" : "fail") : "up";
  };
  const downCount = level.tests.filter((t) => stateFor(t) === "down").length;

  return (
    <div className={`flex min-h-dvh flex-col lg:h-dvh ${nudging ? "nudging" : ""}`}>
      {/* While the payout screen is up, the level behind it is out of reach of the keyboard and screen readers. */}
      <header className="border-b-2 border-ink bg-cabinet-900" inert={finished}>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-2.5">
          <Link
            href={practice ? "/practice" : "/play"}
            className="label flex items-center gap-1.5 rounded-full py-2 pr-2 text-cabinet-200 transition-colors hover:text-sun-400"
          >
            <ArrowLeft size={17} strokeWidth={3} aria-hidden />
            {practice ? "Practice" : "Playfield"}
          </Link>
          <div className="flex min-w-0 items-center gap-3">
            <span className={`lamp size-9 ${ZONE_LAMP[level.tier]}`} data-lit="true">
              <span className="display text-sm">{number}</span>
            </span>
            <div className="min-w-0">
              <h1 className="heading truncate text-xl sm:text-2xl">{level.title}</h1>
              <p className="label text-[0.75rem] text-cabinet-200">
                {practice ? `Practice · ${patternOf(level.pattern).name}` : `${tier.name} · ${tier.difficulty}`}
              </p>
            </div>
          </div>
          <div className="order-last w-full sm:order-none sm:ml-auto sm:w-[26.125rem] xl:w-[31.125rem]">
            <Dmd cols={160} rows={16} draw={draw} label={practice ? "Practice stopwatch" : "Level value and clock"} />
            <p className="sr-only" aria-live="off">
              {spoken}
            </p>
          </div>
          <div className="ml-auto flex items-center sm:ml-0">
            <SoundToggle />
          </div>
        </div>
      </header>

      <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] gap-4 p-3 sm:p-4 lg:grid-cols-[minmax(23rem,5fr)_minmax(0,7fr)]" inert={finished}>
        {/* The instruction card: problem, explainer, hints, tutor */}
        <section className="rule-card flex min-h-0 min-w-0 flex-col" aria-label="Level information">
          {/* The rule under the tabs is an inset shadow, so the strip can scroll sideways on a phone and the open tab still covers it. */}
          <div
            role="tablist"
            aria-label="Level information"
            className="flex gap-0.5 overflow-x-auto px-3 pt-4 shadow-[inset_0_-2px_0_color-mix(in_oklab,var(--color-ink)_15%,transparent)] [scrollbar-width:none] sm:gap-1 sm:px-4"
          >
            {TABS.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={`tab-${item.id}`}
                  aria-selected={active}
                  aria-controls={`panel-${item.id}`}
                  onClick={() => {
                    setTab(item.id);
                    play("tick");
                  }}
                  className={`label shrink-0 whitespace-nowrap rounded-t-lg border-2 px-2.5 py-2.5 transition-colors sm:px-4 ${
                    active ? "border-ink border-b-cream-50 bg-cream-50 text-ink" : "border-transparent text-ink-soft hover:text-ink"
                  }`}
                >
                  {item.label}
                  {item.id === "hints" && bought.length > 0 && <span className="tabular ml-1.5 text-flame-600">{bought.length}</span>}
                </button>
              );
            })}
          </div>

          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
            {tab === "problem" && (
              <div className="text-[1.0625rem]">
                <Prose text={level.statement} />
                <h2 className="heading mt-7 text-xl">Examples</h2>
                <ul className="mt-3 space-y-3">
                  {level.examples.map((example) => (
                    <li key={example.call} className="rounded-lg border-2 border-ink/20 bg-white px-3.5 py-2.5">
                      <p className="break-words font-mono text-[0.9375rem] font-medium">
                        {example.call}{" "}
                        <ArrowRight size={15} strokeWidth={3} aria-hidden className="inline align-[-0.12em] text-flame-600" />
                        <span className="sr-only">returns</span> <strong>{example.result}</strong>
                      </p>
                      {example.why && <p className="mt-1 text-[0.9375rem] text-ink-soft">{example.why}</p>}
                    </li>
                  ))}
                </ul>
                <h2 className="heading mt-7 text-xl">Limits</h2>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[1rem] marker:text-flame-600">
                  {level.constraints.map((line) => (
                    <li key={line}>{inline(line)}</li>
                  ))}
                </ul>
                {savedSolution && (
                  <p className="mt-7 border-t-2 border-ink/15 pt-4 text-[0.9375rem] text-ink-soft">
                    You have cleared this one before.{" "}
                    <button type="button" className="font-semibold text-ink underline decoration-ink/40 underline-offset-4" onClick={() => setCode(savedSolution)}>
                      Load my last passing code
                    </button>
                  </p>
                )}
              </div>
            )}

            {tab === "prep" && (
              <PrepPanel
                level={level}
                techniqueOpen={practice || bought.includes("pattern") || alreadyCleared}
                intro={practice || warmup ? "The background this level leans on. Nothing is timed here, so take as long as you like." : undefined}
              />
            )}

            {tab === "explainer" && (
              <div>
                <div className="mb-5 flex flex-wrap gap-2">
                  <button type="button" className={`btn btn-sm ${film === "demo" ? "btn-sun" : "btn-cream"}`} aria-pressed={film === "demo"} onClick={() => setFilm("demo")}>
                    What it asks
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${film === "xray" ? "btn-sun" : "btn-cream"}`}
                    aria-pressed={film === "xray"}
                    onClick={() => (xrayOpen ? setFilm("xray") : setTab("hints"))}
                  >
                    {!xrayOpen && <Lock size={14} strokeWidth={3} aria-hidden />}
                    X-ray: how to solve it
                  </button>
                </div>
                {film === "xray" && xrayOpen ? (
                  <FilmViewer key="xray" frames={xrayFrames} name={`X-ray of ${level.title}`} />
                ) : (
                  <FilmViewer key="demo" frames={demoFrames} name={`What ${level.title} is asking`} />
                )}
              </div>
            )}

            {tab === "hints" && (
              <HintRack
                level={level}
                bought={bought}
                fresh={fresh}
                free={free}
                practice={practice}
                error={hintError}
                busy={busy !== null}
                onBuy={(kind) => void buy(kind)}
                onOpenXray={() => {
                  setFilm("xray");
                  setTab("explainer");
                }}
              />
            )}

            {/* Kept mounted so the conversation survives switching tabs. */}
            <div className={tab === "operator" ? "h-full" : "hidden"}>
              <OperatorChat levelId={levelId} getContext={getChatContext} />
            </div>
          </div>
        </section>

        {/* The playfield: editor above, targets below */}
        <section className="flex min-h-0 min-w-0 flex-col gap-4" aria-label="Your code">
          <div className="apron min-h-[20rem] flex-1 overflow-hidden lg:min-h-0">
            <CodeEditor value={code} onChange={setCode} onRun={run} onSubmit={submit} label={`Python editor for ${level.title}`} />
          </div>

          <div className="apron p-4">
            <div className="flex flex-wrap items-end gap-x-5 gap-y-4">
              <ul className="flex flex-wrap gap-2" aria-label={`Test targets: ${downCount} of ${level.tests.length} down`}>
                {level.tests.map((test, i) => {
                  const state = stateFor(test);
                  return (
                    <li key={i}>
                      <button
                        type="button"
                        onClick={() => setSelected(selected === i ? null : i)}
                        aria-pressed={selected === i}
                        aria-label={`Target ${i + 1}, ${test.hidden ? "hidden, " : ""}${state === "down" ? "passed" : state === "fail" ? "failed" : "not run"}: ${test.label}`}
                        className="rounded-lg"
                      >
                        <span className="target" data-selected={selected === i}>
                          <Target state={state} face={String(i + 1)} hidden={test.hidden} />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="ml-auto flex flex-wrap items-center gap-3">
                <button type="button" className="btn btn-cream" onClick={run} disabled={busy !== null} aria-keyshortcuts="Control+Enter Meta+Enter">
                  {busy === "run" ? "Running" : "Run"}
                </button>
                <button type="button" className="btn btn-sun px-7" onClick={submit} disabled={busy !== null} aria-keyshortcuts="Control+Shift+Enter Meta+Shift+Enter">
                  {busy === "submit" ? "Submitting" : "Submit"}
                </button>
              </div>
            </div>

            <div className="mt-4 min-h-[5.5rem] border-t-2 border-cabinet-700 pt-3.5" aria-live="polite">
              {busy === "run" || busy === "submit" ? (
                <p className="text-cabinet-200">
                  {pythonStatus === "ready" ? "Running your code against the targets." : "Warming up Python. The first run takes a few seconds while it downloads."}
                </p>
              ) : outcome?.fatal ? (
                <div>
                  <p className="label text-flame-400">{outcome.timedOut ? "Tilt: out of time" : "Tilt: your code did not run"}</p>
                  <pre className="mt-1.5 max-h-40 overflow-auto whitespace-pre-wrap font-mono text-[0.9375rem] text-cream-50">{outcome.fatal}</pre>
                </div>
              ) : selected !== null ? (
                <ResultDetail level={level} test={level.tests[selected]} result={resultFor(level.tests[selected])} index={selected} />
              ) : (
                <p className="text-cabinet-200">
                  {outcome
                    ? "Pick a target to see what it checked."
                    : practice
                      ? "Run tries the numbered targets. Submit goes for all of them, hidden ones included. Nothing here is scored."
                      : warmup
                        ? "Run tries the numbered targets. Submit goes for all of them and banks the level. A miss costs nothing here."
                        : "Run tries the numbered targets and costs nothing. Submit goes for all of them, hidden ones included, and a miss costs 3%."}
                </p>
              )}
              {notice && !busy && <p className="mt-2 font-semibold text-sun-400">{notice}</p>}
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[0.8125rem] text-cabinet-300">
              <p>Run: Ctrl or Cmd + Enter. Submit: add Shift. Leave the editor: Esc, then Tab.</p>
              <button type="button" className="flex items-center gap-1.5 font-semibold hover:text-sun-400" onClick={() => setCode(level.starter)}>
                <RotateCcw size={13} strokeWidth={3} aria-hidden />
                Reset code
              </button>
            </div>
          </div>
        </section>
      </main>

      {cleared && <Debrief level={level} result={cleared} onReplay={onReplay} />}
      {solved && <PracticeDone level={level} seconds={solved.seconds} solves={solved.solves} onAgain={onReplay} />}
    </div>
  );
}
