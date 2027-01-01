'use client';

import {
  BookOpen,
  Compass,
  DiceFive,
  Play,
  SignOut,
  Sword,
  Wrench,
} from '@phosphor-icons/react';
import Image from 'next/image';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ALL_KEY_IDS,
  BOSS_CATALOG,
} from '@/game/bosses';
import {
  BIOME_CATALOG,
  CRITTER_CATALOG,
  getCritterStats,
  STRUCTURE_CATALOG,
} from '@/game/biomes';
import { updateEcosystem } from '@/game/ecology';
import { boxesOverlap, getHitbox } from '@/game/hitboxes';
import {
  DAY_CYCLE_SECONDS,
  getShadowVector,
  getTimePhaseInfo,
  LightSource,
  renderDayNightLighting,
} from '@/game/lighting';
import { pickLoreForTile } from '@/game/lore';
import { sfx } from '@/game/sound';
import {
  BattleInvite,
  BattleState,
  BattleUnit,
  ChatMessage,
  ConnectionStatus,
  isNativeAppPlatform,
  MultiplayerClient,
  RemotePlayer,
} from '@/game/multiplayer';
import {
  drawAnimalOverlays,
  drawEntitySprite,
  drawPlayerShadow,
  drawPlayerSprite,
  drawSprite,
  drawSpriteShadow,
  drawSwimRipple,
  drawTileTransitions,
  drawToolSwing,
  drawWaterWaveShimmer,
} from '@/game/sprites';
import {
  clearAllWorlds,
  DEFAULT_SETTINGS,
  deleteWorldState,
  generateNumericSeed,
  loadAllWorlds,
  loadSettings,
  sanitizeNumericSeed,
  saveSettings,
  saveWorldState,
} from '@/game/storage';
import {
  BiomeId,
  BossId,
  CritterId,
  DifficultyMode,
  DiscoveryEntry,
  GameMode,
  GameSettings,
  KeyId,
  PropId,
  SaveState,
  TamedCompanionSave,
  ToolId,
  WorldEntity,
  WorldTile,
} from '@/game/types';
import {
  CHUNK_SIZE,
  InfiniteWorldGenerator,
  worldToChunk,
} from '@/game/worldGen';
import { ChatOverlay } from './ChatOverlay';
import { DevAnimatorModal, DevSpawnKind } from './DevAnimatorModal';
import { DiscoveryLogModal } from './DiscoveryLogModal';
import { GameLauncher } from './GameLauncher';
import { NoParkSplash } from './NoParkSplash';
import { PrologueModal } from './PrologueModal';
import { SquadBattleModal } from './SquadBattleModal';
import { StoryDialogueLine, StoryEventModal } from './StoryEventModal';
import { TouchControls, VirtualInputState } from './TouchControls';
import { ZooBuildItemId, ZooManagerModal } from './ZooManagerModal';

const DEFAULT_TILE_PX = 64;
const PLAYER_SPEED = 5.2; // tiles per second
const SPRINT_MULT = 1.65;
const SWIM_SHALLOW_MULT = 0.42;
const SWIM_DEEP_MULT = 0.3;
const KNIFE_DAMAGE = 25;
const MAX_SQUAD = 6;

const TRIBE_AMBUSH_LINES: StoryDialogueLine[] = [
  {
    speaker: 'Tribe Scout',
    role: 'Hostile Tribe',
    spriteSrc: '/sprites/tribe_move.png',
    accent: 'rose',
    text: 'There she is! The traitor who abandoned our Tribe! Surround them!',
  },
  {
    speaker: 'You',
    role: 'Explorer',
    spriteSrc: '/sprites/player_move.png',
    accent: 'amber',
    text: 'Watch out — that warrior is lunging right at us!',
  },
  {
    speaker: 'Lyra',
    role: 'Partner',
    spriteSrc: '/sprites/lyra_move.png',
    accent: 'emerald',
    text: 'Get back!! ...Ngh! I took the blow for you—I will be okay! Help me push them back!',
    buttonLabel: 'Defend Lyra! ⚔️',
  },
];

const AXE_PROPS = new Set<PropId>([
  'oak_tree',
  'pine_tree',
  'snow_pine',
  'berry_bush',
  'driftwood',
  'cactus',
]);
const PICKAXE_PROPS = new Set<PropId>(['rock']);

interface InteractableTarget {
  type: 'structure' | 'critter';
  tile?: WorldTile;
  entity?: WorldEntity;
  label: string;
}

export function GameView() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const lightCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dayPhaseRef = useRef(0.32);
  const lastKnifeSwingRef = useRef(0);
  const worldRef = useRef<InfiniteWorldGenerator | null>(null);
  const worldIdRef = useRef('world-1');
  const worldNameRef = useRef('Cozy World');
  const tilePxRef = useRef(DEFAULT_TILE_PX);
  const settingsRef = useRef<GameSettings>(DEFAULT_SETTINGS);
  const inLauncherRef = useRef(true);
  const playerRef = useRef<{
    x: number;
    y: number;
    facing: 'up' | 'down' | 'left' | 'right';
    hp: number;
  }>({ x: 0.5, y: 0.5, facing: 'down', hp: 100 });
  const modeRef = useRef<GameMode>('survival');
  const difficultyRef = useRef<DifficultyMode>('normal');
  const activeToolRef = useRef<ToolId>('knife');
  const unlockedToolsRef = useRef<ToolId[]>(['knife']);
  const hasChoppedTreeRef = useRef(false);
  const hasHuntedSheepRef = useRef(false);
  const hasBedRef = useRef(false);
  const respawnPointRef = useRef<{ x: number; y: number } | null>(null);
  const propHitsRef = useRef<Map<string, number>>(new Map());
  const dashTimerRef = useRef(0);
  const dashCooldownRef = useRef(0);
  const achievementTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const meatRef = useRef(0);
  const woodRef = useRef(0);
  const stoneRef = useRef(0);
  const placingBuildRef = useRef<{
    item: ZooBuildItemId;
    woodCost: number;
    stoneCost: number;
  } | null>(null);
  const mouseScreenRef = useRef<{ x: number; y: number } | null>(null);
  const cameraRef = useRef({ camX: 0, camY: 0, tilePx: DEFAULT_TILE_PX });
  const tamedCompanionsRef = useRef<WorldEntity[]>([]);
  const reserveCompanionsRef = useRef<TamedCompanionSave[]>([]);
  const collectedKeysRef = useRef<KeyId[]>([]);
  const hunterDefeatedRef = useRef(false);
  const tribeAmbushTriggeredRef = useRef(false);
  const activeHunterRef = useRef<WorldEntity | null>(null);
  const slashAnimRef = useRef<{ active: boolean; timer: number; tool: ToolId }>({
    active: false,
    timer: 0,
    tool: 'knife',
  });
  const keysRef = useRef<Record<string, boolean>>({});
  const virtualInputRef = useRef<VirtualInputState>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const discoveriesRef = useRef<Record<string, DiscoveryEntry>>({});
  const showLabelsRef = useRef(true);
  const prevInWaterRef = useRef(false);
  const pausedRef = useRef(false);
  const mpClientRef = useRef<MultiplayerClient | null>(null);
  const remotePlayersRef = useRef<Map<string, RemotePlayer>>(new Map());
  const roomCodeRef = useRef('public');
  const playerNameRef = useRef('Explorer');
  const nearbyTargetRef = useRef<InteractableTarget | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [seed, setSeed] = useState('1048576');
  const [seedInput, setSeedInput] = useState('1048576');
  const [inLauncher, setInLauncher] = useState(true);
  const [showSplash, setShowSplash] = useState(true);
  const [isNativeApp, setIsNativeApp] = useState(false);
  const [worlds, setWorlds] = useState<SaveState[]>([]);
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [mode, setMode] = useState<GameMode>('survival');
  const [activeTool, setActiveTool] = useState<ToolId>('knife');
  const [unlockedTools, setUnlockedTools] = useState<ToolId[]>(['knife']);
  const [hasBed, setHasBed] = useState(false);
  const [respawnPoint, setRespawnPoint] = useState<{ x: number; y: number } | null>(null);
  const [achievement, setAchievement] = useState<{ title: string; subtitle: string } | null>(null);
  const [playerHp, setPlayerHp] = useState(100);
  const [meatCount, setMeatCount] = useState(0);
  const [woodCount, setWoodCount] = useState(0);
  const [stoneCount, setStoneCount] = useState(0);
  const [tamedCount, setTamedCount] = useState(0);
  const [hasEagle, setHasEagle] = useState(false);
  const [collectedKeys, setCollectedKeys] = useState<KeyId[]>([]);
  const [hunterDefeated, setHunterDefeated] = useState(false);
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const [currentBiome, setCurrentBiome] = useState<BiomeId>('meadow');
  const [isSwimming, setIsSwimming] = useState(false);
  const [timeBadge, setTimeBadge] = useState<{ label: string; icon: string }>({
    label: 'Day',
    icon: '☀️',
  });
  const [discoveries, setDiscoveries] = useState<
    Record<string, DiscoveryEntry>
  >({});
  const [menuOpen, setMenuOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [devOpen, setDevOpen] = useState(false);
  const [zooOpen, setZooOpen] = useState(false);
  const [prologueOpen, setPrologueOpen] = useState(false);
  const [ambushModalOpen, setAmbushModalOpen] = useState(false);
  const [placingBuild, setPlacingBuild] = useState<{
    item: ZooBuildItemId;
    woodCost: number;
    stoneCost: number;
  } | null>(null);
  const [hardcoreGameOver, setHardcoreGameOver] = useState(false);
  const [hardcoreKiller, setHardcoreKiller] = useState('');
  const [mpStatus, setMpStatus] = useState<ConnectionStatus>('disconnected');
  const [onlineCount, setOnlineCount] = useState(0);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [roomCode, setRoomCode] = useState('public');
  const [roomInput, setRoomInput] = useState('public');
  const [playerName, setPlayerName] = useState('Explorer');
  const [myMpId, setMyMpId] = useState('');
  const [isRegistered, setIsRegistered] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [roomPlayers, setRoomPlayers] = useState<RemotePlayer[]>([]);
  const [pendingInvite, setPendingInvite] = useState<BattleInvite | null>(null);
  const [activeBattle, setActiveBattle] = useState<BattleState | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [nearbyPrompt, setNearbyPrompt] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3600);
  }, []);

  const showAchievement = useCallback((title: string, subtitle: string) => {
    sfx.playAchievement();
    setAchievement({ title, subtitle });
    if (achievementTimerRef.current) clearTimeout(achievementTimerRef.current);
    achievementTimerRef.current = setTimeout(() => {
      setAchievement(null);
    }, 4500);
  }, []);

  const tryAwardBed = useCallback(() => {
    if (
      hasChoppedTreeRef.current &&
      hasHuntedSheepRef.current &&
      !hasBedRef.current
    ) {
      hasBedRef.current = true;
      setHasBed(true);
      showAchievement(
        'Sweet Dreams!',
        'Crafted a Bed! Press B or click 🛏️ to set your respawn point.'
      );
    }
  }, [showAchievement]);

  const recordDiscovery = useCallback(
    (
      key: string,
      entry: Omit<DiscoveryEntry, 'discoveredAt'>
    ): boolean => {
      if (discoveriesRef.current[key]) return false;
      const next: Record<string, DiscoveryEntry> = {
        ...discoveriesRef.current,
        [key]: { ...entry, discoveredAt: Date.now() },
      };
      discoveriesRef.current = next;
      setDiscoveries(next);
      return true;
    },
    []
  );

  const serializeTamed = (): TamedCompanionSave[] =>
    tamedCompanionsRef.current.map((c) => ({
      id: c.id,
      kind: c.kind as CritterId,
      name: c.name,
      x: c.x,
      y: c.y,
    }));

  const initWorld = useCallback(
    (
      nextSeed: string,
      customPos?: { x: number; y: number },
      savedDiscoveries?: Record<string, DiscoveryEntry>,
      savedMode?: GameMode,
      savedHp?: number,
      savedMeat?: number,
      savedTamed?: TamedCompanionSave[],
      savedReserve?: TamedCompanionSave[],
      savedKeys?: KeyId[],
      savedHunterDefeated?: boolean,
      savedUnlockedTools?: ToolId[],
      savedChoppedTree?: boolean,
      savedHuntedSheep?: boolean,
      savedHasBed?: boolean,
      savedRespawn?: { x: number; y: number } | null,
      worldId?: string,
      worldName?: string,
      savedWood?: number,
      savedStone?: number,
      savedTribeAmbush?: boolean,
      savedDifficulty?: DifficultyMode
    ) => {
      const numericSeed = sanitizeNumericSeed(nextSeed);
      const gen = new InfiniteWorldGenerator(numericSeed);
      worldRef.current = gen;
      const wId = worldId ?? worldIdRef.current;
      const wName = worldName ?? `World #${numericSeed}`;
      worldIdRef.current = wId;
      worldNameRef.current = wName;
      const spawn = customPos ?? gen.findSafeSpawn();
      const nextMode = savedMode ?? modeRef.current;
      const nextHp = savedHp ?? 100;
      const nextMeat = savedMeat ?? 0;
      const nextKeys = savedKeys ?? [];
      const nextHunterDefeated = Boolean(savedHunterDefeated);
      const nextUnlocked: ToolId[] =
        savedUnlockedTools && savedUnlockedTools.length > 0
          ? savedUnlockedTools
          : ['knife'];

      unlockedToolsRef.current = nextUnlocked;
      hasChoppedTreeRef.current = Boolean(savedChoppedTree);
      hasHuntedSheepRef.current = Boolean(savedHuntedSheep);
      hasBedRef.current = Boolean(savedHasBed);
      respawnPointRef.current = savedRespawn ?? null;
      if (!nextUnlocked.includes(activeToolRef.current)) {
        activeToolRef.current = 'knife';
        setActiveTool('knife');
      }
      setUnlockedTools(nextUnlocked);
      setHasBed(hasBedRef.current);
      setRespawnPoint(respawnPointRef.current);

      playerRef.current = {
        x: spawn.x,
        y: spawn.y,
        facing: 'down',
        hp: nextHp,
      };
      modeRef.current = nextMode;
      difficultyRef.current = savedDifficulty ?? 'normal';
      meatRef.current = nextMeat;
      woodRef.current = savedWood ?? 0;
      stoneRef.current = savedStone ?? 0;
      reserveCompanionsRef.current = savedReserve ?? [];
      collectedKeysRef.current = nextKeys;
      hunterDefeatedRef.current = nextHunterDefeated;
      tribeAmbushTriggeredRef.current = Boolean(savedTribeAmbush);
      activeHunterRef.current = null;

      tamedCompanionsRef.current = (savedTamed ?? []).slice(0, MAX_SQUAD).map((t) => {
        const isLyra = t.id === 'companion:lyra';
        const stats = isLyra ? null : getCritterStats(t.kind);
        const maxHp = stats ? stats.maxHp : 100;
        return {
          id: t.id,
          kind: isLyra ? 'player' : t.kind,
          name: t.name,
          x: t.x,
          y: t.y,
          homeX: t.x,
          homeY: t.y,
          vx: 0,
          vy: 0,
          facing: 'down',
          state: 'follow_player',
          stateTimer: 0,
          alive: true,
          respawnTimer: 0,
          hp: maxHp,
          maxHp,
          friendship: 100,
          tamed: true,
          attackCooldown: 0,
          ...(isLyra
            ? {
                isCompanion: true,
                villagerRole: 'Partner',
                villagerLine:
                  'Stay safe out there—we have 6 Keys to find before he does!',
              }
            : {}),
        };
      });

      const initialDisc = savedDiscoveries ?? {};
      discoveriesRef.current = initialDisc;
      setDiscoveries(initialDisc);
      setSeed(gen.seedStr);
      setSeedInput(gen.seedStr);
      setMode(nextMode);
      setPlayerHp(nextHp);
      setMeatCount(nextMeat);
      setWoodCount(woodRef.current);
      setStoneCount(stoneRef.current);
      setTamedCount(tamedCompanionsRef.current.length);
      setHasEagle(
        tamedCompanionsRef.current.some((c) => c.kind === 'eagle') ||
          reserveCompanionsRef.current.some((c) => c.kind === 'eagle')
      );
      setCollectedKeys(nextKeys);
      setHunterDefeated(nextHunterDefeated);
      setCoords({ x: Math.floor(spawn.x), y: Math.floor(spawn.y) });

      const startTile = gen.getTile(Math.floor(spawn.x), Math.floor(spawn.y));
      setCurrentBiome(startTile.biome);
      const bInfo = BIOME_CATALOG[startTile.biome];
      recordDiscovery(`biome:${startTile.biome}`, {
        id: startTile.biome,
        category: 'biome',
        name: bInfo.name,
        description: bInfo.description,
      });

      saveWorldState({
        id: worldIdRef.current,
        worldName: worldNameRef.current,
        seed: gen.seedStr,
        mode: nextMode,
        difficulty: difficultyRef.current,
        playerX: spawn.x,
        playerY: spawn.y,
        playerHp: nextHp,
        meatCount: nextMeat,
        woodCount: woodRef.current,
        stoneCount: stoneRef.current,
        unlockedTools: unlockedToolsRef.current,
        hasChoppedTree: hasChoppedTreeRef.current,
        hasHuntedSheep: hasHuntedSheepRef.current,
        hasBed: hasBedRef.current,
        respawnPoint: respawnPointRef.current,
        tamedCompanions: serializeTamed(),
        reserveCompanions: reserveCompanionsRef.current,
        collectedKeys: collectedKeysRef.current,
        hunterDefeated: hunterDefeatedRef.current,
        tribeAmbushTriggered: tribeAmbushTriggeredRef.current,
        discoveries: discoveriesRef.current,
        lastPlayedAt: Date.now(),
      });
      setWorlds(loadAllWorlds());
    },
    [recordDiscovery]
  );

  // Load settings, saved worlds, and handle ?room=&seed= invite links on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const inviteRoom = params.get('room')?.trim();
    const inviteSeed = params.get('seed')?.trim();
    const loadedSettings = loadSettings();
    const loadedWorlds = loadAllWorlds();

    const client = new MultiplayerClient({
      onStatus: (s) => setMpStatus(s),
      onWelcome: (info) => {
        setMyMpId(info.id);
        setPlayerName(info.name);
        playerNameRef.current = info.name;
        setIsRegistered(info.registered);
      },
      onPlayers: (map) => {
        remotePlayersRef.current = map;
        setOnlineCount(map.size);
        setRoomPlayers(Array.from(map.values()));
      },
      onChatHistory: (msgs) => setChatMessages(msgs),
      onChatMessage: (msg) =>
        setChatMessages((prev) => [...prev.slice(-60), msg]),
      onAuthResult: (res) => {
        if (res.ok && res.username) {
          setPlayerName(res.username);
          playerNameRef.current = res.username;
          setIsRegistered(Boolean(res.registered));
          setPasswordInput('');
          setAuthError(null);
          showToast(
            res.registered
              ? `Signed in as ★ ${res.username}!`
              : `Playing as Guest: ${res.username}`
          );
        } else {
          setAuthError(res.error || 'Authentication failed.');
        }
      },
      onBattleInvite: (invite) => {
        setPendingInvite(invite);
      },
      onBattleUpdate: (battle) => {
        setPendingInvite(null);
        setMenuOpen(false);
        setActiveBattle(battle);
      },
      onBattleDeclined: (byName) => {
        showToast(`${byName} declined your Squad Battle challenge.`);
      },
    });
    mpClientRef.current = client;

    const rafId = requestAnimationFrame(() => {
      const nativeApp = isNativeAppPlatform();
      setIsNativeApp(nativeApp);
      settingsRef.current = loadedSettings;
      tilePxRef.current = loadedSettings.cameraTilePx;
      showLabelsRef.current = loadedSettings.showLabels;
      sfx.enabled = loadedSettings.soundEnabled;
      setSettings(loadedSettings);
      setShowLabels(loadedSettings.showLabels);
      setWorlds(loadedWorlds);

      if (nativeApp && inviteRoom && inviteSeed) {
        const cleanSeed = sanitizeNumericSeed(inviteSeed);
        inLauncherRef.current = false;
        setInLauncher(false);
        roomCodeRef.current = inviteRoom;
        setRoomCode(inviteRoom);
        setRoomInput(inviteRoom);
        initWorld(cleanSeed, undefined, undefined, loadedSettings.defaultMode);
        client.connect(
          inviteRoom,
          cleanSeed,
          playerNameRef.current,
          playerRef.current.x,
          playerRef.current.y,
          playerRef.current.facing,
          loadedSettings.wsUrlOverride
        );
      }
    });

    return () => {
      cancelAnimationFrame(rafId);
      client.disconnect();
      mpClientRef.current = null;
    };
  }, [initWorld]);

  const handleEatMeat = useCallback(() => {
    if (meatRef.current <= 0 || playerRef.current.hp >= 100) return;
    meatRef.current -= 1;
    playerRef.current.hp = Math.min(100, playerRef.current.hp + 25);
    setMeatCount(meatRef.current);
    setPlayerHp(playerRef.current.hp);
    showToast('Ate Meat (+25 HP)');
  }, [showToast]);

  const selectTool = useCallback(
    (tool: ToolId) => {
      if (!unlockedToolsRef.current.includes(tool)) {
        showToast(
          tool === 'axe'
            ? 'Axe locked! Cut down a tree with your Knife (F) to unlock it.'
            : 'Pickaxe locked! Break a rock with Knife/Axe (F) to unlock it.'
        );
        return;
      }
      activeToolRef.current = tool;
      setActiveTool(tool);
    },
    [showToast]
  );

  const handleUseBed = useCallback(() => {
    if (!hasBedRef.current) return;
    const pos = {
      x: Math.round(playerRef.current.x * 10) / 10,
      y: Math.round(playerRef.current.y * 10) / 10,
    };
    respawnPointRef.current = pos;
    setRespawnPoint(pos);
    const phaseInfo = getTimePhaseInfo(dayPhaseRef.current);
    if (phaseInfo.label === 'Night' || phaseInfo.label === 'Sunset') {
      dayPhaseRef.current = 0.28;
      showToast(
        `Rested until morning! Respawn set at (${Math.floor(pos.x)}, ${Math.floor(pos.y)}).`
      );
    } else {
      showToast(
        `Respawn point set at (${Math.floor(pos.x)}, ${Math.floor(pos.y)})!`
      );
    }
  }, [showToast]);

  const handleEagleFastTravel = useCallback(() => {
    const gen = worldRef.current;
    if (!gen) return;
    const eagleReady =
      tamedCompanionsRef.current.some((c) => c.kind === 'eagle') ||
      reserveCompanionsRef.current.some((c) => c.kind === 'eagle');
    if (!eagleReady) {
      showToast('🦅 Tame an Eagle (feed Meat with E) to unlock Fast Travel!');
      return;
    }
    const dest = respawnPointRef.current ?? gen.findSafeSpawn();
    playerRef.current.x = dest.x;
    playerRef.current.y = dest.y;
    tamedCompanionsRef.current.forEach((comp, idx) => {
      comp.x = dest.x + (idx % 2 === 0 ? 1.2 : -1.2);
      comp.y = dest.y + 0.8 + Math.floor(idx / 2) * 0.6;
    });
    setCoords({ x: Math.floor(dest.x), y: Math.floor(dest.y) });
    sfx.playDash();
    showToast(
      `🦅 Your Eagle carried you safely back to ${
        respawnPointRef.current ? 'your Rescue Base' : 'camp'
      } (${Math.floor(dest.x)}, ${Math.floor(dest.y)})!`
    );
  }, [showToast]);

  const handleLocateGuardian = useCallback(() => {
    const gen = worldRef.current;
    if (!gen) return;
    if (collectedKeysRef.current.length >= ALL_KEY_IDS.length) {
      showToast(
        hunterDefeatedRef.current
          ? '🏆 All 6 Sanctuary Keys claimed & Apex Hunter defeated!'
          : '🗝️ All 6 Keys claimed! Defeat the Apex Hunter!'
      );
      return;
    }
    const nearest = gen.findNearestUnclaimedBoss(
      playerRef.current.x,
      playerRef.current.y,
      collectedKeysRef.current
    );
    if (!nearest) {
      showToast('🧭 No unclaimed Biome Guardian nearby — explore further!');
      return;
    }
    const dx = nearest.x - playerRef.current.x;
    const dy = nearest.y - playerRef.current.y;
    const ns = dy < -10 ? 'N' : dy > 10 ? 'S' : '';
    const ew = dx > 10 ? 'E' : dx < -10 ? 'W' : '';
    const dir = ns + ew || 'nearby';
    showToast(
      `🧭 Nearest Guardian: ${nearest.name} (~${Math.round(nearest.dist)}m ${dir})`
    );
  }, [showToast]);

  const getBuildTarget = useCallback(
    (item: ZooBuildItemId) => {
      const gen = worldRef.current;
      if (!gen) return null;
      const { camX, camY, tilePx } = cameraRef.current;
      let tx: number;
      let ty: number;
      if (mouseScreenRef.current) {
        tx = Math.floor((mouseScreenRef.current.x + camX) / tilePx);
        ty = Math.floor((mouseScreenRef.current.y + camY) / tilePx);
      } else {
        const px = playerRef.current.x;
        const py = playerRef.current.y;
        const f = playerRef.current.facing;
        tx = Math.floor(px + (f === 'left' ? -1 : f === 'right' ? 1 : 0));
        ty = Math.floor(py + (f === 'up' ? -1 : f === 'down' ? 1 : 0));
      }
      const tile = gen.getTile(tx, ty);
      const inRange =
        Math.hypot(tx + 0.5 - playerRef.current.x, ty + 0.5 - playerRef.current.y) <=
        3.8;
      const isSolidItem =
        item === 'berry_bush' ||
        item === 'cozy_cabin' ||
        item === 'log_wall' ||
        item === 'wood_fence';
      const onPlayer =
        tx === Math.floor(playerRef.current.x) &&
        ty === Math.floor(playerRef.current.y);
      const valid = inRange && tile.biome !== 'ocean' && !(isSolidItem && onPlayer);
      return { tx, ty, tile, valid, inRange };
    },
    []
  );

  const handlePlaceBuild = useCallback(() => {
    const active = placingBuildRef.current;
    if (!active) return;
    const target = getBuildTarget(active.item);
    if (!target) return;
    if (!target.inRange) {
      showToast('Move closer to place there!');
      return;
    }
    if (!target.valid) {
      showToast('Cannot place on water or directly on yourself!');
      return;
    }
    if (modeRef.current === 'survival') {
      if (
        woodRef.current < active.woodCost ||
        stoneRef.current < active.stoneCost
      ) {
        showToast('Not enough Wood or Stone!');
        placingBuildRef.current = null;
        setPlacingBuild(null);
        return;
      }
      woodRef.current -= active.woodCost;
      stoneRef.current -= active.stoneCost;
      setWoodCount(woodRef.current);
      setStoneCount(stoneRef.current);
    }

    const { tx, ty, tile } = target;
    if (active.item === 'stone_path' || active.item === 'wood_floor') {
      tile.tile = active.item;
      tile.prop = null;
      tile.solid = false;
    } else if (active.item === 'flower_patch' || active.item === 'berry_bush') {
      tile.prop = active.item;
      tile.solid = active.item === 'berry_bush';
    } else {
      tile.structure = active.item;
      tile.prop = null;
      tile.solid =
        active.item === 'cozy_cabin' ||
        active.item === 'log_wall' ||
        active.item === 'wood_fence';
    }
    sfx.playTame();

    if (
      modeRef.current === 'survival' &&
      (woodRef.current < active.woodCost || stoneRef.current < active.stoneCost)
    ) {
      placingBuildRef.current = null;
      setPlacingBuild(null);
      showToast(`Built ${active.item.replace('_', ' ')} at (${tx}, ${ty})!`);
    } else {
      showToast(`Placed ${active.item.replace('_', ' ')} at (${tx}, ${ty})!`);
    }
  }, [getBuildTarget, showToast]);

  const handleUseTool = useCallback(() => {
    const gen = worldRef.current;
    if (!gen) return;

    const tool = activeToolRef.current;
    slashAnimRef.current = { active: true, timer: 0.18, tool };
    sfx.playSwing(tool);

    const tx = Math.floor(playerRef.current.x);
    const ty = Math.floor(playerRef.current.y);

    // 1. If Knife is equipped in Survival mode, check for nearby animal first
    if (tool === 'knife' && modeRef.current === 'survival') {
      const { cx, cy } = worldToChunk(tx, ty);
      let closest: WorldEntity | null = null;
      let closestDist = 2.05;

      const candidates: WorldEntity[] = [];
      if (activeHunterRef.current?.alive) {
        candidates.push(activeHunterRef.current);
      }
      for (let cyOff = -1; cyOff <= 1; cyOff++) {
        for (let cxOff = -1; cxOff <= 1; cxOff++) {
          const ch = gen.getChunk(cx + cxOff, cy + cyOff);
          candidates.push(...ch.entities);
        }
      }

      for (const ent of candidates) {
        if (!ent.alive || ent.tamed || ent.isVillager || ent.isCompanion) continue;
        const d = Math.hypot(
          ent.x - playerRef.current.x,
          ent.y - playerRef.current.y
        );
        if (d < closestDist) {
          closestDist = d;
          closest = ent;
        }
      }

      if (closest) {
        const nowMs = performance.now();
        if (nowMs - lastKnifeSwingRef.current < 480) {
          return;
        }
        lastKnifeSwingRef.current = nowMs;

        sfx.playHit();
        const baseKnifeDmg = KNIFE_DAMAGE + collectedKeysRef.current.length * 5;
        const hasSquadNearby =
          closest.isBoss &&
          candidates.some(
            (c) =>
              c.alive &&
              c.tamed &&
              Math.hypot(c.x - closest!.x, c.y - closest!.y) <= 6.5
          );
        const knifeDmg = closest.isBoss
          ? Math.max(
              6,
              Math.round(baseKnifeDmg * (hasSquadNearby ? 0.75 : 0.45))
            )
          : baseKnifeDmg;
        closest.hp = Math.max(0, closest.hp - knifeDmg);

        // Knockback away from player (bosses resist heavy knockback so they can't be juggled)
        if (closest.hp > 0) {
          const kx = closest.x - playerRef.current.x;
          const ky = closest.y - playerRef.current.y;
          const kLen = Math.hypot(kx, ky) || 1;
          const kbDist = closest.isBoss ? 0.15 : 0.75;
          const nx = closest.x + (kx / kLen) * kbDist;
          const ny = closest.y + (ky / kLen) * kbDist;
          const destTile = gen.getTile(Math.floor(nx), Math.floor(ny));
          if (!destTile.solid) {
            closest.x = nx;
            closest.y = ny;
          }
        }
        if (closest.hp <= 0) {
          closest.alive = false;
          if (closest.isBoss && closest.bossId) {
            const bDef = BOSS_CATALOG[closest.bossId];
            if (closest.bossId === 'apex_hunter') {
              hunterDefeatedRef.current = true;
              setHunterDefeated(true);
              activeHunterRef.current = null;
              showToast(
                'Victory! You defeated the Apex Human Hunter and saved the wilds of Trailbit!'
              );
              return;
            }
            if (bDef.keyId && !collectedKeysRef.current.includes(bDef.keyId)) {
              sfx.playAchievement();
              collectedKeysRef.current = [...collectedKeysRef.current, bDef.keyId];
              setCollectedKeys(collectedKeysRef.current);
              if (
                modeRef.current === 'survival' &&
                collectedKeysRef.current.length >= 3 &&
                !tribeAmbushTriggeredRef.current
              ) {
                tribeAmbushTriggeredRef.current = true;
                setAmbushModalOpen(true);
              }
              const allDone =
                collectedKeysRef.current.length >= ALL_KEY_IDS.length &&
                !hunterDefeatedRef.current;

              if (allDone && !activeHunterRef.current) {
                const hDef = BOSS_CATALOG.apex_hunter;
                activeHunterRef.current = {
                  id: 'boss:apex_hunter',
                  kind: 'apex_hunter',
                  name: hDef.name,
                  x: playerRef.current.x + 8,
                  y: playerRef.current.y + 8,
                  homeX: playerRef.current.x,
                  homeY: playerRef.current.y,
                  vx: 0,
                  vy: 0,
                  facing: 'down',
                  state: 'attack_player',
                  stateTimer: 1,
                  alive: true,
                  respawnTimer: 0,
                  hp: hDef.maxHp,
                  maxHp: hDef.maxHp,
                  friendship: 0,
                  tamed: false,
                  attackCooldown: 0,
                  isBoss: true,
                  bossId: 'apex_hunter',
                };
                showToast(
                  `Claimed ${bDef.keyName}! All 6 Keys united — ${hDef.taunt}`
                );
              } else {
                showToast(
                  `Defeated ${bDef.name}! Obtained ${bDef.keyName} (+5 Knife DMG)!`
                );
              }
            } else {
              showToast(`Defeated ${bDef.name}!`);
            }
            return;
          }

          closest.respawnTimer = closest.isTribe ? 45 : 25;
          if (closest.isTribe || closest.faction === 'tribe') {
            const meatBonus = closest.isTribe ? 2 : 3;
            meatRef.current += meatBonus;
            setMeatCount(meatRef.current);
            showToast(`Defeated ${closest.name} (+${meatBonus} Meat)!`);
            return;
          }
          if (closest.kind === 'sheep') {
            hasHuntedSheepRef.current = true;
          }
          const stats = getCritterStats(closest.kind as CritterId);
          if (stats.meatDrop > 0) {
            meatRef.current += stats.meatDrop;
            setMeatCount(meatRef.current);
            showToast(`Hunted ${closest.name} (+${stats.meatDrop} Meat)`);
          } else {
            showToast(`Defeated ${closest.name}!`);
          }
          tryAwardBed();
        } else {
          sfx.playFeed();
          const squadHint =
            closest.isBoss && !hasSquadNearby
              ? ' — bring tamed animals!'
              : '';
          showToast(
            `Hit ${closest.name} (${closest.hp}/${closest.maxHp} HP${squadHint})`
          );
        }
        return;
      }
    }

    // 2. Break nearby props (trees, bushes, rocks) — wrong tool takes 3 strikes & unlocks the right tool!
    let bestTile: WorldTile | null = null;
    let bestDist = 1.95;
    for (let oy = -2; oy <= 2; oy++) {
      for (let ox = -2; ox <= 2; ox++) {
        const t = gen.getTile(tx + ox, ty + oy);
        if (t.prop && (AXE_PROPS.has(t.prop) || PICKAXE_PROPS.has(t.prop))) {
          const d = Math.hypot(
            t.x + 0.5 - playerRef.current.x,
            t.y + 0.5 - playerRef.current.y
          );
          if (d < bestDist) {
            bestDist = d;
            bestTile = t;
          }
        }
      }
    }

    if (!bestTile || !bestTile.prop) {
      // 3. Break & Refund player-built structures or modular floors (Axe/Pickaxe: 1 hit, Knife: 2 hits)
      const BREAKABLE_REFUNDS: Record<string, { wood: number; stone: number; isStone?: boolean }> = {
        log_wall: { wood: 2, stone: 0 },
        wood_fence: { wood: 1, stone: 0 },
        torch: { wood: 1, stone: 0 },
        campfire: { wood: 3, stone: 0 },
        cozy_cabin: { wood: 6, stone: 4 },
        wood_floor: { wood: 1, stone: 0 },
        stone_path: { wood: 0, stone: 2, isStone: true },
      };
      let buildTile: WorldTile | null = null;
      let buildKind: string | null = null;
      let buildDist = 1.95;
      for (let oy = -2; oy <= 2; oy++) {
        for (let ox = -2; ox <= 2; ox++) {
          const t = gen.getTile(tx + ox, ty + oy);
          const candidate =
            t.structure && BREAKABLE_REFUNDS[t.structure]
              ? t.structure
              : BREAKABLE_REFUNDS[t.tile]
              ? t.tile
              : null;
          if (candidate) {
            const d = Math.hypot(
              t.x + 0.5 - playerRef.current.x,
              t.y + 0.5 - playerRef.current.y
            );
            if (d < buildDist) {
              buildDist = d;
              buildTile = t;
              buildKind = candidate;
            }
          }
        }
      }
      if (!buildTile || !buildKind) return;
      const refund = BREAKABLE_REFUNDS[buildKind];
      const hasTool =
        (refund.isStone && tool === 'pickaxe') ||
        (!refund.isStone && tool === 'axe') ||
        tool === 'axe' ||
        tool === 'pickaxe';
      const needed = hasTool ? 1 : 2;
      const bKey = `build:${buildTile.x},${buildTile.y}`;
      const hitsNow = (propHitsRef.current.get(bKey) ?? 0) + 1;
      if (refund.isStone) sfx.playMine();
      else sfx.playChop();
      if (hitsNow < needed) {
        propHitsRef.current.set(bKey, hitsNow);
        showToast(`Dismantling ${buildKind.replace('_', ' ')} (${hitsNow}/${needed})...`);
        return;
      }
      propHitsRef.current.delete(bKey);
      if (buildTile.structure === buildKind) {
        buildTile.structure = null;
        buildTile.solid = false;
      } else {
        buildTile.tile = 'grass';
      }
      if (modeRef.current === 'survival') {
        woodRef.current += refund.wood;
        stoneRef.current += refund.stone;
        setWoodCount(woodRef.current);
        setStoneCount(stoneRef.current);
        const parts = [
          refund.wood > 0 ? `+${refund.wood} 🪵` : '',
          refund.stone > 0 ? `+${refund.stone} 🪨` : '',
        ].filter(Boolean);
        showToast(`Removed ${buildKind.replace('_', ' ')} (${parts.join(' ')})!`);
      } else {
        showToast(`Removed ${buildKind.replace('_', ' ')}!`);
      }
      return;
    }

    const prop = bestTile.prop;
    const isTree = prop === 'oak_tree' || prop === 'pine_tree' || prop === 'snow_pine';
    const isWoodProp = AXE_PROPS.has(prop);
    const isRockProp = PICKAXE_PROPS.has(prop);

    const hasRightTool =
      (isWoodProp && tool === 'axe') || (isRockProp && tool === 'pickaxe');
    const hitsRequired = hasRightTool ? 1 : 3;
    const tileKey = `${bestTile.x},${bestTile.y}`;
    const hits = (propHitsRef.current.get(tileKey) ?? 0) + 1;

    if (isRockProp) sfx.playMine();
    else sfx.playChop();

    if (hits < hitsRequired) {
      propHitsRef.current.set(tileKey, hits);
      showToast(
        `${isRockProp ? 'Chipping rock' : 'Cutting'} (${hits}/${hitsRequired})...`
      );
      return;
    }

    propHitsRef.current.delete(tileKey);
    const clearedName = prop.replace(/_/g, ' ');
    bestTile.prop = null;
    bestTile.solid = false;

    if (isTree) {
      woodRef.current += 2;
      setWoodCount(woodRef.current);
      hasChoppedTreeRef.current = true;
      if (!unlockedToolsRef.current.includes('axe')) {
        unlockedToolsRef.current = [...unlockedToolsRef.current, 'axe'];
        setUnlockedTools(unlockedToolsRef.current);
        showAchievement('Lumberjack!', 'You earned the Axe (Press 2)!');
      } else {
        showToast(`Chopped ${clearedName} (+2 🪵 Wood)!`);
      }
      tryAwardBed();
    } else if (isRockProp) {
      stoneRef.current += 2;
      setStoneCount(stoneRef.current);
      if (!unlockedToolsRef.current.includes('pickaxe')) {
        unlockedToolsRef.current = [...unlockedToolsRef.current, 'pickaxe'];
        setUnlockedTools(unlockedToolsRef.current);
        showAchievement('Stone Breaker!', 'You earned the Pickaxe (Press 3)!');
      } else {
        showToast(`Mined ${clearedName} (+2 🪨 Stone)!`);
      }
    } else if (isWoodProp) {
      woodRef.current += 1;
      setWoodCount(woodRef.current);
      showToast(`Gathered ${clearedName} (+1 🪵 Wood)!`);
    } else {
      showToast(`Cleared ${clearedName}!`);
    }
  }, [showAchievement, showToast, tryAwardBed]);

  const handleInteract = useCallback(() => {
    const target = nearbyTargetRef.current;
    if (!target) return;

    if (target.type === 'structure' && target.tile?.structure) {
      const sId = target.tile.structure;
      const info = STRUCTURE_CATALOG[sId];
      const lore = pickLoreForTile(sId, target.tile.x, target.tile.y);
      const isNew = recordDiscovery(`structure:${sId}`, {
        id: sId,
        category: 'structure',
        name: info.name,
        description: info.description,
      });
      showToast(isNew ? `Discovered ${info.name}! ${lore}` : lore);
    } else if (target.type === 'critter' && target.entity) {
      const ent = target.entity;
      if (ent.isCompanion) {
        if (modeRef.current === 'survival' && playerRef.current.hp < 100) {
          playerRef.current.hp = Math.min(100, playerRef.current.hp + 25);
          setPlayerHp(playerRef.current.hp);
          sfx.playFeed();
          showToast(
            `${ent.name}: "Hold still—let me bandage those wounds." (+25 HP)`
          );
          return;
        }
        const gen = worldRef.current;
        if (!ent.tamed) {
          ent.tamed = true;
          ent.state = 'follow_player';
          if (gen) {
            const { cx, cy } = worldToChunk(Math.floor(ent.x), Math.floor(ent.y));
            const ch = gen.getChunk(cx, cy);
            ch.entities = ch.entities.filter((e) => e.id !== ent.id);
          }
          if (!tamedCompanionsRef.current.some((c) => c.id === ent.id)) {
            tamedCompanionsRef.current.push(ent);
          }
          sfx.playTame();
          showToast(`${ent.name}: "I'll follow you and watch your back!"`);
        } else {
          ent.tamed = false;
          ent.state = 'idle';
          const base = respawnPointRef.current ?? { x: ent.x, y: ent.y };
          ent.homeX = base.x;
          ent.homeY = base.y;
          tamedCompanionsRef.current = tamedCompanionsRef.current.filter(
            (c) => c.id !== ent.id
          );
          if (gen) {
            const { cx, cy } = worldToChunk(Math.floor(ent.x), Math.floor(ent.y));
            const ch = gen.getChunk(cx, cy);
            if (!ch.entities.some((e) => e.id === ent.id)) {
              ch.entities.push(ent);
            }
          }
          showToast(`${ent.name}: "I'll guard camp here while you explore!"`);
        }
        return;
      }
      if (ent.isVillager) {
        showToast(`${ent.villagerRole || 'Villager'}: "${ent.villagerLine || 'Hello, traveler!'}"`);
        return;
      }
      if (ent.isTribe) {
        showToast(`${ent.villagerRole || 'Tribe'}: "${ent.villagerLine || 'Leave our territory, outsider!'}"`);
        return;
      }
      if (ent.faction === 'tribe') {
        showToast(`${ent.name} growls fiercely to guard the tribe!`);
        return;
      }
      if (ent.isBoss && ent.bossId) {
        const bDef = BOSS_CATALOG[ent.bossId];
        showToast(bDef.taunt);
        return;
      }
      const cId = ent.kind as CritterId;
      const info = CRITTER_CATALOG[cId];
      const stats = getCritterStats(cId);

      const isNew = recordDiscovery(`critter:${cId}`, {
        id: cId,
        category: 'critter',
        name: info.name,
        description: info.description,
      });

      // Feed & tame mechanic when holding Meat near a tameable predator
      if (
        modeRef.current === 'survival' &&
        stats.tameable &&
        !ent.tamed &&
        meatRef.current > 0
      ) {
        meatRef.current -= 1;
        setMeatCount(meatRef.current);

        const weakenedBonus = ent.hp < ent.maxHp * 0.65 ? 10 : 0;
        const gain = 35 + weakenedBonus;
        ent.friendship = Math.min(100, ent.friendship + gain);

        if (ent.friendship >= 100) {
          sfx.playTame();
          ent.tamed = true;
          ent.friendship = 100;
          ent.state = 'follow_player';

          // Move companion into persistent 6-squad (or Reserve if full)
          const gen = worldRef.current;
          if (gen) {
            const { cx, cy } = worldToChunk(Math.floor(ent.x), Math.floor(ent.y));
            const ch = gen.getChunk(cx, cy);
            ch.entities = ch.entities.filter((e) => e.id !== ent.id);
          }

          if (ent.kind === 'eagle') {
            setHasEagle(true);
          }
          if (tamedCompanionsRef.current.length < MAX_SQUAD) {
            tamedCompanionsRef.current.push(ent);
            setTamedCount(tamedCompanionsRef.current.length);
            showToast(
              ent.kind === 'eagle'
                ? `🦅 ${ent.name} joined your Squad! Press G anytime to Fast Travel back to Base!`
                : `${ent.name} joined your Squad (${tamedCompanionsRef.current.length}/${MAX_SQUAD})! It will follow and protect you!`
            );
          } else {
            reserveCompanionsRef.current.push({
              id: ent.id,
              kind: ent.kind as CritterId,
              name: ent.name,
              x: ent.x,
              y: ent.y,
            });
            showToast(
              `${ent.name} tamed! Squad is full (${MAX_SQUAD}/${MAX_SQUAD}) — sent to Reserve Camp.`
            );
          }
        } else {
          sfx.playFeed();
          showToast(
            `Fed ${ent.name}! Friendship: ${Math.round(ent.friendship)}/100 (keep feeding before it fades!)`
          );
        }
        return;
      }

      if (ent.tamed) {
        showToast(`Your tamed ${ent.name} nudges you affectionately ♥`);
        return;
      }

      if (modeRef.current === 'survival' && stats.tameable && meatRef.current === 0) {
        showToast(
          `Hunt prey with Knife (F) to get Meat, then press E to feed & tame ${ent.name}!`
        );
        return;
      }

      showToast(isNew ? `Met ${info.name}! ${info.greeting}` : info.greeting);
    }
  }, [recordDiscovery, showToast]);

  useEffect(() => {
    pausedRef.current =
      inLauncher ||
      menuOpen ||
      logOpen ||
      zooOpen ||
      prologueOpen ||
      ambushModalOpen ||
      hardcoreGameOver ||
      devOpen ||
      Boolean(activeBattle);
    inLauncherRef.current = inLauncher;
  }, [inLauncher, menuOpen, logOpen, zooOpen, prologueOpen, ambushModalOpen, hardcoreGameOver, devOpen, activeBattle]);

  const handleDash = useCallback(() => {
    if (pausedRef.current || dashCooldownRef.current > 0) return;
    dashTimerRef.current = 0.22;
    dashCooldownRef.current = 0.85;
    sfx.playDash();
  }, []);

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F9') {
        e.preventDefault();
        setDevOpen((prev) => !prev);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        if (placingBuildRef.current) {
          placingBuildRef.current = null;
          setPlacingBuild(null);
        } else if (devOpen) {
          setDevOpen(false);
        } else if (zooOpen) {
          setZooOpen(false);
        } else if (logOpen) {
          setLogOpen(false);
        } else {
          setMenuOpen((prev) => !prev);
        }
        return;
      }
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      keysRef.current[key] = true;
      if (e.repeat) return;
      if (placingBuildRef.current && (key === 'e' || key === 'f')) {
        e.preventDefault();
        handlePlaceBuild();
      } else if (key === 'e') {
        e.preventDefault();
        handleInteract();
      } else if (key === ' ') {
        e.preventDefault();
        handleDash();
      } else if (key === 'f') {
        e.preventDefault();
        handleUseTool();
      } else if (key === 'h') {
        e.preventDefault();
        handleEatMeat();
      } else if (key === 'b') {
        e.preventDefault();
        handleUseBed();
      } else if (key === 'g') {
        e.preventDefault();
        handleEagleFastTravel();
      } else if (key === 'k') {
        e.preventDefault();
        handleLocateGuardian();
      } else if (
        key === 'z' &&
        (modeRef.current === 'explorer' || modeRef.current === 'survival')
      ) {
        e.preventDefault();
        setZooOpen((prev) => !prev);
      } else if (key === '1') {
        selectTool('knife');
      } else if (key === '2') {
        selectTool('axe');
      } else if (key === '3') {
        selectTool('pickaxe');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [devOpen, handleDash, handleEagleFastTravel, handleEatMeat, handleInteract, handleLocateGuardian, handlePlaceBuild, handleUseBed, handleUseTool, logOpen, selectTool]);

  // Auto-save periodically while playing
  useEffect(() => {
    const interval = setInterval(() => {
      if (!worldRef.current || inLauncherRef.current) return;
      saveWorldState({
        id: worldIdRef.current,
        worldName: worldNameRef.current,
        seed: worldRef.current.seedStr,
        mode: modeRef.current,
        difficulty: difficultyRef.current,
        playerX: playerRef.current.x,
        playerY: playerRef.current.y,
        playerHp: playerRef.current.hp,
        meatCount: meatRef.current,
        woodCount: woodRef.current,
        stoneCount: stoneRef.current,
        unlockedTools: unlockedToolsRef.current,
        hasChoppedTree: hasChoppedTreeRef.current,
        hasHuntedSheep: hasHuntedSheepRef.current,
        hasBed: hasBedRef.current,
        respawnPoint: respawnPointRef.current,
        tamedCompanions: serializeTamed(),
        reserveCompanions: reserveCompanionsRef.current,
        collectedKeys: collectedKeysRef.current,
        hunterDefeated: hunterDefeatedRef.current,
        tribeAmbushTriggered: tribeAmbushTriggeredRef.current,
        discoveries: discoveriesRef.current,
        lastPlayedAt: Date.now(),
      });
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Main game loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const canWalkTo = (wx: number, wy: number): boolean => {
      const gen = worldRef.current;
      if (!gen) return true;
      const pHb = getHitbox('player', playerRef.current.facing);
      const minTx = Math.floor(wx + pHb.offsetX - pHb.halfW);
      const maxTx = Math.floor(wx + pHb.offsetX + pHb.halfW);
      const minTy = Math.floor(wy + pHb.offsetY - pHb.halfH);
      const maxTy = Math.floor(wy + pHb.offsetY + pHb.halfH);
      for (let ty = minTy; ty <= maxTy; ty++) {
        for (let tx = minTx; tx <= maxTx; tx++) {
          const tile = gen.getTile(tx, ty);
          if (tile.solid) {
            const obsKey = tile.prop ?? tile.structure ?? 'rock';
            const obsHb = getHitbox(obsKey);
            if (boxesOverlap(wx, wy, pHb, tx + 0.5, ty + 0.5, obsHb)) {
              return false;
            }
          }
        }
      }

      // Animal hitbox collision (prevent phasing through ground/water animals)
      const { cx, cy } = worldToChunk(Math.floor(wx), Math.floor(wy));
      for (let cyOff = -1; cyOff <= 1; cyOff++) {
        for (let cxOff = -1; cxOff <= 1; cxOff++) {
          const ch = gen.getChunk(cx + cxOff, cy + cyOff);
          for (const ent of ch.entities) {
            if (!ent.alive) continue;
            const canFly =
              ent.isBoss && ent.bossId
                ? Boolean(BOSS_CATALOG[ent.bossId].canFly)
                : Boolean(CRITTER_CATALOG[ent.kind as CritterId]?.canFly);
            if (canFly) continue;
            const entKey = ent.isBoss && ent.bossId ? ent.bossId : ent.kind;
            const entHb = getHitbox(entKey, ent.facing);
            if (boxesOverlap(wx, wy, pHb, ent.x, ent.y, entHb)) {
              const curDist = Math.hypot(
                playerRef.current.x - ent.x,
                playerRef.current.y - ent.y
              );
              const nextDist = Math.hypot(wx - ent.x, wy - ent.y);
              if (nextDist < curDist) return false;
            }
          }
        }
      }
      return true;
    };

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      const dt = pausedRef.current ? 0 : rawDt;
      lastTime = now;

      const canvas = canvasRef.current;
      const gen = worldRef.current;
      if (canvas && gen) {
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        const targetW = Math.floor(rect.width * dpr);
        const targetH = Math.floor(rect.height * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        if (slashAnimRef.current.active) {
          slashAnimRef.current.timer -= dt;
          if (slashAnimRef.current.timer <= 0) {
            slashAnimRef.current.active = false;
          }
        }
        if (dashTimerRef.current > 0) {
          dashTimerRef.current = Math.max(0, dashTimerRef.current - dt);
        }
        if (dashCooldownRef.current > 0) {
          dashCooldownRef.current = Math.max(0, dashCooldownRef.current - dt);
        }
        if (dt > 0) {
          dayPhaseRef.current =
            (dayPhaseRef.current + dt / DAY_CYCLE_SECONDS) % 1;
        }

        // 1. Player movement (slower when swimming in water/deep_water)
        const keys = keysRef.current;
        const virt = virtualInputRef.current;
        let dx = 0;
        let dy = 0;
        if (keys['w'] || keys['arrowup'] || virt.up) dy -= 1;
        if (keys['s'] || keys['arrowdown'] || virt.down) dy += 1;
        if (keys['a'] || keys['arrowleft'] || virt.left) dx -= 1;
        if (keys['d'] || keys['arrowright'] || virt.right) dx += 1;

        if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) {
          playerRef.current.facing = dx > 0 ? 'right' : 'left';
        } else if (dy !== 0) {
          playerRef.current.facing = dy > 0 ? 'down' : 'up';
        }

        const underPlayer = gen.getTile(
          Math.floor(playerRef.current.x),
          Math.floor(playerRef.current.y)
        );
        const playerInWater =
          underPlayer.tile === 'water' || underPlayer.tile === 'deep_water';
        if (playerInWater && !prevInWaterRef.current) {
          sfx.playSplash();
        }
        prevInWaterRef.current = playerInWater;

        const isMoving = dx !== 0 || dy !== 0;
        const isDashing = dashTimerRef.current > 0;
        if (isMoving || isDashing) {
          let moveDx = dx;
          let moveDy = dy;
          if (!isMoving && isDashing) {
            if (playerRef.current.facing === 'up') moveDy = -1;
            else if (playerRef.current.facing === 'down') moveDy = 1;
            else if (playerRef.current.facing === 'left') moveDx = -1;
            else moveDx = 1;
          }
          const len = Math.hypot(moveDx, moveDy) || 1;
          moveDx /= len;
          moveDy /= len;
          let speedMult = 1;
          if (isDashing) {
            speedMult = 2.85;
          } else if (underPlayer.tile === 'deep_water') {
            speedMult = SWIM_DEEP_MULT;
          } else if (underPlayer.tile === 'water') {
            speedMult = SWIM_SHALLOW_MULT;
          } else if (keys['shift']) {
            speedMult = SPRINT_MULT;
          }
          const speed = PLAYER_SPEED * speedMult;
          const nextX = playerRef.current.x + moveDx * speed * dt;
          const nextY = playerRef.current.y + moveDy * speed * dt;

          if (canWalkTo(nextX, playerRef.current.y)) {
            playerRef.current.x = nextX;
          }
          if (canWalkTo(playerRef.current.x, nextY)) {
            playerRef.current.y = nextY;
          }
        }

        // Broadcast local player state to WebSocket room
        mpClientRef.current?.sendState(
          playerRef.current.x,
          playerRef.current.y,
          playerRef.current.facing,
          isMoving,
          playerInWater,
          slashAnimRef.current.active
        );

        // Gentle passive HP regen in survival mode
        if (modeRef.current === 'survival' && playerRef.current.hp < 100) {
          playerRef.current.hp = Math.min(100, playerRef.current.hp + 1.2 * dt);
        }

        // 2. Determine visible chunks & update ecosystem
        const tilePx = tilePxRef.current;
        const viewW = canvas.width / dpr;
        const viewH = canvas.height / dpr;
        const camX = Math.round(playerRef.current.x * tilePx - viewW / 2);
        const camY = Math.round(playerRef.current.y * tilePx - viewH / 2);

        const minTileX = Math.floor(camX / tilePx) - 1;
        const maxTileX = Math.ceil((camX + viewW) / tilePx) + 1;
        const minTileY = Math.floor(camY / tilePx) - 1;
        const maxTileY = Math.ceil((camY + viewH) / tilePx) + 2;

        const minCx = Math.floor(minTileX / CHUNK_SIZE);
        const maxCx = Math.floor(maxTileX / CHUNK_SIZE);
        const minCy = Math.floor(minTileY / CHUNK_SIZE);
        const maxCy = Math.floor(maxTileY / CHUNK_SIZE);

        const simEntities: WorldEntity[] = [...tamedCompanionsRef.current];
        if (activeHunterRef.current?.alive) {
          simEntities.push(activeHunterRef.current);
        }
        const visibleChunks = [];
        const visibleEntities: WorldEntity[] = [...tamedCompanionsRef.current];
        if (activeHunterRef.current?.alive) {
          visibleEntities.push(activeHunterRef.current);
        }

        // Pre-load & simulate 1 extra chunk ring around the viewport so animals
        // chasing or wandering across chunk borders stay visible and active
        for (let cy = minCy - 1; cy <= maxCy + 1; cy++) {
          for (let cx = minCx - 1; cx <= maxCx + 1; cx++) {
            const chunk = gen.getChunk(cx, cy);
            const inView =
              cx >= minCx && cx <= maxCx && cy >= minCy && cy <= maxCy;
            if (inView) {
              visibleChunks.push(chunk);
            }
            for (const ent of chunk.entities) {
              simEntities.push(ent);
              if (
                ent.x >= minTileX - 3 &&
                ent.x <= maxTileX + 3 &&
                ent.y >= minTileY - 3 &&
                ent.y <= maxTileY + 3
              ) {
                visibleEntities.push(ent);
              }
            }
          }
        }

        updateEcosystem(simEntities, gen, dt, {
          mode: modeRef.current,
          playerX: playerRef.current.x,
          playerY: playerRef.current.y,
          onPlayerDamaged: (amount, attackerName) => {
            if (modeRef.current !== 'survival') return;
            if (dashTimerRef.current > 0) return; // i-frames during Dodge Dash
            const diffMult =
              difficultyRef.current === 'easy'
                ? 0.65
                : difficultyRef.current === 'hard'
                ? 1.45
                : difficultyRef.current === 'hardcore'
                ? 1.6
                : 1;
            const scaledDmg = Math.max(1, Math.round(amount * diffMult));
            sfx.playHurt();
            playerRef.current.hp = Math.max(0, playerRef.current.hp - scaledDmg);
            if (playerRef.current.hp <= 0) {
              if (difficultyRef.current === 'hardcore') {
                setPlayerHp(0);
                setHardcoreKiller(attackerName);
                setHardcoreGameOver(true);
                return;
              }
              const spawn = respawnPointRef.current ?? gen.findSafeSpawn();
              playerRef.current.x = spawn.x;
              playerRef.current.y = spawn.y;
              playerRef.current.hp = 100;
              showToast(
                respawnPointRef.current
                  ? `Knocked out by ${attackerName}! Respawned at your Bed.`
                  : `Knocked out by ${attackerName}! Respawned safely at camp.`
              );
            }
          },
          onEvent: (ev) => {
            const distToPlayer = Math.hypot(
              ev.x - playerRef.current.x,
              ev.y - playerRef.current.y
            );
            if (distToPlayer < 12) {
              showToast(ev.text);
            }
          },
        });

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.imageSmoothingEnabled = false;
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, viewW, viewH);

          // Pass 1: Ground tiles
          const renderables: Array<{ sortY: number; draw: () => void }> = [];
          const shadowDraws: Array<() => void> = [];
          const shadowVec = getShadowVector(dayPhaseRef.current);
          const lights: LightSource[] = [];

          for (const chunk of visibleChunks) {
            for (let ly = 0; ly < CHUNK_SIZE; ly++) {
              for (let lx = 0; lx < CHUNK_SIZE; lx++) {
                const tile = chunk.tiles[ly * CHUNK_SIZE + lx];
                if (
                  tile.x < minTileX ||
                  tile.x > maxTileX ||
                  tile.y < minTileY ||
                  tile.y > maxTileY
                ) {
                  continue;
                }
                const sx = Math.floor(tile.x * tilePx - camX);
                const sy = Math.floor(tile.y * tilePx - camY);

                // +1px overlap eliminates sub-pixel seams on 125%/150% DPR displays
                const isWaterTile =
                  tile.tile === 'water' || tile.tile === 'deep_water';
                drawSprite(ctx, tile.tile, sx, sy, tilePx + 1, false, {
                  flipX: (tile.x & 1) !== 0,
                  flipY: isWaterTile ? false : (tile.y & 1) !== 0,
                });
                if (isWaterTile) {
                  drawWaterWaveShimmer(
                    ctx,
                    sx,
                    sy,
                    tilePx,
                    tile.x,
                    tile.y,
                    now / 1000,
                    tile.tile === 'deep_water'
                  );
                }
                drawTileTransitions(ctx, tile.tile, sx, sy, tilePx, {
                  up: gen.getTile(tile.x, tile.y - 1).tile,
                  down: gen.getTile(tile.x, tile.y + 1).tile,
                  left: gen.getTile(tile.x - 1, tile.y).tile,
                  right: gen.getTile(tile.x + 1, tile.y).tile,
                  upLeft: gen.getTile(tile.x - 1, tile.y - 1).tile,
                  upRight: gen.getTile(tile.x + 1, tile.y - 1).tile,
                  downLeft: gen.getTile(tile.x - 1, tile.y + 1).tile,
                  downRight: gen.getTile(tile.x + 1, tile.y + 1).tile,
                });

                if (tile.prop) {
                  const propKey = tile.prop;
                  if (!tile.solid) {
                    // Walk-over ground decals (flowers, mushrooms) draw under player & animals
                    if (propKey === 'mushroom') {
                      drawSpriteShadow(ctx, propKey, sx, sy, tilePx, shadowVec);
                    }
                    drawSprite(
                      ctx,
                      propKey,
                      sx,
                      sy,
                      tilePx,
                      showLabelsRef.current
                    );
                  } else {
                    shadowDraws.push(() =>
                      drawSpriteShadow(ctx, propKey, sx, sy, tilePx, shadowVec)
                    );
                    shadowDraws.push(() =>
                      drawSpriteShadow(ctx, propKey, sx, sy, tilePx, shadowVec)
                    );
                    renderables.push({
                      sortY: tile.y + 0.9,
                      draw: () =>
                        drawSprite(
                          ctx,
                          propKey,
                          sx,
                          sy,
                          tilePx,
                          showLabelsRef.current
                        ),
                    });
                  }
                }
                if (tile.structure) {
                  const structKey = tile.structure;
                  if (
                    structKey === 'campfire' ||
                    structKey === 'torch' ||
                    structKey === 'cozy_cabin' ||
                    structKey === 'forest_shrine'
                  ) {
                    const radiusTiles =
                      structKey === 'campfire'
                        ? 3.8
                        : structKey === 'torch'
                        ? 3.0
                        : structKey === 'cozy_cabin'
                        ? 3.2
                        : 2.6;
                    lights.push({
                      x: sx + tilePx / 2,
                      y: sy + tilePx / 2,
                      radiusPx: tilePx * radiusTiles,
                      warm: true,
                    });
                  }
                  shadowDraws.push(() =>
                    drawSpriteShadow(ctx, structKey, sx, sy, tilePx, shadowVec)
                  );
                  shadowDraws.push(() =>
                    drawSpriteShadow(ctx, structKey, sx, sy, tilePx, shadowVec)
                  );
                  renderables.push({
                    sortY: tile.y + 0.95,
                    draw: () =>
                      drawSprite(
                        ctx,
                        structKey,
                        sx,
                        sy,
                        tilePx,
                        showLabelsRef.current
                      ),
                  });
                }
              }
            }
          }

          // Update camera ref for accurate mouse-to-tile placement
          cameraRef.current = { camX, camY, tilePx };

          // Draw custom Bed respawn marker if set
          if (respawnPointRef.current) {
            const bx = Math.floor((respawnPointRef.current.x - 0.5) * tilePx - camX);
            const by = Math.floor((respawnPointRef.current.y - 0.5) * tilePx - camY);
            lights.push({
              x: bx + tilePx / 2,
              y: by + tilePx / 2,
              radiusPx: tilePx * 2.4,
              warm: true,
            });
            ctx.save();
            ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
            ctx.fillRect(bx + 6, by + 6, tilePx - 12, tilePx - 12);
            ctx.font = `${Math.floor(tilePx * 0.52)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🛏️', bx + tilePx / 2, by + tilePx / 2);
            ctx.restore();
          }

          // Grounded Ghost-Tile Placement Preview
          if (placingBuildRef.current) {
            const target = getBuildTarget(placingBuildRef.current.item);
            if (target) {
              const gx = Math.floor(target.tx * tilePx - camX);
              const gy = Math.floor(target.ty * tilePx - camY);
              ctx.save();
              ctx.globalAlpha = target.valid ? 0.65 : 0.4;
              drawSprite(
                ctx,
                placingBuildRef.current.item,
                gx,
                gy,
                tilePx,
                false
              );
              ctx.globalAlpha = 1;
              ctx.fillStyle = target.valid
                ? 'rgba(34, 197, 94, 0.25)'
                : 'rgba(239, 68, 68, 0.28)';
              ctx.fillRect(gx, gy, tilePx, tilePx);
              ctx.strokeStyle = target.valid ? '#4ade80' : '#f87171';
              ctx.lineWidth = 2.5;
              ctx.strokeRect(gx + 1.5, gy + 1.5, tilePx - 3, tilePx - 3);
              ctx.restore();
            }
          }

          // Collect alive animals for Y-sorting
          const timeSec = now / 1000;
          for (const ent of visibleEntities) {
            if (!ent.alive) continue;
            const sx = Math.floor((ent.x - 0.5) * tilePx - camX);
            const sy = Math.floor((ent.y - 0.5) * tilePx - camY);
            const entTile = gen.getTile(Math.floor(ent.x), Math.floor(ent.y));
            const entInWater =
              entTile.tile === 'water' || entTile.tile === 'deep_water';
            const canFly =
              ent.isBoss && ent.bossId
                ? Boolean(BOSS_CATALOG[ent.bossId].canFly)
                : Boolean(CRITTER_CATALOG[ent.kind as CritterId]?.canFly);
            if (!entInWater || canFly) {
              shadowDraws.push(() =>
                drawEntitySprite(
                  ctx,
                  ent,
                  sx,
                  sy,
                  tilePx,
                  timeSec,
                  false,
                  shadowVec
                )
              );
            }
            renderables.push({
              sortY: ent.y,
              draw: () => {
                if (entInWater && !canFly) {
                  drawSwimRipple(ctx, sx, sy, tilePx, timeSec);
                }
                drawEntitySprite(
                  ctx,
                  ent,
                  sx,
                  sy,
                  tilePx,
                  timeSec,
                  showLabelsRef.current,
                  undefined,
                  entInWater && !canFly
                );
                drawAnimalOverlays(ctx, sx, sy, tilePx, ent);
              },
            });
          }

          // Collect remote players for Y-sorting
          for (const rp of remotePlayersRef.current.values()) {
            const rx = Math.floor((rp.x - 0.5) * tilePx - camX);
            const ry = Math.floor((rp.y - 0.5) * tilePx - camY);
            renderables.push({
              sortY: rp.y,
              draw: () => {
                if (rp.swimming) {
                  drawSwimRipple(ctx, rx, ry, tilePx, timeSec);
                }
                if (dashTimerRef.current > 0) {
                ctx.save();
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(
                  px + tilePx / 2,
                  py + tilePx / 2,
                  tilePx * 0.55,
                  0,
                  Math.PI * 2
                );
                ctx.stroke();
                ctx.restore();
              }
              drawPlayerSprite(
                  ctx,
                  rx,
                  ry,
                  tilePx,
                  {
                    facing: rp.facing,
                    moving: rp.moving,
                    swimming: rp.swimming,
                    swinging: rp.swinging,
                    timeSec,
                  },
                  showLabelsRef.current
                );
                // Nametag above remote player
                ctx.save();
                ctx.font = 'bold 10px monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'bottom';
                const tw = ctx.measureText(rp.name).width + 8;
                ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
                ctx.fillRect(rx + tilePx / 2 - tw / 2, ry - 14, tw, 12);
                ctx.fillStyle = '#93c5fd';
                ctx.fillText(rp.name, rx + tilePx / 2, ry - 3);
                ctx.restore();
              },
            });
          }

          // Collect player for Y-sorting
          const px = Math.floor((playerRef.current.x - 0.5) * tilePx - camX);
          const py = Math.floor((playerRef.current.y - 0.5) * tilePx - camY);
          if (!playerInWater) {
            const pMoving =
              Boolean(keysRef.current['w'] || keysRef.current['a'] || keysRef.current['s'] || keysRef.current['d'] || keysRef.current['arrowup'] || keysRef.current['arrowdown'] || keysRef.current['arrowleft'] || keysRef.current['arrowright']);
            shadowDraws.push(() =>
              drawPlayerShadow(
                ctx,
                px,
                py,
                tilePx,
                playerRef.current.facing,
                pMoving,
                timeSec,
                shadowVec
              )
            );
          }
          if (!playerInWater) {
            shadowDraws.push(() =>
              drawPlayerShadow(
                ctx,
                px,
                py,
                tilePx,
                playerRef.current.facing,
                Boolean(
                  keysRef.current['w'] ||
                    keysRef.current['a'] ||
                    keysRef.current['s'] ||
                    keysRef.current['d'] ||
                    keysRef.current['arrowup'] ||
                    keysRef.current['arrowdown'] ||
                    keysRef.current['arrowleft'] ||
                    keysRef.current['arrowright']
                ),
                timeSec,
                shadowVec
              )
            );
          }
          renderables.push({
            sortY: playerRef.current.y,
            draw: () => {
              if (playerInWater) {
                drawSwimRipple(ctx, px, py, tilePx, timeSec);
              }
              if (dashTimerRef.current > 0) {
                ctx.save();
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(
                  px + tilePx / 2,
                  py + tilePx / 2,
                  tilePx * 0.55,
                  0,
                  Math.PI * 2
                );
                ctx.stroke();
                ctx.restore();
              }
              drawPlayerSprite(
                ctx,
                px,
                py,
                tilePx,
                {
                  facing: playerRef.current.facing,
                  moving: isMoving,
                  swimming: playerInWater,
                  swinging: slashAnimRef.current.active,
                  timeSec,
                },
                showLabelsRef.current
              );
              if (slashAnimRef.current.active) {
                const swingColor =
                  slashAnimRef.current.tool === 'axe'
                    ? '251, 191, 36'
                    : slashAnimRef.current.tool === 'pickaxe'
                    ? '125, 211, 252'
                    : '248, 250, 252';
                drawToolSwing(
                  ctx,
                  px,
                  py,
                  tilePx,
                  playerRef.current.facing,
                  1 - slashAnimRef.current.timer / 0.18,
                  swingColor
                );
              }
            },
          });

          // Pass 1.5: Time-of-day ground shadows under foreground elements
          for (const drawShadow of shadowDraws) {
            drawShadow();
          }

          // Pass 2: Y-sorted props, structures, animals & player
          renderables.sort((a, b) => a.sortY - b.sortY);
          for (const item of renderables) {
            item.draw();
          }

          // Pass 3: Day / Night Cycle + Warm Light Cutouts
          lights.push({
            x: px + tilePx / 2,
            y: py + tilePx / 2,
            radiusPx: tilePx * 2.3,
            warm: false,
          });
          if (!lightCanvasRef.current && typeof document !== 'undefined') {
            lightCanvasRef.current = document.createElement('canvas');
          }
          if (lightCanvasRef.current) {
            renderDayNightLighting(
              ctx,
              lightCanvasRef.current,
              viewW,
              viewH,
              dayPhaseRef.current,
              lights,
              timeSec
            );
          }

          ctx.restore();
        }

        // 3. Throttled HUD & discovery checks
        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.12) {
          hudSyncAccum = 0;
          const tx = Math.floor(playerRef.current.x);
          const ty = Math.floor(playerRef.current.y);
          setCoords({ x: tx, y: ty });
          setPlayerHp(Math.round(playerRef.current.hp));

          const currentTile = gen.getTile(tx, ty);
          setCurrentBiome(currentTile.biome);
          setIsSwimming(
            currentTile.tile === 'water' || currentTile.tile === 'deep_water'
          );
          const pInfo = getTimePhaseInfo(dayPhaseRef.current);
          setTimeBadge({ label: pInfo.label, icon: pInfo.icon });

          const bInfo = BIOME_CATALOG[currentTile.biome];
          if (
            recordDiscovery(`biome:${currentTile.biome}`, {
              id: currentTile.biome,
              category: 'biome',
              name: bInfo.name,
              description: bInfo.description,
            })
          ) {
            showToast(`Entered new biome: ${bInfo.name}!`);
          }

          let bestTarget: InteractableTarget | null = null;
          let bestDist = 1.85;

          for (let oy = -2; oy <= 2; oy++) {
            for (let ox = -2; ox <= 2; ox++) {
              const t = gen.getTile(tx + ox, ty + oy);
              if (t.structure) {
                const d = Math.hypot(
                  t.x + 0.5 - playerRef.current.x,
                  t.y + 0.5 - playerRef.current.y
                );
                if (d < bestDist) {
                  bestDist = d;
                  bestTarget = {
                    type: 'structure',
                    tile: t,
                    label: STRUCTURE_CATALOG[t.structure].name,
                  };
                }
              }
            }
          }

          for (const ent of visibleEntities) {
            if (!ent.alive) continue;
            const d = Math.hypot(
              ent.x - playerRef.current.x,
              ent.y - playerRef.current.y
            );
            if (d < bestDist) {
              bestDist = d;
              if (ent.isVillager) {
                bestTarget = {
                  type: 'critter',
                  entity: ent,
                  label: `Press E / Talk: ${ent.name}`,
                };
                continue;
              }
              if (ent.isBoss) {
                bestTarget = {
                  type: 'critter',
                  entity: ent,
                  label: `F: Fight Boss (${ent.name})`,
                };
                continue;
              }
              const stats = getCritterStats(ent.kind as CritterId);
              let actionLabel = `Press E / Talk: ${ent.name}`;
              if (
                modeRef.current === 'survival' &&
                stats.tameable &&
                !ent.tamed &&
                meatRef.current > 0
              ) {
                actionLabel = `Press E to Feed Meat (${Math.round(ent.friendship)}/100): ${ent.name}`;
              } else if (modeRef.current === 'survival' && !ent.tamed) {
                actionLabel = `E: Talk • F: Knife (${ent.name})`;
              }
              bestTarget = {
                type: 'critter',
                entity: ent,
                label: actionLabel,
              };
            }
          }

          nearbyTargetRef.current = bestTarget;
          setNearbyPrompt(
            bestTarget
              ? bestTarget.type === 'structure'
                ? `Press E / Talk: ${bestTarget.label}`
                : bestTarget.label
              : null
          );

          // Update terrain-only Minimap (no boss spoilers so exploring stays exciting)
          const mini = minimapRef.current;
          if (mini) {
            const mctx = mini.getContext('2d');
            if (mctx) {
              const radius = 14;
              const cell = 3; // 29 * 3 = 87px
              for (let dy = -radius; dy <= radius; dy++) {
                for (let dx = -radius; dx <= radius; dx++) {
                  const mt = gen.getTile(tx + dx, ty + dy);
                  mctx.fillStyle = BIOME_CATALOG[mt.biome].badgeColor;
                  mctx.fillRect((dx + radius) * cell, (dy + radius) * cell, cell, cell);
                }
              }
              // Draw player dot in center
              mctx.fillStyle = '#ffffff';
              mctx.fillRect(radius * cell - 1, radius * cell - 1, 5, 5);
            }
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [recordDiscovery, showToast]);

  const handleToggleMode = () => {
    const next: GameMode = mode === 'explorer' ? 'survival' : 'explorer';
    modeRef.current = next;
    setMode(next);
    showToast(
      next === 'survival'
        ? 'Survival Mode: Predators attack! Use Knife (F) to hunt & Meat (E) to tame!'
        : 'Explorer Mode: Peaceful exploration & free Creative Building (Z)!'
    );
  };

  const handleSeedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericSeed = sanitizeNumericSeed(seedInput);
    initWorld(numericSeed);
    showToast(`Generated world for seed #${numericSeed}`);
  };

  const handleRandomSeed = () => {
    const pick = generateNumericSeed();
    initWorld(pick);
    showToast(`New world seed: #${pick}`);
  };

  const handleLauncherPlayWorld = (w: SaveState) => {
    inLauncherRef.current = false;
    setInLauncher(false);
    setMenuOpen(false);
    initWorld(
      w.seed,
      { x: w.playerX, y: w.playerY },
      w.discoveries,
      w.mode,
      w.playerHp,
      w.meatCount,
      w.tamedCompanions,
      w.reserveCompanions,
      w.collectedKeys,
      w.hunterDefeated,
      w.unlockedTools,
      w.hasChoppedTree,
      w.hasHuntedSheep,
      w.hasBed,
      w.respawnPoint,
      w.id,
      w.worldName,
      w.woodCount,
      w.stoneCount,
      w.tribeAmbushTriggered,
      w.difficulty
    );
    if (isNativeAppPlatform()) {
      mpClientRef.current?.connect(
        roomCodeRef.current,
        w.seed,
        playerNameRef.current,
        w.playerX,
        w.playerY,
        playerRef.current.facing,
        settingsRef.current.wsUrlOverride
      );
    }
  };

  const handleLauncherCreateWorld = (
    name: string,
    numericSeed: string,
    chosenMode: GameMode,
    chosenDifficulty: DifficultyMode = 'normal'
  ) => {
    const id = `world-${Date.now()}`;
    inLauncherRef.current = false;
    setInLauncher(false);
    setMenuOpen(false);
    setHardcoreGameOver(false);
    initWorld(
      numericSeed,
      undefined,
      {},
      chosenMode,
      chosenMode === 'survival' ? 70 : 100,
      0,
      [],
      [],
      [],
      false,
      ['knife'],
      false,
      false,
      false,
      null,
      id,
      name,
      0,
      0,
      false,
      chosenDifficulty
    );
    // Prologue Setup: place a warm campfire and Lyra (companion) beside spawn in Survival story mode
    if (chosenMode === 'survival') {
      const gen = worldRef.current;
      if (gen) {
        const tx = Math.floor(playerRef.current.x);
        const ty = Math.floor(playerRef.current.y);
        const campTile = gen.getTile(tx + 1, ty);
        if (campTile && campTile.biome !== 'ocean') {
          campTile.prop = null;
          campTile.solid = false;
          campTile.structure = 'campfire';
        }
        const { cx, cy } = worldToChunk(tx + 1, ty);
        const ch = gen.getChunk(cx, cy);
        if (!ch.entities.some((e) => e.id === 'companion:lyra')) {
          ch.entities.push({
            id: 'companion:lyra',
            kind: 'player',
            name: 'Lyra',
            x: tx + 1.5,
            y: ty + 1.2,
            homeX: tx + 1.5,
            homeY: ty + 1.2,
            vx: 0,
            vy: 0,
            facing: 'left',
            state: 'idle',
            stateTimer: 1.5,
            alive: true,
            respawnTimer: 0,
            hp: 100,
            maxHp: 100,
            friendship: 100,
            tamed: false,
            attackCooldown: 0,
            isCompanion: true,
            villagerRole: 'Partner',
            villagerLine:
              'You took a hard fall from that jeep... Rest by the campfire and gather berries & wood!',
          });
        }
      }
      setPrologueOpen(true);
    }
    if (isNativeAppPlatform()) {
      mpClientRef.current?.connect(
        roomCodeRef.current,
        numericSeed,
        playerNameRef.current,
        playerRef.current.x,
        playerRef.current.y,
        playerRef.current.facing,
        settingsRef.current.wsUrlOverride
      );
    }
  };

  const handleLauncherJoinMultiplayer = (
    room: string,
    numericSeed: string,
    username: string,
    wsUrlOverride?: string
  ) => {
    if (wsUrlOverride !== undefined) {
      const nextSettings = { ...settingsRef.current, wsUrlOverride };
      settingsRef.current = nextSettings;
      setSettings(nextSettings);
      saveSettings(nextSettings);
    }
    const id = `world-${Date.now()}`;
    inLauncherRef.current = false;
    setInLauncher(false);
    setMenuOpen(false);
    roomCodeRef.current = room;
    playerNameRef.current = username;
    setRoomCode(room);
    setRoomInput(room);
    setPlayerName(username);
    initWorld(
      numericSeed,
      undefined,
      {},
      settingsRef.current.defaultMode,
      100,
      0,
      [],
      [],
      [],
      false,
      ['knife'],
      false,
      false,
      false,
      null,
      id,
      `MP: ${room}`
    );
    mpClientRef.current?.connect(
      room,
      numericSeed,
      username,
      playerRef.current.x,
      playerRef.current.y,
      playerRef.current.facing,
      settingsRef.current.wsUrlOverride
    );
  };

  const handleBackToLauncher = () => {
    if (worldRef.current) {
      saveWorldState({
        id: worldIdRef.current,
        worldName: worldNameRef.current,
        seed: worldRef.current.seedStr,
        mode: modeRef.current,
        difficulty: difficultyRef.current,
        playerX: playerRef.current.x,
        playerY: playerRef.current.y,
        playerHp: playerRef.current.hp,
        meatCount: meatRef.current,
        woodCount: woodRef.current,
        stoneCount: stoneRef.current,
        unlockedTools: unlockedToolsRef.current,
        hasChoppedTree: hasChoppedTreeRef.current,
        hasHuntedSheep: hasHuntedSheepRef.current,
        hasBed: hasBedRef.current,
        respawnPoint: respawnPointRef.current,
        tamedCompanions: serializeTamed(),
        reserveCompanions: reserveCompanionsRef.current,
        collectedKeys: collectedKeysRef.current,
        hunterDefeated: hunterDefeatedRef.current,
        tribeAmbushTriggered: tribeAmbushTriggeredRef.current,
        discoveries: discoveriesRef.current,
        lastPlayedAt: Date.now(),
      });
    }
    setWorlds(loadAllWorlds());
    setMenuOpen(false);
    inLauncherRef.current = true;
    setInLauncher(true);
  };

  const handleToggleLabels = () => {
    const next = !showLabels;
    setShowLabels(next);
    showLabelsRef.current = next;
  };

  const handleDirectionChange = (
    dir: keyof VirtualInputState,
    pressed: boolean
  ) => {
    virtualInputRef.current[dir] = pressed;
  };

  const handleCopyInvite = async () => {
    const targetRoom =
      roomCode === 'public'
        ? `trail-${Math.floor(1000 + Math.random() * 9000)}`
        : roomCode;
    if (targetRoom !== roomCode) {
      roomCodeRef.current = targetRoom;
      setRoomCode(targetRoom);
      setRoomInput(targetRoom);
      mpClientRef.current?.connect(
        targetRoom,
        seed,
        playerNameRef.current,
        playerRef.current.x,
        playerRef.current.y,
        playerRef.current.facing
      );
    }
    const url = `${window.location.origin}/?room=${encodeURIComponent(targetRoom)}&seed=${encodeURIComponent(seed)}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Invite link copied! Room: ${targetRoom}`);
    } catch {
      showToast(`Room: ${targetRoom} (copy URL from address bar)`);
    }
  };

  const buildBattleSquad = (): BattleUnit[] => {
    if (tamedCompanionsRef.current.length === 0) {
      return [{ kind: 'bunny', name: 'Meadow Bunny', hp: 50, maxHp: 50, atk: 12 }];
    }
    return tamedCompanionsRef.current.slice(0, MAX_SQUAD).map((c) => {
      const stats = getCritterStats(c.kind as CritterId);
      return {
        kind: c.kind,
        name: c.name,
        hp: stats.maxHp,
        maxHp: stats.maxHp,
        atk: Math.max(12, stats.attackDamage),
      };
    });
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const nextRoom = roomInput.trim() || 'public';
    const nextName = playerName.trim() || 'Explorer';
    roomCodeRef.current = nextRoom;
    setRoomCode(nextRoom);
    if (nextRoom !== roomCode) {
      mpClientRef.current?.connect(
        nextRoom,
        seed,
        nextName,
        playerRef.current.x,
        playerRef.current.y,
        playerRef.current.facing
      );
    } else {
      mpClientRef.current?.setGuestName(nextName);
    }
    showToast(`Room "${nextRoom}" updated.`);
  };

  const biomeMeta = BIOME_CATALOG[currentBiome];
  const discoveryCount = Object.keys(discoveries).length;
  const totalDiscoverables =
    Object.keys(BIOME_CATALOG).length +
    Object.keys(STRUCTURE_CATALOG).length +
    Object.keys(CRITTER_CATALOG).length;

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-slate-950 text-slate-100 select-none">
      {isNativeApp && showSplash && (
        <NoParkSplash onComplete={() => setShowSplash(false)} />
      )}
      {/* Fullscreen Pixel Canvas */}
      <canvas
        ref={canvasRef}
        onMouseMove={(e) => {
          mouseScreenRef.current = { x: e.clientX, y: e.clientY };
        }}
        onMouseLeave={() => {
          mouseScreenRef.current = null;
        }}
        onClick={() => {
          if (placingBuildRef.current) {
            handlePlaceBuild();
          }
        }}
        onContextMenu={(e) => {
          if (placingBuildRef.current) {
            e.preventDefault();
            placingBuildRef.current = null;
            setPlacingBuild(null);
          }
        }}
        className={`block h-full w-full ${placingBuild ? 'cursor-crosshair' : ''}`}
      />

      {/* Active Grounded Placement Banner */}
      {placingBuild && !inLauncher && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-20 flex justify-center px-4">
          <div className="pointer-events-auto flex items-center gap-3 rounded-xl border-2 border-emerald-400/50 bg-[#2a170b]/95 px-4 py-2 text-xs font-bold text-amber-100 shadow-2xl">
            <span>
              🧱 Placing{' '}
              <strong className="capitalize text-emerald-300">
                {placingBuild.item.replace('_', ' ')}
              </strong>{' '}
              — Click tile or press E/F to build
            </span>
            <button
              type="button"
              onClick={() => {
                placingBuildRef.current = null;
                setPlacingBuild(null);
              }}
              className="rounded-lg bg-rose-700 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-rose-600"
            >
              Cancel (Esc)
            </button>
          </div>
        </div>
      )}

      {inLauncher && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <GameLauncher
            worlds={worlds}
            settings={settings}
            isNativeApp={isNativeApp}
            onPlayWorld={handleLauncherPlayWorld}
            onCreateWorld={handleLauncherCreateWorld}
            onDeleteWorld={(id) => setWorlds(deleteWorldState(id))}
            onClearAllWorlds={() => {
              clearAllWorlds();
              setWorlds([]);
            }}
            onJoinMultiplayer={handleLauncherJoinMultiplayer}
            onUpdateSettings={(next) => {
              settingsRef.current = next;
              tilePxRef.current = next.cameraTilePx;
              showLabelsRef.current = next.showLabels;
              sfx.enabled = next.soundEnabled;
              setSettings(next);
              setShowLabels(next.showLabels);
              saveSettings(next);
            }}
          />
        </div>
      )}

      {/* Top HUD */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-2 p-3 sm:p-4">
        {/* Left: Biome, Coordinates & Time HUD */}
        <div className="pointer-events-auto flex flex-col items-start gap-1.5">
          <div className="relative aspect-[3401/778] w-[310px] drop-shadow-lg sm:w-[410px]">
            <Image
              src="/cord_bg.png"
              alt="Coordinates HUD"
              fill
              unoptimized
              className="pointer-events-none object-contain select-none"
            />
            {/* Biome Name on wooden plank */}
            <div className="absolute top-[43%] right-[46%] bottom-[13%] left-[12%] flex items-center justify-center gap-1.5 px-1">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/40"
                style={{ backgroundColor: biomeMeta.badgeColor }}
              />
              <span className="truncate text-[11px] font-extrabold tracking-tight text-amber-50 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] sm:text-xs">
                {biomeMeta.name}
              </span>
            </div>
            {/* Coordinates on parchment scroll */}
            <div className="absolute top-[48%] right-[24.5%] bottom-[16%] left-[55.5%] flex items-center justify-center px-1">
              <span className="truncate font-mono text-[10px] font-extrabold text-[#3f1d0b] sm:text-[11px]">
                {settings.showCoordinates === false
                  ? '---, ---'
                  : `${coords.x}, ${coords.y}`}
              </span>
            </div>
            {/* Time of Day inside right recessed slot */}
            <div className="absolute top-[47%] right-[4.5%] bottom-[16%] left-[84.5%] flex items-center justify-center px-0.5">
              <span className="truncate text-[10px] font-bold text-amber-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] sm:text-[11px]">
                {timeBadge.label}
              </span>
            </div>
          </div>
          {isSwimming && (
            <span className="rounded-lg border border-sky-400/30 bg-sky-900/80 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200 shadow">
              Swimming
            </span>
          )}
        </div>

        {/* Right: Single Pause / Menu Button + Minimap & Key Compass */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/80 px-3.5 py-2 text-xs font-bold text-slate-100 backdrop-blur-md shadow-lg hover:bg-slate-800"
          >
            <span>⏸</span>
            <span>Menu</span>
          </button>

          {!inLauncher && (
            <div className="hidden flex-col items-center gap-1 rounded-xl border border-white/15 bg-slate-950/80 p-1.5 backdrop-blur-md shadow-lg sm:flex">
              <canvas
                ref={minimapRef}
                width={87}
                height={87}
                className="rounded-lg border border-white/10 [image-rendering:pixelated]"
              />
            </div>
          )}
        </div>
      </header>

      {/* Nearby Interaction Prompt */}
      {nearbyPrompt && (
        <div className="pointer-events-none fixed inset-x-0 bottom-36 z-20 flex justify-center px-4 md:bottom-28">
          <div className="rounded-full border border-amber-400/40 bg-slate-900/90 px-4 py-1.5 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur-sm">
            {nearbyPrompt}
          </div>
        </div>
      )}

      {/* Bottom-Center Unified Wooden Pixel HUD */}
      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-20 flex items-end justify-center gap-2 px-3">
        <div className="pointer-events-auto flex flex-wrap items-stretch overflow-hidden rounded-xl border-[3px] border-[#3b200e] bg-[#7c4824]/95 shadow-[0_12px_30px_rgba(0,0,0,0.75)] ring-1 ring-[#d19956]/40">
          {/* Compartment 1: Heart HP Bar + 3 Tool Slots */}
          <div className="flex flex-col justify-between gap-1.5 p-2">
            {mode === 'survival' && (
              <div
                className="flex items-center gap-1.5"
                title={`HP: ${playerHp}/100`}
              >
                <Image
                  src="/ui/icon_heart.png"
                  alt="HP"
                  width={18}
                  height={18}
                  unoptimized
                  className="shrink-0 [image-rendering:pixelated]"
                />
                <div className="h-3.5 flex-1 overflow-hidden rounded-sm border-2 border-[#3b200e] bg-[#2a1508]">
                  <div
                    className="h-full bg-rose-500 transition-all"
                    style={{ width: `${playerHp}%` }}
                  />
                </div>
                <span className="min-w-[24px] text-right font-mono text-xs font-extrabold text-amber-50 drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
                  {playerHp}
                </span>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'knife', src: '/ui/slot_knife.png', keyNum: '1', title: 'Knife (1)' },
                  { id: 'axe', src: '/ui/slot_axe.png', keyNum: '2', title: 'Axe (2)' },
                  { id: 'pickaxe', src: '/ui/slot_pickaxe.png', keyNum: '3', title: 'Pickaxe (3)' },
                ] as const
              ).map((slot) => {
                const unlocked = unlockedTools.includes(slot.id);
                const selected = activeTool === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    title={unlocked ? slot.title : `${slot.title} — Locked`}
                    onClick={() => selectTool(slot.id)}
                    className={`relative rounded-lg transition-transform focus:outline-none ${
                      !unlocked
                        ? 'opacity-55 grayscale cursor-not-allowed'
                        : selected
                        ? 'scale-105'
                        : 'opacity-90 hover:opacity-100 hover:scale-105'
                    }`}
                  >
                    <Image
                      src={slot.src}
                      alt={slot.title}
                      width={52}
                      height={52}
                      unoptimized
                      className="[image-rendering:pixelated]"
                    />
                    {selected && unlocked && (
                      <div className="pointer-events-none absolute top-[6%] right-[4%] bottom-[10%] left-[12%]">
                        <Image
                          src="/ui/frame_slot_active.png"
                          alt="Active"
                          fill
                          unoptimized
                          className="object-fill [image-rendering:pixelated]"
                        />
                      </div>
                    )}
                    <span className="pointer-events-none absolute top-[17%] left-[16%] flex h-[22%] w-[22%] items-center justify-center font-mono text-[10px] font-extrabold text-amber-100 drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
                      {slot.keyNum}
                    </span>
                    {!unlocked && (
                      <span className="absolute inset-0 flex items-center justify-center">
                        <Image
                          src="/ui/icon_lock.png"
                          alt="Locked"
                          width={22}
                          height={24}
                          unoptimized
                          className="drop-shadow [image-rendering:pixelated]"
                        />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compartment 2: Survival Stats Grid (Meat, Squad, Keys, Wood, Stone) */}
          {mode === 'survival' && (
            <>
              <div className="w-[3px] self-stretch bg-[#3b200e]" />
              <div className="grid grid-cols-3 gap-1.5 p-2">
                <button
                  type="button"
                  onClick={handleEatMeat}
                  title="Eat Meat (+25 HP)"
                  className="flex items-center gap-1.5 rounded-md border border-[#4a2810] bg-[#5c3317]/90 px-2.5 py-1 text-xs font-extrabold text-amber-100 shadow-inner hover:bg-[#6e3e1d]"
                >
                  <Image
                    src="/ui/icon_meat.png"
                    alt="Meat"
                    width={18}
                    height={18}
                    unoptimized
                    className="[image-rendering:pixelated]"
                  />
                  <span className="font-mono">{meatCount}</span>
                </button>

                <div
                  title="Active Tamed Squad"
                  className="flex items-center gap-1.5 rounded-md border border-[#4a2810] bg-[#5c3317]/90 px-2.5 py-1 text-xs font-extrabold text-amber-100 shadow-inner"
                >
                  <Image
                    src="/ui/icon_squad.png"
                    alt="Squad"
                    width={18}
                    height={18}
                    unoptimized
                    className="[image-rendering:pixelated]"
                  />
                  <span className="font-mono">
                    {tamedCount}/{MAX_SQUAD}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleLocateGuardian}
                  title="Biome Keys — Click or press K to locate nearest Guardian"
                  className="flex items-center gap-1.5 rounded-md border border-[#4a2810] bg-[#5c3317]/90 px-2.5 py-1 text-xs font-extrabold text-amber-100 shadow-inner hover:bg-[#6e3e1d]"
                >
                  <Image
                    src="/ui/icon_key.png"
                    alt="Keys"
                    width={18}
                    height={18}
                    unoptimized
                    className="[image-rendering:pixelated]"
                  />
                  <span className="font-mono">
                    {collectedKeys.length}/{ALL_KEY_IDS.length}
                    {hunterDefeated ? '★' : ''}
                  </span>
                </button>

                <div
                  title="Wood"
                  className="flex items-center gap-1.5 rounded-md border border-[#4a2810] bg-[#5c3317]/90 px-2.5 py-1 text-xs font-extrabold text-amber-100 shadow-inner"
                >
                  <Image
                    src="/ui/icon_wood.png"
                    alt="Wood"
                    width={18}
                    height={18}
                    unoptimized
                    className="[image-rendering:pixelated]"
                  />
                  <span className="font-mono">{woodCount}</span>
                </div>

                <div
                  title="Stone"
                  className="flex items-center gap-1.5 rounded-md border border-[#4a2810] bg-[#5c3317]/90 px-2.5 py-1 text-xs font-extrabold text-amber-100 shadow-inner"
                >
                  <Image
                    src="/ui/icon_stone.png"
                    alt="Stone"
                    width={18}
                    height={18}
                    unoptimized
                    className="[image-rendering:pixelated]"
                  />
                  <span className="font-mono">{stoneCount}</span>
                </div>

                {hasEagle ? (
                  <button
                    type="button"
                    onClick={handleEagleFastTravel}
                    title="Soar back to your Rescue Base with your tamed Eagle (G)"
                    className="flex items-center justify-center gap-1 rounded-md border border-sky-400/50 bg-sky-600/90 px-2 py-1 text-[11px] font-extrabold text-white shadow hover:bg-sky-500"
                  >
                    <span>🦅</span>
                    <span>[G]</span>
                  </button>
                ) : (
                  <div className="rounded-md border border-[#4a2810]/40 bg-[#5c3317]/35" />
                )}
              </div>
            </>
          )}

          {/* Compartment 3: Mossy-Green Base / Build Button */}
          <div className="w-[3px] self-stretch bg-[#3b200e]" />
          <div className="flex items-center p-2">
            <button
              type="button"
              onClick={() => setZooOpen(true)}
              className="relative flex h-full min-w-[84px] flex-col items-center justify-center gap-0.5 px-3 py-1.5 text-amber-50 transition hover:brightness-110"
            >
              <Image
                src="/ui/frame_base.png"
                alt="Base Frame"
                fill
                unoptimized
                className="pointer-events-none object-fill [image-rendering:pixelated]"
              />
              <Image
                src="/ui/icon_tent.png"
                alt="Base"
                width={38}
                height={28}
                unoptimized
                className="relative z-10 drop-shadow [image-rendering:pixelated]"
              />
              <span className="relative z-10 text-[11px] font-extrabold tracking-tight drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
                {mode === 'survival' ? 'Base [Z]' : 'Build [Z]'}
              </span>
            </button>
          </div>
        </div>

        {/* Bed Shortcut when crafted */}
        <div className="pointer-events-auto flex items-center">

          {hasBed && (
            <button
              type="button"
              onClick={handleUseBed}
              title={
                respawnPoint
                  ? `Set Respawn Bed (B) — Currently (${Math.floor(respawnPoint.x)}, ${Math.floor(respawnPoint.y)})`
                  : 'Place Bed / Set Respawn Point (B)'
              }
              className="flex h-[54px] w-[54px] items-center justify-center rounded-xl border-2 border-[#3b200e] bg-[#6e4022]/95 text-2xl shadow-lg transition hover:scale-105"
            >
              🛏️
            </button>
          )}
        </div>
      </div>

      {/* Achievement Banner at Top */}
      {achievement && (
        <div className="pointer-events-none fixed inset-x-0 top-4 z-40 flex justify-center px-4">
          <div className="flex items-center gap-3 rounded-2xl border-2 border-amber-400/70 bg-slate-900/95 px-4 py-2.5 shadow-2xl backdrop-blur-md">
            <span className="text-xl">🏆</span>
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                Achievement Unlocked: {achievement.title}
              </div>
              <div className="text-xs text-slate-200">{achievement.subtitle}</div>
              <button
                type="button"
                onClick={handleBackToLauncher}
                className="ui-btn ui-btn-red inline-flex w-full items-center justify-center gap-1.5 text-xs text-red-50"
              >
                <SignOut size={14} weight="duotone" />
                <span>Save &amp; Back to Launcher</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Incoming Squad Battle Invite */}
      {pendingInvite && !activeBattle && (
        <div className="pointer-events-auto fixed inset-x-0 top-20 z-30 flex justify-center px-4">
          <div className="flex items-center gap-3 rounded-2xl border border-amber-400/40 bg-slate-900/95 px-4 py-2.5 text-xs text-slate-100 shadow-2xl backdrop-blur-md">
            <span>
              ⚔️ <strong>{pendingInvite.fromName}</strong> challenges you to a Squad Battle!
            </span>
            <button
              type="button"
              onClick={() =>
                mpClientRef.current?.respondChallenge(
                  pendingInvite.battleId,
                  true,
                  buildBattleSquad()
                )
              }
              className="rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-500"
            >
              Accept
            </button>
            <button
              type="button"
              onClick={() => {
                mpClientRef.current?.respondChallenge(
                  pendingInvite.battleId,
                  false,
                  []
                );
                setPendingInvite(null);
              }}
              className="rounded-lg bg-slate-700 px-2.5 py-1 font-semibold text-slate-200 hover:bg-slate-600"
            >
              Decline
            </button>
          </div>
        </div>
      )}

      {/* Cozy Toast / Dialogue */}
      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-24 z-30 flex justify-center px-4">
          <div className="max-w-md rounded-2xl border border-white/15 bg-slate-900/95 px-4 py-2.5 text-center text-sm text-slate-100 shadow-2xl backdrop-blur-md">
            {toast}
          </div>
        </div>
      )}

      {/* Mobile Touch Controls */}
      <TouchControls
        mode={mode}
        activeTool={activeTool}
        onDirectionChange={handleDirectionChange}
        onInteract={handleInteract}
        onUseTool={handleUseTool}
        canInteract={Boolean(nearbyPrompt)}
      />

      {/* Pause Menu Modal (9-Slice Wooden Board) */}
      {menuOpen && !logOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="launcher-board flex max-h-[90dvh] w-full max-w-md flex-col p-2 text-amber-50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between border-b border-black/30 pb-2.5">
              <h2 className="text-base font-black tracking-tight text-amber-100">
                Game Menu
              </h2>
              <span className="rounded-md border border-[#26140A] bg-black/35 px-2 py-0.5 font-mono text-[11px] text-amber-200/85">
                Seed: {seed}
              </span>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="ui-btn ui-btn-green inline-flex w-full items-center justify-center gap-1.5 text-sm text-white"
              >
                <Play size={14} weight="fill" />
                <span>Resume Game</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMode}
                className={`ui-btn inline-flex w-full items-center justify-center gap-1.5 text-xs ${
                  mode === 'survival'
                    ? 'ui-btn-red text-red-50'
                    : 'ui-btn-green text-white'
                }`}
              >
                {mode === 'survival' ? (
                  <Sword size={14} weight="duotone" />
                ) : (
                  <Compass size={14} weight="duotone" />
                )}
                <span>Mode: {mode === 'survival' ? 'Survival' : 'Explorer'}</span>
              </button>

              <button
                type="button"
                onClick={() => setLogOpen(true)}
                className="ui-btn ui-btn-gold inline-flex w-full items-center justify-center gap-1.5 text-xs text-[#2B1706]"
              >
                <BookOpen size={14} weight="duotone" />
                <span>
                  Discovery Log &amp; Progress ({discoveryCount}/{totalDiscoverables})
                </span>
              </button>

              <div className="world-card flex items-center justify-between text-xs font-extrabold text-amber-100">
                <span className="inline-flex items-center gap-1.5">
                  <Image
                    src="/ui/launcher/icon_key.png"
                    alt="Keys"
                    width={14}
                    height={14}
                    unoptimized
                  />
                  Keys: {collectedKeys.length}/{ALL_KEY_IDS.length}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Image
                    src="/ui/launcher/icon_squad.png"
                    alt="Squad"
                    width={15}
                    height={13}
                    unoptimized
                  />
                  Squad: {tamedCount}/{MAX_SQUAD}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Image
                    src="/ui/icon_meat.png"
                    alt="Meat"
                    width={14}
                    height={14}
                    unoptimized
                    className="[image-rendering:pixelated]"
                  />
                  Meat: {meatCount}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...settings, soundEnabled: !settings.soundEnabled };
                    settingsRef.current = next;
                    sfx.enabled = next.soundEnabled;
                    setSettings(next);
                    saveSettings(next);
                  }}
                  className={`ui-btn text-xs ${
                    settings.soundEnabled
                      ? 'ui-btn-green text-white'
                      : 'ui-btn-red text-red-50'
                  }`}
                >
                  SFX: {settings.soundEnabled ? 'On' : 'Off'}
                </button>

                <button
                  type="button"
                  onClick={handleToggleLabels}
                  className={`ui-btn text-xs ${
                    showLabels
                      ? 'ui-btn-green text-white'
                      : 'ui-btn-red text-red-50'
                  }`}
                >
                  Labels: {showLabels ? 'On' : 'Off'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setDevOpen(true);
                }}
                className="ui-btn ui-btn-gold inline-flex w-full items-center justify-center gap-1.5 text-xs text-[#2B1706]"
              >
                <Wrench size={14} weight="duotone" />
                <span>Dev Animator (F9)</span>
              </button>

              <form
                onSubmit={(e) => {
                  handleSeedSubmit(e);
                  setMenuOpen(false);
                }}
                className="flex items-center gap-1.5 pt-1"
              >
                <input
                  type="text"
                  inputMode="numeric"
                  value={seedInput}
                  onChange={(e) =>
                    setSeedInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 12))
                  }
                  placeholder="Numeric seed..."
                  aria-label="Numeric world seed"
                  className="flex-1 rounded-lg border-2 border-[#26140A] bg-[#1a0e06]/90 px-3 py-2 font-mono text-xs text-amber-50 placeholder-amber-200/40 outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  className="ui-btn ui-btn-gold text-xs text-[#2B1706]"
                >
                  Load
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleRandomSeed();
                    setMenuOpen(false);
                  }}
                  title="Randomize Seed"
                  className="ui-btn ui-btn-gold flex items-center justify-center text-[#2B1706]"
                >
                  <DiceFive size={16} weight="duotone" />
                </button>
              </form>

              {/* Multiplayer, Profile & Squad Battles (Desktop/Mobile Apps Only) */}
              {!isNativeApp ? (
                <div className="rounded-lg border-2 border-[#26140A] bg-black/30 p-3 text-center text-[11px] text-amber-200/75">
                  <span className="font-bold text-amber-300">Web Edition (Single-Player):</span>{' '}
                  Multiplayer &amp; Squad Battles are available in the Desktop (.exe) and Mobile (.apk) apps.
                </div>
              ) : (
                <div className="mt-1 rounded-xl border border-white/10 bg-slate-800/50 p-3">
                <div className="mb-2 flex items-center justify-between text-xs font-bold">
                  <span>
                    Profile {isRegistered ? '★ Verified' : '(Guest)'}
                  </span>
                  <span className="font-mono text-[11px] text-indigo-300">
                    {mpStatus} • {roomCode}
                  </span>
                </div>

                <form onSubmit={handleJoinRoom} className="flex flex-col gap-1.5">
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={playerName}
                      onChange={(e) => {
                        setPlayerName(e.target.value);
                        setAuthError(null);
                      }}
                      placeholder="Username..."
                      className="w-1/2 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs text-white placeholder-slate-400 outline-none focus:ring-1 focus:ring-indigo-400"
                    />
                    <input
                      type="password"
                      value={passwordInput}
                      onChange={(e) => {
                        setPasswordInput(e.target.value);
                        setAuthError(null);
                      }}
                      placeholder="Password (to register/login)"
                      className="w-1/2 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs text-white placeholder-slate-400 outline-none focus:ring-1 focus:ring-indigo-400"
                    />
                  </div>
                  {authError && (
                    <p className="text-[11px] text-rose-300">{authError}</p>
                  )}
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        mpClientRef.current?.registerProfile(
                          playerName,
                          passwordInput
                        )
                      }
                      className="flex-1 rounded-lg bg-amber-600 py-1.5 text-[11px] font-semibold text-white hover:bg-amber-500"
                    >
                      Register
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        mpClientRef.current?.loginProfile(
                          playerName,
                          passwordInput
                        )
                      }
                      className="flex-1 rounded-lg bg-sky-600 py-1.5 text-[11px] font-semibold text-white hover:bg-sky-500"
                    >
                      Login
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        mpClientRef.current?.setGuestName(playerName)
                      }
                      className="flex-1 rounded-lg bg-slate-700 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-600"
                    >
                      Use Guest
                    </button>
                  </div>

                  <div className="mt-1 flex gap-1.5">
                    <input
                      type="text"
                      value={roomInput}
                      onChange={(e) => setRoomInput(e.target.value)}
                      placeholder="Room code..."
                      className="w-1/2 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs text-white placeholder-slate-400 outline-none focus:ring-1 focus:ring-indigo-400"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      Join Room
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyInvite}
                      className="flex-1 rounded-lg bg-indigo-600 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                    >
                      Invite
                    </button>
                  </div>
                </form>

                {roomPlayers.length > 0 && (
                  <div className="mt-2.5 border-t border-white/10 pt-2">
                    <p className="mb-1 text-[11px] font-bold text-slate-300">
                      Players in Room ({roomPlayers.length})
                    </p>
                    <div className="flex max-h-24 flex-col gap-1 overflow-y-auto">
                      {roomPlayers.map((rp) => (
                        <div
                          key={rp.id}
                          className="flex items-center justify-between rounded-lg bg-slate-900/80 px-2.5 py-1 text-xs"
                        >
                          <span>
                            {rp.registered ? '★ ' : ''}
                            {rp.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              mpClientRef.current?.sendChallenge(
                                rp.id,
                                buildBattleSquad()
                              );
                              showToast(`Sent Squad Battle challenge to ${rp.name}!`);
                            }}
                            className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-rose-500"
                          >
                            ⚔️ Battle
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              )}
              <button
                type="button"
                onClick={handleBackToLauncher}
                className="ui-btn ui-btn-red inline-flex w-full items-center justify-center gap-1.5 text-xs text-red-50"
              >
                <SignOut size={14} weight="duotone" />
                <span>Save &amp; Back to Launcher</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global & Room Chat (Desktop/Mobile Apps Only) */}
      {isNativeApp && (
        <ChatOverlay
          status={mpStatus}
          onlineCount={onlineCount}
          messages={chatMessages}
          onSend={(channel, text) => mpClientRef.current?.sendChat(channel, text)}
        />
      )}

      {/* Squad Battle Modal */}
      {isNativeApp && (
        <SquadBattleModal
          battle={activeBattle}
          myId={myMpId}
          onMove={(battleId, move) =>
            mpClientRef.current?.sendBattleMove(battleId, move)
          }
          onClose={() => setActiveBattle(null)}
        />
      )}

      {/* Explorer Creative / Survival Rescue Base Builder Modal */}
      <ZooManagerModal
        open={zooOpen}
        onClose={() => setZooOpen(false)}
        survivalResources={
          mode === 'survival' ? { wood: woodCount, stone: stoneCount } : undefined
        }
        onSetBase={() => {
          const pos = {
            x: Math.round(playerRef.current.x * 10) / 10,
            y: Math.round(playerRef.current.y * 10) / 10,
          };
          respawnPointRef.current = pos;
          setRespawnPoint(pos);
          sfx.playTame();
          showToast(
            `🏕️ Rescue Base respawn set at (${Math.floor(pos.x)}, ${Math.floor(pos.y)})!`
          );
        }}
        onBuildAtPlayer={(item: ZooBuildItemId, woodCost: number, stoneCost: number) => {
          if (mode === 'survival' && (woodRef.current < woodCost || stoneRef.current < stoneCost)) {
            showToast('Not enough Wood or Stone!');
            return;
          }
          const next = { item, woodCost, stoneCost };
          placingBuildRef.current = next;
          setPlacingBuild(next);
          setZooOpen(false);
          showToast(`Aim at a nearby tile and click (or press E/F) to place ${item.replace('_', ' ')}!`);
        }}
      />

      {/* Hardcore Mode Game Over Overlay */}
      {hardcoreGameOver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-3xl border-2 border-red-500/50 bg-slate-950 p-6 text-center text-slate-100 shadow-2xl">
            <div className="text-xs font-extrabold tracking-widest text-red-400 uppercase">
              Hardcore Mode • Permadeath
            </div>
            <h2 className="mt-2 text-2xl font-black text-white">
              You Have Fallen
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Slain by <strong className="text-red-300">{hardcoreKiller || 'the Wildlands'}</strong> in{' '}
              <span className="font-semibold text-amber-200">Hardcore Survival</span>.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-slate-900/70 p-3 text-xs">
              <div>
                <div className="text-slate-400">Sanctuary Keys</div>
                <div className="font-extrabold text-amber-300">
                  {collectedKeys.length}/{ALL_KEY_IDS.length}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Squad Tamed</div>
                <div className="font-extrabold text-emerald-300">
                  {tamedCount}/{MAX_SQUAD}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                deleteWorldState(worldIdRef.current);
                setWorlds(loadAllWorlds());
                setHardcoreGameOver(false);
                setMenuOpen(false);
                inLauncherRef.current = true;
                setInLauncher(true);
              }}
              className="mt-5 w-full rounded-xl bg-red-600 py-2.5 text-xs font-extrabold text-white shadow hover:bg-red-500"
            >
              Delete World &amp; Return to Launcher
            </button>
          </div>
        </div>
      )}

      {/* Prologue Intro Modal */}
      <PrologueModal
        open={prologueOpen}
        onComplete={() => setPrologueOpen(false)}
      />

      {/* Phase 3: 3-Key Tribe Ambush & Lyra Sacrifice Event */}
      <StoryEventModal
        open={ambushModalOpen}
        lines={TRIBE_AMBUSH_LINES}
        onComplete={() => {
          setAmbushModalOpen(false);
          const gen = worldRef.current;
          const px = playerRef.current.x;
          const py = playerRef.current.y;
          // Ensure Lyra appears beside you, wounded (45 HP) from taking the hit
          const lyraComp = tamedCompanionsRef.current.find(
            (c) => c.id === 'companion:lyra'
          );
          if (lyraComp) {
            lyraComp.hp = Math.min(lyraComp.hp, 45);
            lyraComp.x = px + 0.9;
            lyraComp.y = py + 0.6;
          }
          if (gen) {
            const { cx, cy } = worldToChunk(Math.floor(px), Math.floor(py));
            const ch = gen.getChunk(cx, cy);
            const angles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
            angles.forEach((ang, i) => {
              const sx = px + Math.cos(ang) * 4.5;
              const sy = py + Math.sin(ang) * 4.5;
              const tile = gen.getTile(Math.floor(sx), Math.floor(sy));
              const wx = tile.biome !== 'ocean' && !tile.solid ? sx : px + (i - 1) * 2.5;
              const wy = tile.biome !== 'ocean' && !tile.solid ? sy : py + 2.5;
              ch.entities.push({
                id: `tribe_ambush:${Date.now()}:${i}`,
                kind: 'player',
                name: 'Tribe Ambusher',
                x: wx,
                y: wy,
                homeX: wx,
                homeY: wy,
                vx: 0,
                vy: 0,
                facing: 'down',
                state: 'attack_player',
                stateTimer: 0,
                alive: true,
                respawnTimer: 0,
                hp: 75,
                maxHp: 75,
                friendship: 0,
                tamed: false,
                attackCooldown: 0.4,
                isTribe: true,
                faction: 'tribe',
                villagerRole: 'Tribe Ambush',
                villagerLine: 'You cannot hide from the Tribe!',
              });
            });
          }
          sfx.playHit();
          showAchievement(
            'Unbreakable Bond',
            'Lyra took a blow meant for you! Defeat the Tribe ambushers!'
          );
        }}
      />

      {/* Discovery Log Modal */}
      <DiscoveryLogModal
        open={logOpen}
        onClose={() => setLogOpen(false)}
        discoveries={discoveries}
        collectedKeys={collectedKeys}
        hunterDefeated={hunterDefeated}
      />

      {/* Developer Mode: Sprite & Animation Tester */}
      <DevAnimatorModal
        open={devOpen}
        onClose={() => setDevOpen(false)}
        onSpawnEntity={(kind: DevSpawnKind) => {
          const gen = worldRef.current;
          if (!gen) return;
          const sx = playerRef.current.x + 2;
          const sy = playerRef.current.y;
          const { cx, cy } = worldToChunk(Math.floor(sx), Math.floor(sy));
          const ch = gen.getChunk(cx, cy);
          const isBoss = kind in BOSS_CATALOG;
          const isVillager = kind === 'villager';
          const isTribe = kind === 'tribe';
          const hp = isBoss
            ? BOSS_CATALOG[kind as BossId].maxHp
            : isVillager || isTribe
            ? 80
            : getCritterStats(kind as CritterId).maxHp;
          ch.entities.push({
            id: `devspawn:${kind}:${Date.now()}`,
            kind: isVillager || isTribe ? 'player' : kind,
            name: isBoss
              ? BOSS_CATALOG[kind as BossId].name
              : isVillager
              ? 'Dev Villager'
              : isTribe
              ? 'Dev Tribe Warrior'
              : CRITTER_CATALOG[kind as CritterId].name,
            x: sx,
            y: sy,
            homeX: sx,
            homeY: sy,
            vx: 0,
            vy: 0,
            facing: 'down',
            state: 'idle',
            stateTimer: 1,
            alive: true,
            respawnTimer: 0,
            hp,
            maxHp: hp,
            friendship: 0,
            tamed: false,
            attackCooldown: 0,
            isBoss,
            bossId: isBoss ? (kind as BossId) : undefined,
            isVillager,
            isTribe,
            faction: isVillager ? 'village' : isTribe ? 'tribe' : undefined,
            villagerRole: isVillager ? 'Hunter' : isTribe ? 'Wild Tribe' : undefined,
          });
          showToast(`Dev spawned ${kind} nearby!`);
        }}
      />

      {/* Subtle Seed Footer on Desktop */}
      <div className="pointer-events-none fixed bottom-3 left-4 z-10 hidden text-[11px] text-slate-400/80 md:block">
        Seed: <span className="font-mono text-slate-200">{seed}</span>
      </div>
    </div>
  );
}
