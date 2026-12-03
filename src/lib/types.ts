import type { HintKind } from "./scoring";

/** A player's best result on one level. */
export interface LevelRecord {
  best: number;
  lamps: 1 | 2 | 3;
  bestSeconds: number;
  clears: number;
}

/** levelId -> record, for every level the player has cleared. */
export type Progress = Record<string, LevelRecord>;

/** The level a player is on right now. The server's clock is the one that counts. */
export interface Attempt {
  levelId: string;
  /** Server time in milliseconds. */
  startedAt: number;
  hints: HintKind[];
  misses: number;
}

export interface LeaderboardRow {
  place: number;
  id: string;
  name: string;
  score: number;
  cleared: number;
  lamps: number;
}

/** What GET /api/me returns. */
/** Outside accounts a player can sign in with. */
export type Provider = "github" | "google";

/** The signed-in player's account page. */
export interface Account {
  name: string;
  createdAt: number;
  methods: { password: boolean; providers: Provider[] };
  /** Providers this copy of the game has keys for. */
  available: Provider[];
}

export interface Me {
  user: { id: string; name: string } | null;
  progress: Progress;
  /** level id -> times solved in practice mode. Never worth points. */
  practice: Record<string, number>;
  total: number;
  place: number | null;
  /** Outside accounts this copy of the game can sign in with. */
  providers: Provider[];
}

/** One test's outcome, as the Python harness reports it. */
export interface TestResult {
  ok: boolean;
  args: string;
  expected: string;
  got: string | null;
  error: string | null;
  stdout: string;
  ms: number;
}

export interface RunOutcome {
  /** Set when the code could not run at all: a syntax error, a missing function, a timeout. */
  fatal: string | null;
  stdout?: string;
  results: TestResult[];
  /** True when the run was killed for taking too long. */
  timedOut?: boolean;
  /** True when Python broke and has to be started again before the next run. */
  restart?: boolean;
}
