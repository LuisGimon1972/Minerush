import { ATLAS_MAP } from '../mineRushRenderer';
import type { LevelData, TileId } from '../mineRushTypes';

const COLS = 34;
const ROWS = 14;

// Legend:
// 0 = empty | 1 = solid rock | 2 = bonus block | 3 = breakable block
// 4 = one-way platform | 5 = spikes | 6 = stage exit
function buildTiles(): TileId[][] {
  const grid: TileId[][] = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => 0 as TileId),
  );

  // Enclosed arena with walls, ceiling, and floor
  for (let c = 0; c < COLS; c++) {
    grid[12]![c] = 1;
    grid[13]![c] = 1;
    grid[0]![c] = 1;
  }

  for (let r = 0; r < ROWS; r++) {
    grid[r]![0] = 1;
    grid[r]![COLS - 1] = 1;
  }

  // One-way platforms for arena mobility
  for (let c = 6; c <= 9; c++) grid[9]![c] = 4;
  for (let c = 24; c <= 27; c++) grid[9]![c] = 4;
  for (let c = 15; c <= 18; c++) grid[7]![c] = 4;

  // Support bonus blocks
  grid[6]![8] = 2;
  grid[6]![25] = 2;

  // Exit portal after clearing/crossing the chamber
  grid[11]![31] = 6;

  return grid;
}

export const world1Boss: LevelData = {
  id: 'w1-boss',
  world: 1,
  levelNumber: 4,
  title: {
    en: 'Guardian Chamber',
    pt: 'Câmara do Guardião',
    es: 'Cámara del Guardián',
    de: 'Wächterkammer',
  },
  timeLimitSeconds: 180,
  lanternLight: true,
  tiles: buildTiles(),
  spawns: {
    playerSpawn: { col: 2, row: 11 },
    checkpoint: { col: 10, row: 11 },
    goal: { col: 31, row: 11 },
    blockRewards: {
      '6,8': { kind: 'shield_item', value: 1, cell: ATLAS_MAP.treasures.crown },
      '6,25': { kind: 'extra_life', value: 1, cell: ATLAS_MAP.treasures.emerald },
    },
    pickups: [
      {
        id: 'w1b_p1',
        kind: 'diamond',
        col: 16,
        row: 6,
        value: 5,
        cell: ATLAS_MAP.treasures.diamond,
      },
      {
        id: 'w1b_p2',
        kind: 'crown',
        col: 17,
        row: 6,
        value: 5,
        cell: ATLAS_MAP.treasures.crown,
      },
      {
        id: 'w1b_p3',
        kind: 'ruby',
        col: 29,
        row: 11,
        value: 4,
        cell: ATLAS_MAP.treasures.ruby,
      },
    ],
    enemies: [
      { id: 'w1b_boss_1', kind: 'golem', col: 16, row: 11, patrolCols: 6 },
      { id: 'w1b_boss_2', kind: 'mining_bot', col: 23, row: 11, patrolCols: 5 },
      { id: 'w1b_bat_1', kind: 'bat', col: 14, row: 5, patrolCols: 6 },
      { id: 'w1b_bat_2', kind: 'bat', col: 20, row: 5, patrolCols: 6 },
    ],
    npcs: [
      {
        id: 'w1b_queen',
        kind: 'crystal_queen',
        name: {
          en: 'Crystal Queen',
          pt: 'Rainha dos Cristais',
          es: 'Reina de Cristal',
          de: 'Kristallkönigin',
        },
        col: 30,
        row: 11,
        facing: 'left',
        message: {
          en: 'The gallery is clear! Enter the portal to complete World 1.',
          pt: 'A galeria está segura! Entre no portal para concluir o Mundo 1.',
          es: '¡La galería está despejada! Entra en el portal para completar el Mundo 1.',
          de: 'Die Galerie ist frei! Betritt das Portal, um Welt 1 abzuschließen.',
        },
        cell: ATLAS_MAP.npcs.crystalQueen1,
      },
    ],
  },
};
