import type { Metadata } from "next";
import { Scores } from "@/components/scores";
import { Footer, TopRail } from "@/components/top-rail";

export const metadata: Metadata = {
  title: "High scores",
  description: "The Runtime Rush high-score table.",
};

export default function ScoresPage() {
  return (
    <>
      <TopRail />
      <Scores />
      <Footer />
    </>
  );
}
