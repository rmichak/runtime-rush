import type { Metadata } from "next";
import { Practice } from "@/components/practice";
import { Footer, TopRail } from "@/components/top-rail";

export const metadata: Metadata = {
  title: "Practice",
  description: "Every Runtime Rush level grouped by technique, with no clock, no score and free hints.",
};

export default function PracticePage() {
  return (
    <>
      <TopRail />
      <Practice />
      <Footer />
    </>
  );
}
