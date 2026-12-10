<template>
  <q-layout view="lHh Lpr lFf">
    <q-header elevated class="bg-primary text-white">
      <q-toolbar>
        <q-toolbar-title>{{ copy.gameTitle }}</q-toolbar-title>
        <div>Dev. Luis Manuel Gimón</div>
      </q-toolbar>
    </q-header>

    <q-page-container class="mine-rush-container">
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useGamealia } from '../composables/useGamealia';
import { getMineRushTranslations } from '../i18n/mineRushTranslations';

const gamealia = useGamealia();
const copy = computed(() => getMineRushTranslations(gamealia.locale.value));
</script>

<style scoped>
.mine-rush-container {
  overflow: hidden;
  min-height: 100%;
  height: 100%;
}
</style>
