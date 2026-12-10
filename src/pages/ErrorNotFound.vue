<template>
  <div class="error-not-found fullscreen text-white text-center q-pa-md flex flex-center">
    <div>
      <div class="error-code text-weight-bold text-amber-4">404</div>

      <div class="text-h5 text-grey-4 q-mt-sm">
        {{ copy.message }}
      </div>

      <q-btn
        type="button"
        class="q-mt-xl"
        unelevated
        color="amber-6"
        text-color="black"
        :label="copy.backHome"
        no-caps
        @click="goHome"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { type SupportedLocale, useGamealia } from '../composables/useGamealia';

defineOptions({
  name: 'ErrorNotFound',
});

interface ErrorNotFoundCopy {
  message: string;
  backHome: string;
}

const ERROR_COPY: Record<SupportedLocale, ErrorNotFoundCopy> = {
  de: {
    message: 'Hoppla. In diesem Stollen wurde nichts gefunden...',
    backHome: 'Zurück zum Start',
  },
  en: {
    message: 'Oops. Nothing found in this shaft...',
    backHome: 'Back to Start',
  },
  es: {
    message: 'Ups. No se encontró nada en esta galería...',
    backHome: 'Volver al Inicio',
  },
  pt: {
    message: 'Ops. Nada encontrado nesta galeria...',
    backHome: 'Voltar ao Início',
  },
};

const router = useRouter();
const gamealia = useGamealia();

const copy = computed(() => ERROR_COPY[gamealia.locale.value]);

function goHome(): void {
  void router.push('/').catch(() => {
    // Ignora navegação redundante ou cancelada no router
  });
}
</script>

<style scoped>
.error-not-found {
  background: radial-gradient(circle at top, #0f172a, #060913 75%);
}

.error-code {
  font-size: clamp(5rem, 22vw, 14rem);
  line-height: 1;
}
</style>
