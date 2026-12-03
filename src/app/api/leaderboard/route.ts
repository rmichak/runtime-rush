import { currentUser } from "@/lib/server/auth";
import { leaderboard, placeOf, playerCount } from "@/lib/server/game";
import { respond } from "@/lib/server/respond";

export async function GET() {
  return respond(async () => {
    const [rows, players, user] = await Promise.all([leaderboard(50), playerCount(), currentUser()]);
    return { rows, players, me: user ? { id: user.id, place: await placeOf(user.id) } : null };
  });
}
