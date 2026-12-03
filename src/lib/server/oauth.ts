import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import {
  AuthError,
  PROVIDERS,
  PROVIDER_NAMES,
  checkCallsign,
  currentUser,
  getStoredUser,
  openSession,
  rememberDevice,
  type Provider,
  type StoredUser,
  type User,
} from "./auth";
import { getStore } from "./store";

/**
 * Sign in with GitHub or Google.
 *
 * This is the standard authorization-code flow with PKCE, written out by hand
 * so the whole thing can be read in one file. The game asks each provider for
 * as little as it gives: GitHub with no scopes (public profile only), Google
 * with the bare `openid` scope. The one thing kept is the provider's own id
 * for the player, which says "the same person as last time" and nothing else.
 * No email address, name or picture is requested or stored.
 */

interface ProviderConfig {
  clientId: string;
  clientSecret: string;
  authorize: string;
  token: string;
  scope: string;
}

function config(provider: Provider): ProviderConfig | null {
  if (provider === "github") {
    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;
    if (!clientId || !clientSecret) return null;
    return {
      clientId,
      clientSecret,
      authorize: "https://github.com/login/oauth/authorize",
      token: "https://github.com/login/oauth/access_token",
      scope: "",
    };
  }
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  return {
    clientId,
    clientSecret,
    authorize: "https://accounts.google.com/o/oauth2/v2/auth",
    token: "https://oauth2.googleapis.com/token",
    scope: "openid",
  };
}

/** The providers this copy of the game has keys for. The sign-in buttons follow this list. */
export const configuredProviders = (): Provider[] => PROVIDERS.filter((provider) => config(provider) !== null);

export const isProvider = (value: unknown): value is Provider => PROVIDERS.includes(value as Provider);

const FLOW_COOKIE = "rr_oauth";
const FLOW_SECONDS = 600;
const PENDING_COOKIE = "rr_pending";
const PENDING_SECONDS = 900;

interface Flow {
  provider: Provider;
  state: string;
  verifier: string;
  /** Where to land afterwards. A path on this site. */
  next: string;
  /** True when a signed-in player is connecting the provider to their callsign. */
  link: boolean;
}

interface Pending {
  provider: Provider;
  subject: string;
  /** A callsign to offer, taken from the provider's public username when it has one. */
  suggested: string;
}

const base64url = (bytes: Buffer): string => bytes.toString("base64url");

const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  maxAge,
  path: "/",
});

/** Only a plain path on this site. Anything else could send a player somewhere they did not choose. */
export function safeNext(raw: unknown): string {
  const next = typeof raw === "string" ? raw : "";
  return /^\/[A-Za-z0-9/_-]*$/.test(next) && !next.startsWith("//") ? next : "/play";
}

/** The site's own address, for the redirect the provider sends the player back to. */
export function siteOrigin(request: Request): string {
  if (process.env.APP_ORIGIN) return process.env.APP_ORIGIN.replace(/\/$/, "");
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  const proto = request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  return `${proto}://${host}`;
}

const callbackUrl = (origin: string, provider: Provider): string => `${origin}/api/auth/oauth/${provider}/callback`;

/** Starts the round trip. Returns the provider's address to send the browser to. */
export async function beginOAuth(provider: Provider, origin: string, next: string, link: boolean): Promise<string> {
  const settings = config(provider);
  if (!settings) throw new AuthError(`${PROVIDER_NAMES[provider]} sign-in is not set up on this machine.`, 404);
  if (link && !(await currentUser())) throw new AuthError("Sign in first, then connect an account.", 401);

  const flow: Flow = {
    provider,
    state: base64url(randomBytes(24)),
    verifier: base64url(randomBytes(48)),
    next,
    link,
  };
  (await cookies()).set(FLOW_COOKIE, base64url(Buffer.from(JSON.stringify(flow))), cookieOptions(FLOW_SECONDS));

  const url = new URL(settings.authorize);
  url.searchParams.set("client_id", settings.clientId);
  url.searchParams.set("redirect_uri", callbackUrl(origin, provider));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("state", flow.state);
  url.searchParams.set("code_challenge", base64url(createHash("sha256").update(flow.verifier).digest()));
  url.searchParams.set("code_challenge_method", "S256");
  if (settings.scope) url.searchParams.set("scope", settings.scope);
  return url.toString();
}

async function readFlow(provider: Provider, state: string): Promise<Flow | null> {
  const jar = await cookies();
  const raw = jar.get(FLOW_COOKIE)?.value;
  jar.delete(FLOW_COOKIE);
  if (!raw) return null;
  try {
    const flow = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as Flow;
    const given = Buffer.from(state);
    const kept = Buffer.from(String(flow.state));
    if (flow.provider !== provider || given.length !== kept.length || !timingSafeEqual(given, kept)) return null;
    return { ...flow, next: safeNext(flow.next), link: flow.link === true };
  } catch {
    return null;
  }
}

/** Trades the one-time code for the provider's id for this person, and a username to suggest. */
async function whoIs(provider: Provider, code: string, verifier: string, origin: string): Promise<{ subject: string; suggested: string }> {
  const settings = config(provider)!;
  const form = new URLSearchParams({
    client_id: settings.clientId,
    client_secret: settings.clientSecret,
    code,
    redirect_uri: callbackUrl(origin, provider),
    code_verifier: verifier,
    grant_type: "authorization_code",
  });
  const tokenResponse = await fetch(settings.token, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
    body: form,
    cache: "no-store",
  });
  const token = (await tokenResponse.json().catch(() => null)) as { access_token?: string } | null;
  if (!tokenResponse.ok || !token?.access_token) throw new Error(`${provider} token exchange failed with ${tokenResponse.status}`);

  const profileResponse = await fetch(provider === "github" ? "https://api.github.com/user" : "https://openidconnect.googleapis.com/v1/userinfo", {
    headers: {
      Authorization: `Bearer ${token.access_token}`,
      Accept: provider === "github" ? "application/vnd.github+json" : "application/json",
      "User-Agent": "runtime-rush",
    },
    cache: "no-store",
  });
  const profile = (await profileResponse.json().catch(() => null)) as { id?: number | string; login?: string; sub?: string } | null;
  const subject = provider === "github" ? profile?.id : profile?.sub;
  if (!profileResponse.ok || subject === undefined || subject === null || String(subject) === "") {
    throw new Error(`${provider} profile lookup failed with ${profileResponse.status}`);
  }
  // A GitHub username is public and usually what the player wants on the table. It is only an offer.
  const login = provider === "github" && typeof profile?.login === "string" ? profile.login.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 14) : "";
  return { subject: String(subject), suggested: login.length >= 3 ? login : "" };
}

export type OAuthOutcome =
  | { kind: "signed-in"; next: string }
  | { kind: "linked"; provider: Provider }
  | { kind: "new-player" }
  | { kind: "problem"; reason: "cancelled" | "expired" | "taken" | "failed"; link: boolean };

/** Handles the provider sending the player back. Never throws for a problem the player can fix. */
export async function finishOAuth(provider: Provider, params: URLSearchParams, origin: string): Promise<OAuthOutcome> {
  const flow = await readFlow(provider, params.get("state") ?? "");
  if (!flow) return { kind: "problem", reason: "expired", link: false };
  const problem = (reason: "cancelled" | "expired" | "taken" | "failed"): OAuthOutcome => ({ kind: "problem", reason, link: flow.link });
  const code = params.get("code");
  if (params.get("error") || !code) return problem("cancelled");

  let identity: { subject: string; suggested: string };
  try {
    identity = await whoIs(provider, code, flow.verifier, origin);
  } catch (error) {
    console.error("[runtime-rush] sign-in with a provider failed", error instanceof Error ? error.message : error);
    return problem("failed");
  }

  const store = getStore();
  const linkKey = `oauth:${provider}:${identity.subject}`;
  const ownerId = await store.get<string>(linkKey);

  // The pointer counts only while the account it names still links back to this
  // exact identity. Anything else is stale (its account was deleted, or the
  // callsign now belongs to someone new): clear it, so it can never sign a
  // stranger in to that callsign. Writers keep the rule by adding the account's
  // link before the pointer and removing the pointer before the link.
  let owner = ownerId ? await getStoredUser(ownerId) : null;
  if (ownerId && owner?.providers?.[provider] !== identity.subject) {
    await store.del(linkKey);
    owner = null;
  }

  if (flow.link) {
    const user = await currentUser();
    if (!user) return problem("expired");
    if (owner) return owner.id === user.id ? { kind: "linked", provider } : problem("taken");
    const stored = await getStoredUser(user.id);
    if (!stored) return problem("expired");
    const already = stored.providers?.[provider];
    if (already && already !== identity.subject) return problem("taken");
    await store.set(`user:${user.id}`, { ...stored, providers: { ...stored.providers, [provider]: identity.subject } } satisfies StoredUser);
    if (!(await store.setIfAbsent(linkKey, user.id))) {
      // Someone else linked this identity a moment ago. Put the account back as it was.
      await store.set(`user:${user.id}`, stored);
      return problem("taken");
    }
    return { kind: "linked", provider };
  }

  if (owner) {
    await openSession(owner);
    await rememberDevice(owner);
    return { kind: "signed-in", next: flow.next };
  }

  const token = randomBytes(32).toString("hex");
  await store.set(`pending:${token}`, { provider, subject: identity.subject, suggested: identity.suggested } satisfies Pending, PENDING_SECONDS);
  (await cookies()).set(PENDING_COOKIE, token, cookieOptions(PENDING_SECONDS));
  return { kind: "new-player" };
}

async function readPending(): Promise<{ token: string; pending: Pending } | null> {
  const token = (await cookies()).get(PENDING_COOKIE)?.value ?? "";
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const pending = await getStore().get<Pending>(`pending:${token}`);
  return pending ? { token, pending } : null;
}

/** A player who has proved who they are with a provider and still has to pick a callsign. */
export async function pendingSignup(): Promise<{ provider: Provider; suggested: string } | null> {
  const found = await readPending();
  return found ? { provider: found.pending.provider, suggested: found.pending.suggested } : null;
}

/** Gives a new player, fresh from a provider, the callsign they chose. */
export async function claimCallsign(rawName: unknown): Promise<User> {
  const found = await readPending();
  if (!found) throw new AuthError("That sign-in ran out of time. Start it again.", 410);
  const { provider, subject } = found.pending;
  const name = checkCallsign(rawName);
  const id = name.toLowerCase();
  const store = getStore();
  const linkKey = `oauth:${provider}:${subject}`;

  const user: StoredUser = { id, name, createdAt: Date.now(), providers: { [provider]: subject } };
  if (!(await store.setIfAbsent(`user:${id}`, user))) throw new AuthError("That callsign is taken. Try another.", 409);
  if (!(await store.setIfAbsent(linkKey, id))) {
    // The same outside account finished signing up in another tab a moment ago.
    await store.del(`user:${id}`);
    throw new AuthError("That account already has a callsign. Sign in with it instead.", 409);
  }
  await store.del(`pending:${found.token}`);
  (await cookies()).delete(PENDING_COOKIE);
  await openSession(user);
  await rememberDevice(user);
  return { id, name, createdAt: user.createdAt };
}
