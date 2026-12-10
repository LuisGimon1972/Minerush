import { ATLAS_MAP } from '../mineRushRenderer';
import type { LevelData, TileId } from '../mineRushTypes';

const COLS = 50;
const ROWS = 14;

// Legenda:
// 0 = vazio | 1 = rocha sólida | 2 = bloco bônus | 3 = bloco quebrável
// 4 = plataforma one-way | 5 = espinho | 6 = saída da fase
function buildTiles(): TileId[][] {
  const grid: TileId[][] = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => 0 as TileId),
  );

  // Piso principal com abismos curtos e acessíveis
  for (let c = 0; c < COLS; c++) {
    const isPit = (c >= 11 && c <= 12) || (c >= 23 && c <= 24) || (c >= 35 && c <= 36);

    if (!isPit) {
      grid[12]![c] = 1;
      grid[13]![c] = 1;
    } else {
      grid[13]![c] = 5;
    }
  }

  // Paredes laterais
  for (let r = 0; r < ROWS; r++) {
    grid[r]![0] = 1;
    grid[r]![COLS - 1] = 1;
  }

  // Plataformas one-way sobre o 1º abismo (salto curto)
  grid[10]![11] = 4;
  grid[10]![12] = 4;

  // Blocos de minério e blocos quebráveis
  grid[9]![16] = 2;
  grid[9]![17] = 3;
  grid[9]![18] = 2;

  // Sequência curta de plataformas one-way sobre o 2º abismo
  grid[10]![23] = 4;
  grid[9]![24] = 4;

  // Blocos após o checkpoint
  grid[8]![30] = 3;
  grid[8]![31] = 2;
  grid[8]![32] = 3;

  // Ponte curta de plataformas one-way sobre o 3º abismo
  grid[10]![35] = 4;
  grid[10]![36] = 4;

  // Elevação final e portal de saída
  grid[11]![43] = 1;
  grid[11]![44] = 1;
  grid[11]![47] = 6;

  return grid;
}

export const world1Level2: LevelData = {
  id: 'w1-l2',
  world: 1,
  levelNumber: 2,
  title: {
    en: 'Deep Veins',
    pt: 'Veios Profundos',
    es: 'Vetas Profundas',
    de: 'Tiefe Adern',
  },
  timeLimitSeconds: 180,
  lanternLight: true,
  tiles: buildTiles(),
  spawns: {
    playerSpawn: { col: 2, row: 11 },
    checkpoint: { col: 27, row: 11 },
    goal: { col: 47, row: 11 },
    blockRewards: {
      '9,16': { kind: 'sapphire', value: 3, cell: ATLAS_MAP.treasures.sapphire },
      '9,18': { kind: 'shield_item', value: 1, cell: ATLAS_MAP.treasures.crown },
      '8,31': { kind: 'extra_life', value: 1, cell: ATLAS_MAP.treasures.emerald },
    },
    pickups: [
      {
        id: 'w1l2_p1',
        kind: 'crystal',
        col: 7,
        row: 11,
        value: 1,
        cell: ATLAS_MAP.crystals.purple,
      },
      {
        id: 'w1l2_p2',
        kind: 'gold_bar',
        col: 12,
        row: 9,
        value: 2,
        cell: ATLAS_MAP.treasures.goldBar,
      },
      {
        id: 'w1l2_p3',
        kind: 'amethyst',
        col: 17,
        row: 8,
        value: 3,
        cell: ATLAS_MAP.treasures.amethyst,
      },
      {
        id: 'w1l2_p4',
        kind: 'crystal',
        col: 24,
        row: 8,
        value: 1,
        cell: ATLAS_MAP.crystals.yellow,
      },
      { id: 'w1l2_p5', kind: 'ruby', col: 31, row: 7, value: 3, cell: ATLAS_MAP.treasures.ruby },
      { id: 'w1l2_p6', kind: 'chest', col: 41, row: 11, value: 5, cell: ATLAS_MAP.treasures.chest },
    ],
    enemies: [
      { id: 'w1l2_e1', kind: 'spider', col: 8, row: 11, patrolCols: 3 },
      { id: 'w1l2_e2', kind: 'bat', col: 14, row: 7, patrolCols: 4 },
      { id: 'w1l2_e3', kind: 'miner_skeleton', col: 20, row: 11, patrolCols: 4 },
      { id: 'w1l2_e4', kind: 'bat', col: 26, row: 6, patrolCols: 4 },
      { id: 'w1l2_e5', kind: 'mining_bot', col: 33, row: 11, patrolCols: 4 },
      { id: 'w1l2_e6', kind: 'golem', col: 42, row: 11, patrolCols: 3 },
    ],
    npcs: [
      {
        id: 'w1l2_npc1',
        kind: 'vendor',
        name: {
          en: 'Merchant',
          pt: 'Mercador',
          es: 'Mercader',
          de: 'Händler',
        },
        col: 4,
        row: 11,
        facing: 'right',
        message: {
          en: 'The deeper veins hide sapphires, rubies, and fast mining bots!',
          pt: 'Os veios mais profundos escondem safiras, rubis e robôs velozes!',
          es: '¡Las vetas más profundas esconden zafiros, rubíes y bots rápidos!',
          de: 'Die tieferen Adern verbergen Saphire, Rubine und schnelle Minen-Bots!',
        },
        cell: ATLAS_MAP.npcs.vendor1,
      },
    ],
  },
};
