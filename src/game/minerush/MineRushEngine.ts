import { getEnemyInitialCell, getEnemyInitialHp, stepMineRushAi } from './mineRushAi';
import { MINE_RUSH_CONFIG } from './mineRushConfig';
import { stepMineRushPhysics, type PhysicsStepContext } from './mineRushPhysics';
import { ATLAS_MAP, MineRushRenderer, type RenderableEntity } from './mineRushRenderer';
import type {
  BlockDropConfig,
  EnemyState,
  GamePhase,
  LevelData,
  MineRushHudSnapshot,
  NpcState,
  PickupKind,
  PickupState,
  PlayerInputState,
  PlayerState,
  TileId,
} from './mineRushTypes';

export interface MineRushEngineCallbacks {
  onHudUpdate: (snapshot: MineRushHudSnapshot) => void;
  onPlaySfx?: PhysicsStepContext['onPlaySfx'];
}

const BEST_SCORE_STORAGE_KEY = 'minerush_best_score_v1';
const DEFAULT_START_VITAMIN_DURATION = 16;
const DEFAULT_VITAMIN_JUMP_MULTIPLIER = 1.5;
const HUD_SYNC_INTERVAL_SECONDS = 0.1;

function createEmptyInput(): PlayerInputState {
  return {
    moveX: 0,
    moveY: 0,
    jumpHeld: false,
    jumpJustPressed: false,
    sprint: false,
    attackJustPressed: false,
  };
}

export class MineRushEngine {
  private readonly renderer = new MineRushRenderer();
  private readonly callbacks: MineRushEngineCallbacks;
  private readonly levels: LevelData[];

  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private accumulator = 0;
  private hudSyncTimer = 0;

  private viewportWidth = 960;
  private viewportHeight = 540;
  private dpr = 1;
  private cameraX = 0;
  private cameraY = 0;
  private cameraZoom = 1;

  private phase: GamePhase = 'menu';
  private currentLevelIndex = 0;
  private activeTiles: TileId[][] = [];
  private blockRewards: Record<string, BlockDropConfig> = {};

  private player!: PlayerState;
  private enemies: EnemyState[] = [];
  private pickups: PickupState[] = [];
  private npcs: NpcState[] = [];

  private lives: number = MINE_RUSH_CONFIG.initialLives;
  private coins = 0;
  private score = 0;
  private bestScore = 0;
  private timeLeft: number = MINE_RUSH_CONFIG.defaultTimeLimitSeconds;
  private isMuted = false;
  private checkpointReached = false;

  private input: PlayerInputState = createEmptyInput();

  constructor(levels: LevelData[], callbacks: MineRushEngineCallbacks) {
    this.levels = levels;
    this.callbacks = callbacks;
    this.bestScore = this.loadBestScore();
    if (this.levels.length > 0) {
      this.loadLevel(0, false);
    }
  }

  public attachCanvas(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize(canvas.clientWidth || 960, canvas.clientHeight || 540);
    this.startLoop();
    this.emitHud();
  }

  public detachCanvas(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.accumulator = 0;
    this.hudSyncTimer = 0;
    this.canvas = null;
    this.ctx = null;
  }

  public resize(width: number, height: number): void {
    this.viewportWidth = Math.max(320, Math.floor(width));
    this.viewportHeight = Math.max(240, Math.floor(height));
    this.dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;

    if (this.canvas) {
      this.canvas.width = Math.floor(this.viewportWidth * this.dpr);
      this.canvas.height = Math.floor(this.viewportHeight * this.dpr);
    }

    this.updateCamera();
  }

  public setInput(partial: Partial<PlayerInputState>): void {
    if (typeof partial.jumpJustPressed === 'boolean') {
      this.input.jumpJustPressed = partial.jumpJustPressed || this.input.jumpJustPressed;
    }
    if (typeof partial.attackJustPressed === 'boolean') {
      this.input.attackJustPressed = partial.attackJustPressed || this.input.attackJustPressed;
    }
    if (typeof partial.moveX === 'number') {
      this.input.moveX = partial.moveX;
    }
    if (typeof partial.moveY === 'number') {
      this.input.moveY = partial.moveY;
    }
    if (typeof partial.jumpHeld === 'boolean') {
      this.input.jumpHeld = partial.jumpHeld;
    }
    if (typeof partial.sprint === 'boolean') {
      this.input.sprint = partial.sprint;
    }
  }

  public startNewCampaign(levelIndex = 0): void {
    if (this.levels.length === 0) return;
    this.lives = MINE_RUSH_CONFIG.initialLives;
    this.coins = 0;
    this.score = 0;
    this.loadLevel(levelIndex, true);
  }

  public startLevel(levelIndex: number): void {
    if (this.levels.length === 0) return;
    this.loadLevel(levelIndex, true);
  }

  public nextLevel(): void {
    if (this.levels.length === 0) return;
    const nextIdx = this.currentLevelIndex + 1;
    if (nextIdx >= this.levels.length) {
      this.transitionToPhase('victory');
      return;
    }
    this.loadLevel(nextIdx, true);
  }

  public restartCurrentLevel(): void {
    if (this.levels.length === 0) return;
    this.loadLevel(this.currentLevelIndex, true);
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.transitionToPhase('paused');
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.accumulator = 0;
      this.lastTimestamp = performance.now();
      this.emitHud();
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    this.emitHud();
  }

  public getCurrentLevel(): LevelData | undefined {
    if (this.levels.length === 0) return undefined;
    const safeIdx = Math.max(0, Math.min(this.levels.length - 1, this.currentLevelIndex));
    return this.levels[safeIdx];
  }

  private transitionToPhase(nextPhase: GamePhase): void {
    this.phase = nextPhase;
    this.accumulator = 0;
    this.input.jumpJustPressed = false;
    this.input.attackJustPressed = false;
    this.emitHud();
  }

  private isCrystalBoostActive(): boolean {
    return this.player.jumpBoostTimer > 0;
  }

  private playSfx(sfx: Parameters<NonNullable<PhysicsStepContext['onPlaySfx']>>[0]): void {
    if (!this.isMuted) {
      this.callbacks.onPlaySfx?.(sfx);
    }
  }

  private createStartVitaminPickup(level: LevelData, tileSize: number): PickupState | null {
    const startCfg = level.spawns.startVitamin;
    if (startCfg?.enabled === false) return null;

    const cols = level.tiles[0]?.length ?? 1;
    const rows = level.tiles.length;

    const targetCol = Math.max(
      1,
      Math.min(cols - 2, level.spawns.playerSpawn.col + (startCfg?.colOffset ?? 2)),
    );
    const targetRow = Math.max(
      1,
      Math.min(rows - 2, level.spawns.playerSpawn.row + (startCfg?.rowOffset ?? 0)),
    );

    const alreadyHasVitaminNearStart = level.spawns.pickups.some(
      (p) =>
        p.kind === 'crystal_vitamin' &&
        Math.abs(p.col - targetCol) <= 2 &&
        Math.abs(p.row - targetRow) <= 1,
    );

    if (alreadyHasVitaminNearStart) return null;

    return {
      id: `${level.id}_start_vitamin`,
      kind: 'crystal_vitamin' as PickupKind,
      x: targetCol * tileSize + (tileSize - MINE_RUSH_CONFIG.pickupWidth) * 0.5,
      y: targetRow * tileSize + (tileSize - MINE_RUSH_CONFIG.pickupHeight) * 0.5,
      vy: 0,
      width: MINE_RUSH_CONFIG.pickupWidth,
      height: MINE_RUSH_CONFIG.pickupHeight,
      value: 1,
      collected: false,
      bobPhase: 0,
      cell: startCfg?.cell ?? ATLAS_MAP.crystals.green ?? ATLAS_MAP.treasures.emerald,
    };
  }

  private loadLevel(index: number, startPlaying: boolean): void {
    const clampedIndex = Math.max(0, Math.min(this.levels.length - 1, index));
    this.currentLevelIndex = clampedIndex;
    const level = this.levels[clampedIndex]!;
    const tileSize = MINE_RUSH_CONFIG.tileSize;

    this.accumulator = 0;
    this.hudSyncTimer = 0;
    this.input.jumpJustPressed = false;
    this.input.attackJustPressed = false;
    this.activeTiles = level.tiles.map((row) => [...row]);
    this.blockRewards = { ...(level.spawns.blockRewards ?? {}) };
    this.checkpointReached = false;
    this.timeLeft = level.timeLimitSeconds || MINE_RUSH_CONFIG.defaultTimeLimitSeconds;

    const spawnX = level.spawns.playerSpawn.col * tileSize;
    const spawnY =
      level.spawns.playerSpawn.row * tileSize - MINE_RUSH_CONFIG.playerHeight + tileSize;

    this.player = {
      x: spawnX,
      y: spawnY,
      vx: 0,
      vy: 0,
      width: MINE_RUSH_CONFIG.playerWidth,
      height: MINE_RUSH_CONFIG.playerHeight,
      facing: 'right',
      onGround: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      attackTimer: 0,
      attackCooldown: 0,
      invulnerableTimer: 0,
      powerUp: 'none',
      jumpBoostTimer: 0,
      jumpBoostMultiplier:
        level.spawns.startVitamin?.jumpMultiplier ?? DEFAULT_VITAMIN_JUMP_MULTIPLIER,
      animTimer: 0,
      animFrame: 0,
      cell: ATLAS_MAP.miner.gearWalk,
    };

    this.enemies = level.spawns.enemies.map((e) => {
      const ex = e.col * tileSize;
      const ey = e.row * tileSize - MINE_RUSH_CONFIG.enemyHeight + tileSize;
      const patrolSpan = (e.patrolCols ?? 4) * tileSize;

      return {
        id: e.id,
        kind: e.kind,
        x: ex,
        y: ey,
        vx: 0,
        vy: 0,
        width: MINE_RUSH_CONFIG.enemyWidth,
        height: MINE_RUSH_CONFIG.enemyHeight,
        facing: 'left',
        onGround: false,
        alive: true,
        hp: getEnemyInitialHp(e.kind),
        patrolMinX: Math.max(0, ex - patrolSpan * 0.5),
        patrolMaxX: ex + patrolSpan * 0.5,
        baseY: ey,
        animTimer: 0,
        animFrame: 0,
        cell: getEnemyInitialCell(e.kind),
      };
    });

    const mappedPickups: PickupState[] = level.spawns.pickups.map((p) => ({
      id: p.id,
      kind: p.kind,
      x: p.col * tileSize + (tileSize - MINE_RUSH_CONFIG.pickupWidth) * 0.5,
      y: p.row * tileSize + (tileSize - MINE_RUSH_CONFIG.pickupHeight) * 0.5,
      vy: 0,
      width: MINE_RUSH_CONFIG.pickupWidth,
      height: MINE_RUSH_CONFIG.pickupHeight,
      value: p.value ?? 1,
      collected: false,
      bobPhase: 0,
      cell: p.cell,
    }));

    const startVitamin = this.createStartVitaminPickup(level, tileSize);
    this.pickups = startVitamin ? [startVitamin, ...mappedPickups] : mappedPickups;

    this.npcs = (level.spawns.npcs ?? []).map((n): NpcState => {
      const npc: NpcState = {
        id: n.id,
        kind: n.kind,
        name: n.name,
        x: n.col * tileSize + (tileSize - MINE_RUSH_CONFIG.npcWidth) * 0.5,
        y: n.row * tileSize - MINE_RUSH_CONFIG.npcHeight + tileSize,
        width: MINE_RUSH_CONFIG.npcWidth,
        height: MINE_RUSH_CONFIG.npcHeight,
        facing: n.facing ?? 'left',
        cell: n.cell,
      };

      if (n.message !== undefined) {
        npc.message = n.message;
      }

      return npc;
    });

    this.phase = startPlaying ? 'playing' : 'menu';
    this.updateCamera();
    this.emitHud();
  }

  private respawnAtCheckpointOrStart(): void {
    const level = this.getCurrentLevel();
    if (!level) return;

    const tileSize = MINE_RUSH_CONFIG.tileSize;
    const spawn =
      this.checkpointReached && level.spawns.checkpoint
        ? level.spawns.checkpoint
        : level.spawns.playerSpawn;

    this.player.x = spawn.col * tileSize;
    this.player.y = spawn.row * tileSize - MINE_RUSH_CONFIG.playerHeight + tileSize;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.jumpBoostTimer = 0;
    this.player.invulnerableTimer = MINE_RUSH_CONFIG.invulnerableSeconds * 1.4;
    this.updateCamera();
  }

  private startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();

    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const frameDt = Math.min(MINE_RUSH_CONFIG.maxFrameDeltaSeconds, Math.max(0, rawDt));

      if (this.phase === 'playing') {
        this.accumulator += frameDt;
        const fixedDt = MINE_RUSH_CONFIG.fixedDeltaSeconds;

        while (this.accumulator >= fixedDt) {
          this.stepSimulation(fixedDt);
          this.accumulator -= fixedDt;
          if (this.phase !== 'playing') break;
        }

        this.hudSyncTimer += frameDt;
        if (this.hudSyncTimer >= HUD_SYNC_INTERVAL_SECONDS) {
          this.hudSyncTimer = 0;
          this.emitHud();
        }
      }

      this.renderFrame();
      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private stepSimulation(dt: number): void {
    const level = this.getCurrentLevel();
    if (!level) return;

    const tileSize = MINE_RUSH_CONFIG.tileSize;

    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) {
      this.handlePlayerDamaged(true);
      return;
    }

    const wasOnGround = this.player.onGround || this.player.coyoteTimer > 0;
    const prevJumpJustPressed = this.input.jumpJustPressed;
    const prevVitaminCollectedIds = new Set(
      this.pickups.filter((p) => p.kind === 'crystal_vitamin' && p.collected).map((p) => p.id),
    );

    stepMineRushPhysics({
      dt,
      tiles: this.activeTiles,
      tileSize,
      player: this.player,
      input: this.input,
      enemies: this.enemies,
      pickups: this.pickups,
      npcs: this.npcs,
      blockRewards: this.blockRewards,
      onCoinCollected: (amount, points) => {
        this.coins += amount;
        if (this.coins >= MINE_RUSH_CONFIG.coinsForExtraLife) {
          this.coins -= MINE_RUSH_CONFIG.coinsForExtraLife;
          this.grantExtraLife();
        }
        this.addScore(points);
        this.emitHud();
      },
      onScoreAdded: (points) => {
        this.addScore(points);
        this.emitHud();
      },
      onExtraLife: () => {
        this.grantExtraLife();
        this.emitHud();
      },
      onPlayerDamaged: () => {
        this.handlePlayerDamaged(false);
      },
      onLevelGoalReached: () => {
        this.handleLevelGoalReached();
      },
      onPlaySfx: (sfx) => {
        this.playSfx(sfx);
      },
    });

    for (const p of this.pickups) {
      if (p.kind === 'crystal_vitamin' && p.collected && !prevVitaminCollectedIds.has(p.id)) {
        const duration =
          level.spawns.startVitamin?.durationSeconds ?? DEFAULT_START_VITAMIN_DURATION;
        this.player.powerUp = 'crystal_boost';
        this.player.jumpBoostTimer = Math.max(this.player.jumpBoostTimer, duration);
        this.emitHud();
      }
    }

    if (this.player.jumpBoostTimer > 0) {
      if (prevJumpJustPressed && wasOnGround && this.player.vy < 0) {
        const mult = this.player.jumpBoostMultiplier || DEFAULT_VITAMIN_JUMP_MULTIPLIER;
        this.player.vy *= mult;
      }
      this.player.jumpBoostTimer = Math.max(0, this.player.jumpBoostTimer - dt);
      if (this.player.jumpBoostTimer <= 0 && this.player.powerUp === 'crystal_boost') {
        this.player.powerUp = 'none';
        this.emitHud();
      }
    }

    // Clear one-frame edge flags only after physics consumes them
    this.input.jumpJustPressed = false;
    this.input.attackJustPressed = false;

    if (this.phase !== 'playing') return;

    stepMineRushAi({
      dt,
      tiles: this.activeTiles,
      tileSize,
      player: this.player,
      enemies: this.enemies,
    });

    if (!this.checkpointReached && level.spawns.checkpoint) {
      const cpX = level.spawns.checkpoint.col * tileSize;
      if (this.player.x >= cpX) {
        this.checkpointReached = true;
        this.emitHud();
      }
    }

    this.updateCamera();
  }

  private handlePlayerDamaged(instantPitOrTimeout: boolean): void {
    this.playSfx('hurt');

    this.lives -= 1;
    this.player.powerUp = 'none';
    this.player.jumpBoostTimer = 0;

    if (this.lives <= 0) {
      this.lives = 0;
      this.transitionToPhase('game_over');
      return;
    }

    if (instantPitOrTimeout) {
      const currentLevel = this.getCurrentLevel();
      this.timeLeft = currentLevel?.timeLimitSeconds || MINE_RUSH_CONFIG.defaultTimeLimitSeconds;
    }

    this.respawnAtCheckpointOrStart();
    this.emitHud();
  }

  private handleLevelGoalReached(): void {
    if (this.phase !== 'playing') return;

    this.playSfx('goal');

    const timeBonus = Math.ceil(this.timeLeft) * MINE_RUSH_CONFIG.points.levelClearBonusPerSecond;
    this.addScore(timeBonus);

    const nextPhase: GamePhase =
      this.currentLevelIndex >= this.levels.length - 1 ? 'victory' : 'level_complete';
    this.transitionToPhase(nextPhase);
  }

  private grantExtraLife(): void {
    this.lives = Math.min(MINE_RUSH_CONFIG.maxLives, this.lives + 1);
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.saveBestScore(this.bestScore);
    }
  }

  private computeCameraZoom(): number {
    const minSide = Math.min(this.viewportWidth, this.viewportHeight);
    const isPortrait = this.viewportHeight > this.viewportWidth;

    const rawZoom = isPortrait ? minSide / 260 : minSide / 420;
    const minZoom = isPortrait ? 1.25 : 1.1;
    const maxZoom = isPortrait ? 1.85 : 1.65;

    return Math.max(minZoom, Math.min(maxZoom, rawZoom));
  }

  private updateCamera(): void {
    const level = this.getCurrentLevel();
    if (!level) return;

    const tileSize = MINE_RUSH_CONFIG.tileSize;
    const worldPixelW = (level.tiles[0]?.length ?? 1) * tileSize;
    const worldPixelH = level.tiles.length * tileSize;

    this.cameraZoom = this.computeCameraZoom();
    const viewWorldW = this.viewportWidth / this.cameraZoom;
    const viewWorldH = this.viewportHeight / this.cameraZoom;

    const targetX = this.player.x + this.player.width * 0.5 - viewWorldW * 0.38;
    const targetY = this.player.y + this.player.height * 0.5 - viewWorldH * 0.55;

    const maxCamX = Math.max(0, worldPixelW - viewWorldW);
    const maxCamY = Math.max(0, worldPixelH - viewWorldH);

    this.cameraX =
      worldPixelW <= viewWorldW
        ? (worldPixelW - viewWorldW) * 0.5
        : Math.max(0, Math.min(maxCamX, targetX));
    this.cameraY =
      worldPixelH <= viewWorldH
        ? (worldPixelH - viewWorldH) * 0.5
        : Math.max(0, Math.min(maxCamY, targetY));
  }

  private renderFrame(): void {
    const level = this.getCurrentLevel();
    if (!this.ctx || !level) return;

    const tileSize = MINE_RUSH_CONFIG.tileSize;
    const boostActive = this.isCrystalBoostActive();
    const viewWorldW = this.viewportWidth / this.cameraZoom;
    const viewWorldH = this.viewportHeight / this.cameraZoom;

    const renderEnemies: RenderableEntity[] = this.enemies
      .filter((e) => e.alive)
      .map((e) => ({
        x: e.x,
        y: e.y,
        width: e.width,
        height: e.height,
        facing: e.facing,
        cell: e.cell,
      }));

    const renderItems: RenderableEntity[] = this.pickups
      .filter((p) => !p.collected)
      .map((p) => ({
        x: p.x,
        y: p.y + Math.sin(p.bobPhase) * 3,
        width: p.width,
        height: p.height,
        cell: p.cell,
      }));

    const renderNpcs: RenderableEntity[] = this.npcs.map((n) => ({
      x: n.x,
      y: n.y,
      width: n.width,
      height: n.height,
      facing: n.facing,
      cell: n.cell,
    }));

    const blinkHide =
      this.player.invulnerableTimer > 0 && Math.floor(this.player.invulnerableTimer * 18) % 2 === 1;

    const rawLanternLight: unknown = level.lanternLight;
    const lanternEnabled =
      typeof rawLanternLight === 'boolean'
        ? rawLanternLight
        : typeof rawLanternLight === 'number'
          ? rawLanternLight > 0
          : rawLanternLight !== undefined;

    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr * this.cameraZoom, 0, 0, this.dpr * this.cameraZoom, 0, 0);

    this.renderer.render({
      ctx,
      viewportWidth: viewWorldW,
      viewportHeight: viewWorldH,
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      tileSize,
      levelWidthTiles: level.tiles[0]?.length ?? 1,
      levelHeightTiles: level.tiles.length,
      tiles: this.activeTiles,
      player: {
        x: this.player.x,
        y: blinkHide ? -9999 : this.player.y,
        width: this.player.width,
        height: this.player.height,
        facing: this.player.facing,
        scale: boostActive ? MINE_RUSH_CONFIG.crystalGrowthScale : 1,
        cell: this.player.cell,
      },
      enemies: renderEnemies,
      items: renderItems,
      npcs: renderNpcs,
      lanternLight: lanternEnabled,
      crystalBoostActive: boostActive,
      playerAttacking: this.player.attackTimer > 0,
    });

    ctx.restore();
  }

  private emitHud(): void {
    const level = this.getCurrentLevel();
    if (!level) return;

    this.callbacks.onHudUpdate({
      phase: this.phase,
      world: level.world,
      levelNumber: level.levelNumber,
      levelTitle: level.title,
      lives: this.lives,
      coins: this.coins,
      score: this.score,
      bestScore: this.bestScore,
      timeLeft: Math.ceil(this.timeLeft),
      isMuted: this.isMuted,
      checkpointReached: this.checkpointReached,
      powerUp: this.player.powerUp,
      jumpBoostActive: this.isCrystalBoostActive(),
      jumpBoostTimeLeft: Math.ceil(this.player.jumpBoostTimer),
    });
  }

  private loadBestScore(): number {
    try {
      const raw = localStorage.getItem(BEST_SCORE_STORAGE_KEY);
      const parsed = raw ? Number(raw) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  private saveBestScore(value: number): void {
    try {
      localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(value));
    } catch {
      // Ignore storage quota or privacy mode errors
    }
  }
}
