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

/** The JSON body, or an empty object when there is none or it is malformed. */
export async function body(request: Request): Promise<Record<string, unknown>> {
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
