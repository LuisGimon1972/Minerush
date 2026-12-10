import { computed, ref } from 'vue';
import type { GamePhase } from '../game/minerush/mineRushTypes';

export type SupportedLocale = 'de' | 'en' | 'es' | 'pt';

export interface GamealiaMuteHandlers {
  onMute?: () => void;
  onUnmute?: () => void;
}

interface GamealiaInitPayload {
  locale?: unknown;
  lang?: unknown;
  language?: unknown;
}

type GamealiaInitResult = GamealiaInitPayload | string | null | undefined;

interface GamealiaClient {
  init: () => Promise<GamealiaInitResult>;
  on?: (event: string, cb: (payload?: unknown) => void) => void;
  game?: {
    loadingStop?: () => void;
    gameplayStart?: () => void;
    gameplayStop?: () => void;
  };
}

declare global {
  interface Window {
    Gamealia?: GamealiaClient;
  }
}

const LOCALE_EVENTS = ['localeChange', 'languageChange', 'langChange'] as const;

export function normalizeGamealiaLocale(raw?: unknown): SupportedLocale {
  if (typeof raw !== 'string') return 'en';

  const value = raw.trim().toLowerCase();
  if (!value) return 'en';
  if (value.startsWith('de')) return 'de';
  if (value.startsWith('en')) return 'en';
  if (value.startsWith('es')) return 'es';
  if (value.startsWith('pt')) return 'pt';

  return 'en';
}

function extractLocaleFromPayload(payload: unknown): string | undefined {
  if (typeof payload === 'string') {
    return payload;
  }

  if (payload && typeof payload === 'object') {
    const record = payload as GamealiaInitPayload;
    for (const key of ['locale', 'lang', 'language'] as const) {
      const candidate = record[key];
      if (typeof candidate === 'string' && candidate.trim()) {
        return candidate;
      }
    }
  }

  return undefined;
}

function detectInitialLocale(): SupportedLocale {
  if (typeof window !== 'undefined') {
    try {
      const queryLang = new URLSearchParams(window.location.search).get('lang');
      if (queryLang && queryLang.trim()) {
        return normalizeGamealiaLocale(queryLang);
      }
    } catch {
      // Ignora falhas de acesso à URL em ambientes restritos
    }
  }

  return 'en';
}

const localeRef = ref<SupportedLocale>(detectInitialLocale());
const loadingStoppedRef = ref(false);
const gameplayActiveRef = ref(false);
const muteHandlersRef = ref<GamealiaMuteHandlers>({});

let initPromise: Promise<SupportedLocale> | null = null;
let boundSdkRef: GamealiaClient | null = null;

function syncDocumentLang(lang: SupportedLocale): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
}

function getGamealiaSdk(): GamealiaClient | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.Gamealia;
}

function safelyInvokeGameHook(hook: (() => void) | undefined): void {
  if (typeof hook !== 'function') return;
  try {
    hook();
  } catch {
    // Evita que falhas do SDK interrompam o ciclo do jogo
  }
}

// Garante que o atributo <html lang> já reflita o idioma inicial ao carregar o módulo
syncDocumentLang(localeRef.value);

export function useGamealia(muteHandlers?: GamealiaMuteHandlers) {
  if (muteHandlers) {
    muteHandlersRef.value = {
      ...muteHandlersRef.value,
      ...muteHandlers,
    };
  }

  const locale = computed<SupportedLocale>(() => localeRef.value);

  function setLanguage(rawLocale?: unknown): SupportedLocale {
    const resolved = normalizeGamealiaLocale(rawLocale);
    localeRef.value = resolved;
    syncDocumentLang(resolved);
    return resolved;
  }

  function bindSdkListeners(sdk: GamealiaClient | undefined = getGamealiaSdk()): void {
    if (!sdk?.on || boundSdkRef === sdk) return;

    boundSdkRef = sdk;
    syncDocumentLang(localeRef.value);

    const handleLocalePayload = (payload: unknown) => {
      const extracted = extractLocaleFromPayload(payload);
      if (extracted) {
        setLanguage(extracted);
      }
    };

    for (const eventName of LOCALE_EVENTS) {
      sdk.on(eventName, handleLocalePayload);
    }

    sdk.on('mute', () => {
      muteHandlersRef.value.onMute?.();
    });

    sdk.on('unmute', () => {
      muteHandlersRef.value.onUnmute?.();
    });
  }

  function init(): Promise<SupportedLocale> {
    if (initPromise) return initPromise;

    const initialSdk = getGamealiaSdk();
    bindSdkListeners(initialSdk);

    if (!initialSdk || typeof initialSdk.init !== 'function') {
      initPromise = Promise.resolve(localeRef.value);
      return initPromise;
    }

    initPromise = initialSdk
      .init()
      .then((result) => {
        const currentSdk = getGamealiaSdk() ?? initialSdk;
        bindSdkListeners(currentSdk);

        const extracted = extractLocaleFromPayload(result);
        if (extracted) {
          return setLanguage(extracted);
        }

        return localeRef.value;
      })
      .catch(() => {
        bindSdkListeners(getGamealiaSdk());
        return localeRef.value;
      });

    return initPromise;
  }

  function loadingStop(): void {
    if (loadingStoppedRef.value) return;
    loadingStoppedRef.value = true;
    safelyInvokeGameHook(getGamealiaSdk()?.game?.loadingStop);
  }

  function gameplayStart(): void {
    if (gameplayActiveRef.value) return;
    gameplayActiveRef.value = true;
    safelyInvokeGameHook(getGamealiaSdk()?.game?.gameplayStart);
  }

  function gameplayStop(): void {
    if (!gameplayActiveRef.value) return;
    gameplayActiveRef.value = false;
    safelyInvokeGameHook(getGamealiaSdk()?.game?.gameplayStop);
  }

  function syncPhase(phase: GamePhase): void {
    if (phase === 'playing') {
      gameplayStart();
    } else {
      gameplayStop();
    }
  }

  return {
    locale,
    setLanguage,
    init,
    loadingStop,
    gameplayStart,
    gameplayStop,
    syncPhase,
  };
}