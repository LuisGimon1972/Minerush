export const MINE_RUSH_CONFIG = {
  // Grade e dimensões base das entidades (em pixels)
  tileSize: 40,
  playerWidth: 30,
  playerHeight: 36,
  enemyWidth: 32,
  enemyHeight: 32,
  pickupWidth: 24,
  pickupHeight: 24,
  npcWidth: 34,
  npcHeight: 38,

  // Física e movimentação
  gravity: 1680,
  fallGravityMultiplier: 1.28,
  maxFallSpeed: 880,
  walkSpeed: 240,
  runSpeed: 350,
  groundAccel: 2500,
  groundDecel: 2600,
  airAccel: 1650,
  airDecel: 850,
  jumpVelocity: -650,
  jumpCutMultiplier: 0.7,
  stompBounceVelocity: -470,
  knockbackVelocityX: 220,
  knockbackVelocityY: -320,

  // Responsividade dos controles e combate
  coyoteTimeSeconds: 0.13,
  jumpBufferSeconds: 0.14,
  attackDurationSeconds: 0.2,
  attackCooldownSeconds: 0.25,
  attackRangeX: 44,
  attackRangeY: 36,
  invulnerableSeconds: 1.35,

  // Power-ups, vidas e progressão
  crystalJumpMultiplier: 1.28,
  crystalJumpDurationSeconds: 12,
  crystalGrowthScale: 1.18,
  initialLives: 3,
  maxLives: 9,
  coinsForExtraLife: 100,
  defaultTimeLimitSeconds: 180,

  // Loop de simulação (passo fixo de 60 Hz com clamp de delta)
  fixedDeltaSeconds: 1 / 60,
  maxFrameDeltaSeconds: 0.05,

  // Tabela de pontuação
  points: {
    crystal: 100,
    crystalVitamin: 250,
    goldCoins: 50,
    goldBar: 250,
    chest: 500,
    ruby: 300,
    emerald: 300,
    diamond: 750,
    sapphire: 400,
    nugget: 150,
    amethyst: 350,
    crown: 1000,
    extraLife: 500,
    shieldItem: 250,
    stompEnemy: 200,
    breakBlock: 50,
    levelClearBonusPerSecond: 10,
  },
} as const;

export type MineRushConfig = typeof MINE_RUSH_CONFIG;
export type MineRushPointKey = keyof MineRushConfig['points'];
export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};
export type MineRushConfigOverride = DeepPartial<MineRushConfig>;
