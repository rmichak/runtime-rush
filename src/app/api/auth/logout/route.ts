import { logout } from "@/lib/server/auth";
import { mustBeSameOrigin, respond } from "@/lib/server/respond";

export async function POST(request: Request) {
  return respond(async () => {
    mustBeSameOrigin(request);
    await logout();
    return { ok: true };
  });
}
