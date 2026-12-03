# Product

<!-- impeccable:product-schema 1 -->

> Written without an interview: the owner asked for an uninterrupted build. Everything
> below comes from the original brief; lines marked *(inferred)* are assumptions to confirm.

## Platform

web

## Stack

delegated: Next.js (App Router) + TypeScript + Tailwind on Vercel, because the brief names
Vercel as the deploy target. Python runs in the browser through Pyodide, so no learner code
executes on the server. Accounts and the leaderboard live in Redis.

## Users

People preparing for coding interviews who want to practice classic algorithm problems in
Python, from people who have never written a line of code to people drilling expert-level
problems. The owner asked for "a really dirt-simple start" for absolute beginners that takes
them "all the way through" to expert. *(inferred)* Many are students practicing on a laptop
in short sessions.

## Product Purpose

Runtime Rush turns interview practice into a timed game. A learner clears one level at a
time, from the very beginning to expert. Each level is a classic problem solved in Python
against a running clock. Success is a learner who keeps coming back, clears harder levels,
and can explain the pattern behind each problem.

## Positioning

The score drains while the clock runs, so speed is the score. Help is always available but
never free: hints cost points, and the tutor chatbot coaches without ever handing over the
solution.

## Operating Context

- A level is played in one sitting: read the problem, write Python, run the tests, submit.
- Problems are the common interview set (FizzBuzz, Two Sum, Valid Parentheses, and so on),
  written fresh for this product.
- Sign-in is GitHub, Google, or a callsign and a password. No email or real name is stored;
  the callsign is the only public identity.
- A public leaderboard ranks players by total score.

## Capabilities and Constraints

- Timer on every level; points fall the longer a level takes.
- First Ball: an untimed warm-up for people who have never programmed. Free hints, no score
  drain, misses cost nothing.
- The main table: five difficulty tiers, cleared in order, one level at a time.
- Side tables, one topic each, open after the first tier. They never block the main climb.
- Practice mode: every level, no clock, no score, no locks, free hints. It never touches the
  leaderboard.
- Hints are bought with points. Several kinds of hint exist.
- A tutor chatbot answers questions about the current problem and must not give the solution.
- Visual explainers animate what a problem is asking.
- A manual of short concept pages (Python basics, data structures, techniques) gives the
  background each level assumes. A level opens on an untimed briefing that lists its pages.
  Pages never work through a level, and a level's own technique page stays shut in that
  level until the player buys the Pattern Lamp or clears it.
- Python only for now. Syntax highlighting in the editor.
- Open source and public.
- Tests run in the learner's browser, so a determined player can fake a clear. The
  leaderboard is for fun, not for certification.

## Brand Commitments

- Name: Runtime Rush *(inferred; the brief did not name the product)*.
- The brief asks for "flashy" and "fun". That is binding.

## Evidence on Hand

No testimonials, user counts, or outcome claims exist. Do not invent any. Leaderboard
entries shown anywhere must be real players.

## Product Principles

1. Speed is the score. The clock is always visible and always matters.
2. Help costs something. A hint is a trade, never a giveaway.
3. The tutor teaches the pattern and never writes the answer.
4. One level at a time. Progress is a visible climb from a first line of code to expert.
   Side tables and practice widen the climb; they never replace it.
5. Show the problem, do not only describe it.
