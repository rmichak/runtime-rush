import type { TierId } from "@/content/types";

/** The insert colour of each zone's lamps. */
export const ZONE_LAMP: Record<TierId, string> = {
  1: "lamp-jade",
  2: "lamp-sun",
  3: "lamp-plasma",
  4: "lamp-flame",
  5: "lamp-violet",
};

/** The same colours as text, for zone names on cobalt. */
export const ZONE_TEXT: Record<TierId, string> = {
  1: "text-jade",
  2: "text-sun-400",
  3: "text-plasma",
  4: "text-flame-400",
  5: "text-violet",
};
