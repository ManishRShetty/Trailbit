import { SaveState } from './types';

const STORAGE_KEY = 'infiexplor_save_v1';

export function loadSaveState(): SaveState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    if (
      typeof parsed.seed === 'string' &&
      typeof parsed.playerX === 'number' &&
      typeof parsed.playerY === 'number' &&
      parsed.discoveries &&
      typeof parsed.discoveries === 'object'
    ) {
      return {
        seed: parsed.seed,
        playerX: parsed.playerX,
        playerY: parsed.playerY,
        discoveries: parsed.discoveries,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveGameState(state: SaveState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSaveState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
