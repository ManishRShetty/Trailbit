'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CRITTER_CATALOG, getCritterStats, STRUCTURE_CATALOG } from '@/game/biomes';
import { BOSS_CATALOG } from '@/game/bosses';
import {
  getAllHitboxOverrides,
  getHitbox,
  HitboxRect,
  resetHitbox,
  setHitbox,
} from '@/game/hitboxes';
import { getShadowVector, getTimePhaseInfo } from '@/game/lighting';
import {
  drawAnimalOverlays,
  drawEntitySprite,
  drawPlayerShadow,
  drawPlayerSprite,
  drawSprite,
  drawSpriteShadow,
  getAnimatedSheetInfo,
  getEntityScale,
  hasAnimatedSheet,
  SPRITE_REGISTRY,
  SpriteKey,
} from '@/game/sprites';
import {
  AnimalBehaviorState,
  BossId,
  CritterId,
  PropId,
  StructureId,
  WorldEntity,
} from '@/game/types';

export type DevSpawnKind = CritterId | BossId | 'villager' | 'tribe';
type DevInspectKind = DevSpawnKind | PropId | StructureId | 'player';
type DevCategory =
  | 'all'
  | 'animated'
  | 'critter'
  | 'boss'
  | 'human'
  | 'prop'
  | 'structure';

interface DevAnimatorModalProps {
  open: boolean;
  onClose: () => void;
  onSpawnEntity?: (kind: DevSpawnKind) => void;
}

interface CatalogEntry {
  kind: DevInspectKind;
  label: string;
  category: 'critter' | 'boss' | 'human' | 'prop' | 'structure';
  hasSheet: boolean;
  spawnable: boolean;
}

const PROP_ITEMS: { id: PropId; label: string }[] = [
  { id: 'oak_tree', label: 'Oak Tree (48x96)' },
  { id: 'pine_tree', label: 'Pine Tree (48x96)' },
  { id: 'snow_pine', label: 'Snow Pine' },
  { id: 'berry_bush', label: 'Berry Bush' },
  { id: 'rock', label: 'Rock' },
  { id: 'cactus', label: 'Cactus' },
  { id: 'driftwood', label: 'Driftwood' },
  { id: 'flower_patch', label: 'Flower Patch' },
  { id: 'mushroom', label: 'Mushroom' },
];

const ALL_STATES: { id: AnimalBehaviorState; label: string }[] = [
  { id: 'idle', label: 'Idle' },
  { id: 'wander', label: 'Walk / Fly' },
  { id: 'chase', label: 'Chase / Attack' },
  { id: 'attack_player', label: 'Attack Player' },
  { id: 'ambush', label: 'Ambush' },
  { id: 'rest', label: 'Rest / Sleep' },
  { id: 'flee', label: 'Flee' },
  { id: 'follow_player', label: 'Follow (Tamed)' },
];

const DIRECTIONS: ('down' | 'left' | 'right' | 'up')[] = [
  'down',
  'left',
  'right',
  'up',
];

type BackdropMode = 'checker' | 'grass' | 'sand' | 'water';

export const DevAnimatorModal: React.FC<DevAnimatorModalProps> = ({
  open,
  onClose,
  onSpawnEntity,
}) => {
  const catalog = useMemo<CatalogEntry[]>(() => {
    const critters = (Object.keys(CRITTER_CATALOG) as CritterId[]).map((id) => ({
      kind: id as DevInspectKind,
      label: CRITTER_CATALOG[id].name,
      category: 'critter' as const,
      hasSheet: hasAnimatedSheet(id),
      spawnable: true,
    }));
    const bosses = (Object.keys(BOSS_CATALOG) as BossId[]).map((id) => ({
      kind: id as DevInspectKind,
      label: BOSS_CATALOG[id].name,
      category: 'boss' as const,
      hasSheet: hasAnimatedSheet(id),
      spawnable: true,
    }));
    const humans: CatalogEntry[] = [
      { kind: 'player', label: 'Player (You)', category: 'human', hasSheet: true, spawnable: false },
      { kind: 'villager', label: 'Villager (Hunter)', category: 'human', hasSheet: true, spawnable: true },
      { kind: 'tribe', label: 'Tribe Warrior', category: 'human', hasSheet: true, spawnable: true },
    ];
    const props: CatalogEntry[] = PROP_ITEMS.map((p) => ({
      kind: p.id,
      label: p.label,
      category: 'prop' as const,
      hasSheet: Boolean(SPRITE_REGISTRY[p.id]?.sheet),
      spawnable: false,
    }));
    const structures: CatalogEntry[] = (Object.keys(STRUCTURE_CATALOG) as StructureId[]).map((id) => ({
      kind: id,
      label: STRUCTURE_CATALOG[id].name,
      category: 'structure' as const,
      hasSheet: Boolean(SPRITE_REGISTRY[id]?.sheet),
      spawnable: false,
    }));
    return [...critters, ...bosses, ...humans, ...props, ...structures];
  }, []);

  const [filter, setFilter] = useState<DevCategory>('all');
  const [selectedKind, setSelectedKind] = useState<DevInspectKind>('tiger');
  const [state, setState] = useState<AnimalBehaviorState>('wander');
  const [facing, setFacing] = useState<'down' | 'left' | 'right' | 'up'>('down');
  const [grid4Dir, setGrid4Dir] = useState(true);
  const [zoom, setZoom] = useState<1 | 2 | 3>(2);
  const [speed, setSpeed] = useState<number>(1);
  const [paused, setPaused] = useState(false);
  const [backdrop, setBackdrop] = useState<BackdropMode>('grass');

  // Shadow & Hitbox debugging state
  const [showShadow, setShowShadow] = useState(true);
  const [dayPhase, setDayPhase] = useState(0.35);
  const [showHitbox, setShowHitbox] = useState(true);
  const [hitboxFacing, setHitboxFacing] = useState<'down' | 'left' | 'right' | 'up'>('down');
  const [hitbox, setHitboxState] = useState<HitboxRect>(() =>
    getHitbox('tiger', 'down')
  );
  const [copiedHitboxes, setCopiedHitboxes] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simTimeRef = useRef(0);

  const selectedEntry = useMemo(
    () => catalog.find((c) => c.kind === selectedKind),
    [catalog, selectedKind]
  );
  const isPropOrStruct =
    selectedEntry?.category === 'prop' || selectedEntry?.category === 'structure';

  const handleSelectKind = (kind: DevInspectKind) => {
    setSelectedKind(kind);
    const entry = catalog.find((c) => c.kind === kind);
    const isStatic = entry?.category === 'prop' || entry?.category === 'structure';
    setHitboxState(getHitbox(kind, isStatic ? undefined : hitboxFacing));
  };

  const handleSelectHitboxFacing = (dir: 'down' | 'left' | 'right' | 'up') => {
    setHitboxFacing(dir);
    setFacing(dir);
    setHitboxState(getHitbox(selectedKind, isPropOrStruct ? undefined : dir));
  };

  const updateHitboxField = (field: keyof HitboxRect, val: number) => {
    const next = { ...hitbox, [field]: Number(val.toFixed(2)) };
    setHitboxState(next);
    setHitbox(selectedKind, next, isPropOrStruct ? undefined : hitboxFacing);
  };

  const handleResetHitbox = () => {
    setHitboxState(resetHitbox(selectedKind, isPropOrStruct ? undefined : hitboxFacing));
  };

  const handleCopyHitboxCode = async () => {
    const all = getAllHitboxOverrides();
    const lines = Object.entries(all).map(
      ([k, r]) =>
        `  '${k}': { offsetX: ${r.offsetX}, offsetY: ${r.offsetY}, halfW: ${r.halfW}, halfH: ${r.halfH} },`
    );
    const snippet = lines.length
      ? lines.join('\n')
      : `  '${selectedKind}${isPropOrStruct ? '' : `:${hitboxFacing}`}': { offsetX: ${hitbox.offsetX}, offsetY: ${hitbox.offsetY}, halfW: ${hitbox.halfW}, halfH: ${hitbox.halfH} },`;
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedHitboxes(true);
      setTimeout(() => setCopiedHitboxes(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const filteredCatalog = useMemo(() => {
    return catalog.filter((item) => {
      if (filter === 'animated') return item.hasSheet;
      if (filter === 'critter') return item.category === 'critter';
      if (filter === 'boss') return item.category === 'boss';
      if (filter === 'human') return item.category === 'human';
      if (filter === 'prop') return item.category === 'prop';
      if (filter === 'structure') return item.category === 'structure';
      return true;
    });
  }, [catalog, filter]);

  const sheetInfo = useMemo(() => {
    if (selectedKind === 'player') {
      return {
        src: '/sprites/player_move.png',
        attackSrc: '/sprites/player_attack.png',
        cols: 6,
        rows: 5,
        layout: 'grid_6x5',
      };
    }
    if (selectedKind === 'villager') {
      return {
        src: '/sprites/villager_move.png',
        attackSrc: '/sprites/villager_attack.png',
        cols: 6,
        rows: 5,
        layout: 'grid_6x5',
      };
    }
    if (selectedKind === 'tribe') {
      return {
        src: '/sprites/tribe_move.png',
        attackSrc: '/sprites/tribe_attack.png',
        cols: 6,
        rows: 5,
        layout: 'grid_6x5',
      };
    }
    const anim = getAnimatedSheetInfo(selectedKind);
    if (anim) return anim;
    const reg = SPRITE_REGISTRY[selectedKind]?.sheet;
    if (reg) {
      return { src: reg.src, cols: 1, rows: 1, layout: `${reg.sw}x${reg.sh}` };
    }
    return null;
  }, [selectedKind]);

  useEffect(() => {
    if (!open) return;
    let rafId = 0;
    let lastTs = performance.now();

    const makePreviewEntity = (
      dir: 'down' | 'left' | 'right' | 'up'
    ): WorldEntity => {
      const isBoss = selectedKind in BOSS_CATALOG;
      const isVillager = selectedKind === 'villager';
      const isTribe = selectedKind === 'tribe';
      const entityKind = (isVillager || isTribe ? 'player' : selectedKind) as
        | CritterId
        | BossId
        | 'player';
      const maxHp = isBoss
        ? BOSS_CATALOG[selectedKind as BossId].maxHp
        : isVillager || isTribe
        ? 80
        : getCritterStats(selectedKind as CritterId).maxHp;

      return {
        id: `dev:${selectedKind}:${dir}`,
        kind: entityKind,
        name: selectedKind,
        x: 0,
        y: 0,
        homeX: 0,
        homeY: 0,
        vx: state === 'wander' || state === 'flee' || state === 'follow_player' ? 1 : 0,
        vy: 0,
        facing: dir,
        state,
        stateTimer: 1,
        alive: true,
        respawnTimer: 0,
        hp: maxHp,
        maxHp,
        friendship: state === 'follow_player' ? 100 : 0,
        tamed: state === 'follow_player',
        attackCooldown: 0,
        isBoss,
        bossId: isBoss ? (selectedKind as BossId) : undefined,
        isVillager,
        isTribe,
        faction: isVillager ? 'village' : isTribe ? 'tribe' : undefined,
        villagerRole: isVillager ? 'Hunter' : isTribe ? 'Lion Tribe' : undefined,
      };
    };

    const drawBackdrop = (
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number
    ) => {
      if (backdrop === 'grass') {
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#22c55e';
        for (let y = 0; y < h; y += 32) {
          for (let x = (y / 32) % 2 === 0 ? 0 : 32; x < w; x += 64) {
            ctx.fillRect(x, y, 32, 32);
          }
        }
      } else if (backdrop === 'sand') {
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(0, 0, w, h);
      } else if (backdrop === 'water') {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#0f172a';
        for (let y = 0; y < h; y += 16) {
          for (let x = (y / 16) % 2 === 0 ? 0 : 16; x < w; x += 32) {
            ctx.fillRect(x, y, 16, 16);
          }
        }
      }
    };

    const drawHitboxOverlay = (
      ctx: CanvasRenderingContext2D,
      px: number,
      py: number,
      tilePx: number,
      hb: HitboxRect,
      isSelectedDir: boolean
    ) => {
      const cx = px + (0.5 + hb.offsetX) * tilePx;
      const cy = py + (0.5 + hb.offsetY) * tilePx;
      const hw = hb.halfW * tilePx;
      const hh = hb.halfH * tilePx;
      ctx.save();
      ctx.fillStyle = isSelectedDir
        ? 'rgba(34, 197, 94, 0.25)'
        : 'rgba(56, 189, 248, 0.16)';
      ctx.fillRect(cx - hw, cy - hh, hw * 2, hh * 2);
      ctx.strokeStyle = isSelectedDir ? '#4ade80' : '#38bdf8';
      ctx.lineWidth = isSelectedDir ? 2 : 1.5;
      ctx.strokeRect(cx - hw, cy - hh, hw * 2, hh * 2);
      ctx.fillStyle = isSelectedDir ? '#4ade80' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(cx, cy, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const renderFrame = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (!paused) {
        simTimeRef.current += dt * speed;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const tilePx = 64 * zoom;
          const dirs = !isPropOrStruct && grid4Dir ? DIRECTIONS : [facing];
          const isTall =
            isPropOrStruct &&
            (SPRITE_REGISTRY[selectedKind as SpriteKey]?.tileHeight ?? 1) > 1;
          const pad = Math.round(tilePx * 0.55);
          const cellW = tilePx + pad;
          const totalW = Math.max(380, dirs.length * cellW + pad);
          const totalH = Math.max(260, tilePx * (isTall ? 2.4 : 1.55) + pad);
          const shadowVec = getShadowVector(dayPhase);

          if (canvas.width !== totalW || canvas.height !== totalH) {
            canvas.width = totalW;
            canvas.height = totalH;
          }

          ctx.imageSmoothingEnabled = false;
          drawBackdrop(ctx, totalW, totalH);

          dirs.forEach((dir, idx) => {
            const px = Math.round(pad + idx * cellW);
            const py = Math.round(
              isTall ? totalH - tilePx * 1.45 : (totalH - tilePx) / 2
            );

            // Tile footprint reference
            ctx.strokeStyle = 'rgba(255,255,255,0.22)';
            ctx.lineWidth = 1;
            ctx.strokeRect(px, py, tilePx, tilePx);

            if (isPropOrStruct) {
              const propKey = selectedKind as SpriteKey;
              if (showShadow) {
                drawSpriteShadow(ctx, propKey, px, py, tilePx, shadowVec);
              }
              drawSprite(ctx, propKey, px, py, tilePx, true);
            } else if (selectedKind === 'player') {
              const moving =
                state === 'wander' || state === 'flee' || state === 'follow_player';
              if (showShadow) {
                drawPlayerShadow(
                  ctx,
                  px,
                  py,
                  tilePx,
                  dir,
                  moving,
                  simTimeRef.current,
                  shadowVec
                );
              }
              drawPlayerSprite(
                ctx,
                px,
                py,
                tilePx,
                {
                  facing: dir,
                  moving,
                  swimming: backdrop === 'water',
                  swinging: state === 'chase' || state === 'attack_player',
                  timeSec: simTimeRef.current,
                },
                true
              );
            } else {
              const ent = makePreviewEntity(dir);
              if (showShadow) {
                drawEntitySprite(
                  ctx,
                  ent,
                  px,
                  py,
                  tilePx,
                  simTimeRef.current,
                  false,
                  shadowVec
                );
              }
              drawEntitySprite(ctx, ent, px, py, tilePx, simTimeRef.current, true);
              drawAnimalOverlays(ctx, px, py, tilePx, ent);
            }

            if (showHitbox) {
              const dirHb = isPropOrStruct
                ? hitbox
                : dir === hitboxFacing
                ? hitbox
                : getHitbox(selectedKind, dir);
              drawHitboxOverlay(
                ctx,
                px,
                py,
                tilePx,
                dirHb,
                isPropOrStruct || dir === hitboxFacing
              );
            }

            // Direction / Kind label below box
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.fillRect(px + tilePx / 2 - 30, py + tilePx + 6, 60, 16);
            ctx.fillStyle = '#e2e8f0';
            ctx.font = 'bold 10px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(
              isPropOrStruct ? 'PROP' : dir.toUpperCase(),
              px + tilePx / 2,
              py + tilePx + 14
            );
          });
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [
    open,
    selectedKind,
    isPropOrStruct,
    state,
    facing,
    grid4Dir,
    zoom,
    speed,
    paused,
    backdrop,
    showShadow,
    dayPhase,
    showHitbox,
    hitbox,
    hitboxFacing,
  ]);

  if (!open) return null;

  const scaleVal =
    isPropOrStruct ||
    selectedKind === 'player' ||
    selectedKind === 'villager' ||
    selectedKind === 'tribe'
      ? 1.0
      : getEntityScale(selectedKind);

  const timeInfo = getTimePhaseInfo(dayPhase);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-indigo-400/30 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-slate-950/60 px-5 py-3">
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-indigo-500/20 px-2.5 py-1 text-xs font-bold text-indigo-300">
              DEV MODE
            </span>
            <h2 className="text-base font-bold">
              Sprite, Shadow &amp; Hitbox Tester
            </h2>
            <span className="text-xs text-slate-400">
              Press <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-200">F9</kbd> to toggle
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            Close
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* Sidebar: Entity & Prop Picker */}
          <div className="flex w-full flex-col border-b border-white/10 bg-slate-950/40 md:w-64 md:border-r md:border-b-0">
            <div className="flex flex-wrap gap-1 border-b border-white/10 p-2">
              {(
                ['all', 'animated', 'critter', 'boss', 'human', 'prop', 'structure'] as const
              ).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold capitalize ${
                    filter === f
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="flex-1 space-y-1 overflow-y-auto p-2">
              {filteredCatalog.map((item) => (
                <button
                  key={item.kind}
                  type="button"
                  onClick={() => handleSelectKind(item.kind)}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                    selectedKind === item.kind
                      ? 'bg-indigo-600/90 font-semibold text-white'
                      : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  <span
                    className={`ml-2 shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                      item.hasSheet
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-slate-700 text-slate-400'
                    }`}
                  >
                    {item.hasSheet ? 'SHEET' : 'BOX'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Main Preview & Controls */}
          <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
            {/* Action / State Pills (for animated entities) */}
            {!isPropOrStruct && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-bold text-slate-400 uppercase">
                  Action:
                </span>
                {ALL_STATES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setState(s.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      state === s.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            )}

            {/* Playback, Shadow & Hitbox Toolbar */}
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-slate-800/50 px-3 py-2 text-xs">
              {!isPropOrStruct && (
                <>
                  <button
                    type="button"
                    onClick={() => setGrid4Dir((v) => !v)}
                    className={`rounded-lg px-2.5 py-1 font-semibold ${
                      grid4Dir
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-700 text-slate-200'
                    }`}
                  >
                    {grid4Dir ? '4-Dir View: ON' : 'Single Dir'}
                  </button>

                  {!grid4Dir && (
                    <div className="flex items-center gap-1">
                      {DIRECTIONS.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setFacing(d)}
                          className={`rounded px-2 py-1 text-[11px] font-semibold uppercase ${
                            facing === d
                              ? 'bg-sky-500 text-slate-950'
                              : 'bg-slate-700 text-slate-300'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}

              <div className="flex items-center gap-1">
                <span className="text-slate-400">Zoom:</span>
                {([1, 2, 3] as const).map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setZoom(z)}
                    className={`rounded px-2 py-1 font-mono text-[11px] ${
                      zoom === z
                        ? 'bg-emerald-500 font-bold text-slate-950'
                        : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {z}x
                  </button>
                ))}
              </div>

              {!isPropOrStruct && (
                <div className="flex items-center gap-1">
                  <span className="text-slate-400">Speed:</span>
                  {[0.5, 1, 1.5].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => {
                        setPaused(false);
                        setSpeed(sp);
                      }}
                      className={`rounded px-2 py-1 font-mono text-[11px] ${
                        !paused && speed === sp
                          ? 'bg-purple-500 font-bold text-white'
                          : 'bg-slate-700 text-slate-300'
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setPaused((p) => !p)}
                    className={`rounded px-2 py-1 text-[11px] font-semibold ${
                      paused ? 'bg-rose-500 text-white' : 'bg-slate-700 text-slate-200'
                    }`}
                  >
                    {paused ? 'Resume' : 'Pause'}
                  </button>
                </div>
              )}

              <div className="flex items-center gap-1">
                <span className="text-slate-400">BG:</span>
                {(['grass', 'sand', 'water', 'checker'] as const).map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => setBackdrop(bg)}
                    className={`rounded px-2 py-1 text-[11px] capitalize ${
                      backdrop === bg
                        ? 'bg-slate-200 font-bold text-slate-900'
                        : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {bg}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowShadow((s) => !s)}
                className={`rounded px-2.5 py-1 text-[11px] font-semibold ${
                  showShadow
                    ? 'bg-amber-500/80 text-slate-950'
                    : 'bg-slate-700 text-slate-300'
                }`}
              >
                Shadow: {showShadow ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={() => setShowHitbox((h) => !h)}
                className={`rounded px-2.5 py-1 text-[11px] font-semibold ${
                  showHitbox
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-700 text-slate-300'
                }`}
              >
                Hitbox: {showHitbox ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Time-of-Day Shadow Slider */}
            {showShadow && (
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-slate-800/40 px-3 py-1.5 text-xs">
                <span className="font-semibold text-amber-300">
                  {timeInfo.icon} Sun Time ({timeInfo.label}):
                </span>
                <input
                  type="range"
                  min={0}
                  max={0.99}
                  step={0.01}
                  value={dayPhase}
                  onChange={(e) => setDayPhase(parseFloat(e.target.value))}
                  className="flex-1 accent-amber-400"
                />
                <span className="w-12 font-mono text-[11px] text-slate-300">
                  {dayPhase.toFixed(2)}
                </span>
              </div>
            )}

            {/* Live Canvas */}
            <div className="flex flex-1 items-center justify-center overflow-auto rounded-xl border border-white/10 bg-slate-950/70 p-3">
              <canvas ref={canvasRef} className="rounded-lg shadow-inner" />
            </div>

            {/* Live Hitbox Editor */}
            <div className="rounded-xl border border-emerald-500/25 bg-slate-800/40 px-3 py-2 text-xs">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-emerald-300">
                    Custom Hitbox ({selectedKind}
                    {!isPropOrStruct ? `:${hitboxFacing}` : ''})
                  </span>
                  {!isPropOrStruct && (
                    <div className="flex items-center gap-1">
                      {DIRECTIONS.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => handleSelectHitboxFacing(d)}
                          className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                            hitboxFacing === d
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopyHitboxCode}
                    className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-500"
                  >
                    {(() => {
                      const count = Object.keys(getAllHitboxOverrides()).length;
                      if (copiedHitboxes) {
                        return count > 0 ? `Copied All (${count})!` : 'Copied!';
                      }
                      return count > 0
                        ? `Copy All Changes (${count})`
                        : 'Copy Current';
                    })()}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetHitbox}
                    className="rounded-lg bg-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-600"
                  >
                    Reset Default
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(
                  [
                    { key: 'offsetX', label: 'Offset X', min: -0.5, max: 0.5 },
                    { key: 'offsetY', label: 'Offset Y', min: -0.5, max: 0.5 },
                    { key: 'halfW', label: 'Half Width', min: 0.08, max: 0.6 },
                    { key: 'halfH', label: 'Half Height', min: 0.08, max: 0.6 },
                  ] as const
                ).map((ctrl) => (
                  <label key={ctrl.key} className="flex flex-col gap-1">
                    <div className="flex justify-between text-[11px] text-slate-300">
                      <span>{ctrl.label}</span>
                      <span className="font-mono text-emerald-300">
                        {hitbox[ctrl.key].toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={ctrl.min}
                      max={ctrl.max}
                      step={0.02}
                      value={hitbox[ctrl.key]}
                      onChange={(e) =>
                        updateHitboxField(ctrl.key, parseFloat(e.target.value))
                      }
                      className="accent-emerald-400"
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* Sheet Info + Live World Spawn */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-800/40 px-3 py-2 text-xs">
              <div className="space-y-0.5 text-slate-300">
                <div>
                  <span className="font-semibold text-slate-400">Kind:</span>{' '}
                  <code className="text-indigo-300">{selectedKind}</code> ·{' '}
                  <span className="font-semibold text-slate-400">Scale:</span>{' '}
                  <code className="text-emerald-300">{scaleVal}x</code>
                </div>
                <div className="text-[11px] text-slate-400">
                  {sheetInfo
                    ? `Sheet: ${sheetInfo.src}${'attackSrc' in sheetInfo && sheetInfo.attackSrc ? ` + ${sheetInfo.attackSrc}` : ''} (${sheetInfo.cols}x${sheetInfo.rows})`
                    : 'No sprite sheet wired yet — rendering placeholder box'}
                </div>
              </div>

              {onSpawnEntity && selectedEntry?.spawnable && (
                <button
                  type="button"
                  onClick={() => {
                    onSpawnEntity(selectedKind as DevSpawnKind);
                    onClose();
                  }}
                  className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  Spawn Next to Player
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
