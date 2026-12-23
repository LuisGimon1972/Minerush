<template>
  <div ref="containerRef" class="canvas-wrapper relative-position overflow-hidden">
    <canvas
      ref="canvasEl"
      class="game-canvas block"
      tabindex="0"
      @pointerdown="focusCanvas"
      @contextmenu.prevent
    />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

const emit = defineEmits<{
  ready: [canvas: HTMLCanvasElement];
  resize: [width: number, height: number];
  unmount: [];
}>();

const containerRef = ref<HTMLElement | null>(null);
const canvasEl = ref<HTMLCanvasElement | null>(null);

let resizeObserver: ResizeObserver | null = null;
let rafMeasureId: number | null = null;
let lastWidth = 0;
let lastHeight = 0;

function focusCanvas(): void {
  canvasEl.value?.focus({ preventScroll: true });
}

function emitSizeIfValid(width: number, height: number): void {
  const w = Math.round(width);
  const h = Math.round(height);
  if (w <= 0 || h <= 0) return;
  if (w === lastWidth && h === lastHeight) return;

  lastWidth = w;
  lastHeight = h;
  emit('resize', w, h);
}

function measureAndEmit(): void {
  if (!containerRef.value) return;
  const rect = containerRef.value.getBoundingClientRect();
  emitSizeIfValid(rect.width, rect.height);
}

function scheduleMeasure(): void {
  if (typeof requestAnimationFrame === 'undefined') {
    measureAndEmit();
    return;
  }
  if (rafMeasureId !== null) return;
  rafMeasureId = requestAnimationFrame(() => {
    rafMeasureId = null;
    measureAndEmit();
  });
}

function cancelScheduledMeasure(): void {
  if (rafMeasureId !== null && typeof cancelAnimationFrame !== 'undefined') {
    cancelAnimationFrame(rafMeasureId);
    rafMeasureId = null;
  }
}

onMounted(() => {
  lastWidth = 0;
  lastHeight = 0;

  if (canvasEl.value) {
    emit('ready', canvasEl.value);
  }

  if (containerRef.value) {
    measureAndEmit();

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        scheduleMeasure();
      });
      resizeObserver.observe(containerRef.value);
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', scheduleMeasure, { passive: true });
    }
  }
});

onBeforeUnmount(() => {
  cancelScheduledMeasure();
  resizeObserver?.disconnect();
  resizeObserver = null;
  if (typeof window !== 'undefined') {
    window.removeEventListener('resize', scheduleMeasure);
  }
  lastWidth = 0;
  lastHeight = 0;
  emit('unmount');
});

defineExpose({
  focusCanvas,
});
</script>

<style scoped>
.canvas-wrapper {
  width: 100%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  background: #1b2232;
  box-sizing: border-box;
  user-select: none;
  -webkit-user-select: none;
}

.game-canvas {
  display: block;
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
  box-sizing: border-box;
  touch-action: none;
  outline: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
</style>
