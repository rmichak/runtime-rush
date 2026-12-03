import { unstable_rethrow } from "next/navigation";
import { AuthError, rateLimit } from "@/lib/server/auth";
import { beginOAuth, isProvider, safeNext, siteOrigin } from "@/lib/server/oauth";
import { callerAddress } from "@/lib/server/respond";

/** Sends the browser to GitHub or Google to sign in. */
export async function GET(request: Request, context: RouteContext<"/api/auth/oauth/[provider]/start">) {
  const origin = siteOrigin(request);
  try {
    const { provider } = await context.params;
    if (!isProvider(provider)) return Response.redirect(`${origin}/welcome?problem=failed`, 303);
    await rateLimit(`oauth:${callerAddress(request)}`, 30, 600, "Too many sign-in tries. Wait a few minutes.");
    const next = safeNext(new URL(request.url).searchParams.get("next"));
    return Response.redirect(await beginOAuth(provider, origin, next, false), 303);
  } catch (error) {
    unstable_rethrow(error);
    if (!(error instanceof AuthError)) console.error("[runtime-rush] could not start a provider sign-in", error);
    return Response.redirect(`${origin}/welcome?problem=failed`, 303);
  }
}
