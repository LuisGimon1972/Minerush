import type { LevelData } from '../mineRushTypes';
import { world1Boss } from './world1Boss';
import { world1Level1 } from './world1Level1';
import { world1Level2 } from './world1Level2';
import { world1Level3 } from './world1Level3';

const ORDERED_LEVELS: readonly LevelData[] = [world1Level1, world1Level2, world1Level3, world1Boss];

export const MINE_RUSH_LEVELS: readonly LevelData[] = Object.freeze([...ORDERED_LEVELS]);

export function getLevelsByWorld(world: number): LevelData[] {
  return MINE_RUSH_LEVELS.filter((level) => level.world === world);
}

export function getLevelById(id: string): LevelData | undefined {
  const normalizedId = id.trim();
  if (!normalizedId) return undefined;
  return MINE_RUSH_LEVELS.find((level) => level.id === normalizedId);
}

export function getLevelIndexById(id: string): number {
  const normalizedId = id.trim();
  if (!normalizedId) return -1;
  return MINE_RUSH_LEVELS.findIndex((level) => level.id === normalizedId);
}

export function getSafeLevelAt(index: number): LevelData | undefined {
  if (MINE_RUSH_LEVELS.length === 0) return undefined;
  const clampedIndex = Math.max(0, Math.min(MINE_RUSH_LEVELS.length - 1, Math.floor(index)));
  return MINE_RUSH_LEVELS[clampedIndex];
}
