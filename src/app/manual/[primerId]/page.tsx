import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ManualPage } from "@/components/manual";
import { Footer, TopRail } from "@/components/top-rail";
import { PRIMERS, getPrimer } from "@/content/primers";

type Params = PageProps<"/manual/[primerId]">["params"];

export function generateStaticParams() {
  return PRIMERS.map((primer) => ({ primerId: primer.id }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const primer = getPrimer((await params).primerId);
  return primer ? { title: `${primer.title}: the manual`, description: primer.gist } : {};
}

/** Reads the page out of the URL. Kept under Suspense so every page shares one prefetched shell. */
async function PageFromUrl({ params }: { params: Params }) {
  const primer = getPrimer((await params).primerId);
  if (!primer) notFound();
  // Only the id crosses to the client: a primer holds a function (its film), which cannot.
  return <ManualPage primerId={primer.id} />;
}

export default function ManualPrimerPage({ params }: { params: Params }) {
  return (
    <>
      <TopRail />
      <Suspense fallback={<main className="grid min-h-[60vh] place-items-center text-cabinet-200">Finding the page</main>}>
        <PageFromUrl params={params} />
      </Suspense>
      <Footer />
    </>
  );
}
