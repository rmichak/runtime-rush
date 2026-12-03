"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Volume2, VolumeX } from "lucide-react";
import { useSyncExternalStore } from "react";
import { onSoundChange, setSoundEnabled, soundEnabled } from "@/lib/client/sound";
import { formatScore } from "@/lib/scoring";
import { useSession } from "./session";

export function SoundToggle() {
  // "On" for the server render, then the saved choice.
  const on = useSyncExternalStore(onSoundChange, soundEnabled, () => true);
  return (
    <button
      type="button"
      onClick={() => setSoundEnabled(!on)}
      aria-pressed={on}
      aria-label={on ? "Sound is on. Turn sound off" : "Sound is off. Turn sound on"}
      title={on ? "Sound on" : "Sound off"}
      className="grid size-10 place-items-center rounded-full text-cabinet-200 transition-colors hover:bg-cabinet-700 hover:text-sun-400"
    >
      {on ? <Volume2 size={20} aria-hidden /> : <VolumeX size={20} aria-hidden />}
    </button>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`lettering lettering-sm inline-block text-[1.35rem] ${className}`} aria-label="Runtime Rush, home">
      Runtime Rush
    </Link>
  );
}

const NAV: { href: string; label: string; short?: string }[] = [
  { href: "/play", label: "Playfield" },
  { href: "/practice", label: "Practice" },
  { href: "/manual", label: "Manual" },
  { href: "/scores", label: "High scores", short: "Scores" },
];

/** The rail across the top of every screen except a level in play. */
export function TopRail() {
  const { me, signOut } = useSession();
  const pathname = usePathname();
  return (
    <header className="relative z-20 border-b-2 border-ink bg-cabinet-900">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Wordmark />
        <nav aria-label="Main" className="flex items-center gap-1">
          {NAV.map((item) => {
            const current = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={`label rounded-full px-3 py-2 transition-colors ${
                  current ? "bg-cabinet-700 text-sun-400" : "text-cabinet-200 hover:bg-cabinet-700 hover:text-cream-50"
                }`}
              >
                {item.short ? (
                  <>
                    <span className="sm:hidden">{item.short}</span>
                    <span className="hidden sm:inline">{item.label}</span>
                  </>
                ) : (
                  item.label
                )}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          {me?.user ? (
            <>
              <Link
                href="/account"
                title="Your account"
                aria-label={`${me.user.name}, ${formatScore(me.total)} points. Your account`}
                className="mr-1 flex items-baseline gap-2 rounded-full border-2 border-ink bg-cabinet-950 px-3.5 py-1.5 transition-colors hover:border-sun-400"
              >
                <span className="label text-cabinet-200">{me.user.name}</span>
                <span className="tabular condensed font-extrabold text-sun-400">{formatScore(me.total)}</span>
              </Link>
              <SoundToggle />
              <button
                type="button"
                onClick={() => void signOut()}
                aria-label="Sign out"
                title="Sign out"
                className="grid size-10 place-items-center rounded-full text-cabinet-200 transition-colors hover:bg-cabinet-700 hover:text-sun-400"
              >
                <LogOut size={19} aria-hidden />
              </button>
            </>
          ) : (
            <>
              <SoundToggle />
              {me && pathname !== "/" && (
                <Link href="/#start" className="btn btn-sun btn-sm ml-1">
                  Sign in
                </Link>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-auto border-t-2 border-ink bg-cabinet-900">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-4 py-6 text-sm text-cabinet-200 sm:px-6">
        <p>Your Python runs in your own browser. Nothing you type is executed on a server.</p>
        <p>
          Open source under the MIT license.{" "}
          <a className="link" href="https://github.com/rmichak/runtime-rush">
            Source on GitHub
          </a>
          {" · "}
          <Link className="link" href="/privacy">
            Privacy
          </Link>
        </p>
      </div>
    </footer>
  );
}
