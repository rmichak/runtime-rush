import { logout } from "@/lib/server/auth";
import { respond } from "@/lib/server/respond";

export async function POST() {
  return respond(async () => {
    await logout();
    return { ok: true };
  });
}
