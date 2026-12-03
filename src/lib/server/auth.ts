import "server-only";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import type { Provider } from "@/lib/types";
import { getStore } from "./store";

const scrypt = promisify(scryptCallback) as (password: string, salt: string, keylen: number) => Promise<Buffer>;

const SESSION_COOKIE = "rr_session";
const SESSION_SECONDS = 60 * 60 * 24 * 60; // 60 days
/** Marks a browser that has signed in to a callsign before. It grants nothing by itself. */
const DEVICE_COOKIE = "rr_device";
const DEVICE_SECONDS = 60 * 60 * 24 * 180;

/** Outside accounts a player can sign in with. Only the provider's own id for the player is ever stored. */
export type { Provider };
export const PROVIDERS: Provider[] = ["github", "google"];
export const PROVIDER_NAMES: Record<Provider, string> = { github: "GitHub", google: "Google" };

export interface User {
  /** Lowercased callsign. The storage key. */
  id: string;
  /** Callsign as the player typed it. */
  name: string;
  createdAt: number;
}

/** A player signs in with a password, with an outside account, or with either. At least one is always set. */
export interface StoredUser extends User {
  salt?: string;
  hash?: string;
  /** provider -> that provider's id for this player */
  providers?: Partial<Record<Provider, string>>;
}

/** How a player can get back in. Shown on the account page. */
export interface SignInMethods {
  password: boolean;
  providers: Provider[];
}

export const methodsOf = (stored: StoredUser): SignInMethods => ({
  password: Boolean(stored.hash),
  providers: PROVIDERS.filter((provider) => stored.providers?.[provider]),
});

const publicUser = (stored: StoredUser): User => ({ id: stored.id, name: stored.name, createdAt: stored.createdAt });

export const getStoredUser = (id: string): Promise<StoredUser | null> => getStore().get<StoredUser>(`user:${id}`);

export class AuthError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

/** Names that would pass for the people who run the machine. */
const RESERVED = ["admin", "administrator", "moderator", "operator", "official", "support", "staff", "system", "root", "runtimerush", "anthropic", "claude"];
/** Kept short on purpose: the words that would spoil a public high-score table. */
const CRUDE = ["fuck", "shit", "cunt", "nigg", "fagg", "bitch", "nazi", "hitler", "whore", "slut", "penis", "vagina", "porn"];
/** Matched on its own, so grape, drape, scrape and trapeze still get through. */
const CRUDE_WORD = /(?<![acdgpt])rape/;

/** Lowercased, with look-alike digits turned back into letters and separators dropped. */
const flatten = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[_-]/g, "")
    .replace(/0/g, "o")
    .replace(/[1!]/g, "i")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/7/g, "t");

export function checkCallsign(raw: unknown): string {
  const name = typeof raw === "string" ? raw.trim() : "";
  if (name.length < 3 || name.length > 14) throw new AuthError("Callsigns are 3 to 14 characters.");
  if (!/^[A-Za-z0-9_-]+$/.test(name)) throw new AuthError("Use letters, numbers, dashes and underscores only.");
  const flat = flatten(name);
  if (RESERVED.includes(flat) || CRUDE.some((word) => flat.includes(word)) || CRUDE_WORD.test(flat)) {
    throw new AuthError("That callsign is not available. Try another.");
  }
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

/**
 * What a session or a device mark stores: the callsign, and which account with
 * that callsign it was made for (the account's creation time tells them apart).
 */
interface Stamp {
  user: string;
  account: number;
}

/**
 * Sessions and device marks made before this time hold only a callsign. Accounts
 * could not be deleted before then, so a bare callsign is trusted only for an
 * account at least that old: it cannot be a callsign someone else took over.
 */
const UNSTAMPED_BEFORE = Date.UTC(2026, 11, 3, 14, 45, 0);

/**
 * True when a mark was made for this very account. A session left open on
 * another device does not carry over to a new player who takes a deleted
 * account's callsign, because the new account was created at another time.
 */
function markFits(entry: Stamp | string | null, account: StoredUser | null): account is StoredUser {
  if (!entry || !account) return false;
  if (typeof entry === "string") return entry === account.id && account.createdAt < UNSTAMPED_BEFORE;
  return entry.user === account.id && entry.account === account.createdAt;
}

type Owner = Pick<User, "id" | "createdAt">;

const stamp = (owner: Owner): Stamp => ({ user: owner.id, account: owner.createdAt });

export async function openSession(owner: Owner): Promise<void> {
  const token = randomBytes(32).toString("hex");
  await getStore().set(`session:${token}`, stamp(owner), SESSION_SECONDS);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_SECONDS,
    path: "/",
  });
}

/** Remembers this browser for the callsign, so other people's wrong guesses cannot shut it out. */
export async function rememberDevice(owner: Owner): Promise<void> {
  const token = randomBytes(32).toString("hex");
  await getStore().set(`device:${token}`, stamp(owner), DEVICE_SECONDS);
  (await cookies()).set(DEVICE_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: DEVICE_SECONDS,
    path: "/",
  });
}

/** The device token this browser holds for the account, or null. */
async function knownDevice(account: StoredUser | null): Promise<string | null> {
  const token = (await cookies()).get(DEVICE_COOKIE)?.value ?? "";
  if (!account || !/^[0-9a-f]{64}$/.test(token)) return null;
  return markFits(await getStore().get<Stamp | string>(`device:${token}`), account) ? token : null;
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
  await openSession(user);
  await rememberDevice(user);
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
  const stored = id ? await store.get<StoredUser>(`user:${id}`) : null;
  const buckets = id ? guessBuckets(id, address, await knownDevice(stored)) : [];
  const counts = await Promise.all(buckets.map((bucket) => store.incr(bucket.key, bucket.ttl)));
  if (counts.some((count, i) => count > buckets[i].limit)) {
    throw new AuthError("Too many wrong tries on that callsign. Wait a few minutes.", 429);
  }

  if (!(await passwordMatches(stored, password)) || !stored) throw new AuthError("Callsign or password is wrong.", 401);

  // The right password hands its slots back, so signing in never counts against the player.
  await Promise.all(buckets.map((bucket) => store.decr(bucket.key)));
  await openSession(stored);
  await rememberDevice(stored);
  return { id: stored.id, name: stored.name, createdAt: stored.createdAt };
}

/**
 * True when the password is this player's. A player who only signs in with an
 * outside account has no password, so nothing matches. It hashes either way,
 * so the time taken does not reveal which callsigns exist or how they sign in.
 */
async function passwordMatches(stored: StoredUser | null, password: string): Promise<boolean> {
  const attempt = Buffer.from(await hashPassword(password, stored?.salt ?? "0".repeat(32)), "hex");
  const hash = stored?.hash;
  return Boolean(hash) && attempt.length === hash!.length / 2 && timingSafeEqual(attempt, Buffer.from(hash!, "hex"));
}

/** Sets a first password, or changes one. Changing needs the current password. */
export async function setPassword(user: User, rawCurrent: unknown, rawNext: unknown): Promise<void> {
  const next = checkPassword(rawNext);
  const store = getStore();
  const stored = await getStoredUser(user.id);
  if (!stored) throw new AuthError("Sign in to play.", 401);
  if (stored.hash) {
    await rateLimit(`password:${user.id}`, 8, 600, "Too many tries. Wait a few minutes.");
    const current = typeof rawCurrent === "string" ? rawCurrent : "";
    if (!(await passwordMatches(stored, current))) throw new AuthError("Your current password is wrong.", 401);
  }
  const salt = randomBytes(16).toString("hex");
  await store.set(`user:${user.id}`, { ...stored, salt, hash: await hashPassword(next, salt) } satisfies StoredUser);
}

/** Disconnects an outside account. Refused when it is the only way left to sign in. */
export async function unlinkProvider(user: User, provider: Provider): Promise<void> {
  const store = getStore();
  const stored = await getStoredUser(user.id);
  if (!stored) throw new AuthError("Sign in to play.", 401);
  const subject = stored.providers?.[provider];
  if (!subject) return;
  const methods = methodsOf(stored);
  if (!methods.password && methods.providers.length <= 1) {
    throw new AuthError("That is your only way to sign in. Set a password or connect another account first.");
  }
  const providers = { ...stored.providers };
  delete providers[provider];
  // The pointer goes first, so it is never left behind without the account's link back to it.
  await store.del(`oauth:${provider}:${subject}`);
  await store.set(`user:${user.id}`, { ...stored, providers } satisfies StoredUser);
}

/**
 * Removes a player and everything saved for them. The callsign has to be typed
 * to confirm. Sessions and device marks left open on other devices point at
 * nothing, so they resolve to signed out; if someone later takes the callsign,
 * those marks are older than the new account and are refused (see markFits).
 */
export async function deleteAccount(user: User, rawConfirm: unknown): Promise<void> {
  const confirm = typeof rawConfirm === "string" ? rawConfirm.trim().toLowerCase() : "";
  if (confirm !== user.id) throw new AuthError("Type your callsign exactly to confirm.");
  const store = getStore();
  const stored = await getStoredUser(user.id);
  await Promise.all([
    ...PROVIDERS.map((provider) => (stored?.providers?.[provider] ? store.del(`oauth:${provider}:${stored.providers[provider]}`) : Promise.resolve())),
    store.del(`progress:${user.id}`),
    store.del(`solutions:${user.id}`),
    store.del(`practice:${user.id}`),
    store.del(`attempt:${user.id}`),
    store.zrem("lb:total", user.id),
    store.hdel("lb:meta", user.id),
  ]);
  // Last, so a failure part-way leaves a player who can sign in and try again.
  await store.del(`user:${user.id}`);
  await logout();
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
  const entry = await store.get<Stamp | string>(`session:${token}`);
  if (!entry) return null;
  const stored = await store.get<StoredUser>(`user:${typeof entry === "string" ? entry : entry.user}`);
  return markFits(entry, stored) ? publicUser(stored) : null;
}

export async function requireUser(): Promise<User> {
  const user = await currentUser();
  if (!user) throw new AuthError("Sign in to play.", 401);
  return user;
}

/** The counter for a bucket in the current window. Function declaration, so it can be used above. */
function bucketKey(bucket: string, windowSeconds: number): string {
  return `rl:${bucket}:${Math.floor(Date.now() / (windowSeconds * 1000))}`;
}

/** Allows `limit` actions per window. Throws once the limit is passed. */
export async function rateLimit(bucket: string, limit: number, windowSeconds: number, message: string): Promise<void> {
  const count = await getStore().incr(bucketKey(bucket, windowSeconds), windowSeconds + 5);
  if (count > limit) throw new AuthError(message, 429);
}
