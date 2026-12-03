import type { Metadata, Viewport } from "next";
import { Archivo, Bungee, JetBrains_Mono } from "next/font/google";
import { SessionProvider } from "@/components/session";
import "./globals.css";

const bungee = Bungee({ weight: "400", subsets: ["latin"], variable: "--font-bungee", display: "swap" });
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  style: ["normal", "italic"],
  variable: "--font-archivo",
  display: "swap",
});
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "Runtime Rush: Python interview practice against the clock",
    template: "%s | Runtime Rush",
  },
  description:
    "Practice coding-interview algorithms in Python as a pinball game. From a first line of code to expert: a warm-up for brand-new programmers, a climb from FizzBuzz to N-Queens, side tables on linked lists, trees, graphs and more, and an untimed practice mode. The score drains while you think, hints cost points, and the tutor never gives away the answer.",
};

export const viewport: Viewport = {
  themeColor: "#1f2f8f",
};

// The design direction this build is held to. Kept in the markup so it can be audited.
const CONTRACT = `<!--
THESIS: Interview practice as a solid-state pinball machine. Refuses the dark IDE with one neon accent.
OWN-WORLD: Cobalt cabinet with halftone grain, cream instruction cards keyed in flame red, sunburst-yellow moulded buttons, tinted lamp inserts that light when earned, and a plasma dot-matrix display that owns every number.
STORY: The score drains while you think. Hints cost points. A tutor coaches and never plays your ball. Pick a callsign and launch.
FIRST VIEWPORT: Backglass. Sunburst rays behind stacked RUNTIME RUSH lettering at left with a live draining dot-matrix display under it; the coin door card with callsign entry and the yellow START button at right.
FORM: Pinball backglass and dot-matrix scoring, candidate 6 of 7, seed f70cc598.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, and DESIGN.md
-->`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${bungee.variable} ${archivo.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col">
        {/* CONTRACT is the fixed string above, never user input: React has no other way to emit an HTML comment. */}
        <div hidden dangerouslySetInnerHTML={{ __html: CONTRACT }} />
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
