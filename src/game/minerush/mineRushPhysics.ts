import { MINE_RUSH_CONFIG } from './mineRushConfig';
import { ATLAS_MAP } from './mineRushRenderer';
import type {
  BlockDropConfig,
  EnemyState,
  NpcState,
  PickupState,
  PlayerInputState,
  PlayerState,
  TileId,
} from './mineRushTypes';

export type MineRushSfxId =
  'jump' | 'coin' | 'block' | 'break' | 'stomp' | 'hurt' | 'powerup' | 'goal';

export interface PhysicsStepContext {
  dt: number;
  tiles: TileId[][];
  tileSize: number;
  player: PlayerState;
  input: PlayerInputState;
  enemies: EnemyState[];
  pickups: PickupState[];
  npcs?: NpcState[];
  blockRewards: Record<string, BlockDropConfig>;
  onCoinCollected: (amount: number, points: number) => void;
  onScoreAdded: (points: number) => void;
  onExtraLife: () => void;
  onPlayerDamaged: () => void;
  onLevelGoalReached: () => void;
  onPlaySfx?: (sfx: MineRushSfxId) => void;
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const ATTACK_BUFFER_SECONDS = 0.14;
const CORNER_SNAP_PIXELS = 6;
const PICKUP_HITBOX_PAD = 6;
const STOMP_TOP_ZONE_RATIO = 0.45;
const STOMP_TOLERANCE_PX = 12;

const attackBufferByPlayer = new WeakMap<PlayerState, number>();

function getAttackBuffer(player: PlayerState): number {
  return attackBufferByPlayer.get(player) ?? 0;
}

function setAttackBuffer(player: PlayerState, value: number): void {
  if (value <= 0) {
    attackBufferByPlayer.delete(player);
  } else {
    attackBufferByPlayer.set(player, value);
  }
}

function toRect(box: { x: number; y: number; width: number; height: number }): Rect {
  return {
    x: box.x,
    y: box.y,
    width: box.width,
    height: box.height,
  };
}

function expandRect(rect: Rect, padX: number, padY: number): Rect {
  return {
    x: rect.x - padX,
    y: rect.y - padY,
    width: rect.width + padX * 2,
    height: rect.height + padY * 2,
  };
}

function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function isSolidTile(tile: TileId | undefined): boolean {
  return tile === 1 || tile === 2 || tile === 3;
}

function getNpcCollisionBox(npc: NpcState): Rect {
  return {
    x: npc.x + 6,
    y: npc.y + 4,
    width: Math.max(12, npc.width - 12),
    height: Math.max(12, npc.height - 4),
  };
}

export function stepMineRushPhysics(ctx: PhysicsStepContext): void {
  const {
    dt,
    tiles,
    tileSize,
    player,
    input,
    enemies,
    pickups,
    npcs = [],
    blockRewards,
    onCoinCollected,
    onScoreAdded,
    onExtraLife,
    onPlayerDamaged,
    onLevelGoalReached,
    onPlaySfx,
  } = ctx;

  updateCooldownsAndTimers(player, dt);
  updateJumpAndAttackBuffers(player, input, dt);

  const currentAttackBuffer = getAttackBuffer(player);
  if (player.attackCooldown <= 0 && currentAttackBuffer > 0) {
    setAttackBuffer(player, 0);
    player.attackTimer = MINE_RUSH_CONFIG.attackDurationSeconds;
    player.attackCooldown = MINE_RUSH_CONFIG.attackCooldownSeconds;
    handlePickaxeAttack(ctx);
  }

  updateHorizontalMovement(player, input, dt);
  updateVerticalVelocity(player, input, dt, onPlaySfx);

  player.x += player.vx * dt;
  const reachedGoalOnHorizontal = resolvePlayerHorizontalCollisions(
    player,
    tiles,
    tileSize,
    onLevelGoalReached,
    onPlayerDamaged,
  );
  if (reachedGoalOnHorizontal) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  resolvePlayerNpcHorizontalCollisions(player, npcs);

  const prevBottom = player.y + player.height;
  const prevVy = player.vy;
  player.y += player.vy * dt;
  player.onGround = false;

  const reachedGoalOnVertical = resolvePlayerVerticalCollisions(
    player,
    prevBottom,
    prevVy,
    dt,
    tiles,
    tileSize,
    pickups,
    blockRewards,
    onScoreAdded,
    onLevelGoalReached,
    onPlayerDamaged,
    onPlaySfx,
  );
  if (reachedGoalOnVertical) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  resolvePlayerNpcVerticalCollisions(player, prevBottom, npcs);

  const levelPixelHeight = tiles.length * tileSize;
  if (player.y > levelPixelHeight + tileSize) {
    onPlayerDamaged();
    return;
  }

  updatePlayerAnimation(player, dt, input.sprint);
  stepPickups(player, pickups, dt, onCoinCollected, onScoreAdded, onExtraLife, onPlaySfx);
  stepEnemyInteractions(player, enemies, onScoreAdded, onPlayerDamaged, onPlaySfx);
}

function updateCooldownsAndTimers(player: PlayerState, dt: number): void {
  if (player.invulnerableTimer > 0) {
    player.invulnerableTimer = Math.max(0, player.invulnerableTimer - dt);
  }
  if (player.attackTimer > 0) {
    player.attackTimer = Math.max(0, player.attackTimer - dt);
  }
  if (player.attackCooldown > 0) {
    player.attackCooldown = Math.max(0, player.attackCooldown - dt);
  }
  if (player.jumpBoostTimer > 0) {
    player.jumpBoostTimer = Math.max(0, player.jumpBoostTimer - dt);
    if (player.jumpBoostTimer === 0 && player.powerUp === 'crystal_boost') {
      player.powerUp = 'none';
    }
  }
  if (player.onGround) {
    player.coyoteTimer = MINE_RUSH_CONFIG.coyoteTimeSeconds;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }
}

function updateJumpAndAttackBuffers(
  player: PlayerState,
  input: PlayerInputState,
  dt: number,
): void {
  if (input.jumpJustPressed) {
    player.jumpBufferTimer = MINE_RUSH_CONFIG.jumpBufferSeconds;
    input.jumpJustPressed = false;
  } else {
    player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
  }

  const prevBuffer = getAttackBuffer(player);
  if (input.attackJustPressed) {
    setAttackBuffer(player, ATTACK_BUFFER_SECONDS);
    input.attackJustPressed = false;
  } else if (prevBuffer > 0) {
    setAttackBuffer(player, Math.max(0, prevBuffer - dt));
  }
}

function updateHorizontalMovement(player: PlayerState, input: PlayerInputState, dt: number): void {
  const maxSpeed = input.sprint ? MINE_RUSH_CONFIG.runSpeed : MINE_RUSH_CONFIG.walkSpeed;
  const targetVx = input.moveX * maxSpeed;

  if (input.moveX < 0) player.facing = 'left';
  if (input.moveX > 0) player.facing = 'right';

  const accel = player.onGround
    ? input.moveX !== 0
      ? MINE_RUSH_CONFIG.groundAccel
      : MINE_RUSH_CONFIG.groundDecel
    : input.moveX !== 0
      ? MINE_RUSH_CONFIG.airAccel
      : MINE_RUSH_CONFIG.airDecel;

  if (player.vx < targetVx) {
    player.vx = Math.min(targetVx, player.vx + accel * dt);
  } else if (player.vx > targetVx) {
    player.vx = Math.max(targetVx, player.vx - accel * dt);
  }
}

function updateVerticalVelocity(
  player: PlayerState,
  input: PlayerInputState,
  dt: number,
  onPlaySfx?: PhysicsStepContext['onPlaySfx'],
): void {
  if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
    const jumpMultiplier =
      player.powerUp === 'crystal_boost' && player.jumpBoostTimer > 0
        ? MINE_RUSH_CONFIG.crystalJumpMultiplier
        : 1;

    player.vy = MINE_RUSH_CONFIG.jumpVelocity * jumpMultiplier;
    player.onGround = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    onPlaySfx?.('jump');
  }

  if (!input.jumpHeld && player.vy < 0) {
    const softenedCut = Math.max(0.65, MINE_RUSH_CONFIG.jumpCutMultiplier);
    player.vy *= Math.pow(softenedCut, dt * 12);
  }

  const gravMultiplier = player.vy > 0 ? MINE_RUSH_CONFIG.fallGravityMultiplier : 1;
  player.vy = Math.min(
    MINE_RUSH_CONFIG.maxFallSpeed,
    player.vy + MINE_RUSH_CONFIG.gravity * gravMultiplier * dt,
  );
}

function stepPickups(
  player: PlayerState,
  pickups: PickupState[],
  dt: number,
  onCoinCollected: (amount: number, points: number) => void,
  onScoreAdded: (points: number) => void,
  onExtraLife: () => void,
  onPlaySfx?: PhysicsStepContext['onPlaySfx'],
): void {
  const playerPickupRect = expandRect(toRect(player), PICKUP_HITBOX_PAD, PICKUP_HITBOX_PAD);

  for (const item of pickups) {
    if (item.collected) continue;
    item.bobPhase += dt * 4.5;

    if (item.vy !== 0) {
      item.y += item.vy * dt;
      item.vy += MINE_RUSH_CONFIG.gravity * 0.65 * dt;
      if (item.vy > 0) {
        item.vy = 0;
      }
    }

    const itemRect = expandRect(toRect(item), PICKUP_HITBOX_PAD, PICKUP_HITBOX_PAD);
    if (rectsOverlap(playerPickupRect, itemRect)) {
      applyPickupEffect(item, player, onCoinCollected, onScoreAdded, onExtraLife, onPlaySfx);
      item.collected = true;
    }
  }
}

function stepEnemyInteractions(
  player: PlayerState,
  enemies: EnemyState[],
  onScoreAdded: (points: number) => void,
  onPlayerDamaged: () => void,
  onPlaySfx?: PhysicsStepContext['onPlaySfx'],
): void {
  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    if (!rectsOverlap(toRect(player), toRect(enemy))) continue;

    const playerBottom = player.y + player.height;
    const enemyTopZone = enemy.y + enemy.height * STOMP_TOP_ZONE_RATIO;
    const isStomp = player.vy > 0 && playerBottom <= enemyTopZone + STOMP_TOLERANCE_PX;

    if (isStomp) {
      enemy.hp -= 1;
      player.vy = MINE_RUSH_CONFIG.stompBounceVelocity;
      onPlaySfx?.('stomp');

      if (enemy.hp <= 0) {
        enemy.alive = false;
        onScoreAdded(MINE_RUSH_CONFIG.points.stompEnemy);
      }
    } else if (player.invulnerableTimer <= 0) {
      if (player.powerUp === 'shield') {
        player.powerUp = 'none';
        player.invulnerableTimer = MINE_RUSH_CONFIG.invulnerableSeconds;
        player.vy = MINE_RUSH_CONFIG.knockbackVelocityY;
        const pushDir = player.x + player.width * 0.5 < enemy.x + enemy.width * 0.5 ? -1 : 1;
        player.vx = pushDir * Math.max(140, MINE_RUSH_CONFIG.walkSpeed * 0.7);
        onPlaySfx?.('hurt');
      } else {
        onPlayerDamaged();
        return;
      }
    }
  }
}

function resolvePlayerNpcHorizontalCollisions(player: PlayerState, npcs: NpcState[]): void {
  for (const npc of npcs) {
    const npcBox = getNpcCollisionBox(npc);
    if (!rectsOverlap(toRect(player), npcBox)) continue;

    if (player.vx > 0) {
      player.x = npcBox.x - player.width;
      player.vx = 0;
    } else if (player.vx < 0) {
      player.x = npcBox.x + npcBox.width;
      player.vx = 0;
    }
  }
}

function resolvePlayerNpcVerticalCollisions(
  player: PlayerState,
  prevBottom: number,
  npcs: NpcState[],
): void {
  for (const npc of npcs) {
    const npcBox = getNpcCollisionBox(npc);
    if (!rectsOverlap(toRect(player), npcBox)) continue;

    if (player.vy > 0 && prevBottom <= npcBox.y + STOMP_TOLERANCE_PX) {
      player.y = npcBox.y - player.height;
      player.vy = 0;
      player.onGround = true;
      player.coyoteTimer = MINE_RUSH_CONFIG.coyoteTimeSeconds;
    } else if (player.vy < 0) {
      player.y = npcBox.y + npcBox.height;
      player.vy = 0;
    }
  }
}

function handlePickaxeAttack(ctx: PhysicsStepContext): void {
  const { player, enemies, tiles, tileSize, onScoreAdded, onPlaySfx } = ctx;

  const hitbox: Rect = {
    x:
      player.facing === 'right'
        ? player.x + player.width - 2
        : player.x - MINE_RUSH_CONFIG.attackRangeX + 2,
    y: player.y + (player.height - MINE_RUSH_CONFIG.attackRangeY) * 0.5,
    width: MINE_RUSH_CONFIG.attackRangeX,
    height: MINE_RUSH_CONFIG.attackRangeY,
  };

  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    if (rectsOverlap(hitbox, toRect(enemy))) {
      enemy.hp -= 1;
      onPlaySfx?.('stomp');
      if (enemy.hp <= 0) {
        enemy.alive = false;
        onScoreAdded(MINE_RUSH_CONFIG.points.stompEnemy);
      }
    }
  }

  const startCol = Math.max(0, Math.floor(hitbox.x / tileSize));
  const endCol = Math.min(
    (tiles[0]?.length ?? 1) - 1,
    Math.floor((hitbox.x + hitbox.width) / tileSize),
  );
  const startRow = Math.max(0, Math.floor(hitbox.y / tileSize));
  const endRow = Math.min(tiles.length - 1, Math.floor((hitbox.y + hitbox.height) / tileSize));

  for (let r = startRow; r <= endRow; r++) {
    for (let c = startCol; c <= endCol; c++) {
      if (tiles[r]?.[c] === 3) {
        tiles[r]![c] = 0;
        onScoreAdded(MINE_RUSH_CONFIG.points.breakBlock);
        onPlaySfx?.('break');
      }
    }
  }
}

function resolvePlayerHorizontalCollisions(
  player: PlayerState,
  tiles: TileId[][],
  tileSize: number,
  onLevelGoalReached: () => void,
  onPlayerDamaged: () => void,
): boolean {
  const startRow = Math.max(0, Math.floor((player.y + 3) / tileSize));
  const endRow = Math.min(tiles.length - 1, Math.floor((player.y + player.height - 3) / tileSize));
  const startCol = Math.max(0, Math.floor(player.x / tileSize));
  const endCol = Math.min(
    (tiles[0]?.length ?? 1) - 1,
    Math.floor((player.x + player.width) / tileSize),
  );

  for (let r = startRow; r <= endRow; r++) {
    for (let c = startCol; c <= endCol; c++) {
      const tile = tiles[r]?.[c];
      if (!tile) continue;

      if (tile === 6) {
        onLevelGoalReached();
        return true;
      }
      if (tile === 5 && player.invulnerableTimer <= 0) {
        onPlayerDamaged();
        return false;
      }

      if (isSolidTile(tile)) {
        const tileLeft = c * tileSize;
        const tileRight = tileLeft + tileSize;
        const tileTop = r * tileSize;
        const playerBottom = player.y + player.height;

        if (player.onGround && playerBottom - tileTop <= CORNER_SNAP_PIXELS) {
          const aboveTile = tiles[r - 1]?.[c];
          if (!isSolidTile(aboveTile)) {
            player.y = tileTop - player.height;
            continue;
          }
        }

        if (player.vx > 0) {
          player.x = tileLeft - player.width;
          player.vx = 0;
        } else if (player.vx < 0) {
          player.x = tileRight;
          player.vx = 0;
        }
      }
    }
  }

  return false;
}

function resolvePlayerVerticalCollisions(
  player: PlayerState,
  prevBottom: number,
  prevVy: number,
  dt: number,
  tiles: TileId[][],
  tileSize: number,
  pickups: PickupState[],
  blockRewards: Record<string, BlockDropConfig>,
  onScoreAdded: (points: number) => void,
  onLevelGoalReached: () => void,
  onPlayerDamaged: () => void,
  onPlaySfx?: PhysicsStepContext['onPlaySfx'],
): boolean {
  const startCol = Math.max(0, Math.floor((player.x + 4) / tileSize));
  const endCol = Math.min(
    (tiles[0]?.length ?? 1) - 1,
    Math.floor((player.x + player.width - 4) / tileSize),
  );
  const startRow = Math.max(0, Math.floor(player.y / tileSize));
  const endRow = Math.min(tiles.length - 1, Math.floor((player.y + player.height) / tileSize));

  const oneWayTolerance = Math.max(12, Math.abs(prevVy * dt) + 8);

  for (let r = startRow; r <= endRow; r++) {
    for (let c = startCol; c <= endCol; c++) {
      const tile = tiles[r]?.[c];
      if (!tile) continue;

      if (tile === 6) {
        onLevelGoalReached();
        return true;
      }
      if (tile === 5 && player.invulnerableTimer <= 0) {
        onPlayerDamaged();
        return false;
      }

      const tileTop = r * tileSize;
      const tileBottom = tileTop + tileSize;

      if (tile === 4) {
        if (player.vy >= 0 && prevBottom <= tileTop + oneWayTolerance) {
          player.y = tileTop - player.height;
          player.vy = 0;
          player.onGround = true;
        }
        continue;
      }

      if (isSolidTile(tile)) {
        if (player.vy > 0) {
          player.y = tileTop - player.height;
          player.vy = 0;
          player.onGround = true;
        } else if (player.vy < 0) {
          player.y = tileBottom;
          player.vy = 0;
          player.onGround = false;
          handleHeadbuttBlock(
            r,
            c,
            tile,
            tiles,
            tileSize,
            pickups,
            blockRewards,
            onScoreAdded,
            onPlaySfx,
          );
        }
      }
    }
  }

  return false;
}

function handleHeadbuttBlock(
  row: number,
  col: number,
  tile: TileId,
  tiles: TileId[][],
  tileSize: number,
  pickups: PickupState[],
  blockRewards: Record<string, BlockDropConfig>,
  onScoreAdded: (points: number) => void,
  onPlaySfx?: PhysicsStepContext['onPlaySfx'],
): void {
  if (tile === 2) {
    tiles[row]![col] = 1;
    const key = `${row},${col}`;
    const reward = blockRewards[key] ?? {
      kind: 'crystal',
      value: 1,
      cell: ATLAS_MAP.crystals.blue,
    };

    pickups.push({
      id: `drop_${row}_${col}_${Date.now()}`,
      kind: reward.kind,
      x: col * tileSize + (tileSize - MINE_RUSH_CONFIG.pickupWidth) * 0.5,
      y: (row - 1) * tileSize + 4,
      vy: -190,
      width: MINE_RUSH_CONFIG.pickupWidth,
      height: MINE_RUSH_CONFIG.pickupHeight,
      value: reward.value,
      collected: false,
      bobPhase: 0,
      cell: reward.cell,
    });

    onPlaySfx?.('block');
  } else if (tile === 3) {
    tiles[row]![col] = 0;
    onScoreAdded(MINE_RUSH_CONFIG.points.breakBlock);
    onPlaySfx?.('break');
  }
}

function applyPickupEffect(
  item: PickupState,
  player: PlayerState,
  onCoinCollected: (amount: number, points: number) => void,
  onScoreAdded: (points: number) => void,
  onExtraLife: () => void,
  onPlaySfx?: PhysicsStepContext['onPlaySfx'],
): void {
  if (item.kind === 'extra_life') {
    onExtraLife();
    onScoreAdded(MINE_RUSH_CONFIG.points.extraLife);
    onPlaySfx?.('powerup');
    return;
  }

  if (item.kind === 'shield_item') {
    player.powerUp = 'shield';
    onScoreAdded(MINE_RUSH_CONFIG.points.shieldItem);
    onPlaySfx?.('powerup');
    return;
  }

  if (item.kind === 'crystal_vitamin') {
    player.powerUp = 'crystal_boost';
    player.jumpBoostTimer = MINE_RUSH_CONFIG.crystalJumpDurationSeconds;
    onCoinCollected(item.value || 1, MINE_RUSH_CONFIG.points.crystal * 2);
    onPlaySfx?.('powerup');
    return;
  }

  const pointsByKind: Record<string, number> = {
    crystal: MINE_RUSH_CONFIG.points.crystal,
    gold_coins: MINE_RUSH_CONFIG.points.goldCoins,
    gold_bar: MINE_RUSH_CONFIG.points.goldBar,
    chest: MINE_RUSH_CONFIG.points.chest,
    ruby: MINE_RUSH_CONFIG.points.ruby,
    emerald: MINE_RUSH_CONFIG.points.emerald,
    diamond: MINE_RUSH_CONFIG.points.diamond,
    sapphire: MINE_RUSH_CONFIG.points.sapphire,
    nugget: MINE_RUSH_CONFIG.points.nugget,
    amethyst: MINE_RUSH_CONFIG.points.amethyst,
    crown: MINE_RUSH_CONFIG.points.crown,
  };

  const pts = pointsByKind[item.kind] ?? 100;
  onCoinCollected(item.value || 1, pts);
  onPlaySfx?.('coin');
}

function updatePlayerAnimation(player: PlayerState, dt: number, isSprinting: boolean): void {
  if (player.attackTimer > 0) {
    player.cell = ATLAS_MAP.miner.gearAttack;
    return;
  }

  if (!player.onGround) {
    player.cell = ATLAS_MAP.miner.gearRun;
    return;
  }

  const speed = Math.abs(player.vx);
  if (speed < 12) {
    player.animTimer = 0;
    player.animFrame = 0;
    player.cell = ATLAS_MAP.miner.gearWalk;
    return;
  }

  player.animTimer += dt * (isSprinting ? 14 : 9);
  if (player.animTimer >= 1) {
    player.animTimer = 0;
    player.animFrame = (player.animFrame + 1) % 3;
  }

  if (isSprinting) {
    player.cell = player.animFrame % 2 === 0 ? ATLAS_MAP.miner.gearRun : ATLAS_MAP.miner.walkRight2;
  } else {
    const walkFrames = [
      ATLAS_MAP.miner.walkRight1,
      ATLAS_MAP.miner.walkRight2,
      ATLAS_MAP.miner.walkRight3,
    ];
    player.cell = walkFrames[player.animFrame] ?? ATLAS_MAP.miner.walkRight1;
  }
}
