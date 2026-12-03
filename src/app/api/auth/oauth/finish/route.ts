import { rateLimit } from "@/lib/server/auth";
import { claimCallsign } from "@/lib/server/oauth";
import { body, callerAddress, respond } from "@/lib/server/respond";

/** A new player who signed in with a provider picks their callsign. */
export async function POST(request: Request) {
  return respond(async () => {
    const { name } = await body(request);
    await rateLimit(`register:${callerAddress(request)}`, 8, 3600, "Too many new callsigns from here. Try again in an hour.");
    const user = await claimCallsign(name);
    return { user: { id: user.id, name: user.name } };
  });
}
