import "server-only";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { getStore } from "./store";

const scrypt = promisify(scryptCallback) as (password: string, salt: string, keylen: number) => Promise<Buffer>;

const SESSION_COOKIE = "rr_session";
const SESSION_SECONDS = 60 * 60 * 24 * 60; // 60 days

export interface User {
  /** Lowercased callsign. The storage key. */
  id: string;
  /** Callsign as the player typed it. */
  name: string;
  createdAt: number;
}

interface StoredUser extends User {
  salt: string;
  hash: string;
}

export class AuthError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

export function checkCallsign(raw: unknown): string {
  const name = typeof raw === "string" ? raw.trim() : "";
  if (name.length < 3 || name.length > 14) throw new AuthError("Callsigns are 3 to 14 characters.");
  if (!/^[A-Za-z0-9_-]+$/.test(name)) throw new AuthError("Use letters, numbers, dashes and underscores only.");
  return name;
}

export function checkPassword(raw: unknown): string {
  const password = typeof raw === "string" ? raw : "";
  if (password.length < 6) throw new AuthError("Passwords need at least 6 characters.");
  if (password.length > 200) throw new AuthError("That password is too long.");
  return password;
}

async function hashPassword(password: string, salt: string): Promise<string> {
  return (await scrypt(password, salt, 64)).toString("hex");
}

async function openSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("hex");
  await getStore().set(`session:${token}`, userId, SESSION_SECONDS);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_SECONDS,
    path: "/",
  });
}

export async function register(rawName: unknown, rawPassword: unknown): Promise<User> {
  const name = checkCallsign(rawName);
  const password = checkPassword(rawPassword);
  const id = name.toLowerCase();
  const salt = randomBytes(16).toString("hex");
  const user: StoredUser = { id, name, createdAt: Date.now(), salt, hash: await hashPassword(password, salt) };
  // setIfAbsent makes the claim atomic: two people racing for a callsign cannot both win.
  const claimed = await getStore().setIfAbsent(`user:${id}`, user);
  if (!claimed) throw new AuthError("That callsign is taken. Try another.", 409);
  await openSession(id);
  return { id, name, createdAt: user.createdAt };
}

/** How long wrong sign-in tries are remembered. */
const GUESS_WINDOW_SECONDS = 600;
/** Wrong tries allowed on one callsign from one address in that time. */
const GUESSES_PER_ADDRESS = 5;
/** Wrong tries allowed on one callsign from everywhere in that time. */
const GUESSES_PER_CALLSIGN = 30;

export async function login(rawName: unknown, rawPassword: unknown, address: string): Promise<User> {
  const name = typeof rawName === "string" ? rawName.trim() : "";
  const password = typeof rawPassword === "string" ? rawPassword : "";
  // Anything that could not be a callsign is not looked up, and never becomes part of a key.
  const id = /^[A-Za-z0-9_-]{3,14}$/.test(name) ? name.toLowerCase() : "";
  // Only wrong guesses are counted, so a player who knows the password is never slowed by signing in.
  // The per-address cap stops one source guessing; the wider cap stops many sources sharing the work,
  // and is loose enough that a prankster cannot easily lock the owner out.
  const fromHere = `login-miss:${id}:${address}`;
  const fromAnywhere = `login-miss:${id}`;
  if (id) {
    const [here, anywhere] = await Promise.all([
      recentCount(fromHere, GUESS_WINDOW_SECONDS),
      recentCount(fromAnywhere, GUESS_WINDOW_SECONDS),
    ]);
    if (here >= GUESSES_PER_ADDRESS || anywhere >= GUESSES_PER_CALLSIGN) {
      throw new AuthError("Too many wrong tries on that callsign. Wait a few minutes.", 429);
    }
  }
  const stored = id ? await getStore().get<StoredUser>(`user:${id}`) : null;
  // Hash even when the user is unknown so the response time does not reveal which callsigns exist.
  const attempt = Buffer.from(await hashPassword(password, stored?.salt ?? "0".repeat(32)), "hex");
  const ok = stored !== null && attempt.length === stored.hash.length / 2 && timingSafeEqual(attempt, Buffer.from(stored.hash, "hex"));
  if (!ok || !stored) {
    if (id) await Promise.all([countOne(fromHere, GUESS_WINDOW_SECONDS), countOne(fromAnywhere, GUESS_WINDOW_SECONDS)]);
    throw new AuthError("Callsign or password is wrong.", 401);
  }
  await openSession(stored.id);
  return { id: stored.id, name: stored.name, createdAt: stored.createdAt };
}

export async function logout(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await getStore().del(`session:${token}`);
  jar.delete(SESSION_COOKIE);
}

/** The signed-in player, or null. */
export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const store = getStore();
  const id = await store.get<string>(`session:${token}`);
  if (!id) return null;
  const stored = await store.get<StoredUser>(`user:${id}`);
  return stored ? { id: stored.id, name: stored.name, createdAt: stored.createdAt } : null;
}

export async function requireUser(): Promise<User> {
  const user = await currentUser();
  if (!user) throw new AuthError("Sign in to play.", 401);
  return user;
}

/** Allows `limit` actions per window. Throws once the limit is passed. */
const bucketKey = (bucket: string, windowSeconds: number): string =>
  `rl:${bucket}:${Math.floor(Date.now() / (windowSeconds * 1000))}`;

/** Adds one to a bucket's count for the current window and returns the new count. */
const countOne = (bucket: string, windowSeconds: number): Promise<number> =>
  getStore().incr(bucketKey(bucket, windowSeconds), windowSeconds + 5);

/** A bucket's count for the current window, without adding to it. */
async function recentCount(bucket: string, windowSeconds: number): Promise<number> {
  return Number((await getStore().get<number | string>(bucketKey(bucket, windowSeconds))) ?? 0);
}

export async function rateLimit(bucket: string, limit: number, windowSeconds: number, message: string): Promise<void> {
  if ((await countOne(bucket, windowSeconds)) > limit) throw new AuthError(message, 429);
}
