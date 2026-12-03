import type { Level, TableId, TierId } from "../types";
import { backtracking } from "./backtracking";
import { design } from "./design";
import { dp } from "./dp";
import { firstBall } from "./first-ball";
import { graphs } from "./graphs";
import { linkedLists } from "./linked-lists";
import { numbers } from "./numbers";
import { search } from "./search";
import { tier1 } from "./tier1";
import { tier2 } from "./tier2";
import { tier3 } from "./tier3";
import { tier4 } from "./tier4";
import { tier5 } from "./tier5";
import { trees } from "./trees";

/** Every level. Within a table, this is the order the levels are played in. */
export const LEVELS: Level[] = [
  ...firstBall,
  ...tier1,
  ...tier2,
  ...tier3,
  ...tier4,
  ...tier5,
  ...linkedLists,
  ...trees,
  ...search,
  ...numbers,
  ...dp,
  ...graphs,
  ...backtracking,
  ...design,
];

const byId = new Map(LEVELS.map((level) => [level.id, level]));

export const getLevel = (id: string): Level | undefined => byId.get(id);

export const tableOf = (level: Level): TableId => level.table ?? "main";

/** A table's levels, in playing order. */
export const levelsOnTable = (table: TableId): Level[] => LEVELS.filter((level) => tableOf(level) === table);

/** The number printed on a level's lamp: its place on its own table, counting from 1. */
export const numberOf = (level: Level): number => levelsOnTable(tableOf(level)).indexOf(level) + 1;

/** The levels of one zone of the main table. */
export const levelsInTier = (tier: TierId): Level[] => levelsOnTable("main").filter((level) => level.tier === tier);
