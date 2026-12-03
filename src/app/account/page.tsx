import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountPage } from "@/components/account";
import { Footer, TopRail } from "@/components/top-rail";

export const metadata: Metadata = {
  title: "Your account",
  description: "Sign-in accounts, password, and deleting your Runtime Rush account.",
  robots: { index: false },
};

export default function Account() {
  return (
    <>
      <TopRail />
      {/* It reads the address bar, so it waits for the browser. */}
      <Suspense fallback={<main className="grid min-h-[60vh] place-items-center text-cabinet-200">Opening the coin door</main>}>
        <AccountPage />
      </Suspense>
      <Footer />
    </>
  );
}
