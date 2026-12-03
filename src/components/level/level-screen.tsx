"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { LEVELS, getLevel, levelIndex } from "@/content/levels";
import type { Level } from "@/content/types";
import { api, ApiError } from "@/lib/client/api";
import { python } from "@/lib/client/python";
import { play } from "@/lib/client/sound";
import type { Attempt, LevelRecord } from "@/lib/types";
import { CoinDoor } from "../coin-door";
import { useSession } from "../session";
import { Wordmark } from "../top-rail";
import { Briefing } from "./briefing";
import { LevelPlay } from "./level-play";

interface AttemptAnswer {
  attempt: Attempt | null;
  now: number;
  solution: string | null;
}

type Phase =
  | { at: "loading" }
  | { at: "blocked"; message: string; locked: boolean }
  | { at: "briefing"; solution: string | null; error: string | null }
  | { at: "playing"; attempt: Attempt; clockOffset: number; solution: string | null };

const blocked = (error: unknown): Phase => ({
  at: "blocked",
  message: error instanceof ApiError ? error.message : "The machine jammed. Reload to try again.",
  locked: error instanceof ApiError && error.status === 403,
});

const Waiting = () => <main className="grid min-h-dvh place-items-center text-cabinet-200">Setting up the table</main>;

/**
 * One level, for one signed-in player. It opens on the briefing, where nothing
 * is timed, unless the clock is already running on this level: then it goes
 * straight back into play, so a reload never resets a timer.
 */
function LevelGate({ level, userId, record }: { level: Level; userId: string; record?: LevelRecord }) {
  const [phase, setPhase] = useState<Phase>({ at: "loading" });
  const [launching, setLaunching] = useState(false);

  const check = useCallback(
    (resume: boolean) =>
      api<AttemptAnswer>("/api/attempt/status", { levelId: level.id }).then(
        (answer): Phase =>
          answer.attempt && resume
            ? { at: "playing", attempt: answer.attempt, clockOffset: answer.now - Date.now(), solution: answer.solution }
            : { at: "briefing", solution: answer.solution, error: null },
        blocked,
      ),
    [level.id],
  );

  useEffect(() => {
    let live = true;
    // Python takes a second or two to download. Start now, while the player reads.
    void python.boot().catch(() => undefined);
    void check(true).then((next) => {
      if (live) setPhase(next);
    });
    return () => {
      live = false;
    };
  }, [check]);

  async function launch() {
    if (launching) return;
    setLaunching(true);
    play("coin");
    try {
      const answer = await api<AttemptAnswer & { attempt: Attempt }>("/api/attempt/start", { levelId: level.id, restart: true });
      setPhase((current) => ({
        at: "playing",
        attempt: answer.attempt,
        clockOffset: answer.now - Date.now(),
        solution: answer.solution ?? (current.at === "briefing" ? current.solution : null),
      }));
    } catch (error) {
      const failure = blocked(error);
      setPhase((current) =>
        failure.at === "blocked" && !failure.locked && current.at === "briefing" ? { ...current, error: failure.message } : failure,
      );
    }
    setLaunching(false);
  }

  if (phase.at === "loading") return <Waiting />;

  if (phase.at === "blocked") {
    const previous = LEVELS[levelIndex(level.id) - 1];
    return (
      <main className="mx-auto grid min-h-dvh w-full max-w-lg place-items-center px-4 py-12">
        <div className="rule-card p-8">
          {phase.locked && <Lock size={30} strokeWidth={2.5} aria-hidden className="text-flame-600" />}
          <h1 className="display mt-3 text-3xl">{phase.locked ? "This lamp is still dark" : "The table would not start"}</h1>
          <p className="mt-3 text-lg text-ink-soft">
            {phase.locked && previous ? `Clear ${previous.title} first and ${level.title} opens up.` : phase.message}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            {phase.locked && previous ? (
              <Link href={`/play/${previous.id}`} className="btn btn-sun">
                Play {previous.title}
              </Link>
            ) : (
              <button
                type="button"
                className="btn btn-sun"
                onClick={() => {
                  setPhase({ at: "loading" });
                  void check(true).then(setPhase);
                }}
              >
                Try again
              </button>
            )}
            <Link href="/play" className="font-semibold underline decoration-ink/40 underline-offset-4">
              Back to the playfield
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (phase.at === "briefing") {
    return <Briefing level={level} record={record} launching={launching} error={phase.error} onLaunch={() => void launch()} />;
  }

  return (
    <LevelPlay
      // A new attempt starts from a clean screen.
      key={phase.attempt.startedAt}
      level={level}
      userId={userId}
      started={phase.attempt}
      clockOffset={phase.clockOffset}
      savedSolution={phase.solution}
      alreadyCleared={Boolean(record)}
      onReplay={() => {
        setPhase({ at: "loading" });
        // Back to the briefing, never straight into the old attempt.
        void check(false).then(setPhase);
      }}
    />
  );
}

export function LevelScreen({ levelId }: { levelId: string }) {
  const level = getLevel(levelId)!;
  const { me } = useSession();

  if (me === null) return <Waiting />;

  if (!me.user) {
    return (
      <main className="mx-auto w-full max-w-lg px-4 py-12">
        <Wordmark />
        <h1 className="heading mt-8 text-3xl">Sign in to play {level.title}</h1>
        <p className="mt-2 text-lg text-cabinet-200">Your clock, your score and your place on the table are saved to your callsign.</p>
        <div className="mt-7">
          <CoinDoor heading={false} />
        </div>
      </main>
    );
  }

  return <LevelGate key={me.user.id} level={level} userId={me.user.id} record={me.progress[levelId]} />;
}
