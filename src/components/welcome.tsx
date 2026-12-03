"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/client/api";
import { play } from "@/lib/client/sound";
import type { Provider } from "@/lib/types";
import { PROBLEMS } from "./account";
import { CoinDoor } from "./coin-door";
import { useSession } from "./session";

const PROVIDER_LABEL: Record<Provider, string> = { github: "GitHub", google: "Google" };

/**
 * Where a player lands after signing in with GitHub or Google for the first
 * time: they pick the callsign that goes on the high-score table. Also where a
 * provider sign-in that went wrong explains itself.
 */
export function Welcome() {
  const { me, refresh } = useSession();
  const router = useRouter();
  const problem = useSearchParams().get("problem");
  const [pending, setPending] = useState<{ provider: Provider; suggested: string } | null | undefined>(undefined);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void api<{ pending: { provider: Provider; suggested: string } | null }>("/api/auth/oauth/pending").then(
      (answer) => {
        if (!live) return;
        setPending(answer.pending);
        if (answer.pending?.suggested) setName(answer.pending.suggested);
      },
      () => {
        if (live) setPending(null);
      },
    );
    return () => {
      live = false;
    };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    play("coin");
    try {
      await api("/api/auth/oauth/finish", { name });
      await refresh();
      router.push("/play");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "The machine jammed. Try that again.");
      setBusy(false);
    }
  }

  if (pending === undefined || me === null) {
    return <main className="grid min-h-[60vh] place-items-center text-cabinet-200">Opening the coin door</main>;
  }

  if (pending) {
    return (
      <main className="mx-auto w-full max-w-lg px-4 py-12">
        <h1 className="lettering origin-left -rotate-2 text-[clamp(2.2rem,6vw,3rem)]">One last thing</h1>
        <form onSubmit={submit} className="rule-card mt-8 p-7 sm:p-8" noValidate>
          <h2 className="display text-2xl">Pick your callsign</h2>
          <p className="mt-2 text-ink-soft">
            You are signed in with {PROVIDER_LABEL[pending.provider]}. Your callsign is the name on the high-score table. It is all anyone sees.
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
          <p role="alert" className={`mt-3 min-h-6 font-semibold text-flame-700 ${error ? "" : "invisible"}`}>
            {error ?? "."}
          </p>
          <button type="submit" className="btn btn-sun mt-1 px-8 text-base" disabled={busy}>
            {busy ? "Starting" : "Press start"}
          </button>
        </form>
      </main>
    );
  }

  if (me.user) {
    return (
      <main className="mx-auto w-full max-w-lg px-4 py-12">
        <h1 className="lettering origin-left -rotate-2 text-[clamp(2.2rem,6vw,3rem)]">{problem ? "Still signed in" : "You are in"}</h1>
        {problem && PROBLEMS[problem] && (
          <p role="alert" className="mt-6 font-semibold text-flame-400">
            {PROBLEMS[problem]}
          </p>
        )}
        <p className="mt-6 text-lg text-cabinet-200">Signed in as {me.user.name}.</p>
        <Link href="/play" className="btn btn-sun mt-6">
          Open the playfield
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-lg px-4 py-12">
      <h1 className="lettering origin-left -rotate-2 text-[clamp(2.2rem,6vw,3rem)]">Sign in</h1>
      {problem && PROBLEMS[problem] && (
        <p role="alert" className="mt-6 font-semibold text-flame-400">
          {PROBLEMS[problem]}
        </p>
      )}
      <div className="mt-6">
        <CoinDoor heading={false} />
      </div>
    </main>
  );
}
