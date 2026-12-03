import { requireUser } from "@/lib/server/auth";
import { clearLevel } from "@/lib/server/game";
import { body, respond } from "@/lib/server/respond";

export async function POST(request: Request) {
  return respond(async () => {
    const user = await requireUser();
    const { levelId, code } = await body(request);
    return clearLevel(user, levelId, code);
  });
}
