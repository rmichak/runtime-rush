import { techniquesAdvanced } from "./techniques-advanced";
import { techniquesCore } from "./techniques-core";
import type { Primer } from "./types";

export const techniques: Primer[] = [...techniquesCore, ...techniquesAdvanced];
