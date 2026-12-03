import type { TierId } from "@/content/types";

/** The insert colour of each zone's lamps. */
export const ZONE_LAMP: Record<TierId, string> = {
  0: "lamp-cream",
  1: "lamp-jade",
  2: "lamp-sun",
  3: "lamp-plasma",
  4: "lamp-flame",
  5: "lamp-violet",
};

/** The same colours as CSS values, for the pinstripe printed around a zone's panel. */
export const ZONE_KEY: Record<TierId, string> = {
  0: "var(--color-cream-50)",
  1: "var(--color-jade)",
  2: "var(--color-sun-400)",
  3: "var(--color-plasma)",
  4: "var(--color-flame-400)",
  5: "var(--color-violet)",
};

/** The same colours as text, for zone names on cobalt. */
export const ZONE_TEXT: Record<TierId, string> = {
  0: "text-cream-50",
  1: "text-jade",
  2: "text-sun-400",
  3: "text-plasma",
  4: "text-flame-400",
  5: "text-violet",
};
