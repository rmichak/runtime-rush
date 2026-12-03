import { currentUser } from "@/lib/server/auth";
import { getPractice, getProgress, placeOf, totalScore } from "@/lib/server/game";
import { configuredProviders } from "@/lib/server/oauth";
import { respond } from "@/lib/server/respond";
import type { Me } from "@/lib/types";

export async function GET() {
  return respond<Me>(async () => {
    const user = await currentUser();
    const providers = configuredProviders();
    if (!user) return { user: null, progress: {}, practice: {}, total: 0, place: null, providers };
    const [progress, practice, place] = await Promise.all([getProgress(user.id), getPractice(user.id), placeOf(user.id)]);
    return { user: { id: user.id, name: user.name }, progress, practice, total: totalScore(progress), place, providers };
  });
}
