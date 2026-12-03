import { currentUser } from "@/lib/server/auth";
import { getProgress, placeOf, totalScore } from "@/lib/server/game";
import { respond } from "@/lib/server/respond";
import type { Me } from "@/lib/types";

export async function GET() {
  return respond<Me>(async () => {
    const user = await currentUser();
    if (!user) return { user: null, progress: {}, total: 0, place: null };
    const [progress, place] = await Promise.all([getProgress(user.id), placeOf(user.id)]);
    return { user: { id: user.id, name: user.name }, progress, total: totalScore(progress), place };
  });
}
