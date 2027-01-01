'use client';

import Image from 'next/image';
import React, { useEffect, useState } from 'react';
import {
  Compass,
  DiceFive,
  GearSix,
  GlobeHemisphereWest,
  MapPin,
  Play,
  Sword,
  UsersThree,
  X,
} from '@phosphor-icons/react';
import {
  formatBytes,
  generateNumericSeed,
  getStorageBreakdown,
  loadDlcPacks,
  sanitizeNumericSeed,
  setDlcInstalled,
  StorageBreakdown,
} from '@/game/storage';
import { DifficultyMode, DlcPack, GameMode, GameSettings, SaveState } from '@/game/types';
import {
  checkForUpdates,
  UpdateCheckResult,
} from '@/game/updater';

interface GameLauncherProps {
  worlds: SaveState[];
  settings: GameSettings;
  isNativeApp: boolean;
  onPlayWorld: (world: SaveState) => void;
  onCreateWorld: (
    name: string,
    numericSeed: string,
    mode: GameMode,
    difficulty: DifficultyMode
  ) => void;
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
  const [tab, setTab] = useState<'worlds' | 'multiplayer'>('worlds');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [worldName, setWorldName] = useState('');
  const [seedInput, setSeedInput] = useState(() => generateNumericSeed());
  const [newMode, setNewMode] = useState<GameMode>(settings.defaultMode);
  const [newDifficulty, setNewDifficulty] = useState<DifficultyMode>('normal');
  const [showCoords, setShowCoords] = useState(settings.showCoordinates !== false);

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
    if (!settingsOpen) return;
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
  }, [settingsOpen, worlds.length]);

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
    if ((settings.showCoordinates !== false) !== showCoords) {
      onUpdateSettings({ ...settings, showCoordinates: showCoords });
    }
    setCreateOpen(false);
    onCreateWorld(cleanName, numericSeed, newMode, newDifficulty);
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
    <div className="relative flex min-h-dvh w-screen items-center justify-center overflow-y-auto bg-[#120b05] p-4 text-amber-50">
      {/* Fullscreen Pixel-Art Jungle Sanctuary Backdrop */}
      <Image
        src="/ui/launcher_bg.png"
        alt="Trailbit Sanctuary"
        fill
        unoptimized
        priority
        className="pointer-events-none fixed inset-0 object-cover [image-rendering:pixelated]"
      />
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_center,rgba(18,11,5,0.35)_0%,rgba(10,6,3,0.82)_100%)]" />

      <div className="relative z-10 my-4 w-full max-w-2xl">
        {/* Clean Big Logo Header + Wooden Sub-Banner + Top-Right Refresh Icon */}
        <div className="relative mb-3 flex flex-col items-center justify-center pt-1">
          <Image
            src="/trailbitlogo.png"
            alt="Trailbit"
            width={200}
            height={115}
            unoptimized
            priority
            className="h-auto w-48 drop-shadow-[0_10px_24px_rgba(0,0,0,0.8)] sm:w-56"
          />

          <button
            type="button"
            onClick={handleManualUpdateCheck}
            disabled={checkingUpdate}
            title="Check for Updates"
            aria-label="Check for Updates"
            className="absolute top-1 right-1 flex h-11 w-11 items-center justify-center transition hover:scale-105 disabled:opacity-50"
          >
            <Image
              src="/ui/launcher/btn_refresh.png"
              alt="Check Updates"
              width={44}
              height={44}
              unoptimized
              className={`drop-shadow-lg ${checkingUpdate ? 'animate-spin' : ''}`}
            />
          </button>
        </div>

          {/* Carved Oak-Wood Main Container with 9-Slice Pixel SVG Board Frame */}
          <div
            className="relative flex h-[min(540px,calc(100dvh-200px))] flex-col overflow-hidden rounded-2xl px-5 py-4 shadow-[0_24px_60px_rgba(0,0,0,0.8)] sm:px-7 sm:py-5"
            style={{
              borderStyle: 'solid',
              borderWidth: '18px',
              borderImageSource: "url('/ui/launcher/board_frame.svg')",
              borderImageSlice: '10 fill',
              borderImageRepeat: 'stretch',
              imageRendering: 'pixelated',
            }}
          >
            <div className="relative z-10 flex min-h-0 flex-1 flex-col">
              {/* Update Banner */}
              {updateInfo?.hasUpdate && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-amber-400/50 bg-[#2a170b]/90 p-3.5">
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
                    className="rounded-xl border-b-2 border-amber-700 bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
                  >
                    Download Update
                  </a>
                </div>
              )}

              {/* Wooden Plank Navigation Tabs */}
              <div className="mb-3 grid grid-cols-2 gap-3">
                {(
                  [
                    { id: 'worlds', label: 'Worlds', Icon: GlobeHemisphereWest },
                    { id: 'multiplayer', label: 'Join Friend', Icon: UsersThree },
                  ] as const
                ).map(({ id, label, Icon }) => {
                  const active = tab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTab(id)}
                      className={`relative flex h-10 items-center justify-center gap-1.5 rounded-xl pt-0.5 text-xs font-extrabold transition ${active
                          ? 'text-amber-50 brightness-125 contrast-105 drop-shadow-[0_0_8px_rgba(245,158,11,0.5)]'
                          : 'text-amber-200/70 opacity-70 hover:opacity-95'
                        }`}
                    >
                      <Image
                        src="/ui/launcher/tab_empty.png"
                        alt={label}
                        fill
                        unoptimized
                        className="pointer-events-none object-fill"
                      />
                      <Icon size={15} weight="duotone" className="relative z-10" />
                      <span className="relative z-10 drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Scrollable Tab Content Area */}
              <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                {/* Tab 1: Worlds */}
                {tab === 'worlds' && (
                  <div className="flex flex-col gap-4">
                    {/* Single Rope-and-Vine Create New World Button */}
                    <button
                      type="button"
                      onClick={() => {
                        setSeedInput(generateNumericSeed());
                        setNewMode(settings.defaultMode);
                        setNewDifficulty('normal');
                        setShowCoords(settings.showCoordinates !== false);
                        setCreateOpen(true);
                      }}
                      aria-label="Create New World"
                      className="relative mx-auto flex h-14 w-full max-w-[440px] items-center justify-center transition hover:brightness-110 active:scale-[0.99]"
                    >
                      <Image
                        src="/ui/launcher/btn_create.png"
                        alt="Create New World"
                        fill
                        unoptimized
                        className="pointer-events-none object-contain drop-shadow-lg"
                      />
                    </button>

                    {/* Saved Worlds */}
                    <div>
                      <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-amber-200/80">
                        Saved Worlds ({worlds.length})
                      </h2>
                      {worlds.length === 0 ? (
                        <p className="rounded-2xl border-2 border-[#3b200e] bg-[#2a170b]/70 p-6 text-center text-xs text-amber-200/50">
                          No saved worlds yet. Click Create New World above to begin!
                        </p>
                      ) : (
                        <div className="flex flex-col gap-2">
                          {worlds.map((w) => (
                            <div
                              key={w.id}
                              className="relative flex flex-wrap items-center justify-between gap-2 overflow-hidden rounded-xl px-6 py-3.5 shadow-md"
                            >
                              <Image
                                src="/ui/launcher/world_row.png"
                                alt="World Plank"
                                fill
                                unoptimized
                                className="pointer-events-none object-fill"
                              />
                              <div className="relative z-10">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-extrabold text-amber-100 drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
                                    {w.worldName}
                                  </span>
                                  <span
                                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold uppercase ${w.mode === 'survival'
                                        ? 'bg-rose-900/80 text-rose-200'
                                        : 'bg-emerald-900/80 text-emerald-200'
                                      }`}
                                  >
                                    {w.mode}
                                  </span>
                                  {w.mode === 'survival' && w.difficulty && (
                                    <span
                                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold uppercase ${w.difficulty === 'hardcore'
                                        ? 'bg-red-800/85 text-red-100'
                                        : w.difficulty === 'hard'
                                          ? 'bg-orange-800/85 text-orange-100'
                                          : w.difficulty === 'easy'
                                            ? 'bg-teal-800/85 text-teal-100'
                                            : 'bg-amber-900/85 text-amber-200'
                                        }`}
                                    >
                                      {w.difficulty}
                                    </span>
                                  )}
                                </div>
                                <div className="mt-0.5 flex items-center gap-3 font-mono text-[11px] text-amber-200/80">
                                  <span>Seed: {w.seed}</span>
                                  <span className="inline-flex items-center gap-1">
                                    <Image
                                      src="/ui/launcher/icon_key.png"
                                      alt="Keys"
                                      width={13}
                                      height={13}
                                      unoptimized
                                    />
                                    {w.collectedKeys.length}/6
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <Image
                                      src="/ui/launcher/icon_squad.png"
                                      alt="Squad"
                                      width={14}
                                      height={12}
                                      unoptimized
                                    />
                                    {w.tamedCompanions.length}/6
                                  </span>
                                </div>
                              </div>

                              <div className="relative z-10 flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => onDeleteWorld(w.id)}
                                  aria-label="Delete World"
                                  className="relative h-8 w-20 transition hover:brightness-110"
                                >
                                  <Image
                                    src="/ui/launcher/btn_delete.png"
                                    alt="Delete"
                                    fill
                                    unoptimized
                                    className="object-contain"
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onPlayWorld(w)}
                                  aria-label="Play World"
                                  className="relative h-9 w-22 transition hover:brightness-110"
                                >
                                  <Image
                                    src="/ui/launcher/btn_play.png"
                                    alt="Play"
                                    fill
                                    unoptimized
                                    className="object-contain"
                                  />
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
                  <div className="rounded-2xl border-2 border-amber-400/30 bg-[#2a170b]/90 p-5 text-center">
                    <div className="text-sm font-extrabold text-amber-300">
                      Desktop &amp; Mobile App Exclusive
                    </div>
                    <p className="mt-1.5 text-xs text-amber-100/80">
                      Live Multiplayer, Global Chat, and Friend Squad Battles are available in the{' '}
                      <strong>Trailbit Desktop (.exe)</strong> and{' '}
                      <strong>Mobile (.apk)</strong> apps. The web version runs in Single-Player mode.
                    </p>
                  </div>
                )}

                {tab === 'multiplayer' && isNativeApp && (
                  <form
                    onSubmit={handleJoinMpSubmit}
                    className="flex flex-col gap-3 rounded-2xl border-2 border-[#3b200e] bg-[#2a170b]/85 p-4"
                  >
                    <h2 className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                      Connect to a Friend&apos;s World
                    </h2>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        value={mpName}
                        onChange={(e) => setMpName(e.target.value)}
                        placeholder="Username..."
                        className="rounded-xl border border-[#6e4022] bg-[#1a0e06] px-3 py-2 text-xs text-amber-50 placeholder-amber-200/40 outline-none focus:border-amber-400"
                      />
                      <input
                        type="text"
                        value={mpRoom}
                        onChange={(e) => setMpRoom(e.target.value)}
                        placeholder="Room code..."
                        className="rounded-xl border border-[#6e4022] bg-[#1a0e06] px-3 py-2 text-xs text-amber-50 placeholder-amber-200/40 outline-none focus:border-amber-400"
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        value={mpSeed}
                        onChange={(e) =>
                          setMpSeed(e.target.value.replace(/[^0-9]/g, '').slice(0, 12))
                        }
                        placeholder="Numeric seed..."
                        className="rounded-xl border border-[#6e4022] bg-[#1a0e06] px-3 py-2 font-mono text-xs text-amber-50 placeholder-amber-200/40 outline-none focus:border-amber-400"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] font-bold text-amber-200">
                        LAN Host IP / Server URL (same Wi-Fi)
                      </label>
                      <input
                        type="text"
                        value={lanHost}
                        onChange={(e) => setLanHost(e.target.value)}
                        placeholder="e.g. 192.168.1.15 (blank = localhost)"
                        className="rounded-xl border border-[#6e4022] bg-[#1a0e06] px-3 py-2 font-mono text-xs text-amber-50 placeholder-amber-200/40 outline-none focus:border-emerald-400"
                      />
                      <span className="text-[10px] text-amber-200/60">
                        Host PC runs <code className="text-emerald-300">node server/ws-server.mjs</code> — friends on the same Wi-Fi enter that PC&apos;s IPv4 address.
                      </span>
                    </div>
                    <button
                      type="submit"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border-b-4 border-emerald-800 bg-emerald-600 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-500"
                    >
                      <span>Join Room &amp; Play</span>
                      <Play size={13} weight="fill" />
                    </button>
                  </form>
                )}

              </div>
            </div>
          </div>
        </div>

        {/* Bottom-Right Leafy Wooden Settings Icon Button */}
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          title="Settings"
          aria-label="Settings"
          className="fixed right-5 bottom-5 z-20 flex h-12 w-12 items-center justify-center transition hover:scale-105"
        >
          <Image
            src="/ui/launcher/btn_settings.png"
            alt="Settings"
            width={48}
            height={48}
            unoptimized
            className="drop-shadow-xl"
          />
        </button>

        {/* Settings Modal */}
        {settingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="flex max-h-[85dvh] w-full max-w-lg flex-col rounded-3xl border-4 border-[#3b200e] bg-[#4a2b14] p-5 text-amber-50 shadow-2xl ring-1 ring-[#c28546]/35">
              <div className="mb-4 flex items-center justify-between border-b border-[#6e4022]/60 pb-3">
                <div className="flex items-center gap-2">
                  <GearSix size={18} weight="duotone" className="text-amber-300" />
                  <h2 className="text-base font-black text-amber-100">Settings</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#6e4022] bg-[#2a170b] text-amber-200 hover:bg-[#3b200e]"
                  aria-label="Close Settings"
                >
                  <X size={15} weight="bold" />
                </button>
              </div>

              <div className="flex flex-col gap-3 overflow-y-auto pr-1 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-extrabold text-amber-100">Camera Zoom</div>
                    <div className="text-[11px] text-amber-200/60">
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
                        className={`rounded-lg border px-2.5 py-1.5 font-bold ${settings.cameraTilePx === opt.px
                          ? 'border-amber-400/50 bg-[#7c4824] text-amber-100'
                          : 'border-[#6e4022] bg-[#1a0e06] text-amber-200/70 hover:bg-[#3b200e]'
                          }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-extrabold text-amber-100">Default Game Mode</div>
                    <div className="text-[11px] text-amber-200/60">
                      Used when creating new worlds
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    {(['survival', 'explorer'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({ ...settings, defaultMode: m })
                        }
                        className={`rounded-lg border px-2.5 py-1.5 font-bold capitalize ${settings.defaultMode === m
                          ? 'border-amber-400/50 bg-[#7c4824] text-amber-100'
                          : 'border-[#6e4022] bg-[#1a0e06] text-amber-200/70 hover:bg-[#3b200e]'
                          }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-extrabold text-amber-100">Sound Effects</div>
                    <div className="text-[11px] text-amber-200/60">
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
                    className="rounded-lg border border-[#6e4022] bg-[#3b200e] px-3 py-1.5 font-bold text-amber-100 hover:bg-[#522d14]"
                  >
                    {settings.soundEnabled ? 'On' : 'Off'}
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-extrabold text-amber-100">Placeholder Labels</div>
                    <div className="text-[11px] text-amber-200/60">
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
                    className="rounded-lg border border-[#6e4022] bg-[#3b200e] px-3 py-1.5 font-bold text-amber-100 hover:bg-[#522d14]"
                  >
                    {settings.showLabels ? 'On' : 'Off'}
                  </button>
                </div>

                <div className="flex flex-col gap-1 pt-1">
                  <label className="font-extrabold text-amber-100">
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
                    className="rounded-xl border border-[#6e4022] bg-[#1a0e06] px-3 py-2 font-mono text-xs text-amber-50 placeholder-amber-200/35 outline-none focus:border-amber-400"
                  />
                </div>

                {/* Storage Used & DLC Manager */}
                <div className="mt-2 border-t border-[#6e4022]/60 pt-3">
                  <div className="mb-2 flex items-center justify-between">
                    <div className="font-extrabold text-amber-100">
                      Storage &amp; DLC Packs
                    </div>
                    <span className="font-mono text-[11px] text-amber-300">
                      Used: {storageInfo ? formatBytes(storageInfo.totalBytes) : '...'}
                      {storageInfo?.appQuotaBytes
                        ? ` / ${formatBytes(storageInfo.appQuotaBytes)}`
                        : ''}
                    </span>
                  </div>

                  {storageInfo && (
                    <div className="mb-2.5 grid grid-cols-3 gap-2 rounded-xl border border-[#6e4022]/50 bg-[#1a0e06]/80 p-2.5 text-[11px]">
                      <div>
                        <div className="text-amber-200/60">
                          Saved Worlds ({worlds.length})
                        </div>
                        <div className="font-mono font-bold text-amber-100">
                          {formatBytes(storageInfo.worldsBytes)}
                        </div>
                      </div>
                      <div>
                        <div className="text-amber-200/60">Settings</div>
                        <div className="font-mono font-bold text-amber-100">
                          {formatBytes(storageInfo.settingsBytes)}
                        </div>
                      </div>
                      <div>
                        <div className="text-amber-200/60">Installed DLCs</div>
                        <div className="font-mono font-bold text-amber-100">
                          {formatBytes(storageInfo.dlcBytes)}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5">
                    {dlcPacks.map((dlc) => (
                      <div
                        key={dlc.id}
                        className="flex items-center justify-between rounded-xl border border-[#6e4022]/50 bg-[#1a0e06]/80 px-3 py-2"
                      >
                        <div>
                          <div className="font-bold text-amber-100">
                            {dlc.name}{' '}
                            <span className="font-mono text-[10px] text-amber-200/60">
                              ({formatBytes(dlc.sizeBytes)})
                            </span>
                          </div>
                          <div className="text-[11px] text-amber-200/65">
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
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${dlc.installed
                            ? 'bg-rose-950 text-rose-200 hover:bg-rose-900'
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
            </div>
          </div>
        )}

        {/* Create New World Options Modal */}
        {createOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <form
              onSubmit={handleCreateSubmit}
              className="w-full max-w-md rounded-3xl border-4 border-[#3b200e] bg-[#4a2b14] p-5 text-amber-50 shadow-2xl ring-1 ring-[#c28546]/35"
            >
              <div className="mb-4 flex items-center justify-between border-b border-[#6e4022]/60 pb-3">
                <h2 className="text-base font-black text-amber-100">
                  Create New World
                </h2>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#6e4022] bg-[#2a170b] text-amber-200 hover:bg-[#3b200e]"
                  aria-label="Close"
                >
                  <X size={15} weight="bold" />
                </button>
              </div>

              <div className="flex flex-col gap-3.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-amber-200">
                    World Name
                  </label>
                  <input
                    type="text"
                    value={worldName}
                    onChange={(e) => setWorldName(e.target.value)}
                    placeholder="World name (optional)..."
                    className="w-full rounded-xl border border-[#6e4022] bg-[#1a0e06] px-3 py-2 text-xs text-amber-50 placeholder-amber-200/40 outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-amber-200">
                    World Seed
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={seedInput}
                      onChange={(e) =>
                        setSeedInput(
                          e.target.value.replace(/[^0-9]/g, '').slice(0, 12)
                        )
                      }
                      placeholder="Numeric seed..."
                      className="flex-1 rounded-xl border border-[#6e4022] bg-[#1a0e06] px-3 py-2 font-mono text-xs text-amber-50 placeholder-amber-200/40 outline-none focus:border-amber-400"
                    />
                    <button
                      type="button"
                      onClick={() => setSeedInput(generateNumericSeed())}
                      title="Randomize Numeric Seed"
                      className="flex items-center justify-center rounded-xl border border-[#6e4022] bg-[#2a170b] px-3 py-2 text-amber-200 hover:bg-[#3b200e]"
                    >
                      <DiceFive size={16} weight="duotone" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-amber-200">
                    Game Mode
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['survival', 'explorer'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setNewMode(m)}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold capitalize transition ${newMode === m
                          ? m === 'survival'
                            ? 'border-rose-400/50 bg-rose-700 text-white shadow'
                            : 'border-emerald-400/50 bg-emerald-700 text-white shadow'
                          : 'border-[#6e4022] bg-[#1a0e06] text-amber-200/70 hover:bg-[#3b200e]'
                          }`}
                      >
                        {m === 'survival' ? (
                          <Sword size={14} weight="duotone" />
                        ) : (
                          <Compass size={14} weight="duotone" />
                        )}
                        <span>{m}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {newMode === 'survival' && (
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-amber-200">
                      Difficulty
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(
                        [
                          { id: 'easy', label: 'Easy' },
                          { id: 'normal', label: 'Normal' },
                          { id: 'hard', label: 'Hard' },
                          { id: 'hardcore', label: 'Hardcore' },
                        ] as const
                      ).map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setNewDifficulty(d.id)}
                          className={`rounded-xl border px-2 py-2 text-[11px] font-extrabold transition ${newDifficulty === d.id
                            ? d.id === 'hardcore'
                              ? 'border-red-400/70 bg-red-700 text-white shadow'
                              : d.id === 'hard'
                                ? 'border-orange-400/60 bg-orange-700 text-white shadow'
                                : d.id === 'easy'
                                  ? 'border-teal-400/60 bg-teal-700 text-white shadow'
                                  : 'border-amber-400/60 bg-[#7c4824] text-amber-100 shadow'
                            : 'border-[#6e4022] bg-[#1a0e06] text-amber-200/70 hover:bg-[#3b200e]'
                            }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                    {newDifficulty === 'hardcore' && (
                      <p className="mt-1.5 text-[11px] font-semibold text-red-300">
                        Permadeath: You only have 1 life — if you die, your world ends!
                      </p>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between rounded-xl border border-[#6e4022]/70 bg-[#2a170b]/80 px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <MapPin size={16} weight="duotone" className="text-amber-300" />
                    <div>
                      <div className="text-xs font-bold text-amber-100">
                        Show Coordinates
                      </div>
                      <div className="text-[10px] text-amber-200/60">
                        Display X, Y position on top HUD
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCoords((v) => !v)}
                    className={`rounded-lg border px-3 py-1 text-xs font-bold ${showCoords
                      ? 'border-emerald-400/50 bg-emerald-700 text-white'
                      : 'border-[#6e4022] bg-[#1a0e06] text-amber-200/60'
                      }`}
                  >
                    {showCoords ? 'On' : 'Off'}
                  </button>
                </div>
              </div>

              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="flex-1 rounded-xl border border-[#6e4022] bg-[#2a170b] py-2.5 text-xs font-bold text-amber-200 hover:bg-[#3b200e]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border-b-4 border-emerald-800 bg-emerald-600 py-2.5 text-xs font-extrabold text-white shadow hover:bg-emerald-500 active:translate-y-0.5 active:border-b-0"
                >
                  <span>Create &amp; Play</span>
                  <Play size={13} weight="fill" />
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
      );
}
