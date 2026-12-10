import type { SupportedLocale } from '../composables/useGamealia';
import type { LocalizedText } from '../game/minerush/mineRushTypes';

export interface MineRushTranslations {
  pageTitle: string;
  gameTitle: string;
  superJump: string;
  pickaxe: string;
  jump: string;
  score: string;
  bestScore: string;
  crystals: string;
  time: string;
  world: string;
  level: string;
  lives: string;
  pause: string;
  resume: string;
  startGame: string;
  playAgain: string;
  restart: string;
  nextLevel: string;
  exit: string;
  victory: string;
  gameOver: string;
  levelComplete: string;
  moveLeft: string;
  moveRight: string;
  mine: string;
  controlsHint: string;
}

const DE: MineRushTranslations = {
  pageTitle: 'MineRush — 2D Mining & Platformer',
  gameTitle: 'MineRush',
  superJump: 'SUPERSPRUNG',
  pickaxe: 'SPITZHACKE',
  jump: 'SPRINGEN',
  score: 'Punkte',
  bestScore: 'Rekord',
  crystals: 'Kristalle',
  time: 'Zeit',
  world: 'Welt',
  level: 'Level',
  lives: 'Leben',
  pause: 'Pause',
  resume: 'Fortsetzen',
  startGame: 'Spiel starten',
  playAgain: 'Nochmal spielen',
  restart: 'Neu starten',
  nextLevel: 'Nächstes Level',
  exit: 'Beenden',
  victory: 'SIEG IN DER MINE',
  gameOver: 'GAME OVER',
  levelComplete: 'LEVEL GESCHAFFT',
  moveLeft: 'Nach links',
  moveRight: 'Nach rechts',
  mine: 'Abbauen',
  controlsHint:
    'Pfeile / WASD bewegen • Leertaste / W springen • J / Z / X Spitzhacke • Shift sprinten',
};

const EN: MineRushTranslations = {
  pageTitle: 'MineRush — 2D Mining & Platformer',
  gameTitle: 'MineRush',
  superJump: 'SUPER JUMP',
  pickaxe: 'PICKAXE',
  jump: 'JUMP',
  score: 'Score',
  bestScore: 'Best',
  crystals: 'Crystals',
  time: 'Time',
  world: 'World',
  level: 'Stage',
  lives: 'Lives',
  pause: 'Pause',
  resume: 'Resume',
  startGame: 'Start Adventure',
  playAgain: 'Play Again',
  restart: 'Restart Stage',
  nextLevel: 'Next Stage',
  exit: 'Exit',
  victory: 'MINE VICTORY',
  gameOver: 'GAME OVER',
  levelComplete: 'STAGE CLEAR',
  moveLeft: 'Move left',
  moveRight: 'Move right',
  mine: 'Mine',
  controlsHint: 'Arrows / WASD to move • Space / W to jump • J / Z / X pickaxe • Shift to sprint',
};

const ES: MineRushTranslations = {
  pageTitle: 'MineRush — 2D Mining & Platformer',
  gameTitle: 'MineRush',
  superJump: 'SUPER SALTO',
  pickaxe: 'PICO',
  jump: 'SALTAR',
  score: 'Puntos',
  bestScore: 'Récord',
  crystals: 'Cristales',
  time: 'Tiempo',
  world: 'Mundo',
  level: 'Nivel',
  lives: 'Vidas',
  pause: 'Pausar',
  resume: 'Continuar',
  startGame: 'Iniciar aventura',
  playAgain: 'Jugar de nuevo',
  restart: 'Reiniciar nivel',
  nextLevel: 'Siguiente nivel',
  exit: 'Salir',
  victory: 'VICTORIA EN LA MINA',
  gameOver: 'GAME OVER',
  levelComplete: 'NIVEL COMPLETADO',
  moveLeft: 'Mover a la izquierda',
  moveRight: 'Mover a la derecha',
  mine: 'Minar',
  controlsHint: 'Flechas / WASD mover • Espacio / W saltar • J / Z / X pico • Shift correr',
};

const PT: MineRushTranslations = {
  pageTitle: 'MineRush — 2D Mining & Platformer',
  gameTitle: 'MineRush',
  superJump: 'SUPER PULO',
  pickaxe: 'PICARETA',
  jump: 'PULAR',
  score: 'Pontos',
  bestScore: 'Recorde',
  crystals: 'Cristais',
  time: 'Tempo',
  world: 'Mundo',
  level: 'Fase',
  lives: 'Vidas',
  pause: 'Pausar',
  resume: 'Continuar',
  startGame: 'Iniciar aventura',
  playAgain: 'Jogar de novo',
  restart: 'Reiniciar fase',
  nextLevel: 'Próxima fase',
  exit: 'Sair',
  victory: 'VITÓRIA NA MINA',
  gameOver: 'GAME OVER',
  levelComplete: 'FASE CONCLUÍDA',
  moveLeft: 'Mover para a esquerda',
  moveRight: 'Mover para a direita',
  mine: 'Minerar',
  controlsHint: 'Setas / WASD mover • Espaço / W pular • J / Z / X picareta • Shift correr',
};

export const MINE_RUSH_TRANSLATIONS: Record<SupportedLocale, MineRushTranslations> = {
  de: DE,
  en: EN,
  es: ES,
  pt: PT,
};

export function getMineRushTranslations(locale?: SupportedLocale | null): MineRushTranslations {
  if (locale === 'de') return DE;
  if (locale === 'es') return ES;
  if (locale === 'pt') return PT;
  return EN;
}

export function resolveLocalizedText(
  value: LocalizedText | undefined,
  locale?: SupportedLocale | null,
  fallback = '',
): string {
  if (!value) return fallback;
  if (typeof value === 'string') return value;

  const activeLocale: SupportedLocale = locale ?? 'en';
  return value[activeLocale] ?? value.en ?? value.pt ?? value.es ?? value.de ?? fallback;
}
