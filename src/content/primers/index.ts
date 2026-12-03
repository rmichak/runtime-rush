import type { PatternId } from "../types";
import { python } from "./python";
import { structures } from "./structures";
import { techniques } from "./techniques";
import type { Primer, PrimerGroup, PrimerId } from "./types";

export type { Primer, PrimerGroup, PrimerId, PrimerLink, Snippet } from "./types";

/** Every page of the manual, in reading order. */
export const PRIMERS: Primer[] = [...python, ...structures, ...techniques];

export const PRIMER_GROUPS: { id: PrimerGroup; name: string; pitch: string }[] = [
  { id: "python", name: "Python basics", pitch: "The parts of the language every level leans on." },
  { id: "structures", name: "Data structures", pitch: "Ways to hold data, and what each one is fast at." },
  { id: "techniques", name: "Techniques", pitch: "The standard moves interviewers expect you to recognise." },
];

export const getPrimer = (id: string): Primer | undefined => PRIMERS.find((primer) => primer.id === id);

export const primersInGroup = (group: PrimerGroup): Primer[] => PRIMERS.filter((primer) => primer.group === group);

/** The manual page that teaches a pattern. */
export const primerForPattern = (pattern: PatternId): Primer | undefined => PRIMERS.find((primer) => primer.pattern === pattern);

export const primerIds = (): PrimerId[] => PRIMERS.map((primer) => primer.id);
