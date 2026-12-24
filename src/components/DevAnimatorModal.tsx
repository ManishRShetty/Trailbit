'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CRITTER_CATALOG, getCritterStats } from '@/game/biomes';
import { BOSS_CATALOG } from '@/game/bosses';
import {
  drawAnimalOverlays,
  drawEntitySprite,
  getAnimatedSheetInfo,
  getEntityScale,
  hasAnimatedSheet,
} from '@/game/sprites';
import {
  AnimalBehaviorState,
  BossId,
  CritterId,
  WorldEntity,
} from '@/game/types';

export type DevSpawnKind = CritterId | BossId | 'villager' | 'tribe';

interface DevAnimatorModalProps {
  open: boolean;
  onClose: () => void;
  onSpawnEntity?: (kind: DevSpawnKind) => void;
}

interface CatalogEntry {
  kind: DevSpawnKind;
  label: string;
  category: 'critter' | 'boss' | 'human';
  hasSheet: boolean;
}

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
      kind: id as DevSpawnKind,
      label: CRITTER_CATALOG[id].name,
      category: 'critter' as const,
      hasSheet: hasAnimatedSheet(id),
    }));
    const bosses = (Object.keys(BOSS_CATALOG) as BossId[]).map((id) => ({
      kind: id as DevSpawnKind,
      label: BOSS_CATALOG[id].name,
      category: 'boss' as const,
      hasSheet: hasAnimatedSheet(id),
    }));
    const humans: CatalogEntry[] = [
      { kind: 'villager', label: 'Villager (Hunter)', category: 'human', hasSheet: true },
      { kind: 'tribe', label: 'Tribe Warrior', category: 'human', hasSheet: true },
    ];
    return [...critters, ...bosses, ...humans];
  }, []);

  const [filter, setFilter] = useState<'all' | 'animated' | 'critter' | 'boss' | 'human'>('all');
  const [selectedKind, setSelectedKind] = useState<DevSpawnKind>('tiger');
  const [state, setState] = useState<AnimalBehaviorState>('wander');
  const [facing, setFacing] = useState<'down' | 'left' | 'right' | 'up'>('down');
  const [grid4Dir, setGrid4Dir] = useState(true);
  const [zoom, setZoom] = useState<1 | 2 | 3>(2);
  const [speed, setSpeed] = useState<number>(1);
  const [paused, setPaused] = useState(false);
  const [backdrop, setBackdrop] = useState<BackdropMode>('grass');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simTimeRef = useRef(0);

  const filteredCatalog = useMemo(() => {
    return catalog.filter((item) => {
      if (filter === 'animated') return item.hasSheet;
      if (filter === 'critter') return item.category === 'critter';
      if (filter === 'boss') return item.category === 'boss';
      if (filter === 'human') return item.category === 'human';
      return true;
    });
  }, [catalog, filter]);

  const sheetInfo = useMemo(() => {
    if (selectedKind === 'villager' || selectedKind === 'tribe') {
      return { src: '/sprites/player.png', cols: 4, rows: 4, layout: '4x4' };
    }
    return getAnimatedSheetInfo(selectedKind);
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
      const entityKind = isVillager || isTribe ? 'player' : selectedKind;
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
          const dirs = grid4Dir ? DIRECTIONS : [facing];
          const pad = Math.round(tilePx * 0.45);
          const cellW = tilePx + pad;
          const totalW = Math.max(360, dirs.length * cellW + pad);
          const totalH = Math.max(240, tilePx + pad * 2);

          if (canvas.width !== totalW || canvas.height !== totalH) {
            canvas.width = totalW;
            canvas.height = totalH;
          }

          ctx.imageSmoothingEnabled = false;
          drawBackdrop(ctx, totalW, totalH);

          dirs.forEach((dir, idx) => {
            const px = Math.round(pad + idx * cellW);
            const py = Math.round((totalH - tilePx) / 2 + 10);

            // Subtle tile footprint box
            ctx.strokeStyle = 'rgba(255,255,255,0.22)';
            ctx.lineWidth = 1;
            ctx.strokeRect(px, py, tilePx, tilePx);

            const ent = makePreviewEntity(dir);
            drawEntitySprite(ctx, ent, px, py, tilePx, simTimeRef.current, true);
            drawAnimalOverlays(ctx, px, py, tilePx, ent);

            // Direction label below box
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.fillRect(px + tilePx / 2 - 26, py + tilePx + 6, 52, 16);
            ctx.fillStyle = '#e2e8f0';
            ctx.font = 'bold 10px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(dir.toUpperCase(), px + tilePx / 2, py + tilePx + 14);
          });
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [open, selectedKind, state, facing, grid4Dir, zoom, speed, paused, backdrop]);

  if (!open) return null;

  const scaleVal =
    selectedKind === 'villager' || selectedKind === 'tribe'
      ? 1.0
      : getEntityScale(selectedKind);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-indigo-400/30 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-slate-950/60 px-5 py-3">
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-indigo-500/20 px-2.5 py-1 text-xs font-bold text-indigo-300">
              DEV MODE
            </span>
            <h2 className="text-base font-bold">Sprite &amp; Animation Tester</h2>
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
          {/* Sidebar: Entity Picker */}
          <div className="flex w-full flex-col border-b border-white/10 bg-slate-950/40 md:w-64 md:border-r md:border-b-0">
            <div className="flex flex-wrap gap-1 border-b border-white/10 p-2">
              {(['all', 'animated', 'critter', 'boss', 'human'] as const).map((f) => (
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
                  onClick={() => setSelectedKind(item.kind)}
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
            {/* Action / State Pills */}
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

            {/* Playback & View Toolbar */}
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-slate-800/50 px-3 py-2 text-xs">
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
            </div>

            {/* Live Canvas */}
            <div className="flex flex-1 items-center justify-center overflow-auto rounded-xl border border-white/10 bg-slate-950/70 p-3">
              <canvas ref={canvasRef} className="rounded-lg shadow-inner" />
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

              {onSpawnEntity && (
                <button
                  type="button"
                  onClick={() => {
                    onSpawnEntity(selectedKind);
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
