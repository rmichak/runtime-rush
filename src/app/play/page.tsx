import type { Metadata } from "next";
import { Playfield } from "@/components/playfield";
import { Footer, TopRail } from "@/components/top-rail";

export const metadata: Metadata = {
  title: "Playfield",
  description: "Every Runtime Rush table: the First Ball warm-up, the main climb from FizzBuzz to N-Queens, and the side tables.",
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
