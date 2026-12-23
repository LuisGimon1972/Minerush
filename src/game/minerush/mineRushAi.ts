import { MINE_RUSH_CONFIG } from './mineRushConfig';
import { ATLAS_MAP, type AtlasCell } from './mineRushRenderer';
import type { EnemyKind, EnemyState, PlayerState, TileId } from './mineRushTypes';

export interface AiStepContext {
  dt: number;
  tiles: TileId[][];
  tileSize: number;
  player: PlayerState;
  enemies: EnemyState[];
}

interface EnemyAiRuntime {
  spiderJumpTimer: number;
  flipCooldown: number;
}

const enemyRuntimeMap = new WeakMap<EnemyState, EnemyAiRuntime>();

function getEnemyRuntime(enemy: EnemyState): EnemyAiRuntime {
  let runtime = enemyRuntimeMap.get(enemy);
  if (!runtime) {
    runtime = { spiderJumpTimer: 0, flipCooldown: 0 };
    enemyRuntimeMap.set(enemy, runtime);
  }
  return runtime;
}

export function resetMineRushAiState(enemies: EnemyState[]): void {
  for (const enemy of enemies) {
    enemyRuntimeMap.delete(enemy);
  }
}

function isSolidTile(tile: TileId | undefined): boolean {
  return tile === 1 || tile === 2 || tile === 3;
}

function isSupportTile(tile: TileId | undefined): boolean {
  return isSolidTile(tile) || tile === 4;
}

function getEnemySpeed(kind: EnemyKind): number {
  switch (kind) {
    case 'bat':
      return 115;
    case 'spider':
      return 130;
    case 'golem':
      return 68;
    case 'skeleton':
      return 95;
    case 'miner_skeleton':
      return 110;
    case 'mining_bot':
      return 145;
  }
}

function getEnemyAnimFps(kind: EnemyKind): number {
  switch (kind) {
    case 'bat':
      return 10;
    case 'spider':
      return 7;
    case 'mining_bot':
      return 8;
    case 'miner_skeleton':
      return 7;
    case 'skeleton':
      return 6;
    case 'golem':
      return 4;
  }
}

export function getEnemyInitialHp(kind: EnemyKind): number {
  switch (kind) {
    case 'golem':
    case 'mining_bot':
      return 2;
    default:
      return 1;
  }
}

export function getEnemyInitialCell(kind: EnemyKind): AtlasCell {
  switch (kind) {
    case 'bat':
      return ATLAS_MAP.bats.purpleOpen;
    case 'spider':
      return ATLAS_MAP.spiders.red;
    case 'golem':
      return ATLAS_MAP.enemies.golem1;
    case 'skeleton':
      return ATLAS_MAP.enemies.skeleton1;
    case 'miner_skeleton':
      return ATLAS_MAP.enemies.minerSkeleton1;
    case 'mining_bot':
      return ATLAS_MAP.enemies.miningBot1;
  }
}

export function stepMineRushAi(ctx: AiStepContext): void {
  const { dt, tiles, tileSize, player, enemies } = ctx;
  const safeDt = Math.max(0, Math.min(dt, 0.05));

  for (const enemy of enemies) {
    if (!enemy.alive) continue;

    const runtime = getEnemyRuntime(enemy);
    enemy.animTimer += safeDt;
    if (runtime.flipCooldown > 0) {
      runtime.flipCooldown = Math.max(0, runtime.flipCooldown - safeDt);
    }

    if (enemy.kind === 'bat') {
      stepBatAi(enemy, safeDt, player);
    } else {
      stepGroundEnemyAi(enemy, runtime, safeDt, tiles, tileSize, player);
    }

    updateEnemyAnimation(enemy);
  }
}

function clampEnemyToPatrol(enemy: EnemyState): number {
  const maxRightX = Math.max(enemy.patrolMinX, enemy.patrolMaxX - enemy.width);
  if (enemy.x < enemy.patrolMinX) {
    enemy.x = enemy.patrolMinX;
  } else if (enemy.x > maxRightX) {
    enemy.x = maxRightX;
  }
  return maxRightX;
}

function wouldOverlapSolidWall(
  enemy: EnemyState,
  x: number,
  y: number,
  tiles: TileId[][],
  tileSize: number,
): boolean {
  if (tiles.length === 0) return false;
  const numCols = tiles[0]?.length ?? 0;
  if (numCols === 0) return false;

  const startCol = Math.max(0, Math.floor((x + 2) / tileSize));
  const endCol = Math.min(numCols - 1, Math.floor((x + enemy.width - 2) / tileSize));
  const startRow = Math.max(0, Math.floor((y + 4) / tileSize));
  const endRow = Math.min(tiles.length - 1, Math.floor((y + enemy.height - 4) / tileSize));

  for (let r = startRow; r <= endRow; r++) {
    for (let c = startCol; c <= endCol; c++) {
      if (isSolidTile(tiles[r]?.[c])) {
        return true;
      }
    }
  }
  return false;
}

function tryTurnAround(
  enemy: EnemyState,
  runtime: EnemyAiRuntime,
  tiles: TileId[][],
  tileSize: number,
  force = false,
): boolean {
  if (!force && runtime.flipCooldown > 0) return false;

  const nextFacing = enemy.facing === 'right' ? 'left' : 'right';
  const nudge = nextFacing === 'right' ? 2 : -2;
  const maxRightX = Math.max(enemy.patrolMinX, enemy.patrolMaxX - enemy.width);
  const candidateX = Math.max(enemy.patrolMinX, Math.min(maxRightX, enemy.x + nudge));

  if (wouldOverlapSolidWall(enemy, candidateX, enemy.y, tiles, tileSize)) {
    enemy.vx = 0;
    return false;
  }

  enemy.x = candidateX;
  enemy.facing = nextFacing;
  runtime.flipCooldown = 0.16;
  return true;
}

function stepBatAi(enemy: EnemyState, dt: number, player: PlayerState): void {
  const speed = getEnemySpeed('bat');
  const maxRightX = Math.max(enemy.patrolMinX, enemy.patrolMaxX - enemy.width);
  const dir = enemy.facing === 'right' ? 1 : -1;

  enemy.x += dir * speed * dt;

  if (enemy.x <= enemy.patrolMinX) {
    enemy.x = enemy.patrolMinX;
    enemy.facing = 'right';
  } else if (enemy.x >= maxRightX) {
    enemy.x = maxRightX;
    enemy.facing = 'left';
  }

  const dxToPlayer = Math.abs(player.x - enemy.x);
  const targetDiveOffset = dxToPlayer < 160 && player.y > enemy.baseY ? 26 : 0;
  const waveOffset = Math.sin(enemy.animTimer * 4.2) * 18;
  const desiredY = enemy.baseY + waveOffset + targetDiveOffset;
  enemy.y += (desiredY - enemy.y) * Math.min(1, dt * 10);
}

function stepGroundEnemyAi(
  enemy: EnemyState,
  runtime: EnemyAiRuntime,
  dt: number,
  tiles: TileId[][],
  tileSize: number,
  player: PlayerState,
): void {
  const baseSpeed = getEnemySpeed(enemy.kind);
  const dxToPlayer = player.x - enemy.x;
  const dyToPlayer = Math.abs(player.y - enemy.y);

  const aggro =
    (enemy.kind === 'mining_bot' || enemy.kind === 'miner_skeleton') &&
    Math.abs(dxToPlayer) < 220 &&
    dyToPlayer < tileSize * 1.5;

  if (aggro && runtime.flipCooldown <= 0) {
    const desiredFacing = dxToPlayer >= 0 ? 'right' : 'left';
    if (desiredFacing !== enemy.facing) {
      enemy.facing = desiredFacing;
      runtime.flipCooldown = 0.22;
    }
  }

  const speed = aggro ? baseSpeed * 1.35 : baseSpeed;
  const dir = enemy.facing === 'right' ? 1 : -1;
  enemy.vx = dir * speed;

  enemy.vy = Math.min(MINE_RUSH_CONFIG.maxFallSpeed, enemy.vy + MINE_RUSH_CONFIG.gravity * dt);

  enemy.x += enemy.vx * dt;

  const maxRightX = clampEnemyToPatrol(enemy);
  if (enemy.x <= enemy.patrolMinX) {
    enemy.x = enemy.patrolMinX;
    enemy.facing = 'right';
  } else if (enemy.x >= maxRightX) {
    enemy.x = maxRightX;
    enemy.facing = 'left';
  }

  if (checkWallAhead(enemy, tiles, tileSize)) {
    tryTurnAround(enemy, runtime, tiles, tileSize);
  }

  const prevBottom = enemy.y + enemy.height;
  enemy.y += enemy.vy * dt;
  enemy.onGround = false;
  resolveEnemyGroundCollision(enemy, prevBottom, tiles, tileSize);

  if (enemy.onGround && enemy.kind !== 'spider' && !hasGroundAhead(enemy, tiles, tileSize)) {
    tryTurnAround(enemy, runtime, tiles, tileSize);
  }

  if (enemy.onGround && enemy.kind === 'spider') {
    runtime.spiderJumpTimer += dt;
    if (runtime.spiderJumpTimer >= 2.2) {
      runtime.spiderJumpTimer = 0;
      enemy.vy = -340;
      enemy.onGround = false;
    }
  } else if (!enemy.onGround && enemy.kind === 'spider') {
    runtime.spiderJumpTimer = 0;
  }
}

function checkWallAhead(enemy: EnemyState, tiles: TileId[][], tileSize: number): boolean {
  if (tiles.length === 0) return false;
  const numCols = tiles[0]?.length ?? 0;
  if (numCols === 0) return false;

  const probeX = enemy.facing === 'right' ? enemy.x + enemy.width + 2 : enemy.x - 2;
  const col = Math.max(0, Math.min(numCols - 1, Math.floor(probeX / tileSize)));
  const topRow = Math.max(0, Math.floor((enemy.y + 4) / tileSize));
  const bottomRow = Math.min(tiles.length - 1, Math.floor((enemy.y + enemy.height - 4) / tileSize));

  for (let r = topRow; r <= bottomRow; r++) {
    if (isSolidTile(tiles[r]?.[col])) {
      if (enemy.facing === 'right') {
        enemy.x = Math.min(enemy.x, col * tileSize - enemy.width);
      } else {
        enemy.x = Math.max(enemy.x, (col + 1) * tileSize);
      }
      return true;
    }
  }
  return false;
}

function hasGroundAhead(enemy: EnemyState, tiles: TileId[][], tileSize: number): boolean {
  if (tiles.length === 0) return true;
  const numCols = tiles[0]?.length ?? 0;
  if (numCols === 0) return true;

  const lookAheadX = enemy.facing === 'right' ? enemy.x + enemy.width + 4 : enemy.x - 4;
  const col = Math.max(0, Math.min(numCols - 1, Math.floor(lookAheadX / tileSize)));
  const footRow = Math.floor((enemy.y + enemy.height + 4) / tileSize);
  if (footRow < 0 || footRow >= tiles.length) return true;

  return isSupportTile(tiles[footRow]?.[col]);
}

function resolveEnemyGroundCollision(
  enemy: EnemyState,
  prevBottom: number,
  tiles: TileId[][],
  tileSize: number,
): void {
  if (tiles.length === 0) return;

  const numCols = tiles[0]?.length ?? 0;
  if (numCols === 0) return;

  const startCol = Math.max(0, Math.floor((enemy.x + 4) / tileSize));
  const endCol = Math.min(numCols - 1, Math.floor((enemy.x + enemy.width - 4) / tileSize));
  const footRow = Math.min(tiles.length - 1, Math.floor((enemy.y + enemy.height) / tileSize));

  for (let c = startCol; c <= endCol; c++) {
    const tile = tiles[footRow]?.[c];
    if (isSupportTile(tile)) {
      const tileTop = footRow * tileSize;
      if (enemy.vy >= 0 && prevBottom <= tileTop + 10 && enemy.y + enemy.height >= tileTop) {
        enemy.y = tileTop - enemy.height;
        enemy.vy = 0;
        enemy.onGround = true;
      }
    }
  }
}

function updateEnemyAnimation(enemy: EnemyState): void {
  const frame = Math.floor(enemy.animTimer * getEnemyAnimFps(enemy.kind));

  switch (enemy.kind) {
    case 'bat': {
      const frames = [
        ATLAS_MAP.bats.purpleOpen,
        ATLAS_MAP.bats.purpleSide,
        ATLAS_MAP.bats.purpleFront,
      ];
      enemy.cell = frames[frame % frames.length] ?? ATLAS_MAP.bats.purpleOpen;
      break;
    }
    case 'spider': {
      const frames = [ATLAS_MAP.spiders.red, ATLAS_MAP.spiders.purple];
      enemy.cell = frames[frame % frames.length] ?? ATLAS_MAP.spiders.red;
      break;
    }
    case 'golem': {
      enemy.cell = frame % 2 === 0 ? ATLAS_MAP.enemies.golem1 : ATLAS_MAP.enemies.golem2;
      break;
    }
    case 'skeleton': {
      enemy.cell = frame % 2 === 0 ? ATLAS_MAP.enemies.skeleton1 : ATLAS_MAP.enemies.skeleton2;
      break;
    }
    case 'miner_skeleton': {
      const frames = [
        ATLAS_MAP.enemies.minerSkeleton1,
        ATLAS_MAP.enemies.minerSkeleton2,
        ATLAS_MAP.enemies.minerSkeleton3,
      ];
      enemy.cell = frames[frame % frames.length] ?? ATLAS_MAP.enemies.minerSkeleton1;
      break;
    }
    case 'mining_bot': {
      const frames = [
        ATLAS_MAP.enemies.miningBot1,
        ATLAS_MAP.enemies.miningBot2,
        ATLAS_MAP.enemies.miningBot3,
      ];
      enemy.cell = frames[frame % frames.length] ?? ATLAS_MAP.enemies.miningBot1;
      break;
    }
  }
}
