import { AuthError, requireUser, unlinkProvider } from "@/lib/server/auth";
import { isProvider } from "@/lib/server/oauth";
import { body, respond } from "@/lib/server/respond";

export async function POST(request: Request) {
  return respond(async () => {
    const { provider } = await body(request);
    const user = await requireUser();
    if (!isProvider(provider)) throw new AuthError("No such sign-in provider.", 404);
    await unlinkProvider(user, provider);
    return { ok: true };
  });
}
