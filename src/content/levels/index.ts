import type { Level, TierId } from "../types";
import { tier1 } from "./tier1";
import { tier2 } from "./tier2";
import { tier3 } from "./tier3";
import { tier4 } from "./tier4";
import { tier5 } from "./tier5";

/** Every level, in the order they are played. */
export const LEVELS: Level[] = [...tier1, ...tier2, ...tier3, ...tier4, ...tier5];

const byId = new Map(LEVELS.map((level) => [level.id, level]));

export const getLevel = (id: string): Level | undefined => byId.get(id);

export const levelIndex = (id: string): number => LEVELS.findIndex((level) => level.id === id);

export const levelsInTier = (tier: TierId): Level[] => LEVELS.filter((level) => level.tier === tier);
