import { requireUser } from "@/lib/server/auth";
import { peekAttempt, savedSolution } from "@/lib/server/game";
import { body, respond } from "@/lib/server/respond";

/** Is the clock already running on this level? Looks without starting it. */
export async function POST(request: Request) {
  return respond(async () => {
    const user = await requireUser();
    const { attempt, levelId } = await peekAttempt(user, (await body(request)).levelId);
    const solution = await savedSolution(user.id, levelId);
    return { attempt, now: Date.now(), solution };
  });
}
