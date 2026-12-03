import { requireUser } from "@/lib/server/auth";
import { beginOAuth, isProvider, siteOrigin } from "@/lib/server/oauth";
import { body, respond } from "@/lib/server/respond";
import { AuthError } from "@/lib/server/auth";

/**
 * Starts connecting GitHub or Google to the signed-in callsign. It is a POST,
 * not a link, so another website cannot start it from the player's browser.
 */
export async function POST(request: Request) {
  return respond(async () => {
    const { provider } = await body(request);
    await requireUser();
    if (!isProvider(provider)) throw new AuthError("No such sign-in provider.", 404);
    return { url: await beginOAuth(provider, siteOrigin(request), "/account", true) };
  });
}
