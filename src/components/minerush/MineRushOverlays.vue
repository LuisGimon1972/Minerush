<template>
  <div v-if="hud.phase !== 'playing'" class="overlay-backdrop flex flex-center q-pa-md">
    <q-card class="overlay-card q-pa-lg text-center">
      <template v-if="hud.phase === 'menu'">
        <div class="text-h4 text-weight-bold text-amber-4 q-mb-xs">{{ t.gameTitle }}</div>
        <div class="text-subtitle2 text-grey-4 q-mb-md">
          {{ t.world }} {{ hud.world }} • {{ t.level }} {{ hud.levelNumber }}
          <template v-if="resolvedLevelTitle"> — {{ resolvedLevelTitle }}</template>
        </div>

        <div class="text-caption text-grey-3 q-mb-md">
          {{ t.controlsHint }}
        </div>

        <div v-if="levels.length > 1" class="level-selector q-mb-lg">
          <div class="text-caption text-grey-4 q-mb-xs">{{ t.selectLevel }}</div>
          <div class="row q-gutter-xs justify-center">
            <q-btn
              v-for="(lvl, idx) in levels"
              :key="lvl.id"
              type="button"
              class="action-btn"
              outline
              dense
              size="sm"
              color="amber-4"
              :label="`${lvl.world}-${lvl.levelNumber}`"
              @click="onStartLevel(idx, $event)"
            />
          </div>
        </div>

        <div class="row q-gutter-sm justify-center">
          <q-btn
            type="button"
            class="action-btn"
            unelevated
            color="amber-6"
            text-color="black"
            size="md"
            :label="t.startAdventure"
            @click="onStartCampaign($event)"
          />
          <q-btn
            type="button"
            color="deep-orange-9"
            text-color="white"
            size="md"
            :label="t.exit"
            dense
            unelevated
            class="action-btn q-px-sm"
            @click="onExitClick($event)"
          />
        </div>
      </template>

      <template v-else-if="hud.phase === 'paused'">
        <div class="text-h5 text-weight-bold text-amber-4 q-mb-md">{{ t.pausedTitle }}</div>
        <div class="row q-gutter-sm justify-center">
          <q-btn
            type="button"
            class="action-btn"
            unelevated
            color="amber-6"
            text-color="black"
            :label="t.resume"
            @click="onTogglePause($event)"
          />
          <q-btn
            type="button"
            class="action-btn"
            outline
            color="amber-4"
            :label="t.restartLevel"
            @click="onRestartLevel($event)"
          />
        </div>
      </template>

      <template v-else-if="hud.phase === 'level_complete'">
        <div class="text-h5 text-weight-bold text-positive q-mb-xs">{{ t.levelCompleteTitle }}</div>
        <div class="text-subtitle1 q-mb-md">
          {{ t.currentScore }}: <strong class="text-amber-3">{{ hud.score }}</strong>
        </div>
        <q-btn
          type="button"
          class="action-btn"
          unelevated
          color="amber-6"
          text-color="black"
          :label="t.nextLevel"
          @click="onNextLevel($event)"
        />
      </template>

      <template v-else-if="hud.phase === 'game_over'">
        <div class="text-h5 text-weight-bold text-negative q-mb-xs">{{ t.gameOverTitle }}</div>
        <div class="text-subtitle1 q-mb-md">
          {{ t.score }}: <strong class="text-amber-3">{{ hud.score }}</strong> • {{ t.bestScore }}:
          <strong class="text-amber-3">{{ hud.bestScore }}</strong>
        </div>
        <q-btn
          type="button"
          class="action-btn"
          unelevated
          color="amber-6"
          text-color="black"
          :label="t.tryAgain"
          @click="onStartCampaign($event)"
        />
      </template>

      <template v-else-if="hud.phase === 'victory'">
        <div class="text-h4 text-weight-bold text-amber-4 q-mb-xs">{{ t.victoryTitle }}</div>
        <div class="text-subtitle1 q-mb-md">
          {{ t.finalScore }}: <strong class="text-amber-3">{{ hud.score }}</strong> •
          {{ t.bestScore }}:
          <strong class="text-amber-3">{{ hud.bestScore }}</strong>
        </div>
        <q-btn
          type="button"
          class="action-btn"
          unelevated
          color="amber-6"
          text-color="black"
          :label="t.playAgain"
          @click="onStartCampaign($event)"
        />
      </template>
    </q-card>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import type { SupportedLocale } from '../../composables/useGamealia';
import type {
  LevelData,
  LocalizedText,
  MineRushHudSnapshot,
} from '../../game/minerush/mineRushTypes';

export interface MineRushOverlayLabels {
  gameTitle: string;
  world: string;
  level: string;
  controlsHint: string;
  selectLevel: string;
  startAdventure: string;
  exit: string;
  pausedTitle: string;
  resume: string;
  restartLevel: string;
  levelCompleteTitle: string;
  currentScore: string;
  nextLevel: string;
  gameOverTitle: string;
  score: string;
  bestScore: string;
  tryAgain: string;
  victoryTitle: string;
  finalScore: string;
  playAgain: string;
}

const DEFAULT_OVERLAY_LABELS: MineRushOverlayLabels = {
  gameTitle: 'MINE RUSH GAME',
  world: 'World',
  level: 'Stage',
  controlsHint:
    'Arrows / WASD to move • Space / W to jump • J / Z / X / Enter pickaxe • Shift to sprint',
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
};

const props = defineProps<{
  hud: MineRushHudSnapshot;
  levels: LevelData[];
  labels?: Partial<MineRushOverlayLabels>;
  locale?: SupportedLocale;
}>();

const emit = defineEmits<{
  'start-campaign': [levelIndex: number];
  'start-level': [levelIndex: number];
  'toggle-pause': [];
  'restart-level': [];
  'next-level': [];
  'exit-game': [];
}>();

const router = useRouter();

function resolveTitle(value: LocalizedText | undefined, locale: SupportedLocale): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value[locale] ?? value.en ?? value.pt ?? value.es ?? value.de ?? '';
}

const t = computed<MineRushOverlayLabels>(() => ({
  ...DEFAULT_OVERLAY_LABELS,
  ...(props.labels ?? {}),
}));

const resolvedLevelTitle = computed(() => resolveTitle(props.hud.levelTitle, props.locale ?? 'en'));

function blurTarget(event?: Event): void {
  const el = event?.currentTarget;
  if (el instanceof HTMLElement) {
    el.blur();
  }
  if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}

function onStartCampaign(event?: Event): void {
  blurTarget(event);
  emit('start-campaign', 0);
}

function onStartLevel(idx: number, event?: Event): void {
  blurTarget(event);
  emit('start-level', idx);
}

function onTogglePause(event?: Event): void {
  blurTarget(event);
  emit('toggle-pause');
}

function onRestartLevel(event?: Event): void {
  blurTarget(event);
  emit('restart-level');
}

function onNextLevel(event?: Event): void {
  blurTarget(event);
  emit('next-level');
}

function exitGame(): void {
  emit('exit-game');
  void router.replace('/').catch(() => {
    // Ignore redundant or cancelled router navigation
  });
}

function onExitClick(event?: Event): void {
  blurTarget(event);
  exitGame();
}

function isEditableOrButtonTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
    return true;
  }
  return Boolean(target.closest('button, [role="button"]'));
}

function handleOverlayKeyDown(event: KeyboardEvent): void {
  if (props.hud.phase === 'playing') return;
  if (event.repeat) return;
  if (event.key !== 'Enter') return;
  if (isEditableOrButtonTarget(event.target)) return;

  event.preventDefault();
  blurTarget();

  if (
    props.hud.phase === 'menu' ||
    props.hud.phase === 'game_over' ||
    props.hud.phase === 'victory'
  ) {
    emit('start-campaign', 0);
  } else if (props.hud.phase === 'paused') {
    emit('toggle-pause');
  } else if (props.hud.phase === 'level_complete') {
    emit('next-level');
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleOverlayKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleOverlayKeyDown);
});
</script>

<style scoped>
.overlay-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(2, 6, 23, 0.78);
  z-index: 10;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.overlay-card {
  width: 100%;
  max-width: 480px;
  max-height: calc(100dvh - 32px);
  overflow-y: auto;
  background: #0f172a;
  border: 1px solid rgba(251, 191, 36, 0.35);
  border-radius: 14px;
  color: #f8fafc;
}

.action-btn {
  min-height: 40px;
  font-size: 12px;
  padding: 6px 14px;
  border-radius: 8px;
  font-weight: 700;
  white-space: nowrap;
  touch-action: manipulation;
}
</style>
