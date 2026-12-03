import { getStoredUser, methodsOf, requireUser } from "@/lib/server/auth";
import { configuredProviders } from "@/lib/server/oauth";
import { respond } from "@/lib/server/respond";
import type { Account } from "@/lib/types";

/** How the signed-in player can get back in, and what else they could connect. */
export async function GET() {
  return respond<Account>(async () => {
    const user = await requireUser();
    const stored = await getStoredUser(user.id);
    return {
      name: user.name,
      createdAt: user.createdAt,
      methods: stored ? methodsOf(stored) : { password: false, providers: [] },
      available: configuredProviders(),
    };
  });
}
