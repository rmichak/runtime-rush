import { rateLimit, register } from "@/lib/server/auth";
import { body, callerAddress, respond } from "@/lib/server/respond";

export async function POST(request: Request) {
  return respond(async () => {
    await rateLimit(`register:${callerAddress(request)}`, 8, 3600, "Too many new callsigns from here. Try again in an hour.");
    const { name, password } = await body(request);
    const user = await register(name, password);
    return { user: { id: user.id, name: user.name } };
  });
}
