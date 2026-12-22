import { GameSettings, SaveState } from './types';

const LEGACY_STORAGE_KEY = 'trailbit_save_v1';
const WORLDS_STORAGE_KEY = 'trailbit_worlds_v1';
const SETTINGS_STORAGE_KEY = 'trailbit_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  cameraTilePx: 48,
  showLabels: true,
  defaultMode: 'explorer',
  wsUrlOverride: '',
};

export function generateNumericSeed(): string {
  return String(Math.floor(1000000 + Math.random() * 9000000));
}

export function sanitizeNumericSeed(input: string): string {
  const digits = input.replace(/[^0-9]/g, '').slice(0, 12);
  return digits || '1048576';
}

function normalizeSave(parsed: Partial<SaveState>, fallbackId = 'world-1'): SaveState | null {
  if (
    typeof parsed.seed !== 'string' ||
    typeof parsed.playerX !== 'number' ||
    typeof parsed.playerY !== 'number' ||
    !parsed.discoveries ||
    typeof parsed.discoveries !== 'object'
  ) {
    return null;
  }

  return {
    id: typeof parsed.id === 'string' ? parsed.id : fallbackId,
    worldName:
      typeof parsed.worldName === 'string' && parsed.worldName.trim()
        ? parsed.worldName
        : `World #${parsed.seed}`,
    seed: sanitizeNumericSeed(parsed.seed),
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
    lastPlayedAt:
      typeof parsed.lastPlayedAt === 'number' ? parsed.lastPlayedAt : Date.now(),
  };
}

export function loadAllWorlds(): SaveState[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(WORLDS_STORAGE_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        const list = arr
          .map((item, idx) => normalizeSave(item, `world-${idx + 1}`))
          .filter((x): x is SaveState => x !== null)
          .sort((a, b) => b.lastPlayedAt - a.lastPlayedAt);
        return list;
      }
    }

    // Migrate legacy single-world save if present
    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacy = normalizeSave(JSON.parse(legacyRaw), 'world-1');
      if (legacy) {
        saveAllWorlds([legacy]);
        return [legacy];
      }
    }
    return [];
  } catch {
    return [];
  }
}

export function saveAllWorlds(worlds: SaveState[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WORLDS_STORAGE_KEY, JSON.stringify(worlds));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveWorldState(state: SaveState): void {
  const worlds = loadAllWorlds();
  const idx = worlds.findIndex((w) => w.id === state.id);
  const updated = { ...state, lastPlayedAt: Date.now() };
  if (idx >= 0) {
    worlds[idx] = updated;
  } else {
    worlds.unshift(updated);
  }
  saveAllWorlds(worlds);
}

export function deleteWorldState(worldId: string): SaveState[] {
  const next = loadAllWorlds().filter((w) => w.id !== worldId);
  saveAllWorlds(next);
  return next;
}

export function loadSettings(): GameSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      cameraTilePx:
        parsed.cameraTilePx === 40 || parsed.cameraTilePx === 56
          ? parsed.cameraTilePx
          : 48,
      showLabels:
        typeof parsed.showLabels === 'boolean'
          ? parsed.showLabels
          : DEFAULT_SETTINGS.showLabels,
      defaultMode: parsed.defaultMode === 'survival' ? 'survival' : 'explorer',
      wsUrlOverride:
        typeof parsed.wsUrlOverride === 'string' ? parsed.wsUrlOverride : '',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: GameSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}
