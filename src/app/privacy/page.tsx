import type { Metadata } from "next";
import Link from "next/link";
import { Footer, TopRail } from "@/components/top-rail";

export const metadata: Metadata = {
  title: "Privacy",
  description: "Everything Runtime Rush keeps about you, why, and how to delete it.",
};

const LINK = "font-semibold text-cream-50 underline decoration-cream-50/40 underline-offset-4 hover:decoration-cream-50";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="display text-2xl text-sun-400">{title}</h2>
      <div className="mt-3 space-y-3 text-lg leading-relaxed text-cabinet-200">{children}</div>
    </section>
  );
}

export default function Privacy() {
  return (
    <>
      <TopRail />
      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
        <h1 className="lettering origin-left -rotate-2 text-[clamp(2.4rem,6vw,3.5rem)]">Privacy</h1>
        <p className="mt-6 max-w-[60ch] text-lg text-cabinet-200">
          Runtime Rush keeps as little about you as it can. This page lists all of it. Last updated 3 December 2026.
        </p>

        <Section title="What the game keeps">
          <ul className="list-disc space-y-2 pl-6">
            <li>
              <strong className="text-cream-50">Your callsign.</strong> It appears on the high-score table next to your score, for anyone to see.
            </li>
            <li>
              <strong className="text-cream-50">Your password, if you set one,</strong> stored only as a salted, deliberately slow hash. The password
              itself is never kept.
            </li>
            <li>
              <strong className="text-cream-50">If you sign in with GitHub or Google,</strong> that account&apos;s id number, so the game knows you
              next time. Not your email, your name or your picture. The game asks GitHub for no permissions and Google only for the bare
              sign-in. On your first GitHub sign-in, your GitHub username is offered as a callsign suggestion and kept for 15 minutes at most.
            </li>
            <li>
              <strong className="text-cream-50">Your game:</strong> levels cleared, scores, the code you last submitted on each level, how often you
              solved each practice level, and the run in progress.
            </li>
          </ul>
        </Section>

        <Section title="Cookies">
          <p>
            One cookie keeps you signed in, for up to 60 days. Another marks your browser as one you have signed in from before, for up to 180
            days, so other people&apos;s wrong guesses at your password cannot lock you out. During GitHub or Google sign-in, a one-time cookie
            protects the round trip. There are no advertising or tracking cookies and no analytics.
          </p>
        </Section>

        <Section title="Your internet address">
          <p>
            Recent sign-in and sign-up attempts are counted per internet address to slow down password guessing and spam. Those counts expire on
            their own within an hour.
          </p>
        </Section>

        <Section title="Your code and the tutor">
          <p>
            Your Python runs in your own browser, not on a server. The Python interpreter (Pyodide) is downloaded from the jsDelivr network, which
            sees that download like any website would.
          </p>
          <p>
            When you ask the tutor a question, your question, your current code and your last test results are sent through{" "}
            <a className={LINK} href="https://openrouter.ai/privacy">
              OpenRouter
            </a>{" "}
            to the AI model that writes the answer. The game asks OpenRouter to use only model providers that neither keep nor train on
            that data, and the game does not keep the conversation either.
          </p>
        </Section>

        <Section title="Where it is kept">
          <p>
            The site is hosted by Vercel, and game data is kept in an Upstash Redis database. They handle it only to run the site. Like most hosts,
            Vercel may keep short-lived request logs.
          </p>
        </Section>

        <Section title="Deleting it">
          <p>
            On{" "}
            <Link className={LINK} href="/account">
              your account page
            </Link>
            , &ldquo;Delete your account&rdquo; removes your callsign, password, connected GitHub or Google sign-in, scores, saved code and practice
            record at once. It cannot be undone.
          </p>
        </Section>

        <Section title="Questions">
          <p>
            Runtime Rush is open source. Ask anything by{" "}
            <a className={LINK} href="https://github.com/rmichak/runtime-rush/issues">
              opening an issue on GitHub
            </a>
            .
          </p>
        </Section>
      </main>
      <Footer />
    </>
  );
}
