import { pendingSignup } from "@/lib/server/oauth";
import { respond } from "@/lib/server/respond";

/** Is there a provider sign-in waiting for a callsign in this browser? */
export async function GET() {
  return respond(async () => ({ pending: await pendingSignup() }));
}
