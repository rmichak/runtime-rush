import { login, rateLimit } from "@/lib/server/auth";
import { body, callerAddress, respond } from "@/lib/server/respond";

export async function POST(request: Request) {
  return respond(async () => {
    await rateLimit(`login:${callerAddress(request)}`, 20, 600, "Too many tries. Wait a few minutes.");
    const { name, password } = await body(request);
    const user = await login(name, password);
    return { user: { id: user.id, name: user.name } };
  });
}
