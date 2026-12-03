"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/client/api";
import { play } from "@/lib/client/sound";
import type { Account, Provider } from "@/lib/types";
import { CoinDoor } from "./coin-door";
import { useSession } from "./session";

const PROVIDER_LABEL: Record<Provider, string> = { github: "GitHub", google: "Google" };

/** What went wrong on the way back from GitHub or Google, in words. */
export const PROBLEMS: Record<string, string> = {
  cancelled: "Sign-in was cancelled before it finished. Nothing changed.",
  expired: "That sign-in took too long or was started in another tab. Start it again from here.",
  taken: "That account is already connected to a different callsign. Sign in with it there, or disconnect it there first.",
  failed: "The provider did not answer properly, so nothing changed. Try again in a minute.",
};

const errorText = (error: unknown) => (error instanceof ApiError ? error.message : "The machine jammed. Try that again.");

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rule-card px-6 py-7 sm:px-8" aria-label={title}>
      <h2 className="display text-2xl">{title}</h2>
      {children}
    </section>
  );
}

function Connections({ account, reload }: { account: Account; reload: () => Promise<void> }) {
  const [busy, setBusy] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);
  const linked = account.methods.providers;
  const offered = Array.from(new Set([...account.available, ...linked]));
  const onlyWayIn = (provider: Provider) => !account.methods.password && linked.length === 1 && linked[0] === provider;

  async function connect(provider: Provider) {
    setBusy(provider);
    setError(null);
    try {
      const { url } = await api<{ url: string }>("/api/account/connect", { provider });
      window.location.assign(url);
    } catch (err) {
      setError(errorText(err));
      setBusy(null);
    }
  }

  async function disconnect(provider: Provider) {
    setBusy(provider);
    setError(null);
    try {
      await api("/api/account/disconnect", { provider });
      await reload();
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(null);
  }

  return (
    <Section title="Sign-in accounts">
      <p className="mt-2 text-ink-soft">
        Connect GitHub or Google to sign in with one press. The game keeps only the account&apos;s id, never your email or name.
      </p>
      {offered.length === 0 ? (
        <p className="mt-4 text-ink-soft">This copy of the game has no GitHub or Google sign-in set up.</p>
      ) : (
        <ul className="mt-5 space-y-3">
          {offered.map((provider) => {
            const isLinked = linked.includes(provider);
            return (
              <li key={provider} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border-2 border-ink bg-white px-4 py-3">
                <span className="condensed flex-1 text-lg font-extrabold uppercase tracking-wide">{PROVIDER_LABEL[provider]}</span>
                <span className={`label ${isLinked ? "text-jade-700" : "text-ink-soft"}`}>{isLinked ? "Connected" : "Not connected"}</span>
                {isLinked ? (
                  <button
                    type="button"
                    className="btn btn-sm btn-cream"
                    disabled={busy !== null || onlyWayIn(provider)}
                    title={onlyWayIn(provider) ? "Set a password first, so you can still get in" : undefined}
                    onClick={() => void disconnect(provider)}
                  >
                    {busy === provider ? "Working" : "Disconnect"}
                  </button>
                ) : (
                  account.available.includes(provider) && (
                    <button type="button" className="btn btn-sm btn-sun" disabled={busy !== null} onClick={() => void connect(provider)}>
                      {busy === provider ? "Opening" : "Connect"}
                    </button>
                  )
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p role="alert" className={`mt-3 font-semibold text-flame-700 ${error ? "" : "hidden"}`}>
        {error}
      </p>
    </Section>
  );
}

function PasswordForm({ account, reload }: { account: Account; reload: () => Promise<void> }) {
  const has = account.methods.password;
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      await api("/api/account/password", { current, next });
      setCurrent("");
      setNext("");
      setMessage({ ok: true, text: has ? "Password changed." : "Password set. You can now sign in with your callsign too." });
      await reload();
    } catch (err) {
      setMessage({ ok: false, text: errorText(err) });
    }
    setBusy(false);
  }

  return (
    <Section title={has ? "Change your password" : "Add a password"}>
      <p className="mt-2 text-ink-soft">
        {has
          ? "Type your current password, then the new one."
          : "You sign in with an outside account. A password lets you sign in with your callsign as well, and keeps you in if that account goes away."}
      </p>
      <form onSubmit={submit} className="mt-5 max-w-sm" noValidate>
        {/* Lets a password manager file the new password under the right callsign. */}
        <input type="text" autoComplete="username" value={account.name} readOnly hidden />
        {has && (
          <>
            <label className="label block text-ink" htmlFor="current-password">
              Current password
            </label>
            <input
              id="current-password"
              type="password"
              className="field mt-1.5"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              autoComplete="current-password"
              required
            />
          </>
        )}
        <label className={`label block text-ink ${has ? "mt-4" : ""}`} htmlFor="new-password">
          New password
        </label>
        <input
          id="new-password"
          type="password"
          className="field mt-1.5"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          autoComplete="new-password"
          placeholder="At least 6 characters"
          required
        />
        <p role="status" className={`mt-3 min-h-6 font-semibold ${message?.ok ? "text-jade-700" : "text-flame-700"}`}>
          {message?.text}
        </p>
        <button type="submit" className="btn btn-sun mt-1" disabled={busy}>
          {busy ? "Saving" : has ? "Change password" : "Set password"}
        </button>
      </form>
    </Section>
  );
}

function DeleteAccount({ account }: { account: Account }) {
  const { refresh } = useSession();
  const router = useRouter();
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = confirm.trim().toLowerCase() === account.name.toLowerCase();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !ready) return;
    setBusy(true);
    setError(null);
    try {
      await api("/api/account/delete", { confirm });
      await refresh();
      router.push("/");
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <Section title="Delete your account">
      <p className="mt-2 text-ink-soft">
        This removes your callsign, your scores, your saved code, your practice record and your place on the high-score table. It cannot be
        undone. Type <strong className="font-mono text-ink">{account.name}</strong> to confirm.
      </p>
      <form onSubmit={submit} className="mt-5 max-w-sm" noValidate>
        <label className="label block text-ink" htmlFor="confirm-delete">
          Your callsign
        </label>
        <input
          id="confirm-delete"
          className="field mt-1.5"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
        <p role="alert" className={`mt-3 min-h-6 font-semibold text-flame-700 ${error ? "" : "invisible"}`}>
          {error ?? "."}
        </p>
        <button type="submit" className="btn btn-flame" disabled={busy || !ready}>
          {busy ? "Deleting" : "Delete my account"}
        </button>
      </form>
    </Section>
  );
}

export function AccountPage() {
  const { me, signOut } = useSession();
  const params = useSearchParams();
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const connected = params.get("connected");
  const problem = params.get("problem");

  const reload = useCallback(async () => {
    try {
      setAccount(await api<Account>("/api/account"));
    } catch (err) {
      setFailed(errorText(err));
    }
  }, []);

  useEffect(() => {
    if (!me?.user) return;
    let live = true;
    void api<Account>("/api/account").then(
      (loaded) => {
        if (live) setAccount(loaded);
      },
      (err: unknown) => {
        if (live) setFailed(errorText(err));
      },
    );
    return () => {
      live = false;
    };
  }, [me?.user]);

  if (me === null) return <main className="grid min-h-[60vh] place-items-center text-cabinet-200">Opening the coin door</main>;

  if (!me.user) {
    return (
      <main className="mx-auto w-full max-w-lg px-4 py-12">
        <h1 className="lettering origin-left -rotate-2 text-[clamp(2.2rem,6vw,3rem)]">Your account</h1>
        <p className="mt-6 text-lg text-cabinet-200">Sign in to manage how you get in.</p>
        <div className="mt-6">
          <CoinDoor heading={false} next="/account" />
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
      <h1 className="lettering origin-left -rotate-2 text-[clamp(2.4rem,6vw,3.5rem)]">Your account</h1>
      <p className="mt-6 text-lg text-cabinet-200">
        Signed in as <strong className="text-cream-50">{me.user.name}</strong>.{" "}
        <button
          type="button"
          className="font-semibold text-cream-50 underline decoration-cream-50/40 underline-offset-4 hover:decoration-cream-50"
          onClick={() => {
            play("tick");
            void signOut().then(() => router.push("/"));
          }}
        >
          Sign out
        </button>
      </p>
      {connected && connected in PROVIDER_LABEL && (
        <p role="status" className="mt-4 font-semibold text-jade">
          {PROVIDER_LABEL[connected as Provider]} is connected. You can sign in with it from now on.
        </p>
      )}
      {problem && PROBLEMS[problem] && (
        <p role="alert" className="mt-4 font-semibold text-flame-400">
          {PROBLEMS[problem]}
        </p>
      )}
      {failed && (
        <p role="alert" className="mt-4 font-semibold text-flame-400">
          {failed}
        </p>
      )}
      {account ? (
        <div className="mt-8 space-y-6">
          <Connections account={account} reload={reload} />
          <PasswordForm account={account} reload={reload} />
          <DeleteAccount account={account} />
        </div>
      ) : (
        !failed && <p className="mt-8 text-cabinet-200">Loading your account</p>
      )}
      <p className="mt-8 text-cabinet-200">
        <Link href="/play" className="font-semibold text-cream-50 underline decoration-cream-50/40 underline-offset-4 hover:decoration-cream-50">
          Back to the playfield
        </Link>
      </p>
    </main>
  );
}
