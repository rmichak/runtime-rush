import { unstable_rethrow } from "next/navigation";
import { finishOAuth, isProvider, siteOrigin } from "@/lib/server/oauth";

/** Where GitHub or Google sends the player back to. */
export async function GET(request: Request, context: RouteContext<"/api/auth/oauth/[provider]/callback">) {
  const origin = siteOrigin(request);
  try {
    const { provider } = await context.params;
    if (!isProvider(provider)) return Response.redirect(`${origin}/welcome?problem=failed`, 303);
    const outcome = await finishOAuth(provider, new URL(request.url).searchParams, origin);
    if (outcome.kind === "signed-in") return Response.redirect(`${origin}${outcome.next}`, 303);
    if (outcome.kind === "linked") return Response.redirect(`${origin}/account?connected=${outcome.provider}`, 303);
    if (outcome.kind === "new-player") return Response.redirect(`${origin}/welcome`, 303);
    return Response.redirect(`${origin}${outcome.link ? "/account" : "/welcome"}?problem=${outcome.reason}`, 303);
  } catch (error) {
    unstable_rethrow(error);
    console.error("[runtime-rush] provider sign-in failed", error);
    return Response.redirect(`${origin}/welcome?problem=failed`, 303);
  }
}
