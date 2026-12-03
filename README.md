# Runtime Rush

Interview practice, played like a pinball table. You solve classic algorithm problems in Python against a
clock, and the level is worth less the longer you take.

**Play it:** https://runtime-rush-kappa.vercel.app

## What is in it

- **30 levels in five zones**, cleared in order: Plunger Lane (very beginning), Bumpers (easy), Ramps (medium),
  Multiball (hard) and Wizard Mode (expert). FizzBuzz is level 1. N-Queens is level 30.
- **A draining clock.** Each level starts at its full value, holds for a 20-second ball save while you read, then
  drains toward a quarter of that value. Clearing on your first submit and clearing without hints both pay a
  bonus.
- **Hints that cost points.** Four kinds, cheapest first: a one-line Nudge (8%), the Pattern Lamp that names the
  technique (10%), an X-Ray animation of the technique running (15%), and the Blueprint, the whole approach in
  plain English (22%).
- **The Operator**, a tutor chatbot that sees your code and your last test run. It explains errors, clarifies
  the problem and asks leading questions. It will not write the solution, and it will not give away for free
  what a paid hint contains.
- **The manual.** 24 short pages on the Python features, data structures and techniques the levels are built
  from. Each has a plain-language explanation, runnable Python, an animation, common mistakes and links to
  further reading. Every level opens on a briefing that lists the pages worth reading first, and nothing is
  timed until you launch. No page solves a level.
- **Explainers.** Every level has a step-through animation of what the problem is asking.
- **High scores.** Your score is the sum of your best result on each level. Replaying a level can only raise it.
- **Simple sign-up.** A callsign and a password. No email.

Your Python runs in your own browser, in [Pyodide](https://pyodide.org). Nothing you type is executed on a
server.

## Run it locally

You need Node 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no configuration the game uses in-memory storage, which is wiped when the
server restarts, and the Operator tells you it is not set up.

To turn everything on, copy `.env.example` to `.env.local` and fill it in:

| Variable | What it does |
| --- | --- |
| `ANTHROPIC_API_KEY` | Powers the Operator. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Stores players, progress and high scores. `KV_REST_API_URL` and `KV_REST_API_TOKEN` are read as well. Keys are prefixed `rr:` in production and `rr-dev:` elsewhere, so the database can be shared. |
| `TUTOR_MODEL` | Optional. The model the Operator uses. Defaults to `claude-opus-5-5`. |
| `TUTOR_DAILY_CAP` | Optional. Tutor messages answered per day across all players. Defaults to 300. |
| `TUTOR_PLAYER_DAILY_LIMIT` | Optional. Tutor messages per player per day. Defaults to 60. |

The two caps bound what the tutor can cost you. Lower them, or point `TUTOR_MODEL` at a smaller model, if you
expect a crowd.

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run validate                    # every level: shape, tests, animations
npm run validate:primers            # every manual page, and runs each code example
npm run validate:primers -- --links # also requests every "read more" link
npm run build
```

## How it is put together

- `src/content/levels/` holds the levels, one file per zone. A level is data: statement, examples, starter
  code, tests, four hints, two animations and a debrief.
- `src/content/primers/` holds the manual pages. `src/content/prep.ts` says which pages each level lists.
- `src/lib/scoring.ts` is the whole scoring model, shared by the browser and the server.
- `src/lib/server/` has sign-in, the game rules, storage and the tutor.
- `public/py-worker.js` and `public/py/harness.py` run a player's code against the tests in a web worker.
- `src/components/` is the interface. `dmd.tsx` draws the dot-matrix display and `film.tsx` plays the
  animations.

Next.js (App Router), React, TypeScript, Tailwind CSS, CodeMirror, Pyodide, Upstash Redis and the Claude API.

### Add a level

Add an object to the right file in `src/content/levels/`, add its reading list to `src/content/prep.ts`, put a
reference solution in `solutions/`, then run `npm run validate` and `npm run validate:primers`.

### Add a manual page

Add the id to `src/content/primers/types.ts` and the page to the matching file beside it. The validator
enforces the length limits and executes every code example. Pages teach an idea on their own examples. They
must not work through one of the levels.

## Things to know

- **`solutions/` contains spoilers.** It holds a reference solution for every level, used to check the tests.
- **The scoreboard is for fun.** Tests run in the browser, so someone determined can report a clear they did
  not earn. The server keeps the clock and the prices, and it does not re-run your code. Do not use the table
  to certify anything.
- **Replaying restarts the clock** after you have seen the problem. That is deliberate: practice is the point,
  and a faster replay is a real improvement.

## License

MIT. See [LICENSE](LICENSE).
