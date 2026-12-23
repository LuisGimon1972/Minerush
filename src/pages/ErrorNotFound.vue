<template>
  <div class="error-not-found fullscreen text-white text-center q-pa-md flex flex-center">
    <div>
      <div class="error-code text-weight-bold text-amber-4">404</div>

      <div class="text-h6 text-sm-h5 text-grey-4 q-mt-sm">
        {{ copy.message }}
      </div>

      <q-btn
        type="button"
        class="q-mt-lg error-btn text-weight-bold"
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

const copy = computed(() => ERROR_COPY[gamealia.locale.value] ?? ERROR_COPY.es);

function goHome(): void {
  void router.replace('/').catch(() => {
    // Ignora navegação redundante ou cancelada no router
  });
}
</script>

<style scoped>
.error-not-found {
  background: radial-gradient(circle at top, #0f172a, #060913 75%);
  overflow: hidden;
  -webkit-tap-highlight-color: transparent;
}

.error-code {
  font-size: clamp(4.5rem, 20vh, 13rem);
  line-height: 1;
}

.error-btn {
  min-height: 44px;
  padding: 0 24px;
  touch-action: manipulation;
}
</style>