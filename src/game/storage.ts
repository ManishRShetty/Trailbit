import { DlcPack, GameSettings, SaveState } from './types';

const LEGACY_STORAGE_KEY = 'trailbit_save_v1';
const WORLDS_STORAGE_KEY = 'trailbit_worlds_v1';
const SETTINGS_STORAGE_KEY = 'trailbit_settings_v1';
const DLC_STORAGE_KEY = 'trailbit_dlcs_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  cameraTilePx: 64,
  showLabels: true,
  showCoordinates: true,
  soundEnabled: true,
  defaultMode: 'survival',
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
    difficulty:
      parsed.difficulty === 'easy' ||
      parsed.difficulty === 'normal' ||
      parsed.difficulty === 'hard' ||
      parsed.difficulty === 'hardcore'
        ? parsed.difficulty
        : 'normal',
    playerX: parsed.playerX,
    playerY: parsed.playerY,
    playerHp: typeof parsed.playerHp === 'number' ? parsed.playerHp : 100,
    meatCount: typeof parsed.meatCount === 'number' ? parsed.meatCount : 0,
    woodCount: typeof parsed.woodCount === 'number' ? parsed.woodCount : 0,
    stoneCount: typeof parsed.stoneCount === 'number' ? parsed.stoneCount : 0,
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
    tribeAmbushTriggered: Boolean(parsed.tribeAmbushTriggered),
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
        parsed.cameraTilePx === 48 || parsed.cameraTilePx === 80
          ? parsed.cameraTilePx
          : 64,
      showLabels:
        typeof parsed.showLabels === 'boolean'
          ? parsed.showLabels
          : DEFAULT_SETTINGS.showLabels,
      showCoordinates:
        typeof parsed.showCoordinates === 'boolean'
          ? parsed.showCoordinates
          : DEFAULT_SETTINGS.showCoordinates,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_SETTINGS.soundEnabled,
      defaultMode:
        parsed.defaultMode === 'explorer' ? 'explorer' : 'survival',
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

export function clearAllWorlds(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(WORLDS_STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

const DEFAULT_DLC_PACKS: Omit<DlcPack, 'installed'>[] = [
  {
    id: 'core-16bit-pack',
    name: 'Core 16-Bit Textures',
    description: 'Built-in terrain, trees, player, tiger, and wooden UI sprites.',
    sizeBytes: 245760, // ~240 KB
  },
];

export function loadDlcPacks(): DlcPack[] {
  if (typeof window === 'undefined') {
    return DEFAULT_DLC_PACKS.map((p) => ({ ...p, installed: true }));
  }
  try {
    const raw = window.localStorage.getItem(DLC_STORAGE_KEY);
    const installedIds: string[] = raw ? JSON.parse(raw) : ['core-16bit-pack'];
    return DEFAULT_DLC_PACKS.map((p) => ({
      ...p,
      installed: installedIds.includes(p.id),
    }));
  } catch {
    return DEFAULT_DLC_PACKS.map((p) => ({ ...p, installed: true }));
  }
}

export function setDlcInstalled(dlcId: string, installed: boolean): DlcPack[] {
  const current = loadDlcPacks();
  const nextIds = current
    .filter((p) => (p.id === dlcId ? installed : p.installed))
    .map((p) => p.id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DLC_STORAGE_KEY, JSON.stringify(nextIds));
    } catch {
      // Ignore
    }
  }
  return loadDlcPacks();
}

export interface StorageBreakdown {
  worldsBytes: number;
  settingsBytes: number;
  dlcBytes: number;
  totalBytes: number;
  appQuotaBytes: number | null;
  appUsageBytes: number | null;
}

function byteSize(str: string | null): number {
  if (!str) return 0;
  return new Blob([str]).size;
}

export async function getStorageBreakdown(): Promise<StorageBreakdown> {
  if (typeof window === 'undefined') {
    return {
      worldsBytes: 0,
      settingsBytes: 0,
      dlcBytes: 0,
      totalBytes: 0,
      appQuotaBytes: null,
      appUsageBytes: null,
    };
  }
  const worldsBytes = byteSize(window.localStorage.getItem(WORLDS_STORAGE_KEY));
  const settingsBytes = byteSize(window.localStorage.getItem(SETTINGS_STORAGE_KEY));
  const dlcs = loadDlcPacks();
  const dlcBytes = dlcs
    .filter((d) => d.installed)
    .reduce((sum, d) => sum + d.sizeBytes, 0);

  let appQuotaBytes: number | null = null;
  let appUsageBytes: number | null = null;
  try {
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      appQuotaBytes = typeof est.quota === 'number' ? est.quota : null;
      appUsageBytes = typeof est.usage === 'number' ? est.usage : null;
    }
  } catch {
    // Ignore unsupported storage API
  }

  return {
    worldsBytes,
    settingsBytes,
    dlcBytes,
    totalBytes: worldsBytes + settingsBytes + dlcBytes,
    appQuotaBytes,
    appUsageBytes,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
