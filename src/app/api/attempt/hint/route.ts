import { requireUser } from "@/lib/server/auth";
import { buyHint } from "@/lib/server/game";
import { body, respond } from "@/lib/server/respond";

export async function POST(request: Request) {
  return respond(async () => {
    const user = await requireUser();
    const { levelId, kind } = await body(request);
    return { attempt: await buyHint(user, levelId, kind) };
  });
}
