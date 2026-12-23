import { ATLAS_MAP } from '../mineRushRenderer';
import type { LevelData, TileId } from '../mineRushTypes';

const COLS = 46;
const ROWS = 14;

// Legend:
// 0 = empty | 1 = solid rock | 2 = bonus block | 3 = breakable block
// 4 = one-way platform | 5 = hazard/spikes | 6 = stage goal
const RAW_MAP: readonly string[] = [
  '0000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000',
  '0000000000000000000000000000000000000000000000',
];

function buildTiles(): TileId[][] {
  const grid: TileId[][] = RAW_MAP.map((line) =>
    line
      .padEnd(COLS, '0')
      .slice(0, COLS)
      .split('')
      .map((ch) => {
        const n = Number(ch);
        return (n >= 0 && n <= 6 ? n : 0) as TileId;
      }),
  );

  // Main ground with pits at columns 14-15 and 29-30
  for (let c = 0; c < COLS; c++) {
    const isPit = (c >= 14 && c <= 15) || (c >= 29 && c <= 30);
    if (!isPit) {
      grid[12]![c] = 1;
      grid[13]![c] = 1;
    } else {
      grid[13]![c] = 5;
    }
  }

  // Side walls
  for (let r = 0; r < ROWS; r++) {
    grid[r]![0] = 1;
    grid[r]![COLS - 1] = 1;
  }

  // Early bonus and breakable blocks
  grid[8]![7] = 2;
  grid[8]![8] = 3;
  grid[8]![9] = 2;
  grid[8]![10] = 3;

  // One-way platforms over the first pit
  grid[9]![14] = 4;
  grid[9]![15] = 4;
  grid[7]![17] = 4;
  grid[7]![18] = 4;

  // Mid-stage block cluster and platforms over the second pit
  grid[8]![21] = 3;
  grid[8]![22] = 2;
  grid[8]![23] = 3;

  grid[9]![29] = 4;
  grid[9]![30] = 4;
  grid[7]![32] = 4;
  grid[7]![33] = 4;

  // Final steps leading to the exit
  grid[11]![38] = 1;
  grid[10]![39] = 1;
  grid[11]![39] = 1;
  grid[9]![40] = 1;
  grid[10]![40] = 1;
  grid[11]![40] = 1;

  // Stage exit / goal
  grid[11]![43] = 6;

  return grid;
}

export const world1Level1: LevelData = {
  id: 'w1-l1',
  world: 1,
  levelNumber: 1,
  title: {
    en: 'Gallery Entrance',
    pt: 'Entrada da Galeria',
    es: 'Entrada de la Galería',
    de: 'Galerie-Eingang',
  },
  timeLimitSeconds: 180,
  lanternLight: true,
  tiles: buildTiles(),
  spawns: {
    playerSpawn: { col: 2, row: 11 },
    checkpoint: { col: 24, row: 11 },
    goal: { col: 43, row: 11 },
    blockRewards: {
      '8,7': { kind: 'crystal', value: 1, cell: ATLAS_MAP.crystals.blue },
      '8,9': { kind: 'shield_item', value: 1, cell: ATLAS_MAP.treasures.crown },
      '8,22': { kind: 'extra_life', value: 1, cell: ATLAS_MAP.treasures.emerald },
    },
    pickups: [
      { id: 'p1', kind: 'crystal', col: 5, row: 11, value: 1, cell: ATLAS_MAP.crystals.blue },
      {
        id: 'p2',
        kind: 'crystal_vitamin',
        col: 6,
        row: 11,
        value: 1,
        cell: ATLAS_MAP.crystals.purple,
      },
      { id: 'p3', kind: 'nugget', col: 14, row: 8, value: 2, cell: ATLAS_MAP.treasures.nugget },
      {
        id: 'p4',
        kind: 'crystal_vitamin',
        col: 17,
        row: 6,
        value: 1,
        cell: ATLAS_MAP.crystals.purple,
      },
      { id: 'p5', kind: 'ruby', col: 22, row: 7, value: 3, cell: ATLAS_MAP.treasures.ruby },
      { id: 'p6', kind: 'crystal', col: 32, row: 6, value: 1, cell: ATLAS_MAP.crystals.pink },
      { id: 'p7', kind: 'diamond', col: 36, row: 11, value: 5, cell: ATLAS_MAP.treasures.diamond },
    ],
    enemies: [
      { id: 'e1', kind: 'spider', col: 11, row: 11, patrolCols: 4 },
      { id: 'e2', kind: 'bat', col: 19, row: 6, patrolCols: 5 },
      { id: 'e3', kind: 'miner_skeleton', col: 26, row: 11, patrolCols: 5 },
      { id: 'e4', kind: 'golem', col: 35, row: 11, patrolCols: 4 },
    ],
    npcs: [
      {
        id: 'npc_eng_1',
        kind: 'engineer',
        name: {
          en: 'Engineer',
          pt: 'Engenheiro',
          es: 'Ingeniero',
          de: 'Ingenieur',
        },
        col: 3,
        row: 11,
        facing: 'right',
        message: {
          en: 'Use your pickaxe on cracked blocks and watch out for the pits!',
          pt: 'Usa a picareta nos blocos rachados e cuidado com os abismos!',
          es: '¡Usa el pico en los bloques agrietados y ten cuidado con los abismos!',
          de: 'Benutze deine Spitzhacke an rissigen Blöcken und pass auf die Abgründe auf!',
        },
        cell: ATLAS_MAP.npcs.engineer1,
      },
      {
        id: 'npc_dog_1',
        kind: 'dog',
        name: {
          en: 'Sparky',
          pt: 'Faísca',
          es: 'Chispa',
          de: 'Funken',
        },
        col: 23,
        row: 11,
        facing: 'right',
        message: {
          en: 'Woof! Checkpoint reached — keep pushing toward the exit!',
          pt: 'Au! Checkpoint alcançado — siga firme até a saída!',
          es: '¡Guau! Punto de control alcanzado — ¡sigue hacia la salida!',
          de: 'Wuff! Kontrollpunkt erreicht — weiter Richtung Ausgang!',
        },
        cell: ATLAS_MAP.npcs.dogPickaxe,
      },
    ],
  },
};
