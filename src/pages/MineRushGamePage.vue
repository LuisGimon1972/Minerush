<template>
  <q-page class="mine-rush-page column no-wrap bg-dark text-white select-none">
    <MineRushHud
      :hud="hud"
      :labels="hudLabels"
      :locale="activeLocale"
      @toggle-mute="toggleMute"
      @restart-level="restartLevel"
      @toggle-pause="togglePause"
    />

    <div
      class="stage-container col relative-position overflow-hidden"
      :class="{
        'stage-victory-glow': hud.phase === 'victory' || victoryFxTimer > 0,
      }"
    >
      <MineRushCanvas @ready="onCanvasReady" @resize="onCanvasResize" @unmount="onCanvasUnmount" />

      <transition name="fade">
        <div v-if="hud.jumpBoostActive && hud.phase === 'playing'" class="jump-boost-badge">
          ⚡ {{ uiCopy.superJump }}: {{ hud.jumpBoostTimeLeft ?? 0 }}s
        </div>
      </transition>

      <!-- Visual effects exclusively on victory -->
      <transition name="fade">
        <div
          v-if="hud.phase === 'victory' || victoryFxTimer > 0"
          class="victory-fx-layer is-grand-victory"
          aria-hidden="true"
        >
          <div class="victory-flash" />
          <div class="victory-sunburst" />

          <span
            v-for="n in 32"
            :key="n"
            class="victory-particle"
            :class="`is-gem-${n % 4}`"
            :style="{
              left: `${(n * 37) % 100}%`,
              animationDelay: `${(n % 12) * 0.14}s`,
              animationDuration: `${2.2 + (n % 5) * 0.45}s`,
            }"
          />
        </div>
      </transition>

      <MineRushOverlays
        :hud="hud"
        :levels="world1Levels"
        :labels="overlayLabels"
        :locale="activeLocale"
        @start-campaign="startWorld1(0)"
        @start-level="startWorld1"
        @toggle-pause="togglePause"
        @restart-level="restartLevel"
        @next-level="nextLevel"
      />
    </div>

    <footer class="touch-controls row items-center justify-between">
      <div class="dpad row items-center">
        <button
          type="button"
          class="pad-btn dir-btn"
          :class="{ 'is-active': controls.leftPressed.value }"
          :aria-label="uiCopy.left"
          @pointerdown.prevent="onPointerStart('left', $event)"
          @pointerup.prevent="onPointerEnd('left', $event)"
          @pointercancel="onPointerEnd('left', $event)"
          @contextmenu.prevent
        >
          <q-icon name="arrow_back" size="26px" />
        </button>

        <button
          type="button"
          class="pad-btn dir-btn"
          :class="{ 'is-active': controls.rightPressed.value }"
          :aria-label="uiCopy.right"
          @pointerdown.prevent="onPointerStart('right', $event)"
          @pointerup.prevent="onPointerEnd('right', $event)"
          @pointercancel="onPointerEnd('right', $event)"
          @contextmenu.prevent
        >
          <q-icon name="arrow_forward" size="26px" />
        </button>
      </div>

      <div class="action-buttons row items-center">
        <button
          type="button"
          class="action-btn attack-btn"
          :class="{ 'is-active': controls.attackPressed.value }"
          @pointerdown.prevent="onPointerStart('attack', $event)"
          @pointerup.prevent="onPointerEnd('attack', $event)"
          @pointercancel="onPointerEnd('attack', $event)"
          @contextmenu.prevent
        >
          {{ uiCopy.pickaxe }}
        </button>

        <button
          type="button"
          class="action-btn jump-btn"
          :class="{ 'is-active': controls.jumpPressed.value }"
          @pointerdown.prevent="onPointerStart('jump', $event)"
          @pointerup.prevent="onPointerEnd('jump', $event)"
          @pointercancel="onPointerEnd('jump', $event)"
          @contextmenu.prevent
        >
          {{ uiCopy.jump }}
        </button>
      </div>
    </footer>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import MineRushCanvas from '../components/minerush/MineRushCanvas.vue';
import MineRushHud, { type MineRushHudLabels } from '../components/minerush/MineRushHud.vue';
import MineRushOverlays, {
  type MineRushOverlayLabels,
} from '../components/minerush/MineRushOverlays.vue';
import { type SupportedLocale, useGamealia } from '../composables/useGamealia';
import { useMineRushControls } from '../composables/useMineRushControls';
import { MINE_RUSH_LEVELS } from '../game/minerush/levels/levelRegistry';
import { MineRushAudio } from '../game/minerush/mineRushAudio';
import { MINE_RUSH_CONFIG } from '../game/minerush/mineRushConfig';
import { MineRushEngine } from '../game/minerush/MineRushEngine';
import type { GamePhase, MineRushHudSnapshot } from '../game/minerush/mineRushTypes';

const DEFAULT_START_LEVEL_INDEX = 0;

type TouchControlId = 'left' | 'right' | 'attack' | 'jump';

interface PageLocaleCopy {
  superJump: string;
  pickaxe: string;
  jump: string;
  left: string;
  right: string;
  hud: MineRushHudLabels;
  overlay: MineRushOverlayLabels;
}

const LOCALE_COPY: Record<SupportedLocale, PageLocaleCopy> = {
  de: {
    superJump: 'SUPERSPRUNG',
    pickaxe: 'SPITZHACKE',
    jump: 'SPRINGEN',
    left: 'Links',
    right: 'Rechts',
    hud: {
      world: 'WELT',
      level: 'LEVEL',
      lives: 'LEBEN',
      crystals: 'KRISTALLE',
      score: 'PUNKTE',
      bestScore: 'REKORD',
      time: 'ZEIT',
      shieldActive: 'SCHILD AKTIV',
      jumpBoost: 'SPRUNG',
      checkpoint: 'CHECKPOINT',
      mute: 'Stummschalten',
      unmute: 'Ton aktivieren',
      restartLevel: 'Level neu starten',
      pause: 'Pause',
      resume: 'Fortsetzen',
    },
    overlay: {
      gameTitle: 'MINE RUSH GAME',
      world: 'Welt',
      level: 'Level',
      controlsHint:
        'Pfeile / WASD bewegen • Leertaste / W springen • J / Z / X Spitzhacke • Shift sprinten',
      selectLevel: 'Level wählen:',
      startAdventure: 'Abenteuer starten',
      exit: 'Beenden',
      pausedTitle: 'SPIEL PAUSIERT',
      resume: 'Fortsetzen',
      restartLevel: 'Level neu starten',
      levelCompleteTitle: 'LEVEL GESCHAFFT!',
      currentScore: 'Aktuelle Punkte',
      nextLevel: 'Nächstes Level',
      gameOverTitle: 'GAME OVER',
      score: 'Punkte',
      bestScore: 'Rekord',
      tryAgain: 'Erneut versuchen',
      victoryTitle: 'SIEG IN DER MINE!',
      finalScore: 'Endpunktzahl',
      playAgain: 'Nochmal spielen',
    },
  },
  en: {
    superJump: 'SUPER JUMP',
    pickaxe: 'PICKAXE',
    jump: 'JUMP',
    left: 'Left',
    right: 'Right',
    hud: {
      world: 'WORLD',
      level: 'STAGE',
      lives: 'LIVES',
      crystals: 'CRYSTALS',
      score: 'SCORE',
      bestScore: 'BEST',
      time: 'TIME',
      shieldActive: 'SHIELD ACTIVE',
      jumpBoost: 'JUMP',
      checkpoint: 'CHECKPOINT',
      mute: 'Mute',
      unmute: 'Unmute',
      restartLevel: 'Restart stage',
      pause: 'Pause',
      resume: 'Resume',
    },
    overlay: {
      gameTitle: 'MINE RUSH GAME',
      world: 'World',
      level: 'Stage',
      controlsHint:
        'Arrows / WASD to move • Space / W to jump • J / Z / X pickaxe • Shift to sprint',
      selectLevel: 'Select stage:',
      startAdventure: 'Start Adventure',
      exit: 'Exit',
      pausedTitle: 'GAME PAUSED',
      resume: 'Resume',
      restartLevel: 'Restart Stage',
      levelCompleteTitle: 'STAGE CLEAR!',
      currentScore: 'Current score',
      nextLevel: 'Next Stage',
      gameOverTitle: 'GAME OVER',
      score: 'Score',
      bestScore: 'Best',
      tryAgain: 'Try Again',
      victoryTitle: 'MINE VICTORY!',
      finalScore: 'Final score',
      playAgain: 'Play Again',
    },
  },
  es: {
    superJump: 'SUPER SALTO',
    pickaxe: 'PICO',
    jump: 'SALTAR',
    left: 'Izquierda',
    right: 'Derecha',
    hud: {
      world: 'MUNDO',
      level: 'NIVEL',
      lives: 'VIDAS',
      crystals: 'CRISTALES',
      score: 'PUNTOS',
      bestScore: 'RÉCORD',
      time: 'TIEMPO',
      shieldActive: 'ESCUDO ACTIVO',
      jumpBoost: 'SALTO',
      checkpoint: 'CHECKPOINT',
      mute: 'Silenciar',
      unmute: 'Activar sonido',
      restartLevel: 'Reiniciar nivel',
      pause: 'Pausar',
      resume: 'Continuar',
    },
    overlay: {
      gameTitle: 'MINE RUSH GAME',
      world: 'Mundo',
      level: 'Nivel',
      controlsHint: 'Flechas / WASD mover • Espacio / W saltar • J / Z / X pico • Shift correr',
      selectLevel: 'Seleccionar nivel:',
      startAdventure: 'Iniciar Aventura',
      exit: 'Salir',
      pausedTitle: 'JUEGO EN PAUSA',
      resume: 'Continuar',
      restartLevel: 'Reiniciar Nivel',
      levelCompleteTitle: '¡NIVEL COMPLETADO!',
      currentScore: 'Puntuación actual',
      nextLevel: 'Siguiente Nivel',
      gameOverTitle: 'FIN DEL JUEGO',
      score: 'Puntuación',
      bestScore: 'Récord',
      tryAgain: 'Intentar de Nuevo',
      victoryTitle: '¡VICTORIA EN LA MINA!',
      finalScore: 'Puntuación final',
      playAgain: 'Jugar de Nuevo',
    },
  },
  pt: {
    superJump: 'SUPER PULO',
    pickaxe: 'PICARETA',
    jump: 'PULAR',
    left: 'Esquerda',
    right: 'Direita',
    hud: {
      world: 'MUNDO',
      level: 'FASE',
      lives: 'VIDAS',
      crystals: 'CRISTAIS',
      score: 'PONTOS',
      bestScore: 'RECORDE',
      time: 'TEMPO',
      shieldActive: 'ESCUDO ATIVO',
      jumpBoost: 'SALTO',
      checkpoint: 'CHECKPOINT',
      mute: 'Silenciar',
      unmute: 'Ativar som',
      restartLevel: 'Reiniciar fase',
      pause: 'Pausar',
      resume: 'Continuar',
    },
    overlay: {
      gameTitle: 'MINE RUSH GAME',
      world: 'Mundo',
      level: 'Fase',
      controlsHint:
        'Setas / WASD para mover • Espaço / W para pular • J / Z / X para picareta • Shift para correr',
      selectLevel: 'Selecionar fase:',
      startAdventure: 'Iniciar Aventura',
      exit: 'Sair',
      pausedTitle: 'JOGO PAUSADO',
      resume: 'Continuar',
      restartLevel: 'Reiniciar Fase',
      levelCompleteTitle: 'FASE CONCLUÍDA!',
      currentScore: 'Pontuação atual',
      nextLevel: 'Próxima Fase',
      gameOverTitle: 'FIM DE JOGO',
      score: 'Pontuação',
      bestScore: 'Recorde',
      tryAgain: 'Tentar Novamente',
      victoryTitle: 'VITÓRIA NA MINA!',
      finalScore: 'Pontuação final',
      playAgain: 'Jogar Novamente',
    },
  },
};

const audio = new MineRushAudio();
const engine = ref<MineRushEngine | null>(null);
const pendingCanvas = ref<HTMLCanvasElement | null>(null);
const victoryFxTimer = ref(0);
let musicStartedForSession = false;

const hud = reactive<MineRushHudSnapshot>({
  phase: 'menu',
  world: 1,
  levelNumber: 1,
  levelTitle: 'Gallery Entrance',
  lives: MINE_RUSH_CONFIG.initialLives,
  coins: 0,
  score: 0,
  bestScore: 0,
  timeLeft: MINE_RUSH_CONFIG.defaultTimeLimitSeconds,
  isMuted: false,
  checkpointReached: false,
  powerUp: 'none',
  jumpBoostActive: false,
  jumpBoostTimeLeft: 0,
});

const gamealia = useGamealia({
  onMute: () => {
    audio.setMuted(true);
    engine.value?.setMuted(true);
    hud.isMuted = true;
  },
  onUnmute: () => {
    audio.setMuted(false);
    engine.value?.setMuted(false);
    hud.isMuted = audio.isMuted();
  },
});

let victoryFxInterval: number | null = null;
let previousPhase: GamePhase = 'menu';
const activePointers = new Map<number, TouchControlId>();

const activeLocale = computed<SupportedLocale>(() => gamealia.locale.value ?? 'en');
const world1Levels = computed(() => MINE_RUSH_LEVELS.filter((level) => level.world === 1));
const uiCopy = computed(() => LOCALE_COPY[activeLocale.value] ?? LOCALE_COPY.en);
const hudLabels = computed(() => uiCopy.value.hud);
const overlayLabels = computed(() => uiCopy.value.overlay);

watch(
  activeLocale,
  (locale) => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
  },
  { immediate: true },
);

const controls = useMineRushControls({
  onInputChange: (partial) => {
    ensureMusicStarted();
    engine.value?.setInput(partial);
  },
  onTogglePause: () => {
    togglePause();
  },
});

function ensureMusicStarted(): void {
  if (!audio.isMuted() && hud.phase === 'playing' && !musicStartedForSession) {
    musicStartedForSession = true;
    audio.startMusic();
  }
}

function capturePointerSafe(e: PointerEvent): void {
  const target = e.currentTarget;
  if (target instanceof HTMLElement && typeof target.setPointerCapture === 'function') {
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable for this pointer event
    }
  }
}

function applyTouchControlState(control: TouchControlId, active: boolean): void {
  if (control === 'left' || control === 'right') {
    controls.setDirection(control, active);
  } else if (control === 'attack') {
    controls.triggerAttack(active);
  } else if (control === 'jump') {
    controls.setJump(active);
  }
}

function onPointerStart(control: TouchControlId, e: PointerEvent): void {
  capturePointerSafe(e);
  ensureMusicStarted();
  activePointers.set(e.pointerId, control);
  applyTouchControlState(control, true);
}

function onPointerEnd(control: TouchControlId, e?: PointerEvent): void {
  if (e && typeof e.pointerId === 'number') {
    const mapped = activePointers.get(e.pointerId);
    activePointers.delete(e.pointerId);
    applyTouchControlState(mapped ?? control, false);
    return;
  }
  applyTouchControlState(control, false);
}

function handleGlobalPointerRelease(e: PointerEvent): void {
  const mapped = activePointers.get(e.pointerId);
  if (mapped) {
    activePointers.delete(e.pointerId);
    applyTouchControlState(mapped, false);
  }
}

function handleWindowBlurOrVisibility(): void {
  if (typeof document !== 'undefined' && document.hidden) {
    releaseAllTouchControls();
  }
}

function releaseAllTouchControls(): void {
  activePointers.clear();
  controls.resetAllInputs();
}

function triggerVictoryFx(durationSeconds: number): void {
  victoryFxTimer.value = Math.max(victoryFxTimer.value, durationSeconds);

  if (victoryFxInterval !== null) {
    window.clearInterval(victoryFxInterval);
  }

  victoryFxInterval = window.setInterval(() => {
    if (victoryFxTimer.value > 0.1) {
      victoryFxTimer.value = Math.max(0, victoryFxTimer.value - 0.1);
    } else {
      victoryFxTimer.value = 0;
      if (victoryFxInterval !== null) {
        window.clearInterval(victoryFxInterval);
        victoryFxInterval = null;
      }
    }
  }, 100);
}

function clearVictoryFx(): void {
  victoryFxTimer.value = 0;
  if (victoryFxInterval !== null) {
    window.clearInterval(victoryFxInterval);
    victoryFxInterval = null;
  }
}

function startWorld1(levelIndex = DEFAULT_START_LEVEL_INDEX): void {
  clearVictoryFx();
  releaseAllTouchControls();
  if (!audio.isMuted()) {
    musicStartedForSession = true;
    audio.startMusic();
  }
  const safeIndex = Math.max(0, Math.min(world1Levels.value.length - 1, levelIndex));
  engine.value?.startNewCampaign(safeIndex);
}

function restartLevel(): void {
  clearVictoryFx();
  releaseAllTouchControls();
  if (!audio.isMuted()) {
    musicStartedForSession = true;
    audio.startMusic();
  }
  engine.value?.restartCurrentLevel();
}

function nextLevel(): void {
  clearVictoryFx();
  releaseAllTouchControls();
  if (!audio.isMuted()) {
    musicStartedForSession = true;
    audio.startMusic();
  }
  engine.value?.nextLevel();
}

function togglePause(): void {
  releaseAllTouchControls();
  if (!audio.isMuted()) {
    audio.startMusic();
  }
  engine.value?.togglePause();
}

function toggleMute(): void {
  const next = !hud.isMuted;
  audio.setMuted(next);
  engine.value?.setMuted(next);
  hud.isMuted = next;
}

function onCanvasReady(canvas: HTMLCanvasElement): void {
  pendingCanvas.value = canvas;
  if (engine.value) {
    engine.value.attachCanvas(canvas);
    gamealia.loadingStop();
  }
}

function onCanvasResize(width: number, height: number): void {
  engine.value?.resize(width, height);
}

function onCanvasUnmount(): void {
  gamealia.gameplayStop();
  engine.value?.detachCanvas();
  engine.value = null;
}

onMounted(() => {
  window.addEventListener('pointerup', handleGlobalPointerRelease);
  window.addEventListener('pointercancel', handleGlobalPointerRelease);
  window.addEventListener('blur', releaseAllTouchControls);
  document.addEventListener('visibilitychange', handleWindowBlurOrVisibility);

  void gamealia.init().then(() => {
    if (engine.value && pendingCanvas.value) {
      gamealia.loadingStop();
    }
  });

  const instance = new MineRushEngine(world1Levels.value, {
    onHudUpdate: (snapshot) => {
      const phaseChanged = snapshot.phase !== previousPhase;
      const enteredVictory = phaseChanged && snapshot.phase === 'victory';
      previousPhase = snapshot.phase;

      const effectiveMuted = audio.isMuted();
      Object.assign(hud, snapshot);
      hud.isMuted = effectiveMuted;

      if (phaseChanged) {
        if (snapshot.phase !== 'playing') {
          musicStartedForSession = false;
          releaseAllTouchControls();
        }
        gamealia.syncPhase(snapshot.phase);
        if (enteredVictory) {
          triggerVictoryFx(6);
        }
      }

      audio.setPhase(snapshot.phase);
    },
    onPlaySfx: (sfx) => {
      audio.play(sfx);
    },
  });

  engine.value = instance;

  if (pendingCanvas.value) {
    instance.attachCanvas(pendingCanvas.value);
    gamealia.loadingStop();
  }
});

onUnmounted(() => {
  window.removeEventListener('pointerup', handleGlobalPointerRelease);
  window.removeEventListener('pointercancel', handleGlobalPointerRelease);
  window.removeEventListener('blur', releaseAllTouchControls);
  document.removeEventListener('visibilitychange', handleWindowBlurOrVisibility);
  clearVictoryFx();
  releaseAllTouchControls();
  gamealia.gameplayStop();
  engine.value?.detachCanvas();
  engine.value = null;
  audio.dispose();
});
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.22s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.mine-rush-page {
  height: 100dvh;
  max-height: 100dvh;
  width: 100%;
  min-height: 0 !important;
  overflow: hidden;
  background: #060913;
  box-sizing: border-box;
}

.stage-container {
  width: 100%;
  flex: 1 1 auto;
  min-height: 0;
  background: #8f94a3;
  transition: box-shadow 0.4s ease;
}

.stage-victory-glow {
  box-shadow: inset 0 0 48px rgba(251, 191, 36, 0.55);
}

.jump-boost-badge {
  position: absolute;
  top: 12px;
  left: 12px;
  background: rgba(16, 185, 129, 0.2);
  border: 1px solid rgba(52, 211, 153, 0.75);
  color: #a7f3d0;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 700;
  z-index: 5;
  pointer-events: none;
}

.victory-fx-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 25;
}

.victory-flash {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at center, rgba(251, 191, 36, 0.36), transparent 72%);
  animation: victoryPulse 1.5s ease-in-out infinite alternate;
}

.victory-sunburst {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 720px;
  height: 720px;
  margin-left: -360px;
  margin-top: -360px;
  background: repeating-conic-gradient(
    from 0deg,
    rgba(251, 191, 36, 0.16) 0deg 12deg,
    transparent 12deg 24deg
  );
  border-radius: 50%;
  animation: victorySpin 16s linear infinite;
}

.victory-particle {
  position: absolute;
  top: -34px;
  width: 14px;
  height: 14px;
  border-radius: 3px;
  filter: drop-shadow(0 0 8px rgba(251, 191, 36, 0.85));
  animation-name: victoryFall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}

.victory-particle.is-gem-0 {
  background: #fbbf24;
  transform: rotate(45deg);
}

.victory-particle.is-gem-1 {
  background: #38bdf8;
  border-radius: 999px;
}

.victory-particle.is-gem-2 {
  background: #c084fc;
  clip-path: polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%);
}

.victory-particle.is-gem-3 {
  background: #34d399;
}

@keyframes victoryFall {
  0% {
    transform: translateY(-24px) rotate(0deg) scale(0.85);
    opacity: 0;
  }
  15% {
    opacity: 1;
  }
  100% {
    transform: translateY(110dvh) rotate(360deg) scale(1.15);
    opacity: 0;
  }
}

@keyframes victoryPulse {
  from {
    opacity: 0.45;
  }
  to {
    opacity: 0.98;
  }
}

@keyframes victorySpin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.touch-controls {
  flex: 0 0 auto;
  padding: 8px 14px calc(8px + env(safe-area-inset-bottom, 0px));
  gap: 12px;
  background: rgba(9, 13, 26, 0.96);
  border-top: 1px solid rgba(148, 163, 184, 0.16);
}

.dpad,
.action-buttons {
  gap: 10px;
}

.pad-btn,
.action-btn {
  appearance: none;
  border: none;
  cursor: pointer;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition:
    transform 0.06s ease,
    filter 0.08s ease;
}

.dir-btn {
  width: 54px;
  height: 54px;
  border-radius: 999px;
  background: #1e293b;
  color: #fbbf24;
  box-shadow: 0 4px 0 #0f172a;
}

.action-btn {
  min-height: 44px;
  padding: 8px 14px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.03em;
  white-space: nowrap;
}

.attack-btn {
  background: #d97706;
  color: #ffffff;
  box-shadow: 0 4px 0 #78350f;
}

.jump-btn {
  background: #f59e0b;
  color: #090d16;
  box-shadow: 0 4px 0 #92400e;
}

.pad-btn.is-active,
.action-btn.is-active {
  transform: translateY(2px);
  filter: brightness(1.15);
}

@media (max-height: 500px) and (orientation: landscape) {
  .touch-controls {
    padding: 4px 10px calc(4px + env(safe-area-inset-bottom, 0px));
    gap: 8px;
  }

  .dir-btn {
    width: 44px;
    height: 44px;
  }

  .action-btn {
    min-height: 40px;
    padding: 6px 12px;
  }
}
</style>
