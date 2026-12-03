import Link from "next/link";
import { Footer, TopRail } from "@/components/top-rail";

export default function NotFound() {
  return (
    <>
      <TopRail />
      <main className="mx-auto w-full max-w-2xl px-4 py-20 sm:px-6">
        <h1 className="lettering -rotate-2 text-[clamp(3rem,12vw,5.5rem)]">Drained</h1>
        <p className="mt-8 text-xl text-cabinet-200">That page rolled down the outlane. There is nothing at this address.</p>
        <div className="mt-8 flex flex-wrap items-center gap-5">
          <Link href="/play" className="btn btn-sun">
            Back to the playfield
          </Link>
          <Link href="/" className="link font-semibold">
            Home
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
