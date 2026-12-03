import { login, rateLimit } from "@/lib/server/auth";
import { body, callerAddress, respond } from "@/lib/server/respond";

export async function POST(request: Request) {
  return respond(async () => {
    const address = callerAddress(request);
    await rateLimit(`login:${address}`, 20, 600, "Too many tries. Wait a few minutes.");
    const { name, password } = await body(request);
    const user = await login(name, password, address);
    return { user: { id: user.id, name: user.name } };
  });
}
