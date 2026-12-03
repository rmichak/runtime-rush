import { requireUser, setPassword } from "@/lib/server/auth";
import { body, respond } from "@/lib/server/respond";

/** Sets a first password, or changes the current one. */
export async function POST(request: Request) {
  return respond(async () => {
    const { current, next } = await body(request);
    const user = await requireUser();
    await setPassword(user, current, next);
    return { ok: true };
  });
}
