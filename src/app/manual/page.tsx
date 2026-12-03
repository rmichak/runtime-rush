import type { Metadata } from "next";
import { ManualIndex } from "@/components/manual";
import { Footer, TopRail } from "@/components/top-rail";

export const metadata: Metadata = {
  title: "The manual",
  description:
    "Plain-language pages on the Python features, data structures and techniques behind common coding-interview problems, each with runnable examples and an animation.",
};

export default function ManualIndexPage() {
  return (
    <>
      <TopRail />
      <ManualIndex />
      <Footer />
    </>
  );
}
