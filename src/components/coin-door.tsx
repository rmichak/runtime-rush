"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { LEVELS } from "@/content/levels";
import { api, ApiError } from "@/lib/client/api";
import { play } from "@/lib/client/sound";
import { formatScore, rankTitle } from "@/lib/scoring";
import type { Progress } from "@/lib/types";
import { useSession } from "./session";

/** The first level the player has not cleared, or the last level if they have cleared them all. */
export function nextLevelId(progress: Progress): string {
  return (LEVELS.find((level) => !progress[level.id]) ?? LEVELS[LEVELS.length - 1]).id;
}

/**
 * Where a player gets in: pick a callsign, or sign back in. Once signed in it
 * turns into the "continue" card.
 */
export function CoinDoor({ heading = true }: { heading?: boolean }) {
  const { me, refresh } = useSession();
  const router = useRouter();
  const [mode, setMode] = useState<"register" | "login">("register");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    play("coin");
    try {
      await api(`/api/auth/${mode}`, { name, password });
      await refresh();
      router.push(mode === "register" ? `/play/${LEVELS[0].id}` : "/play");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "The machine jammed. Try that again.");
      setBusy(false);
    }
  }

  if (me === null) {
    return <div id="start" className="rule-card min-h-[23rem] p-7" aria-busy="true" />;
  }

  if (me.user) {
    const cleared = Object.keys(me.progress).length;
    const next = LEVELS.find((level) => level.id === nextLevelId(me.progress))!;
    const allDone = cleared === LEVELS.length;
    return (
      <div id="start" className="rule-card p-7 sm:p-8">
        <h2 className="display break-all text-4xl text-ink">{me.user.name}</h2>
        <dl className="mt-5 grid grid-cols-3 gap-3 border-y-2 border-ink/15 py-4">
          <div>
            <dt className="label text-ink-soft">Score</dt>
            <dd className="tabular condensed text-xl font-extrabold">{formatScore(me.total)}</dd>
          </div>
          <div>
            <dt className="label text-ink-soft">Cleared</dt>
            <dd className="tabular condensed text-xl font-extrabold">
              {cleared} of {LEVELS.length}
            </dd>
          </div>
          <div>
            <dt className="label text-ink-soft">Rank</dt>
            <dd className="condensed text-xl font-extrabold">{rankTitle(cleared, LEVELS.length)}</dd>
          </div>
        </dl>
        <p className="mt-5 text-ink-soft">
          {allDone ? "Every level is cleared. Replay any of them to raise your score." : `Up next: ${next.title}.`}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <Link href={allDone ? "/play" : `/play/${next.id}`} className="btn btn-sun" onClick={() => play("coin")}>
            {allDone ? "Open the playfield" : cleared === 0 ? "Launch the ball" : "Continue"}
          </Link>
          {!allDone && (
            <Link href="/play" className="font-semibold text-ink underline decoration-ink/40 underline-offset-4 hover:decoration-ink">
              See the playfield
            </Link>
          )}
        </div>
      </div>
    );
  }

  const registering = mode === "register";
  return (
    <form id="start" onSubmit={submit} className="rule-card p-7 sm:p-8" noValidate>
      {heading && <h2 className="display text-3xl text-ink">{registering ? "New player" : "Welcome back"}</h2>}
      <p className="mt-2 text-ink-soft">
        {registering
          ? "Pick a callsign and a password. No email. Your callsign goes on the high-score table."
          : "Sign in with your callsign to pick up where you left off."}
      </p>

      <label className="label mt-6 block text-ink" htmlFor="callsign">
        Callsign
      </label>
      <input
        id="callsign"
        className="field mt-1.5"
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={14}
        placeholder="3 to 14 letters or numbers"
        required
      />

      <label className="label mt-4 block text-ink" htmlFor="password">
        Password
      </label>
      <input
        id="password"
        type="password"
        className="field mt-1.5"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete={registering ? "new-password" : "current-password"}
        placeholder={registering ? "At least 6 characters" : ""}
        required
      />

      <p role="alert" className={`mt-3 min-h-6 font-semibold text-flame-700 ${error ? "" : "invisible"}`}>
        {error ?? "."}
      </p>

      <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-4">
        <button type="submit" className="btn btn-sun px-8 text-base" disabled={busy}>
          {busy ? "Starting" : registering ? "Press start" : "Sign in"}
        </button>
        <button
          type="button"
          className="font-semibold text-ink underline decoration-ink/40 underline-offset-4 hover:decoration-ink"
          onClick={() => {
            setMode(registering ? "login" : "register");
            setError(null);
          }}
        >
          {registering ? "I already have a callsign" : "I am new here"}
        </button>
      </div>
    </form>
  );
}
