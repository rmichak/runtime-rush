import "server-only";
import { unstable_rethrow } from "next/navigation";
import { AuthError } from "./auth";
import { StoreNotConfigured } from "./store";

/** Runs a route handler and turns thrown errors into JSON responses. */
export async function respond<T>(work: () => Promise<T>): Promise<Response> {
  try {
    return Response.json(await work());
  } catch (error) {
    // Next.js signals "this route needs a real request" by throwing. That one is not ours to handle.
    unstable_rethrow(error);
    if (error instanceof AuthError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof StoreNotConfigured) {
      return Response.json({ error: "The machine's memory is unplugged. Scores cannot be saved right now." }, { status: 503 });
    }
    console.error("[runtime-rush] request failed", error);
    return Response.json({ error: "The machine jammed. Try that again." }, { status: 500 });
  }
}

/**
 * Refuses a request that another website made from the player's browser.
 *
 * The session cookie is SameSite=Lax, which already keeps it off cross-site
 * POSTs. This is the second lock: browsers say where a request came from, and
 * anything that did not come from this site's own pages is turned away. A
 * request with neither header is not from a browser, so there is no player's
 * cookie riding along to protect.
 */
export function mustBeSameOrigin(request: Request): void {
  const site = request.headers.get("sec-fetch-site");
  if (site) {
    if (site !== "same-origin" && site !== "none") throw new AuthError("That request did not come from this site.", 403);
    return;
  }
  const origin = request.headers.get("origin");
  if (!origin) return;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? new URL(request.url).host;
  let from = "";
  try {
    from = new URL(origin).host;
  } catch {
    // An unparseable Origin is treated like a foreign one.
  }
  if (from !== host) throw new AuthError("That request did not come from this site.", 403);
}

/**
 * The JSON body, or an empty object when there is none or it is malformed.
 * Every route that changes something reads its body here, so this is also
 * where cross-site requests are stopped.
 */
export async function body(request: Request): Promise<Record<string, unknown>> {
  mustBeSameOrigin(request);
  try {
    const data: unknown = await request.json();
    return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/**
 * The caller's address, for rate limits only.
 *
 * Vercel sets x-real-ip itself and rewrites x-forwarded-for, so a caller cannot
 * forge either there. Off Vercel the first x-forwarded-for entry is whatever the
 * caller typed, so only the last hop, the one our own proxy added, is used.
 */
export function callerAddress(request: Request): string {
  const hops = (request.headers.get("x-forwarded-for") ?? "").split(",");
  const raw = request.headers.get("x-real-ip") ?? hops.at(-1) ?? "";
  // It ends up inside storage keys, so keep only what an IPv4 or IPv6 address can contain.
  return raw.replace(/[^0-9A-Fa-f:.]/g, "").slice(0, 45) || "local";
}
