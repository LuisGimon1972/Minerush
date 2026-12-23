<template>
  <q-layout view="lHh Lpr lFf" :class="{ 'game-layout': isGameRoute }">
    <q-header v-if="!isGameRoute" elevated class="bg-primary text-white">
      <q-toolbar>
        <q-toolbar-title>{{ copy.gameTitle }}</q-toolbar-title>
        <div>Dev. Luis Manuel Gimón</div>
      </q-toolbar>
    </q-header>

    <q-page-container class="mine-rush-container" :class="{ 'game-page-container': isGameRoute }">
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useGamealia } from '../composables/useGamealia';
import { getMineRushTranslations } from '../i18n/mineRushTranslations';

const route = useRoute();
const gamealia = useGamealia();
const copy = computed(() => getMineRushTranslations(gamealia.locale.value));

const isGameRoute = computed(() => {
  if (route.meta?.isGame === true || route.meta?.hideHeader === true) return true;
  const path = route.path.toLowerCase();
  return path.includes('mine') || path.includes('rush') || path.includes('game');
});
</script>

<style scoped>
.mine-rush-container {
  overflow: hidden;
  min-height: 0;
  height: 100%;
  box-sizing: border-box;
}

.game-layout,
.game-page-container {
  height: 100dvh;
  max-height: 100dvh;
  overflow: hidden;
  box-sizing: border-box;
}
</style>
