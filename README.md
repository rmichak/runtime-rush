# Runtime Rush

Interview practice, played like a pinball table. You solve classic algorithm problems in Python against a
clock, and the level is worth less the longer you take.

**Play it:** https://runtime-rush-kappa.vercel.app

## What is in it

- **First Ball**, a warm-up for people who have never written code: ten tiny levels, one idea each, from
  a function that hands back a greeting to counting letters with a loop. No clock, free hints, and a missed submit costs nothing.
- **The main table: 30 interview classics in five zones**, cleared in order: Plunger Lane (very beginning),
  Bumpers (easy), Ramps (medium), Multiball (hard) and Wizard Mode (expert). FizzBuzz is level 1. N-Queens is
  level 30.
- **Eight side tables**, six levels each, that drill one topic: Linked Lists, Trees, Binary Search, Numbers and
  Grids, Dynamic Programming, Graphs, Backtracking and Design (build a data structure as a class). They open
  once Plunger Lane is cleared, and a side table never blocks the main climb.
- **Practice mode.** Every level, grouped by the technique it trains, with no clock, no score, no locks and free
  hints. Practice never touches the high-score table.
- **A draining clock.** Each level starts at its full value, holds for a 20-second ball save while you read, then
  drains toward a quarter of that value. Clearing on your first submit and clearing without hints both pay a
  bonus.
- **Hints that cost points.** Four kinds, cheapest first: a one-line Nudge (8%), the Pattern Lamp that names the
  technique (10%), an X-Ray animation of the technique running (15%), and the Blueprint, the whole approach in
  plain English (22%).
- **The Operator**, a tutor chatbot that sees your code and your last test run. It explains errors, clarifies
  the problem and asks leading questions. It will not write the solution, and it will not give away for free
  what a paid hint contains.
- **The manual.** 41 short pages on the Python features, data structures and techniques the levels are built
  from. Each has a plain-language explanation, runnable Python, an animation, common mistakes and links to
  further reading. Every level opens on a briefing that lists the pages worth reading first, and nothing is
  timed until you launch. No page solves a level.
- **Explainers.** Every level has a step-through animation of what the problem is asking.
- **High scores.** Your score is the sum of your best result on each level. Replaying a level can only raise it.
- **Simple sign-in.** GitHub, Google, or a callsign and a password. The game never stores an email address or
  a real name: a GitHub or Google sign-in keeps only that account's id. Players can connect or disconnect
  either provider, set a password, or delete their account and everything in it from the account page.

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
| `OPENROUTER_API_KEY` | Powers the Operator, through [OpenRouter](https://openrouter.ai). Give the key a credit limit in OpenRouter to cap what the tutor can spend; when it runs out, the Operator says so and hints keep working. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Stores players, progress and high scores. `KV_REST_API_URL` and `KV_REST_API_TOKEN` are read as well. Keys are prefixed `rr:` in production and `rr-dev:` elsewhere, so the database can be shared. |
| `TUTOR_MODEL` | Optional. The OpenRouter model the Operator uses, such as `openai/gpt-5-mini`. List several, separated by commas, to fall back in order. Defaults to `anthropic/claude-haiku-5.5`. |
| `TUTOR_DAILY_CAP` | Optional. Tutor messages answered per day across all players. Defaults to 300. |
| `TUTOR_PLAYER_DAILY_LIMIT` | Optional. Tutor messages per player per day. Defaults to 60. |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Optional. Turns on "Sign in with GitHub". See below. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional. Turns on "Sign in with Google". See below. |
| `APP_ORIGIN` | Optional. The site's own address, such as `https://runtime-rush-kappa.vercel.app`, used to build the sign-in return address. Without it the request's host is used. |

The two caps bound what the tutor can cost you. Lower them, or point `TUTOR_MODEL` at a smaller model, if you
expect a crowd.

### Sign in with GitHub or Google

Each provider is a small OAuth app you register once. A provider without both of its values is not offered.

**GitHub:** Settings, Developer settings, OAuth Apps, New OAuth App. Set the homepage URL to your site and the
authorization callback URL to `https://YOUR-SITE/api/auth/oauth/github/callback`. Copy the client ID, generate a
client secret, and set both variables. GitHub allows one callback per app, so make a second app with
`http://localhost:3000/api/auth/oauth/github/callback` for local development. The game asks for no scopes, so
it can read only the account's public profile.

**Google:** in Google Cloud Console, set up the OAuth consent screen (External, with only the `openid` scope),
then Credentials, Create credentials, OAuth client ID, Web application. Add
`https://YOUR-SITE/api/auth/oauth/google/callback` and `http://localhost:3000/api/auth/oauth/google/callback` as
authorized redirect URIs, and set both variables.

Sign-in uses the authorization code flow with PKCE and a one-time state cookie. A new player picks a callsign
after the provider sends them back.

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

- `src/content/levels/` holds the levels, one file per zone or table. A level is data: statement, examples,
  starter code, tests, four hints, two animations and a debrief. `src/content/tables.ts` lists the tables and
  `src/content/unlock.ts` decides what is open, for the browser and the server alike.
- `src/content/primers/` holds the manual pages. `src/content/prep.ts` says which pages each level lists.
- `src/lib/scoring.ts` is the whole scoring model, shared by the browser and the server.
- `src/lib/server/` has sign-in, the game rules, storage and the tutor.
- `public/py-worker.js` and `public/py/harness.py` run a player's code against the tests in a web worker. The
  harness builds linked lists and trees from plain lists for the levels that take them, and replays a list of
  method calls for the levels that ask for a class.
- `src/components/` is the interface. `dmd.tsx` draws the dot-matrix display and `film.tsx` plays the
  animations.

Next.js (App Router), React, TypeScript, Tailwind CSS, CodeMirror, Pyodide, Upstash Redis and OpenRouter.

### Add a level

Add an object to the right file in `src/content/levels/`. A main-table level gets its reading list in
`src/content/prep.ts`; a level on any other table carries its own `prep` list. Put a reference solution in
`solutions/`, then run `npm run validate` (or `npm run validate -- --table <id>` for one table) and
`npm run validate:primers`.

### Add a manual page

Add the id to `src/content/primers/types.ts` and the page to the matching file beside it. The validator
enforces the length limits and executes every code example. Pages teach an idea on their own examples. They
must not work through one of the levels.

## Things to know

- **`solutions/` contains spoilers.** It holds a reference solution for every level, used to check the tests.
- **The scoreboard is for fun.** Tests run in the browser, so someone determined can report a clear they did
  not earn. The server keeps the clock and the prices, and it does not re-run your code. Do not use the table
  to certify anything.
- **Security.** Every page is served with a content security policy, and the Python worker gets its own
  policy that lets in Pyodide's CDN and nothing else from outside. Requests that change anything must come from the site itself.
  Sign-in, the tutor and account changes are rate limited.
- **Replaying restarts the clock** after you have seen the problem. That is deliberate: practice is the point,
  and a faster replay is a real improvement.

## License

MIT. See [LICENSE](LICENSE).
