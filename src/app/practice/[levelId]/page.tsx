import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PracticeScreen } from "@/components/level/level-screen";
import { LEVELS, getLevel } from "@/content/levels";

type Params = PageProps<"/practice/[levelId]">["params"];

export function generateStaticParams() {
  return LEVELS.map((level) => ({ levelId: level.id }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const level = getLevel((await params).levelId);
  return level ? { title: `Practice: ${level.title}`, description: level.blurb } : {};
}

async function LevelFromUrl({ params }: { params: Params }) {
  const { levelId } = await params;
  if (!getLevel(levelId)) notFound();
  return <PracticeScreen key={levelId} levelId={levelId} />;
}

export default function PracticeLevelPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<main className="grid min-h-dvh place-items-center text-cabinet-200">Setting up the practice table</main>}>
      <LevelFromUrl params={params} />
    </Suspense>
  );
}
