import { rateLimit, requireUser } from "@/lib/server/auth";
import { recordPractice } from "@/lib/server/game";
import { body, respond } from "@/lib/server/respond";

/** Notes that a player solved a level in practice mode. It is never worth points. */
export async function POST(request: Request) {
  return respond(async () => {
    const { levelId } = await body(request);
    const user = await requireUser();
    await rateLimit(`practice:${user.id}`, 60, 60, "Easy on the buttons. Give it a minute.");
    return { solves: await recordPractice(user, levelId) };
  });
}
