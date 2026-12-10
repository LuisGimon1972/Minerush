import { MINE_RUSH_CONFIG } from './mineRushConfig';

export const ATLAS_GRID_SIZE = 10; // Matriz 10x10

export interface AtlasCell {
  row: number;
  col: number;
}

export type MinerPose =
  | 'walkLeft'
  | 'walkRight1'
  | 'walkRight2'
  | 'walkRight3'
  | 'back'
  | 'gearWalk'
  | 'gearDig'
  | 'gearRun'
  | 'gearAttack';

export type BatVariant = 'purpleFront' | 'purpleSide' | 'purpleOpen' | 'blackOpen';

export type SpiderVariant =
  'red' | 'green' | 'black' | 'purple' | 'webRed' | 'webBlack' | 'webPurple';

export type MineEnemyVariant =
  | 'golem1'
  | 'golem2'
  | 'skeleton1'
  | 'skeleton2'
  | 'minerSkeleton1'
  | 'minerSkeleton2'
  | 'minerSkeleton3'
  | 'miningBot1'
  | 'miningBot2'
  | 'miningBot3';

export type CrystalVariant = 'blue' | 'purple' | 'green' | 'pink' | 'red' | 'yellow' | 'orange';

export type TreasureVariant =
  | 'goldCoins'
  | 'goldBar'
  | 'chest'
  | 'ruby'
  | 'emerald'
  | 'moneyBag'
  | 'pearls'
  | 'necklace'
  | 'gemGold'
  | 'crown'
  | 'diamond'
  | 'sapphire'
  | 'nugget'
  | 'amethyst';

export type NpcVariant =
  | 'engineer1'
  | 'engineer2'
  | 'engineer3'
  | 'engineer4'
  | 'engineer5'
  | 'vendor1'
  | 'vendor2'
  | 'vendor3'
  | 'vendor4'
  | 'vendor5'
  | 'dog1'
  | 'dog2'
  | 'dog3'
  | 'dogBone'
  | 'dogPickaxe'
  | 'elder1'
  | 'elder2'
  | 'elder3'
  | 'crystalQueen1'
  | 'crystalQueen2'
  | 'crystalQueen3';

export interface AtlasMapSchema {
  miner: Record<MinerPose, AtlasCell>;
  bats: Record<BatVariant, AtlasCell>;
  spiders: Record<SpiderVariant, AtlasCell>;
  enemies: Record<MineEnemyVariant, AtlasCell>;
  crystals: Record<CrystalVariant, AtlasCell>;
  treasures: Record<TreasureVariant, AtlasCell>;
  npcs: Record<NpcVariant, AtlasCell>;
}

export const ATLAS_MAP: AtlasMapSchema = {
  miner: {
    walkLeft: { row: 0, col: 0 },
    walkRight1: { row: 0, col: 1 },
    walkRight2: { row: 0, col: 2 },
    walkRight3: { row: 0, col: 3 },
    back: { row: 0, col: 4 },
    gearWalk: { row: 0, col: 5 },
    gearDig: { row: 0, col: 6 },
    gearRun: { row: 0, col: 7 },
    gearAttack: { row: 0, col: 8 },
  },

  bats: {
    purpleFront: { row: 1, col: 0 },
    purpleSide: { row: 1, col: 1 },
    purpleOpen: { row: 1, col: 2 },
    blackOpen: { row: 1, col: 3 },
  },

  spiders: {
    red: { row: 2, col: 0 },
    green: { row: 2, col: 1 },
    black: { row: 2, col: 2 },
    purple: { row: 2, col: 3 },
    webRed: { row: 2, col: 7 },
    webBlack: { row: 2, col: 8 },
    webPurple: { row: 2, col: 9 },
  },

  enemies: {
    golem1: { row: 3, col: 0 },
    golem2: { row: 3, col: 1 },
    skeleton1: { row: 3, col: 2 },
    skeleton2: { row: 3, col: 3 },
    minerSkeleton1: { row: 3, col: 4 },
    minerSkeleton2: { row: 3, col: 5 },
    minerSkeleton3: { row: 3, col: 6 },
    miningBot1: { row: 3, col: 7 },
    miningBot2: { row: 3, col: 8 },
    miningBot3: { row: 3, col: 9 },
  },

  crystals: {
    blue: { row: 4, col: 0 },
    purple: { row: 4, col: 1 },
    green: { row: 4, col: 2 },
    pink: { row: 4, col: 3 },
    red: { row: 4, col: 4 },
    yellow: { row: 4, col: 5 },
    orange: { row: 4, col: 6 },
  },

  treasures: {
    goldCoins: { row: 5, col: 0 },
    goldBar: { row: 5, col: 1 },
    chest: { row: 5, col: 2 },
    ruby: { row: 5, col: 3 },
    emerald: { row: 5, col: 4 },
    moneyBag: { row: 5, col: 5 },
    pearls: { row: 5, col: 6 },
    necklace: { row: 5, col: 7 },
    gemGold: { row: 5, col: 8 },
    crown: { row: 5, col: 9 },
    diamond: { row: 6, col: 0 },
    sapphire: { row: 6, col: 1 },
    nugget: { row: 6, col: 2 },
    amethyst: { row: 6, col: 4 },
  },

  npcs: {
    engineer1: { row: 6, col: 5 },
    engineer2: { row: 6, col: 6 },
    engineer3: { row: 6, col: 7 },
    engineer4: { row: 6, col: 8 },
    engineer5: { row: 6, col: 9 },
    vendor1: { row: 7, col: 2 },
    vendor2: { row: 7, col: 3 },
    vendor3: { row: 7, col: 4 },
    vendor4: { row: 8, col: 0 },
    vendor5: { row: 8, col: 1 },
    dog1: { row: 7, col: 5 },
    dog2: { row: 7, col: 6 },
    dog3: { row: 7, col: 7 },
    dogBone: { row: 8, col: 2 },
    dogPickaxe: { row: 8, col: 6 },
    elder1: { row: 8, col: 7 },
    elder2: { row: 8, col: 8 },
    elder3: { row: 8, col: 9 },
    crystalQueen1: { row: 9, col: 3 },
    crystalQueen2: { row: 9, col: 4 },
    crystalQueen3: { row: 9, col: 5 },
  },
};

export interface RenderableEntity {
  x: number;
  y: number;
  width: number;
  height: number;
  facing?: 'left' | 'right';
  scale?: number;
  visible?: boolean;
  cell: AtlasCell;
}

export interface RenderFrameParams {
  ctx: CanvasRenderingContext2D;
  viewportWidth: number;
  viewportHeight: number;
  cameraX: number;
  cameraY: number;
  tileSize: number;
  levelWidthTiles: number;
  levelHeightTiles: number;
  tiles: number[][];
  player: RenderableEntity;
  enemies: RenderableEntity[];
  items: RenderableEntity[];
  npcs?: RenderableEntity[];
  cavernBackdrop?: boolean;
  lanternLight?: boolean;
  crystalBoostActive?: boolean;
  playerAttacking?: boolean;
  attackRangeX?: number;
  attackRangeY?: number;
}

function pseudoNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export class MineRushRenderer {
  private atlasImage: HTMLImageElement | null = null;
  private isLoaded = false;
  private loadFailed = false;

  constructor(imageSrc: string = './images/AtlasMineiro.png') {
    this.setImageSrc(imageSrc);
  }

  public setImageSrc(imageSrc: string): void {
    if (typeof Image === 'undefined') return;

    this.isLoaded = false;
    this.loadFailed = false;

    const img = new Image();
    img.onload = () => {
      this.atlasImage = img;
      this.isLoaded = true;
      this.loadFailed = false;
    };
    img.onerror = () => {
      this.atlasImage = null;
      this.isLoaded = false;
      this.loadFailed = true;
    };
    img.src = imageSrc;
  }

  public isAtlasReady(): boolean {
    return this.isLoaded && this.atlasImage !== null && !this.loadFailed;
  }

  public drawCell(
    ctx: CanvasRenderingContext2D,
    cell: AtlasCell,
    dx: number,
    dy: number,
    dWidth: number,
    dHeight: number,
    flipHorizontal = false,
  ): void {
    const destX = Math.round(dx);
    const destY = Math.round(dy);
    const destW = Math.max(1, Math.round(dWidth));
    const destH = Math.max(1, Math.round(dHeight));

    if (!this.atlasImage || !this.isLoaded) {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(destX, destY, destW, destH);
      return;
    }

    const cellW = this.atlasImage.naturalWidth / ATLAS_GRID_SIZE;
    const cellH = this.atlasImage.naturalHeight / ATLAS_GRID_SIZE;
    const inset = 1;

    const sx = Math.floor(cell.col * cellW) + inset;
    const sy = Math.floor(cell.row * cellH) + inset;
    const sw = Math.max(1, Math.floor(cellW) - inset * 2);
    const sh = Math.max(1, Math.floor(cellH) - inset * 2);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (flipHorizontal) {
      ctx.translate(destX + destW, destY);
      ctx.scale(-1, 1);
      ctx.drawImage(this.atlasImage, sx, sy, sw, sh, 0, 0, destW, destH);
    } else {
      ctx.drawImage(this.atlasImage, sx, sy, sw, sh, destX, destY, destW, destH);
    }

    ctx.restore();
  }

  private drawIrregularRockPolygon(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radiusX: number,
    radiusY: number,
    seed: number,
    vertices = 8,
  ): void {
    ctx.beginPath();
    for (let i = 0; i < vertices; i++) {
      const baseAngle = (i / vertices) * Math.PI * 2;
      const jitterAngle = (pseudoNoise(seed + i * 3.1) - 0.5) * 0.35;
      const radiusFactor = 0.66 + pseudoNoise(seed + i * 7.7) * 0.46;
      const px = cx + Math.cos(baseAngle + jitterAngle) * radiusX * radiusFactor;
      const py = cy + Math.sin(baseAngle + jitterAngle) * radiusY * radiusFactor;

      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
  }

  private drawCavernBackground(
    ctx: CanvasRenderingContext2D,
    viewportWidth: number,
    viewportHeight: number,
    cameraX: number,
    cameraY: number,
  ): void {
    ctx.save();

    // Profundidade gradiente da caverna
    const bgGrad = ctx.createLinearGradient(0, 0, 0, viewportHeight);
    bgGrad.addColorStop(0, '#0d1526');
    bgGrad.addColorStop(0.55, '#070c17');
    bgGrad.addColorStop(1, '#04060d');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, viewportWidth, viewportHeight);

    // 1. Camada rochosa distante (massas irregulares sobrepostas, sem grade)
    const farSpanX = 220;
    const farSpanY = 170;
    const farScrollX = cameraX * 0.16;
    const farScrollY = cameraY * 0.1;
    const farStartCol = Math.floor(farScrollX / farSpanX) - 1;
    const farEndCol = Math.ceil((farScrollX + viewportWidth) / farSpanX) + 1;
    const farStartRow = Math.floor(farScrollY / farSpanY) - 1;
    const farEndRow = Math.ceil((farScrollY + viewportHeight) / farSpanY) + 1;

    for (let r = farStartRow; r <= farEndRow; r++) {
      for (let c = farStartCol; c <= farEndCol; c++) {
        const seed = r * 97 + c * 53;
        const jitterX = (pseudoNoise(seed + 1) - 0.5) * 95;
        const jitterY = (pseudoNoise(seed + 2) - 0.5) * 75;
        const screenX = c * farSpanX - farScrollX + farSpanX * 0.5 + jitterX;
        const screenY = r * farSpanY - farScrollY + farSpanY * 0.5 + jitterY;
        const rx = 68 + pseudoNoise(seed + 3) * 65;
        const ry = 48 + pseudoNoise(seed + 4) * 52;

        this.drawIrregularRockPolygon(ctx, screenX, screenY, rx, ry, seed + 10, 7);
        ctx.fillStyle =
          pseudoNoise(seed + 5) > 0.5 ? 'rgba(15, 23, 42, 0.52)' : 'rgba(10, 16, 30, 0.58)';
        ctx.fill();
      }
    }

    // 2. Paredes rochosas irregulares intermediárias + fraturas orgânicas
    const midSpanX = 165;
    const midSpanY = 135;
    const midScrollX = cameraX * 0.3;
    const midScrollY = cameraY * 0.18;
    const midStartCol = Math.floor(midScrollX / midSpanX) - 1;
    const midEndCol = Math.ceil((midScrollX + viewportWidth) / midSpanX) + 1;
    const midStartRow = Math.floor(midScrollY / midSpanY) - 1;
    const midEndRow = Math.ceil((midScrollY + viewportHeight) / midSpanY) + 1;

    for (let r = midStartRow; r <= midEndRow; r++) {
      for (let c = midStartCol; c <= midEndCol; c++) {
        const seed = r * 131 + c * 71;
        const jitterX = (pseudoNoise(seed + 11) - 0.5) * 80;
        const jitterY = (pseudoNoise(seed + 12) - 0.5) * 62;
        const screenX = c * midSpanX - midScrollX + midSpanX * 0.5 + jitterX;
        const screenY = r * midSpanY - midScrollY + midSpanY * 0.5 + jitterY;
        const rx = 42 + pseudoNoise(seed + 13) * 44;
        const ry = 30 + pseudoNoise(seed + 14) * 34;

        this.drawIrregularRockPolygon(ctx, screenX, screenY, rx, ry, seed + 20, 8);
        ctx.fillStyle =
          pseudoNoise(seed + 15) > 0.45 ? 'rgba(20, 30, 48, 0.44)' : 'rgba(14, 22, 38, 0.48)';
        ctx.fill();

        // Fissuras assimétricas de rocha
        if (pseudoNoise(seed + 16) > 0.32) {
          ctx.strokeStyle = 'rgba(51, 65, 85, 0.24)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          const startX = screenX - rx * 0.45;
          const startY = screenY - ry * 0.2;
          ctx.moveTo(startX, startY);
          ctx.lineTo(
            startX + rx * (0.35 + pseudoNoise(seed + 17) * 0.25),
            startY + (pseudoNoise(seed + 18) - 0.5) * ry * 0.55,
          );
          ctx.lineTo(
            startX + rx * (0.72 + pseudoNoise(seed + 19) * 0.22),
            startY + (pseudoNoise(seed + 20) - 0.5) * ry * 0.85,
          );
          ctx.stroke();
        }

        // Pequenos cristais encrustados de forma desigual na rocha
        if (pseudoNoise(seed + 21) > 0.84) {
          const isCyan = pseudoNoise(seed + 22) > 0.45;
          ctx.fillStyle = isCyan ? 'rgba(56, 189, 248, 0.14)' : 'rgba(251, 191, 36, 0.12)';
          ctx.beginPath();
          ctx.moveTo(screenX - 5, screenY + 4);
          ctx.lineTo(screenX + 1, screenY - 9);
          ctx.lineTo(screenX + 6, screenY + 3);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // 3. Formações rochosas / estalactites irregulares no topo da caverna
    const ceilingStep = 42;
    const ceilingScrollX = cameraX * 0.42;
    const startSpike = Math.floor(ceilingScrollX / ceilingStep) - 2;
    const endSpike = Math.ceil((ceilingScrollX + viewportWidth) / ceilingStep) + 2;

    ctx.fillStyle = 'rgba(13, 20, 36, 0.86)';
    for (let i = startSpike; i <= endSpike; i++) {
      const n1 = pseudoNoise(i * 19.3);
      const n2 = pseudoNoise(i * 37.9);
      const baseX = i * ceilingStep - ceilingScrollX + (n1 - 0.5) * 18;
      const widthHalf = 14 + n2 * 18;
      const tipX = baseX + (pseudoNoise(i * 51.1) - 0.5) * 14;
      const tipY = 12 + n1 * 28;

      ctx.beginPath();
      ctx.moveTo(baseX - widthHalf, 0);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(baseX + widthHalf, 0);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  private drawTile(
    ctx: CanvasRenderingContext2D,
    tileId: number,
    screenX: number,
    screenY: number,
    tileSize: number,
  ): void {
    if (tileId === 1) {
      // Rocha sólida da mina
      ctx.fillStyle = '#283548';
      ctx.fillRect(screenX, screenY, tileSize, tileSize);
      ctx.fillStyle = '#3b4d66';
      ctx.fillRect(screenX + 2, screenY + 2, tileSize - 4, 5);
      ctx.strokeStyle = '#16202e';
      ctx.strokeRect(screenX + 0.5, screenY + 0.5, tileSize - 1, tileSize - 1);
    } else if (tileId === 2) {
      // Bloco de recompensa / cristal
      ctx.fillStyle = '#b45309';
      ctx.fillRect(screenX, screenY, tileSize, tileSize);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(screenX + 3, screenY + 3, tileSize - 6, tileSize - 6);
      ctx.strokeStyle = '#fde68a';
      ctx.strokeRect(screenX + 5, screenY + 5, tileSize - 10, tileSize - 10);
    } else if (tileId === 3) {
      // Rocha frágil quebrável pela picareta
      ctx.fillStyle = '#6b3416';
      ctx.fillRect(screenX, screenY, tileSize, tileSize);
      ctx.strokeStyle = '#b45309';
      ctx.strokeRect(screenX + 2, screenY + 2, tileSize - 4, tileSize - 4);
      ctx.beginPath();
      ctx.moveTo(screenX + 6, screenY + 8);
      ctx.lineTo(screenX + tileSize - 8, screenY + tileSize - 7);
      ctx.moveTo(screenX + tileSize - 7, screenY + 9);
      ctx.lineTo(screenX + 9, screenY + tileSize - 6);
      ctx.stroke();
    } else if (tileId === 4) {
      // Plataforma de passagem superior (one-way)
      const platH = Math.max(8, Math.floor(tileSize * 0.28));
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(screenX, screenY, tileSize, platH);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(screenX, screenY, tileSize, 3);
    } else if (tileId === 5) {
      // Espinhos de perigo
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(screenX + 2, screenY + tileSize);
      ctx.lineTo(screenX + tileSize * 0.5, screenY + tileSize * 0.22);
      ctx.lineTo(screenX + tileSize - 2, screenY + tileSize);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fca5a5';
      ctx.beginPath();
      ctx.moveTo(screenX + tileSize * 0.5, screenY + tileSize * 0.22);
      ctx.lineTo(screenX + tileSize * 0.5, screenY + tileSize - 3);
      ctx.lineTo(screenX + tileSize * 0.34, screenY + tileSize - 3);
      ctx.closePath();
      ctx.fill();
    } else if (tileId === 6) {
      // Saída / meta da fase
      ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
      ctx.fillRect(screenX + 4, screenY + 4, tileSize - 8, tileSize - 8);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(screenX + 4, screenY + 4, tileSize - 8, tileSize - 8);
      ctx.lineWidth = 1;
    }
  }

  private drawEntities(
    ctx: CanvasRenderingContext2D,
    entities: RenderableEntity[],
    cameraX: number,
    cameraY: number,
    anchorBottom: boolean,
  ): void {
    for (const entity of entities) {
      if (entity.visible === false) continue;
      const scale = entity.scale ?? 1;
      const drawW = entity.width * scale;
      const drawH = entity.height * scale;
      const drawX = entity.x - cameraX - (drawW - entity.width) * 0.5;
      const drawY = anchorBottom
        ? entity.y - cameraY - (drawH - entity.height)
        : entity.y - cameraY - (drawH - entity.height) * 0.5;

      this.drawCell(ctx, entity.cell, drawX, drawY, drawW, drawH, entity.facing === 'left');
    }
  }

  public render(params: RenderFrameParams): void {
    const {
      ctx,
      viewportWidth,
      viewportHeight,
      cameraX,
      cameraY,
      tileSize,
      levelWidthTiles,
      levelHeightTiles,
      tiles,
      player,
      enemies,
      items,
      npcs = [],
      cavernBackdrop = true,
      lanternLight = true,
      crystalBoostActive = false,
      playerAttacking = false,
      attackRangeX = MINE_RUSH_CONFIG.attackRangeX,
      attackRangeY = MINE_RUSH_CONFIG.attackRangeY,
    } = params;

    ctx.clearRect(0, 0, viewportWidth, viewportHeight);

    if (cavernBackdrop) {
      this.drawCavernBackground(ctx, viewportWidth, viewportHeight, cameraX, cameraY);
    } else {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, viewportHeight);
      bgGrad.addColorStop(0, '#0f172a');
      bgGrad.addColorStop(0.55, '#090e1c');
      bgGrad.addColorStop(1, '#040711');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, viewportWidth, viewportHeight);
    }

    const startCol = Math.max(0, Math.floor(cameraX / tileSize));
    const endCol = Math.min(levelWidthTiles - 1, Math.ceil((cameraX + viewportWidth) / tileSize));
    const startRow = Math.max(0, Math.floor(cameraY / tileSize));
    const endRow = Math.min(levelHeightTiles - 1, Math.ceil((cameraY + viewportHeight) / tileSize));

    for (let r = startRow; r <= endRow; r++) {
      const rowData = tiles[r];
      if (!rowData) continue;

      for (let c = startCol; c <= endCol; c++) {
        const tileId = rowData[c];
        if (!tileId) continue;

        const screenX = Math.round(c * tileSize - cameraX);
        const screenY = Math.round(r * tileSize - cameraY);
        this.drawTile(ctx, tileId, screenX, screenY, tileSize);
      }
    }

    this.drawEntities(ctx, npcs, cameraX, cameraY, true);
    this.drawEntities(ctx, items, cameraX, cameraY, false);
    this.drawEntities(ctx, enemies, cameraX, cameraY, true);

    const playerScale =
      player.scale ?? (crystalBoostActive ? MINE_RUSH_CONFIG.crystalGrowthScale : 1);
    const drawPlayerW = player.width * playerScale;
    const drawPlayerH = player.height * playerScale;
    const drawPlayerX = player.x - cameraX - (drawPlayerW - player.width) * 0.5;
    const drawPlayerY = player.y - cameraY - (drawPlayerH - player.height);

    if (player.visible !== false) {
      if (crystalBoostActive) {
        ctx.save();
        ctx.fillStyle = 'rgba(192, 132, 252, 0.22)';
        ctx.beginPath();
        ctx.ellipse(
          drawPlayerX + drawPlayerW * 0.5,
          drawPlayerY + drawPlayerH * 0.5,
          drawPlayerW * 0.65,
          drawPlayerH * 0.62,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.restore();
      }

      this.drawCell(
        ctx,
        player.cell,
        drawPlayerX,
        drawPlayerY,
        drawPlayerW,
        drawPlayerH,
        player.facing === 'left',
      );

      if (playerAttacking) {
        const facingLeft = player.facing === 'left';
        const swingX = facingLeft ? drawPlayerX - attackRangeX + 6 : drawPlayerX + drawPlayerW - 6;
        const swingY = drawPlayerY + (drawPlayerH - attackRangeY) * 0.5;

        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.92)';
        ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
        ctx.lineWidth = 2.5;

        ctx.beginPath();
        if (facingLeft) {
          ctx.arc(
            swingX + attackRangeX * 0.65,
            swingY + attackRangeY * 0.5,
            attackRangeY * 0.52,
            Math.PI * 0.65,
            Math.PI * 1.35,
          );
        } else {
          ctx.arc(
            swingX + attackRangeX * 0.35,
            swingY + attackRangeY * 0.5,
            attackRangeY * 0.52,
            -Math.PI * 0.35,
            Math.PI * 0.35,
          );
        }
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    if (lanternLight) {
      const px = player.x - cameraX + player.width / 2;
      const py = player.y - cameraY + player.height * 0.35;
      const radius = Math.max(viewportWidth, viewportHeight) * 0.38;

      const lightGrad = ctx.createRadialGradient(px, py, 26, px, py, radius);
      lightGrad.addColorStop(0, 'rgba(254, 240, 138, 0.14)');
      lightGrad.addColorStop(0.55, 'rgba(15, 23, 42, 0.2)');
      lightGrad.addColorStop(1, 'rgba(2, 6, 23, 0.58)');

      ctx.fillStyle = lightGrad;
      ctx.fillRect(0, 0, viewportWidth, viewportHeight);
    }
  }
}
