import type { SupportedLocale } from '../../composables/useGamealia';
import type { AtlasCell } from './mineRushRenderer';

export type GamePhase = 'menu' | 'playing' | 'paused' | 'level_complete' | 'game_over' | 'victory';

export type FacingDirection = 'left' | 'right';

export type TileId = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type PowerUpType = 'none' | 'lantern_boost' | 'shield' | 'crystal_boost' | 'jump_boost';

export type EnemyKind = 'bat' | 'spider' | 'golem' | 'skeleton' | 'miner_skeleton' | 'mining_bot';

export type PickupKind =
  | 'crystal'
  | 'crystal_vitamin'
  | 'gold_coins'
  | 'gold_bar'
  | 'chest'
  | 'ruby'
  | 'emerald'
  | 'diamond'
  | 'sapphire'
  | 'nugget'
  | 'amethyst'
  | 'crown'
  | 'extra_life'
  | 'shield_item';

export type NpcKind = 'engineer' | 'vendor' | 'dog' | 'elder' | 'crystal_queen';

export type LocalizedText = string | Partial<Record<SupportedLocale, string>>;

export interface GridPosition {
  col: number;
  row: number;
}

export interface PlayerInputState {
  moveX: number;
  moveY: number;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  sprint: boolean;
  attackJustPressed: boolean;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  facing: FacingDirection;
  scale?: number;
  visible?: boolean;
  onGround: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  attackTimer: number;
  attackCooldown: number;
  invulnerableTimer: number;
  powerUp: PowerUpType;
  jumpBoostTimer: number;
  jumpBoostMultiplier: number;
  animTimer: number;
  animFrame: number;
  cell: AtlasCell;
}

export interface EnemyState {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  facing: FacingDirection;
  scale?: number;
  visible?: boolean;
  onGround: boolean;
  alive: boolean;
  hp: number;
  patrolMinX: number;
  patrolMaxX: number;
  baseY: number;
  animTimer: number;
  animFrame: number;
  cell: AtlasCell;
}

export interface PickupState {
  id: string;
  kind: PickupKind;
  x: number;
  y: number;
  vy: number;
  width: number;
  height: number;
  facing?: FacingDirection;
  scale?: number;
  visible?: boolean;
  value: number;
  collected: boolean;
  bobPhase: number;
  cell: AtlasCell;
}

export interface NpcState {
  id: string;
  kind: NpcKind;
  name: LocalizedText;
  x: number;
  y: number;
  width: number;
  height: number;
  facing: FacingDirection;
  scale?: number;
  visible?: boolean;
  message?: LocalizedText;
  cell: AtlasCell;
}

export interface BlockDropConfig {
  kind: PickupKind;
  value: number;
  cell: AtlasCell;
}

export type BlockRewardMap = Record<string, BlockDropConfig>;

export interface StartVitaminConfig {
  enabled?: boolean;
  colOffset?: number;
  rowOffset?: number;
  durationSeconds?: number;
  jumpMultiplier?: number;
  cell?: AtlasCell;
}

export interface LevelEnemySpawn {
  id: string;
  kind: EnemyKind;
  col: number;
  row: number;
  patrolCols?: number;
}

export interface LevelPickupSpawn {
  id: string;
  kind: PickupKind;
  col: number;
  row: number;
  value?: number;
  cell: AtlasCell;
}

export interface LevelNpcSpawn {
  id: string;
  kind: NpcKind;
  name: LocalizedText;
  col: number;
  row: number;
  facing?: FacingDirection;
  message?: LocalizedText;
  cell: AtlasCell;
}

export interface LevelSpawnData {
  playerSpawn: GridPosition;
  goal: GridPosition;
  checkpoint?: GridPosition;
  startVitamin?: StartVitaminConfig;
  enemies: LevelEnemySpawn[];
  pickups: LevelPickupSpawn[];
  npcs?: LevelNpcSpawn[];
  blockRewards?: BlockRewardMap;
}

export interface LevelData {
  id: string;
  world: number;
  levelNumber: number;
  title: LocalizedText;
  timeLimitSeconds: number;
  lanternLight: boolean;
  tiles: TileId[][];
  spawns: LevelSpawnData;
}

export interface MineRushHudSnapshot {
  phase: GamePhase;
  world: number;
  levelNumber: number;
  levelTitle: LocalizedText;
  lives: number;
  coins: number;
  score: number;
  bestScore: number;
  timeLeft: number;
  isMuted: boolean;
  checkpointReached: boolean;
  powerUp: PowerUpType;
  jumpBoostActive: boolean;
  jumpBoostTimeLeft: number;
  activeDialogue?: string | null;
}
