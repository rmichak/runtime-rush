"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { LEVELS } from "@/content/levels";
import { continueLevel } from "@/content/unlock";
import { api, ApiError } from "@/lib/client/api";
import { play } from "@/lib/client/sound";
import { formatScore, rankTitle } from "@/lib/scoring";
import type { Provider } from "@/lib/types";
import { useSession } from "./session";

const PROVIDER_LABEL: Record<Provider, string> = { github: "GitHub", google: "Google" };

/** The GitHub mark and Google "G", drawn as plain one-colour glyphs so they sit in the game's own buttons. */
function ProviderMark({ provider }: { provider: Provider }) {
  return provider === "github" ? (
    <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  ) : (
    <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M14.2 8.2H8.3M14.2 8.2A6.2 6.2 0 1 1 12.4 3.7" />
    </svg>
  );
}

/** Sign in with an outside account. Each button is a plain link: the browser leaves for the provider and comes back. */
export function ProviderButtons({ providers, next }: { providers: Provider[]; next: string }) {
  if (providers.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-3">
      {providers.map((provider) => (
        <a
          key={provider}
          href={`/api/auth/oauth/${provider}/start?next=${encodeURIComponent(next)}`}
          className="btn btn-cream gap-2.5"
          onClick={() => play("coin")}
        >
          <ProviderMark provider={provider} />
          {PROVIDER_LABEL[provider]}
        </a>
      ))}
    </div>
  );
}

/**
 * Where a player gets in: pick a callsign, or sign back in. Once signed in it
 * turns into the "continue" card.
 */
export function CoinDoor({ heading = true, next = "/play" }: { heading?: boolean; next?: string }) {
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
      router.push(next);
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
    const upNext = continueLevel(me.progress);
    const allDone = LEVELS.every((level) => me.progress[level.id]);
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
          {allDone
            ? "Every level is cleared. Replay any of them to raise your score."
            : cleared === 0
              ? "Never written code? Start on First Ball. Know some Python? Start the climb at FizzBuzz."
              : `Up next: ${upNext.title}.`}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <Link href={allDone || cleared === 0 ? "/play" : `/play/${upNext.id}`} className="btn btn-sun" onClick={() => play("coin")}>
            {allDone ? "Open the playfield" : cleared === 0 ? "Choose where to start" : "Continue"}
          </Link>
          {!allDone && cleared > 0 && (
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
      {me.providers.length > 0 && (
        <div className="mt-3">
          <p className="text-ink-soft">
            {registering ? "Fastest: sign in with an account you already have. Only its id is kept, never your email." : "Signed up with GitHub or Google? Use it again."}
          </p>
          <div className="mt-3">
            <ProviderButtons providers={me.providers} next={next} />
          </div>
          <p className="label mt-5 flex items-center gap-3 text-ink-soft before:h-0.5 before:flex-1 before:bg-ink/15 after:h-0.5 after:flex-1 after:bg-ink/15">
            or with a callsign
          </p>
        </div>
      )}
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
