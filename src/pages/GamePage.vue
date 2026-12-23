<template>
  <div class="mine-rush-shell">
    <MineRushGame />
  </div>
</template>

<script setup lang="ts">
import MineRushGame from './MineRushGamePage.vue';
</script>

<style scoped>
.mine-rush-shell {
  width: 100%;
  height: 100dvh;
  max-height: 100dvh;
  overflow: hidden;
  background-color: #090d16;
  box-sizing: border-box;
}
</style>
