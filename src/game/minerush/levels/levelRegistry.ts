import type { LevelData } from '../mineRushTypes';
import { world1Boss } from './world1Boss';
import { world1Level1 } from './world1Level1';
import { world1Level2 } from './world1Level2';
import { world1Level3 } from './world1Level3';

const ORDERED_LEVELS: readonly LevelData[] = [world1Level1, world1Level2, world1Level3, world1Boss];

export const MINE_RUSH_LEVELS: readonly LevelData[] = Object.freeze([...ORDERED_LEVELS]);

if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
  const seenIds = new Set<string>();
  for (const level of MINE_RUSH_LEVELS) {
    if (seenIds.has(level.id)) {
      console.warn(`[levelRegistry] Duplicate level id detected: "${level.id}"`);
    }
    seenIds.add(level.id);
  }
}

export function getLevelsByWorld(world: number): LevelData[] {
  if (!Number.isFinite(world)) return [];
  const targetWorld = Math.trunc(world);
  return MINE_RUSH_LEVELS.filter((level) => level.world === targetWorld);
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
  const safeIndex = Number.isFinite(index) ? Math.floor(index) : 0;
  const clampedIndex = Math.max(0, Math.min(MINE_RUSH_LEVELS.length - 1, safeIndex));
  return MINE_RUSH_LEVELS[clampedIndex];
}
