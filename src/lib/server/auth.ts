import "server-only";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { getStore } from "./store";

const scrypt = promisify(scryptCallback) as (password: string, salt: string, keylen: number) => Promise<Buffer>;

const SESSION_COOKIE = "rr_session";
const SESSION_SECONDS = 60 * 60 * 24 * 60; // 60 days
/** Marks a browser that has signed in to a callsign before. It grants nothing by itself. */
const DEVICE_COOKIE = "rr_device";
const DEVICE_SECONDS = 60 * 60 * 24 * 180;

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

/** Remembers this browser for the callsign, so other people's wrong guesses cannot shut it out. */
async function rememberDevice(userId: string): Promise<void> {
  const token = randomBytes(32).toString("hex");
  await getStore().set(`device:${token}`, userId, DEVICE_SECONDS);
  (await cookies()).set(DEVICE_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: DEVICE_SECONDS,
    path: "/",
  });
}

/** The device token this browser holds for the callsign, or null. */
async function knownDevice(userId: string): Promise<string | null> {
  const token = (await cookies()).get(DEVICE_COOKIE)?.value ?? "";
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  return (await getStore().get<string>(`device:${token}`)) === userId ? token : null;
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
  await rememberDevice(id);
  return { id, name, createdAt: user.createdAt };
}

/**
 * Caps on wrong sign-in tries against one callsign. Only wrong tries count.
 *
 * A browser that has signed in to the callsign before is counted on its own, so
 * a stranger's wrong guesses cannot shut the real player out of it. Everyone
 * else is capped per address, across all addresses and per day, so guessing
 * stays hopeless even when it is spread over many sources. What is left: a
 * determined stranger can hold sign-in from a new browser shut for a while.
 */
function guessBuckets(id: string, address: string, device: string | null): { key: string; limit: number; ttl: number }[] {
  const tenMinutes = 600;
  const day = 86_400;
  if (device) {
    return [{ key: bucketKey(`login-miss:${id}:device:${device.slice(0, 24)}`, tenMinutes), limit: 5, ttl: tenMinutes + 5 }];
  }
  return [
    { key: bucketKey(`login-miss:${id}:${address}`, tenMinutes), limit: 5, ttl: tenMinutes + 5 },
    { key: bucketKey(`login-miss:${id}`, tenMinutes), limit: 10, ttl: tenMinutes + 5 },
    { key: bucketKey(`login-miss-day:${id}`, day), limit: 50, ttl: day + 5 },
  ];
}

export async function login(rawName: unknown, rawPassword: unknown, address: string): Promise<User> {
  const name = typeof rawName === "string" ? rawName.trim() : "";
  const password = typeof rawPassword === "string" ? rawPassword : "";
  // Anything that could not be a callsign is not looked up, and never becomes part of a key.
  const id = /^[A-Za-z0-9_-]{3,14}$/.test(name) ? name.toLowerCase() : "";
  const store = getStore();

  // Take a slot in every bucket before the password is looked at. Checking first and
  // counting afterwards would let a burst of parallel guesses all slip under the limit.
  const buckets = id ? guessBuckets(id, address, await knownDevice(id)) : [];
  const counts = await Promise.all(buckets.map((bucket) => store.incr(bucket.key, bucket.ttl)));
  if (counts.some((count, i) => count > buckets[i].limit)) {
    throw new AuthError("Too many wrong tries on that callsign. Wait a few minutes.", 429);
  }

  const stored = id ? await store.get<StoredUser>(`user:${id}`) : null;
  // Hash even when the user is unknown so the response time does not reveal which callsigns exist.
  const attempt = Buffer.from(await hashPassword(password, stored?.salt ?? "0".repeat(32)), "hex");
  const ok = stored !== null && attempt.length === stored.hash.length / 2 && timingSafeEqual(attempt, Buffer.from(stored.hash, "hex"));
  if (!ok || !stored) throw new AuthError("Callsign or password is wrong.", 401);

  // The right password hands its slots back, so signing in never counts against the player.
  await Promise.all(buckets.map((bucket) => store.decr(bucket.key)));
  await openSession(stored.id);
  await rememberDevice(stored.id);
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
/** The counter for a bucket in the current window. Function declaration, so it can be used above. */
function bucketKey(bucket: string, windowSeconds: number): string {
  return `rl:${bucket}:${Math.floor(Date.now() / (windowSeconds * 1000))}`;
}

export async function rateLimit(bucket: string, limit: number, windowSeconds: number, message: string): Promise<void> {
  const count = await getStore().incr(bucketKey(bucket, windowSeconds), windowSeconds + 5);
  if (count > limit) throw new AuthError(message, 429);
}
