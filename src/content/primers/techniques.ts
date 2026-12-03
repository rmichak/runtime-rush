import { inOrder } from "./ids";
import { techniquesAdvanced } from "./techniques-advanced";
import { techniquesCore } from "./techniques-core";
import { techniquesTables } from "./techniques-tables";
import type { Primer } from "./types";

export const techniques: Primer[] = inOrder("techniques", techniquesCore, techniquesAdvanced, techniquesTables);
