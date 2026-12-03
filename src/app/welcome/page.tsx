import type { Metadata } from "next";
import { Suspense } from "react";
import { Footer, TopRail } from "@/components/top-rail";
import { Welcome } from "@/components/welcome";

export const metadata: Metadata = {
  title: "Welcome",
  description: "Finish signing in to Runtime Rush.",
  robots: { index: false },
};

export default function WelcomePage() {
  return (
    <>
      <TopRail />
      <Suspense fallback={<main className="grid min-h-[60vh] place-items-center text-cabinet-200">Opening the coin door</main>}>
        <Welcome />
      </Suspense>
      <Footer />
    </>
  );
}
