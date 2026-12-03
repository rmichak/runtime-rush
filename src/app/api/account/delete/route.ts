import { deleteAccount, rateLimit, requireUser } from "@/lib/server/auth";
import { body, respond } from "@/lib/server/respond";

/** Deletes the signed-in player and everything saved for them. */
export async function POST(request: Request) {
  return respond(async () => {
    const { confirm } = await body(request);
    const user = await requireUser();
    await rateLimit(`delete:${user.id}`, 5, 600, "Too many tries. Wait a few minutes.");
    await deleteAccount(user, confirm);
    return { ok: true };
  });
}
