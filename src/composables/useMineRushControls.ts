import { onBeforeUnmount, onMounted, ref } from 'vue';
import type { PlayerInputState } from '../game/minerush/mineRushTypes';

export interface UseMineRushControlsOptions {
  onInputChange?: (partial: Partial<PlayerInputState>) => void;
  onTogglePause?: () => void;
  /** Se true, ArrowUp / KeyW também disparam pulo. Padrão: false. */
  upAlsoJumps?: boolean;
  /** Janela em ms para reter jumpJustPressed / attackJustPressed. */
  inputBufferMs?: number;
}

export type HorizontalDirection = 'left' | 'right';
export type VerticalDirection = 'up' | 'down';
export type DirectionInput = HorizontalDirection | VerticalDirection;

type ControlAction = DirectionInput | 'jump' | 'sprint' | 'attack' | 'pause';

const PREVENT_DEFAULT_CODES = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Space',
  'Enter',
]);

const PREVENT_DEFAULT_KEYS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  ' ',
  'Enter',
]);

function resolveControlAction(event: KeyboardEvent): ControlAction | null {
  switch (event.code) {
    case 'ArrowLeft':
    case 'KeyA':
      return 'left';
    case 'ArrowRight':
    case 'KeyD':
      return 'right';
    case 'ArrowUp':
    case 'KeyW':
      return 'up';
    case 'ArrowDown':
    case 'KeyS':
      return 'down';
    case 'Space':
      return 'jump';
    case 'ShiftLeft':
    case 'ShiftRight':
      return 'sprint';
    case 'KeyJ':
    case 'KeyZ':
    case 'KeyX':
    case 'Enter':
      return 'attack';
    case 'Escape':
    case 'KeyP':
      return 'pause';
    default:
      break;
  }

  const key = event.key.toLowerCase();
  if (event.key === 'ArrowLeft' || key === 'a') return 'left';
  if (event.key === 'ArrowRight' || key === 'd') return 'right';
  if (event.key === 'ArrowUp' || key === 'w') return 'up';
  if (event.key === 'ArrowDown' || key === 's') return 'down';
  if (event.key === ' ') return 'jump';
  if (event.key === 'Shift') return 'sprint';
  if (key === 'j' || key === 'z' || key === 'x' || key === 'enter') return 'attack';
  if (key === 'escape' || key === 'p') return 'pause';

  return null;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

export function useMineRushControls(options?: UseMineRushControlsOptions) {
  const onInputChange = options?.onInputChange;
  const onTogglePause = options?.onTogglePause;
  const upAlsoJumps = options?.upAlsoJumps ?? false;
  const inputBufferMs = Math.max(40, options?.inputBufferMs ?? 150);

  const leftPressed = ref(false);
  const rightPressed = ref(false);
  const upPressed = ref(false);
  const downPressed = ref(false);
  const spaceJumpPressed = ref(false);
  const upJumpPressed = ref(false);
  const jumpPressed = ref(false);
  const sprintPressed = ref(false);
  const attackPressed = ref(false);

  const horizontalStack: HorizontalDirection[] = [];
  const verticalStack: VerticalDirection[] = [];

  let jumpBufferTimer: number | null = null;
  let attackBufferTimer: number | null = null;

  function emitInput(partial: Partial<PlayerInputState>): void {
    onInputChange?.(partial);
  }

  function clearJumpBuffer(): void {
    if (jumpBufferTimer !== null) {
      window.clearTimeout(jumpBufferTimer);
      jumpBufferTimer = null;
    }
  }

  function clearAttackBuffer(): void {
    if (attackBufferTimer !== null) {
      window.clearTimeout(attackBufferTimer);
      attackBufferTimer = null;
    }
  }

  function updateDirectionStack(
    stack: DirectionInput[],
    dir: DirectionInput,
    active: boolean,
  ): void {
    const existingIndex = stack.indexOf(dir);
    if (existingIndex !== -1) {
      stack.splice(existingIndex, 1);
    }
    if (active) {
      stack.push(dir);
    }
  }

  function computeHorizontalAxis(): -1 | 0 | 1 {
    const activeDir = horizontalStack[horizontalStack.length - 1];
    if (activeDir === 'right' && rightPressed.value) return 1;
    if (activeDir === 'left' && leftPressed.value) return -1;
    if (rightPressed.value && !leftPressed.value) return 1;
    if (leftPressed.value && !rightPressed.value) return -1;
    return 0;
  }

  function computeVerticalAxis(): -1 | 0 | 1 {
    const activeDir = verticalStack[verticalStack.length - 1];
    if (activeDir === 'down' && downPressed.value) return 1;
    if (activeDir === 'up' && upPressed.value) return -1;
    if (downPressed.value && !upPressed.value) return 1;
    if (upPressed.value && !downPressed.value) return -1;
    return 0;
  }

  function recomputeAxes(): void {
    emitInput({
      moveX: computeHorizontalAxis(),
      moveY: computeVerticalAxis(),
      sprint: sprintPressed.value,
      jumpHeld: jumpPressed.value,
    });
  }

  function syncJumpState(active: boolean): void {
    const risingEdge = active && !jumpPressed.value;
    jumpPressed.value = active;

    if (risingEdge) {
      clearJumpBuffer();
      emitInput({
        jumpHeld: true,
        jumpJustPressed: true,
      });

      jumpBufferTimer = window.setTimeout(() => {
        jumpBufferTimer = null;
        emitInput({ jumpJustPressed: false });
      }, inputBufferMs);
      return;
    }

    if (!active) {
      clearJumpBuffer();
    }

    emitInput({
      jumpHeld: active,
      ...(!active ? { jumpJustPressed: false } : {}),
    });
  }

  function setDirection(dir: DirectionInput, active: boolean): void {
    if (dir === 'left') {
      leftPressed.value = active;
      updateDirectionStack(horizontalStack, dir, active);
    } else if (dir === 'right') {
      rightPressed.value = active;
      updateDirectionStack(horizontalStack, dir, active);
    } else if (dir === 'up') {
      upPressed.value = active;
      updateDirectionStack(verticalStack, dir, active);
    } else if (dir === 'down') {
      downPressed.value = active;
      updateDirectionStack(verticalStack, dir, active);
    }
    recomputeAxes();
  }

  function setUpJump(active: boolean): void {
    if (!upAlsoJumps) return;
    upJumpPressed.value = active;
    syncJumpState(spaceJumpPressed.value || upJumpPressed.value);
  }

  function setJump(active: boolean): void {
    spaceJumpPressed.value = active;
    syncJumpState(spaceJumpPressed.value || upJumpPressed.value);
  }

  function setSprint(active: boolean): void {
    sprintPressed.value = active;
    emitInput({ sprint: active });
  }

  function triggerAttack(active: boolean): void {
    const risingEdge = active && !attackPressed.value;
    attackPressed.value = active;

    if (risingEdge) {
      clearAttackBuffer();
      emitInput({ attackJustPressed: true });

      attackBufferTimer = window.setTimeout(() => {
        attackBufferTimer = null;
        emitInput({ attackJustPressed: false });
      }, inputBufferMs);
      return;
    }

    if (!active) {
      clearAttackBuffer();
      emitInput({ attackJustPressed: false });
    }
  }

  function handleKeyDown(event: KeyboardEvent): void {
    if (isEditableTarget(event.target)) return;

    if (PREVENT_DEFAULT_CODES.has(event.code) || PREVENT_DEFAULT_KEYS.has(event.key)) {
      event.preventDefault();
    }

    if (event.repeat) return;

    const action = resolveControlAction(event);
    if (!action) return;

    if (action === 'left' || action === 'right' || action === 'up' || action === 'down') {
      setDirection(action, true);
      if (action === 'up') {
        setUpJump(true);
      }
    } else if (action === 'jump') {
      setJump(true);
    } else if (action === 'sprint') {
      setSprint(true);
    } else if (action === 'attack') {
      triggerAttack(true);
    } else if (action === 'pause') {
      onTogglePause?.();
    }
  }

  function handleKeyUp(event: KeyboardEvent): void {
    if (isEditableTarget(event.target)) return;

    if (PREVENT_DEFAULT_CODES.has(event.code) || PREVENT_DEFAULT_KEYS.has(event.key)) {
      event.preventDefault();
    }

    const action = resolveControlAction(event);
    if (!action) return;

    if (action === 'left' || action === 'right' || action === 'up' || action === 'down') {
      setDirection(action, false);
      if (action === 'up') {
        setUpJump(false);
      }
    } else if (action === 'jump') {
      setJump(false);
    } else if (action === 'sprint') {
      setSprint(false);
    } else if (action === 'attack') {
      triggerAttack(false);
    }
  }

  function resetAllInputs(): void {
    clearJumpBuffer();
    clearAttackBuffer();
    horizontalStack.length = 0;
    verticalStack.length = 0;
    leftPressed.value = false;
    rightPressed.value = false;
    upPressed.value = false;
    downPressed.value = false;
    spaceJumpPressed.value = false;
    upJumpPressed.value = false;
    jumpPressed.value = false;
    sprintPressed.value = false;
    attackPressed.value = false;
    emitInput({
      moveX: 0,
      moveY: 0,
      jumpHeld: false,
      jumpJustPressed: false,
      sprint: false,
      attackJustPressed: false,
    });
  }

  function handleVisibilityChange(): void {
    if (document.hidden) {
      resetAllInputs();
    }
  }

  onMounted(() => {
    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp, { passive: false });
    window.addEventListener('blur', resetAllInputs);
    document.addEventListener('visibilitychange', handleVisibilityChange);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
    window.removeEventListener('blur', resetAllInputs);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    resetAllInputs();
  });

  return {
    leftPressed,
    rightPressed,
    upPressed,
    downPressed,
    jumpPressed,
    sprintPressed,
    attackPressed,
    setDirection,
    setJump,
    setSprint,
    triggerAttack,
    resetAllInputs,
  };
}
