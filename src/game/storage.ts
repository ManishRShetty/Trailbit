import { SaveState } from './types';

const STORAGE_KEY = 'trailbit_save_v1';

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
        mode: parsed.mode === 'survival' ? 'survival' : 'explorer',
        playerX: parsed.playerX,
        playerY: parsed.playerY,
        playerHp: typeof parsed.playerHp === 'number' ? parsed.playerHp : 100,
        meatCount: typeof parsed.meatCount === 'number' ? parsed.meatCount : 0,
        unlockedTools: Array.isArray(parsed.unlockedTools)
          ? parsed.unlockedTools
          : ['knife'],
        hasChoppedTree: Boolean(parsed.hasChoppedTree),
        hasHuntedSheep: Boolean(parsed.hasHuntedSheep),
        hasBed: Boolean(parsed.hasBed),
        respawnPoint:
          parsed.respawnPoint &&
          typeof parsed.respawnPoint.x === 'number' &&
          typeof parsed.respawnPoint.y === 'number'
            ? parsed.respawnPoint
            : null,
        tamedCompanions: Array.isArray(parsed.tamedCompanions)
          ? parsed.tamedCompanions
          : [],
        reserveCompanions: Array.isArray(parsed.reserveCompanions)
          ? parsed.reserveCompanions
          : [],
        collectedKeys: Array.isArray(parsed.collectedKeys)
          ? parsed.collectedKeys
          : [],
        hunterDefeated: Boolean(parsed.hunterDefeated),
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
