import type { Metadata } from "next";
import { Playfield } from "@/components/playfield";
import { Footer, TopRail } from "@/components/top-rail";

export const metadata: Metadata = {
  title: "Playfield",
  description: "Thirty Python interview problems in five zones. Clear one to open the next.",
};

export default function PlayfieldPage() {
  return (
    <>
      <TopRail />
      <Playfield />
      <Footer />
    </>
  );
}
