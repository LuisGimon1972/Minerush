<template>
  <header class="hud-bar row items-center justify-between no-wrap q-px-sm q-sm-px-md q-py-xs">
    <div class="hud-stats row items-center q-gutter-xs">
      <div class="hud-pill">
        <span class="hud-label">{{ t.world }}</span>
        <span class="hud-value">{{ hud.world }}-{{ hud.levelNumber }}</span>
      </div>

      <div v-if="resolvedLevelTitle" class="hud-pill gt-xs">
        <span class="hud-label">{{ t.level }}</span>
        <span class="hud-value">{{ resolvedLevelTitle }}</span>
      </div>

      <div class="hud-pill">
        <span class="hud-label">{{ t.lives }}</span>
        <span class="hud-value text-amber-4">♥ {{ hud.lives }}</span>
      </div>

      <div class="hud-pill">
        <span class="hud-label">{{ t.crystals }}</span>
        <span class="hud-value text-cyan-3">◆ {{ hud.coins }}</span>
      </div>

      <div class="hud-pill">
        <span class="hud-label">{{ t.score }}</span>
        <span class="hud-value text-amber-3">{{ hud.score }}</span>
      </div>

      <div class="hud-pill gt-sm">
        <span class="hud-label">{{ t.bestScore }}</span>
        <span class="hud-value">{{ hud.bestScore }}</span>
      </div>

      <div class="hud-pill">
        <span class="hud-label">{{ t.time }}</span>
        <span class="hud-value" :class="{ 'text-red-4': formattedTimeLeft <= 20 }">
          {{ formattedTimeLeft }}s
        </span>
      </div>

      <q-badge
        v-if="hud.powerUp === 'shield'"
        color="amber-6"
        text-color="black"
        :label="t.shieldActive"
      />

      <q-badge
        v-if="hud.jumpBoostActive"
        color="purple-6"
        text-color="white"
        :label="`${t.jumpBoost} ${formattedJumpBoostTimeLeft}s`"
      />

      <q-badge
        v-if="hud.checkpointReached"
        color="teal-6"
        text-color="white"
        :label="t.checkpoint"
      />
    </div>

    <div class="hud-actions row items-center no-wrap q-gutter-xs">
      <q-btn
        type="button"
        flat
        round
        dense
        color="amber-4"
        :icon="hud.isMuted ? 'volume_off' : 'volume_up'"
        :aria-label="hud.isMuted ? t.unmute : t.mute"
        :title="hud.isMuted ? t.unmute : t.mute"
        @click="$emit('toggle-mute')"
      />

      <q-btn
        type="button"
        flat
        round
        dense
        color="amber-4"
        icon="replay"
        :aria-label="t.restartLevel"
        :title="t.restartLevel"
        @click="$emit('restart-level')"
      />

      <q-btn
        type="button"
        flat
        round
        dense
        color="amber-4"
        :icon="hud.phase === 'paused' ? 'play_arrow' : 'pause'"
        :aria-label="hud.phase === 'paused' ? t.resume : t.pause"
        :title="hud.phase === 'paused' ? t.resume : t.pause"
        @click="$emit('toggle-pause')"
      />
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { SupportedLocale } from '../../composables/useGamealia';
import type { LocalizedText, MineRushHudSnapshot } from '../../game/minerush/mineRushTypes';

export interface MineRushHudLabels {
  world: string;
  level: string;
  lives: string;
  crystals: string;
  score: string;
  bestScore: string;
  time: string;
  shieldActive: string;
  jumpBoost: string;
  checkpoint: string;
  mute: string;
  unmute: string;
  restartLevel: string;
  pause: string;
  resume: string;
}

const DEFAULT_HUD_LABELS: MineRushHudLabels = {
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
};

const props = defineProps<{
  hud: MineRushHudSnapshot;
  labels?: Partial<MineRushHudLabels>;
  locale?: SupportedLocale;
}>();

defineEmits<{
  'toggle-mute': [];
  'restart-level': [];
  'toggle-pause': [];
}>();

function resolveTitle(value: LocalizedText | undefined, locale: SupportedLocale): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value[locale] ?? value.en ?? value.pt ?? value.es ?? value.de ?? '';
}

const t = computed<MineRushHudLabels>(() => ({
  ...DEFAULT_HUD_LABELS,
  ...(props.labels ?? {}),
}));

const resolvedLevelTitle = computed(() => resolveTitle(props.hud.levelTitle, props.locale ?? 'en'));
const formattedTimeLeft = computed(() => Math.max(0, Math.ceil(props.hud.timeLeft)));
const formattedJumpBoostTimeLeft = computed(() =>
  Math.max(0, Math.ceil(props.hud.jumpBoostTimeLeft)),
);
</script>

<style scoped>
.hud-bar {
  background: rgba(15, 23, 42, 0.96);
  border-bottom: 1px solid rgba(251, 191, 36, 0.25);
  flex: 0 0 auto;
  min-width: 0;
  gap: 6px;
}

.hud-stats {
  flex: 1 1 auto;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}

.hud-stats::-webkit-scrollbar {
  display: none;
}

.hud-actions {
  flex: 0 0 auto;
  gap: 2px;
}

.hud-actions :deep(.q-btn) {
  min-width: 38px;
  min-height: 38px;
  touch-action: manipulation;
}

.hud-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: rgba(30, 41, 59, 0.88);
  border: 1px solid rgba(148, 163, 184, 0.14);
  padding: 3px 8px;
  border-radius: 8px;
  font-size: 0.75rem;
  white-space: nowrap;
}

.hud-label {
  color: #94a3b8;
  font-weight: 600;
}

.hud-value {
  font-weight: 700;
}

@media (max-width: 599px) {
  .hud-pill {
    padding: 2px 6px;
    font-size: 0.7rem;
  }
}
</style>
