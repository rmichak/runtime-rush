import { requireUser } from "@/lib/server/auth";
import { savedSolution, startAttempt } from "@/lib/server/game";
import { body, respond } from "@/lib/server/respond";

export async function POST(request: Request) {
  return respond(async () => {
    const user = await requireUser();
    const { levelId, restart } = await body(request);
    const attempt = await startAttempt(user, levelId, restart === true);
    const solution = await savedSolution(user.id, attempt.levelId);
    // `now` lets the browser line its clock up with the server's.
    return { attempt, now: Date.now(), solution };
  });
}
