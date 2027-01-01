'use client';

import Image from 'next/image';
import React, { useEffect, useState } from 'react';
import {
  formatBytes,
  generateNumericSeed,
  getStorageBreakdown,
  loadDlcPacks,
  sanitizeNumericSeed,
  setDlcInstalled,
  StorageBreakdown,
} from '@/game/storage';
import { DlcPack, GameMode, GameSettings, SaveState } from '@/game/types';
import {
  APP_VERSION,
  checkForUpdates,
  UpdateCheckResult,
} from '@/game/updater';

interface GameLauncherProps {
  worlds: SaveState[];
  settings: GameSettings;
  isNativeApp: boolean;
  onPlayWorld: (world: SaveState) => void;
  onCreateWorld: (name: string, numericSeed: string, mode: GameMode) => void;
  onDeleteWorld: (worldId: string) => void;
  onClearAllWorlds: () => void;
  onJoinMultiplayer: (
    roomCode: string,
    numericSeed: string,
    name: string,
    wsUrlOverride?: string
  ) => void;
  onUpdateSettings: (next: GameSettings) => void;
}

export function GameLauncher({
  worlds,
  settings,
  isNativeApp,
  onPlayWorld,
  onCreateWorld,
  onDeleteWorld,
  onClearAllWorlds,
  onJoinMultiplayer,
  onUpdateSettings,
}: GameLauncherProps) {
  const [tab, setTab] = useState<'worlds' | 'multiplayer' | 'settings'>('worlds');
  const [worldName, setWorldName] = useState('');
  const [seedInput, setSeedInput] = useState(() => generateNumericSeed());
  const [newMode, setNewMode] = useState<GameMode>(settings.defaultMode);

  const [mpName, setMpName] = useState('Explorer');
  const [mpRoom, setMpRoom] = useState('public');
  const [mpSeed, setMpSeed] = useState(() => generateNumericSeed());
  const [lanHost, setLanHost] = useState(settings.wsUrlOverride || '');

  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [storageInfo, setStorageInfo] = useState<StorageBreakdown | null>(null);
  const [dlcPacks, setDlcPacks] = useState<DlcPack[]>([]);

  useEffect(() => {
    let active = true;
    checkForUpdates().then((res) => {
      if (active) setUpdateInfo(res);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (tab !== 'settings') return;
    let active = true;
    const rafId = requestAnimationFrame(() => {
      setDlcPacks(loadDlcPacks());
    });
    getStorageBreakdown().then((res) => {
      if (active) setStorageInfo(res);
    });
    return () => {
      active = false;
      cancelAnimationFrame(rafId);
    };
  }, [tab, worlds.length]);

  const handleManualUpdateCheck = async () => {
    setCheckingUpdate(true);
    const res = await checkForUpdates();
    setUpdateInfo(res);
    setCheckingUpdate(false);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericSeed = sanitizeNumericSeed(seedInput);
    const cleanName = worldName.trim() || `World #${numericSeed}`;
    onCreateWorld(cleanName, numericSeed, newMode);
  };

  const normalizeWsUrl = (raw: string): string => {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('ws://') || trimmed.startsWith('wss://')) {
      return trimmed;
    }
    return trimmed.includes(':') ? `ws://${trimmed}` : `ws://${trimmed}:3001`;
  };

  const handleJoinMpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedWs = normalizeWsUrl(lanHost);
    if (normalizedWs !== (settings.wsUrlOverride || '')) {
      onUpdateSettings({ ...settings, wsUrlOverride: normalizedWs });
    }
    onJoinMultiplayer(
      mpRoom.trim() || 'public',
      sanitizeNumericSeed(mpSeed),
      mpName.trim() || 'Explorer',
      normalizedWs
    );
  };

  return (
    <div className="flex min-h-dvh w-screen items-center justify-center bg-[radial-gradient(circle_at_top,_#1e293b,_#020617)] p-4 text-slate-100">
      <div className="w-full max-w-2xl rounded-3xl border border-white/15 bg-slate-900/90 p-6 shadow-2xl backdrop-blur-md">
        {/* Launcher Header */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <Image
              src="/trailbitlogo.png"
              alt="Trailbit Logo"
              width={52}
              height={52}
              unoptimized
              className="rounded-xl drop-shadow-lg"
            />
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-white">
                Trailbit Launcher
              </h1>
              <p className="text-xs text-slate-400">
                Infinite 2D Explorer &amp; Survival • v{APP_VERSION}
                <span className="ml-1.5 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                  by No Park
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleManualUpdateCheck}
            disabled={checkingUpdate}
            className="rounded-xl border border-white/10 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-50"
          >
            {checkingUpdate ? 'Checking...' : 'Check for Updates'}
          </button>
        </div>

        {/* Update Banner */}
        {updateInfo?.hasUpdate && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/40 bg-amber-500/15 p-3.5">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                New Update Available: v{updateInfo.latestVersion}
              </div>
              {updateInfo.releaseNotes && (
                <p className="mt-0.5 text-xs text-amber-100/90">
                  {updateInfo.releaseNotes}
                </p>
              )}
            </div>
            <a
              href={updateInfo.downloadUrl || '#'}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              Download Update
            </a>
          </div>
        )}

        {updateInfo && !updateInfo.hasUpdate && (
          <div className="mb-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-[11px] text-emerald-300">
            ✓ Trailbit is up to date (v{updateInfo.currentVersion})
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="mb-4 flex gap-2">
          {(
            [
              { id: 'worlds', label: '🌍 Worlds' },
              { id: 'multiplayer', label: '🌐 Join Friend' },
              { id: 'settings', label: '⚙️ Settings' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
                tab === t.id
                  ? 'bg-indigo-600 text-white shadow'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Worlds */}
        {tab === 'worlds' && (
          <div className="flex flex-col gap-4">
            {/* Create New World */}
            <form
              onSubmit={handleCreateSubmit}
              className="rounded-2xl border border-white/10 bg-slate-950/60 p-4"
            >
              <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-indigo-300">
                Create New World
              </h2>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={worldName}
                  onChange={(e) => setWorldName(e.target.value)}
                  placeholder="World name (optional)..."
                  className="rounded-xl bg-slate-800 px-3 py-2 text-xs text-white placeholder-slate-400 outline-none focus:ring-1 focus:ring-indigo-400"
                />
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={seedInput}
                    onChange={(e) =>
                      setSeedInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 12))
                    }
                    placeholder="Numeric seed..."
                    className="flex-1 rounded-xl bg-slate-800 px-3 py-2 font-mono text-xs text-white placeholder-slate-400 outline-none focus:ring-1 focus:ring-indigo-400"
                  />
                  <button
                    type="button"
                    onClick={() => setSeedInput(generateNumericSeed())}
                    title="Randomize Numeric Seed"
                    className="rounded-xl bg-slate-800 px-3 py-2 text-xs hover:bg-slate-700"
                  >
                    🎲
                  </button>
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {(['explorer', 'survival', 'zoo'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setNewMode(m)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition ${
                        newMode === m
                          ? m === 'survival'
                            ? 'bg-rose-600 text-white'
                            : m === 'zoo'
                            ? 'bg-amber-600 text-white'
                            : 'bg-sky-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {m === 'zoo' ? '🦁 Zoo' : m}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  Create &amp; Play ▶
                </button>
              </div>
            </form>

            {/* Saved Worlds */}
            <div>
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                Saved Worlds ({worlds.length})
              </h2>
              {worlds.length === 0 ? (
                <p className="rounded-2xl border border-white/5 bg-slate-950/40 p-4 text-center text-xs text-slate-500">
                  No saved worlds yet. Create your first world above!
                </p>
              ) : (
                <div className="flex max-h-56 flex-col gap-2 overflow-y-auto pr-1">
                  {worlds.map((w) => (
                    <div
                      key={w.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-slate-800/60 px-4 py-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">
                            {w.worldName}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                              w.mode === 'survival'
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-sky-500/20 text-sky-300'
                            }`}
                          >
                            {w.mode}
                          </span>
                        </div>
                        <div className="mt-0.5 flex gap-3 font-mono text-[11px] text-slate-400">
                          <span>Seed: {w.seed}</span>
                          <span>Keys: {w.collectedKeys.length}/6</span>
                          <span>Squad: {w.tamedCompanions.length}/6</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onDeleteWorld(w.id)}
                          className="rounded-lg bg-slate-900/80 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-950"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => onPlayWorld(w)}
                          className="rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-indigo-500"
                        >
                          Play ▶
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Join Friend Multiplayer */}
        {tab === 'multiplayer' && !isNativeApp && (
          <div className="rounded-2xl border border-amber-400/30 bg-slate-950/60 p-5 text-center">
            <div className="text-sm font-bold text-amber-300">
              Desktop &amp; Mobile App Exclusive
            </div>
            <p className="mt-1.5 text-xs text-slate-300">
              Live Multiplayer, Global Chat, and Friend Squad Battles are available in the{' '}
              <strong>Trailbit Desktop (.exe)</strong> and{' '}
              <strong>Mobile (.apk)</strong> apps. The web version runs in Single-Player mode.
            </p>
          </div>
        )}

        {tab === 'multiplayer' && isNativeApp && (
          <form
            onSubmit={handleJoinMpSubmit}
            className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-950/60 p-4"
          >
            <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Connect to a Friend&apos;s World
            </h2>
            <div className="grid gap-2 sm:grid-cols-3">
              <input
                type="text"
                value={mpName}
                onChange={(e) => setMpName(e.target.value)}
                placeholder="Username..."
                className="rounded-xl bg-slate-800 px-3 py-2 text-xs text-white placeholder-slate-400 outline-none focus:ring-1 focus:ring-indigo-400"
              />
              <input
                type="text"
                value={mpRoom}
                onChange={(e) => setMpRoom(e.target.value)}
                placeholder="Room code..."
                className="rounded-xl bg-slate-800 px-3 py-2 text-xs text-white placeholder-slate-400 outline-none focus:ring-1 focus:ring-indigo-400"
              />
              <input
                type="text"
                inputMode="numeric"
                value={mpSeed}
                onChange={(e) =>
                  setMpSeed(e.target.value.replace(/[^0-9]/g, '').slice(0, 12))
                }
                placeholder="Numeric seed..."
                className="rounded-xl bg-slate-800 px-3 py-2 font-mono text-xs text-white placeholder-slate-400 outline-none focus:ring-1 focus:ring-indigo-400"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-slate-300">
                LAN Host IP / Server URL (same Wi-Fi)
              </label>
              <input
                type="text"
                value={lanHost}
                onChange={(e) => setLanHost(e.target.value)}
                placeholder="e.g. 192.168.1.15 (blank = localhost)"
                className="rounded-xl bg-slate-800 px-3 py-2 font-mono text-xs text-white placeholder-slate-400 outline-none focus:ring-1 focus:ring-emerald-400"
              />
              <span className="text-[10px] text-slate-400">
                Host PC runs <code className="text-emerald-300">node server/ws-server.mjs</code> — friends on the same Wi-Fi enter that PC&apos;s IPv4 address.
              </span>
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-500"
            >
              Join Room &amp; Play ▶
            </button>
          </form>
        )}

        {/* Tab 3: Settings */}
        {tab === 'settings' && (
          <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-950/60 p-4 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-bold text-white">Camera Zoom</div>
                <div className="text-[11px] text-slate-400">
                  Adjust tile size on screen
                </div>
              </div>
              <div className="flex gap-1.5">
                {(
                  [
                    { px: 48, label: 'Far' },
                    { px: 64, label: 'Cozy' },
                    { px: 80, label: 'Close' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.px}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, cameraTilePx: opt.px })
                    }
                    className={`rounded-lg px-2.5 py-1.5 font-semibold ${
                      settings.cameraTilePx === opt.px
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="font-bold text-white">Default Game Mode</div>
                <div className="text-[11px] text-slate-400">
                  Used when creating new worlds
                </div>
              </div>
              <div className="flex gap-1.5">
                {(['explorer', 'survival', 'zoo'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, defaultMode: m })
                    }
                    className={`rounded-lg px-2.5 py-1.5 font-semibold capitalize ${
                      settings.defaultMode === m
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="font-bold text-white">Sound Effects</div>
                <div className="text-[11px] text-slate-400">
                  16-bit retro SFX for hits, chopping, mining &amp; taming
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    soundEnabled: !settings.soundEnabled,
                  })
                }
                className="rounded-lg bg-slate-800 px-3 py-1.5 font-semibold text-slate-200 hover:bg-slate-700"
              >
                {settings.soundEnabled ? 'On' : 'Off'}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="font-bold text-white">Placeholder Labels</div>
                <div className="text-[11px] text-slate-400">
                  Show text tags on untextured placeholders
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    showLabels: !settings.showLabels,
                  })
                }
                className="rounded-lg bg-slate-800 px-3 py-1.5 font-semibold text-slate-200 hover:bg-slate-700"
              >
                {settings.showLabels ? 'On' : 'Off'}
              </button>
            </div>

            <div className="flex flex-col gap-1 pt-1">
              <label className="font-bold text-white">
                Multiplayer WebSocket Server URL (Optional)
              </label>
              <input
                type="text"
                value={settings.wsUrlOverride}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    wsUrlOverride: e.target.value,
                  })
                }
                placeholder="e.g. wss://trailbit-ws.onrender.com (blank = localhost:3001)"
                className="rounded-xl bg-slate-800 px-3 py-2 font-mono text-xs text-white placeholder-slate-500 outline-none focus:ring-1 focus:ring-indigo-400"
              />
            </div>

            {/* Storage Used & DLC Manager */}
            <div className="mt-2 border-t border-white/10 pt-3">
              <div className="mb-2 flex items-center justify-between">
                <div className="font-bold text-white">Storage &amp; DLC Packs</div>
                <span className="font-mono text-[11px] text-indigo-300">
                  Used: {storageInfo ? formatBytes(storageInfo.totalBytes) : '...'}
                  {storageInfo?.appQuotaBytes
                    ? ` / ${formatBytes(storageInfo.appQuotaBytes)}`
                    : ''}
                </span>
              </div>

              {storageInfo && (
                <div className="mb-2.5 grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-slate-900/70 p-2.5 text-[11px]">
                  <div>
                    <div className="text-slate-400">Saved Worlds ({worlds.length})</div>
                    <div className="font-mono font-bold text-white">
                      {formatBytes(storageInfo.worldsBytes)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Settings</div>
                    <div className="font-mono font-bold text-white">
                      {formatBytes(storageInfo.settingsBytes)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Installed DLCs</div>
                    <div className="font-mono font-bold text-white">
                      {formatBytes(storageInfo.dlcBytes)}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                {dlcPacks.map((dlc) => (
                  <div
                    key={dlc.id}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2"
                  >
                    <div>
                      <div className="font-bold text-white">
                        {dlc.name}{' '}
                        <span className="font-mono text-[10px] text-slate-400">
                          ({formatBytes(dlc.sizeBytes)})
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {dlc.description}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = setDlcInstalled(dlc.id, !dlc.installed);
                        setDlcPacks(next);
                        getStorageBreakdown().then(setStorageInfo);
                      }}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                        dlc.installed
                          ? 'bg-rose-950 text-rose-300 hover:bg-rose-900'
                          : 'bg-emerald-700 text-white hover:bg-emerald-600'
                      }`}
                    >
                      {dlc.installed ? 'Remove' : 'Install'}
                    </button>
                  </div>
                ))}
              </div>

              {worlds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onClearAllWorlds();
                    getStorageBreakdown().then(setStorageInfo);
                  }}
                  className="mt-2.5 w-full rounded-xl border border-rose-500/30 bg-rose-950/60 py-1.5 text-[11px] font-bold text-rose-200 hover:bg-rose-900/70"
                >
                  Clear All Saved Worlds ({worlds.length})
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
