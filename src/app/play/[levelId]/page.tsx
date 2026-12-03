import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LevelScreen } from "@/components/level/level-screen";
import { LEVELS, getLevel } from "@/content/levels";

type Params = PageProps<"/play/[levelId]">["params"];

export function generateStaticParams() {
  return LEVELS.map((level) => ({ levelId: level.id }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const level = getLevel((await params).levelId);
  return level ? { title: level.title, description: level.blurb } : {};
}

/** Reads the level out of the URL. Kept under Suspense so every level shares one prefetched shell. */
async function LevelFromUrl({ params }: { params: Params }) {
  const { levelId } = await params;
  if (!getLevel(levelId)) notFound();
  // Keyed, so moving to the next level starts from a clean screen.
  return <LevelScreen key={levelId} levelId={levelId} />;
}

export default function LevelPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<main className="grid min-h-dvh place-items-center text-cabinet-200">Setting up the table</main>}>
      <LevelFromUrl params={params} />
    </Suspense>
  );
}
