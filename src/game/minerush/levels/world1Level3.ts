import { ATLAS_MAP } from '../mineRushRenderer';
import type { LevelData, TileId } from '../mineRushTypes';

const COLS = 54;
const ROWS = 14;

// Legenda:
// 0 = vazio | 1 = rocha sólida | 2 = bloco bônus | 3 = bloco quebrável
// 4 = plataforma one-way | 5 = espinho | 6 = saída da fase
function buildTiles(): TileId[][] {
  const grid: TileId[][] = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => 0 as TileId),
  );

  for (let c = 0; c < COLS; c++) {
    const isPit =
      (c >= 10 && c <= 12) || (c >= 20 && c <= 22) || (c >= 32 && c <= 35) || (c >= 43 && c <= 45);

    if (!isPit) {
      grid[12]![c] = 1;
      grid[13]![c] = 1;
    } else {
      grid[13]![c] = 5;
    }
  }

  for (let r = 0; r < ROWS; r++) {
    grid[r]![0] = 1;
    grid[r]![COLS - 1] = 1;
  }

  // Trecho 1: salto e blocos
  grid[8]![7] = 2;
  grid[8]![8] = 3;
  grid[9]![11] = 4;
  grid[8]![12] = 4;

  // Trecho 2: barreira de blocos quebráveis e bônus
  grid[11]![16] = 3;
  grid[10]![16] = 3;
  grid[8]![17] = 2;
  grid[9]![21] = 4;
  grid[8]![22] = 4;

  // Trecho 3: após checkpoint
  grid[8]![28] = 2;
  grid[8]![29] = 3;
  grid[8]![30] = 2;

  grid[9]![33] = 4;
  grid[7]![34] = 4;
  grid[8]![35] = 4;

  // Trecho 4: salto final para a saída
  grid[9]![44] = 4;
  grid[8]![45] = 4;
  grid[11]![48] = 1;
  grid[11]![51] = 6;

  return grid;
}

export const world1Level3: LevelData = {
  id: 'w1-l3',
  world: 1,
  levelNumber: 3,
  title: {
    en: 'Crystal Chasm',
    pt: 'Abismo de Cristal',
    es: 'Abismo de Cristal',
    de: 'Kristallschlucht',
  },
  timeLimitSeconds: 190,
  lanternLight: true,
  tiles: buildTiles(),
  spawns: {
    playerSpawn: { col: 2, row: 11 },
    checkpoint: { col: 25, row: 11 },
    goal: { col: 51, row: 11 },
    blockRewards: {
      '8,7': { kind: 'shield_item', value: 1, cell: ATLAS_MAP.treasures.crown },
      '8,17': { kind: 'ruby', value: 3, cell: ATLAS_MAP.treasures.ruby },
      '8,28': { kind: 'extra_life', value: 1, cell: ATLAS_MAP.treasures.emerald },
      '8,30': { kind: 'diamond', value: 5, cell: ATLAS_MAP.treasures.diamond },
    },
    pickups: [
      {
        id: 'w1l3_p1',
        kind: 'crystal',
        col: 6,
        row: 11,
        value: 1,
        cell: ATLAS_MAP.crystals.orange,
      },
      { id: 'w1l3_p2', kind: 'crystal', col: 11, row: 8, value: 1, cell: ATLAS_MAP.crystals.blue },
      {
        id: 'w1l3_p3',
        kind: 'gold_bar',
        col: 21,
        row: 8,
        value: 2,
        cell: ATLAS_MAP.treasures.goldBar,
      },
      {
        id: 'w1l3_p4',
        kind: 'sapphire',
        col: 34,
        row: 6,
        value: 4,
        cell: ATLAS_MAP.treasures.sapphire,
      },
      { id: 'w1l3_p5', kind: 'crown', col: 44, row: 8, value: 5, cell: ATLAS_MAP.treasures.crown },
    ],
    enemies: [
      { id: 'w1l3_e1', kind: 'spider', col: 9, row: 11, patrolCols: 4 },
      { id: 'w1l3_e2', kind: 'bat', col: 14, row: 6, patrolCols: 6 },
      { id: 'w1l3_e3', kind: 'mining_bot', col: 18, row: 11, patrolCols: 4 },
      { id: 'w1l3_e4', kind: 'skeleton', col: 27, row: 11, patrolCols: 5 },
      { id: 'w1l3_e5', kind: 'bat', col: 34, row: 5, patrolCols: 6 },
      { id: 'w1l3_e6', kind: 'golem', col: 39, row: 11, patrolCols: 5 },
      { id: 'w1l3_e7', kind: 'mining_bot', col: 47, row: 11, patrolCols: 4 },
    ],
    npcs: [
      {
        id: 'w1l3_npc1',
        kind: 'elder',
        name: {
          en: 'Elder Theo',
          pt: 'Ancião Théo',
          es: 'Anciano Theo',
          de: 'Ältester Theo',
        },
        col: 3,
        row: 11,
        facing: 'right',
        message: {
          en: 'The chamber guardian awaits up ahead — stay sharp and get ready!',
          pt: 'Logo adiante aguarda o guardião da câmara — prepare-se!',
          es: '¡Más adelante te espera el guardián de la cámara — prepárate!',
          de: 'Weiter vorne wartet der Wächter der Kammer — mach dich bereit!',
        },
        cell: ATLAS_MAP.npcs.elder1,
      },
    ],
  },
};
