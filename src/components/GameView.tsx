'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BIOME_CATALOG,
  CRITTER_CATALOG,
  STRUCTURE_CATALOG,
} from '@/game/biomes';
import {
  drawAnimalStateBadge,
  drawSprite,
  drawSwimRipple,
} from '@/game/sprites';
import { updateEcosystem } from '@/game/ecology';
import { loadSaveState, saveGameState } from '@/game/storage';
import { BiomeId, DiscoveryEntry, WorldEntity, WorldTile } from '@/game/types';
import {
  CHUNK_SIZE,
  InfiniteWorldGenerator,
  worldToChunk,
} from '@/game/worldGen';
import { DiscoveryLogModal } from './DiscoveryLogModal';
import { TouchControls, VirtualInputState } from './TouchControls';

const TILE_PX = 36;
const PLAYER_SPEED = 5.2; // tiles per second
const SPRINT_MULT = 1.65;
const SWIM_SHALLOW_MULT = 0.42;
const SWIM_DEEP_MULT = 0.3;

const RANDOM_SEEDS = [
  'cozy-meadow',
  'amber-woods',
  'frost-lantern',
  'sunlit-shore',
  'whisper-vale',
  'starlight-oasis',
];

interface InteractableTarget {
  type: 'structure' | 'critter';
  tile?: WorldTile;
  entity?: WorldEntity;
  label: string;
}

export function GameView() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<InfiniteWorldGenerator | null>(null);
  const playerRef = useRef({ x: 0.5, y: 0.5, facing: 'down' as const });
  const keysRef = useRef<Record<string, boolean>>({});
  const virtualInputRef = useRef<VirtualInputState>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const discoveriesRef = useRef<Record<string, DiscoveryEntry>>({});
  const showLabelsRef = useRef(true);
  const nearbyTargetRef = useRef<InteractableTarget | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [seed, setSeed] = useState('cozy-meadow');
  const [seedInput, setSeedInput] = useState('cozy-meadow');
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const [currentBiome, setCurrentBiome] = useState<BiomeId>('meadow');
  const [isSwimming, setIsSwimming] = useState(false);
  const [discoveries, setDiscoveries] = useState<
    Record<string, DiscoveryEntry>
  >({});
  const [logOpen, setLogOpen] = useState(false);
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

  const initWorld = useCallback(
    (nextSeed: string, customPos?: { x: number; y: number }, savedDiscoveries?: Record<string, DiscoveryEntry>) => {
      const gen = new InfiniteWorldGenerator(nextSeed);
      worldRef.current = gen;
      const spawn = customPos ?? gen.findSafeSpawn();
      playerRef.current = { x: spawn.x, y: spawn.y, facing: 'down' };
      const initialDisc = savedDiscoveries ?? {};
      discoveriesRef.current = initialDisc;
      setDiscoveries(initialDisc);
      setSeed(gen.seedStr);
      setSeedInput(gen.seedStr);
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

      saveGameState({
        seed: gen.seedStr,
        playerX: spawn.x,
        playerY: spawn.y,
        discoveries: discoveriesRef.current,
      });
    },
    [recordDiscovery]
  );

  // Load saved world on mount without triggering synchronous setState in effect
  useEffect(() => {
    const saved = loadSaveState();
    const rafId = requestAnimationFrame(() => {
      if (saved) {
        initWorld(
          saved.seed,
          { x: saved.playerX, y: saved.playerY },
          saved.discoveries
        );
      } else {
        initWorld('cozy-meadow');
      }
    });
    return () => cancelAnimationFrame(rafId);
  }, [initWorld]);

  const handleInteract = useCallback(() => {
    const target = nearbyTargetRef.current;
    if (!target) return;

    if (target.type === 'structure' && target.tile?.structure) {
      const sId = target.tile.structure;
      const info = STRUCTURE_CATALOG[sId];
      const isNew = recordDiscovery(`structure:${sId}`, {
        id: sId,
        category: 'structure',
        name: info.name,
        description: info.description,
      });
      showToast(
        isNew ? `Discovered ${info.name}! ${info.interactionText}` : info.interactionText
      );
    } else if (target.type === 'critter' && target.entity) {
      const cId = target.entity.kind;
      const info = CRITTER_CATALOG[cId];
      const isNew = recordDiscovery(`critter:${cId}`, {
        id: cId,
        category: 'critter',
        name: info.name,
        description: info.description,
      });
      showToast(
        isNew ? `Met ${info.name}! ${info.greeting}` : info.greeting
      );
    }
  }, [recordDiscovery, showToast]);

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      keysRef.current[key] = true;
      if (key === 'e' || key === ' ') {
        e.preventDefault();
        handleInteract();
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
  }, [handleInteract]);

  // Auto-save periodically
  useEffect(() => {
    const interval = setInterval(() => {
      if (!worldRef.current) return;
      saveGameState({
        seed: worldRef.current.seedStr,
        playerX: playerRef.current.x,
        playerY: playerRef.current.y,
        discoveries: discoveriesRef.current,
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
      const radius = 0.28;
      const points = [
        [wx - radius, wy - radius],
        [wx + radius, wy - radius],
        [wx - radius, wy + radius],
        [wx + radius, wy + radius],
      ];
      for (const [px, py] of points) {
        const tile = gen.getTile(Math.floor(px), Math.floor(py));
        if (tile.solid) return false;
      }
      return true;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const canvas = canvasRef.current;
      const gen = worldRef.current;
      if (canvas && gen) {
        // Resize canvas to match viewport
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        const targetW = Math.floor(rect.width * dpr);
        const targetH = Math.floor(rect.height * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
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

        const underPlayer = gen.getTile(
          Math.floor(playerRef.current.x),
          Math.floor(playerRef.current.y)
        );
        const playerInWater =
          underPlayer.tile === 'water' || underPlayer.tile === 'deep_water';

        if (dx !== 0 || dy !== 0) {
          const len = Math.hypot(dx, dy);
          dx /= len;
          dy /= len;
          let speedMult = 1;
          if (underPlayer.tile === 'deep_water') {
            speedMult = SWIM_DEEP_MULT;
          } else if (underPlayer.tile === 'water') {
            speedMult = SWIM_SHALLOW_MULT;
          } else if (keys['shift']) {
            speedMult = SPRINT_MULT;
          }
          const speed = PLAYER_SPEED * speedMult;
          const nextX = playerRef.current.x + dx * speed * dt;
          const nextY = playerRef.current.y + dy * speed * dt;

          if (canWalkTo(nextX, playerRef.current.y)) {
            playerRef.current.x = nextX;
          }
          if (canWalkTo(playerRef.current.x, nextY)) {
            playerRef.current.y = nextY;
          }
        }

        // 2. Determine visible chunks & update ecosystem
        const viewW = canvas.width / dpr;
        const viewH = canvas.height / dpr;
        const camX = playerRef.current.x * TILE_PX - viewW / 2;
        const camY = playerRef.current.y * TILE_PX - viewH / 2;

        const minTileX = Math.floor(camX / TILE_PX) - 1;
        const maxTileX = Math.ceil((camX + viewW) / TILE_PX) + 1;
        const minTileY = Math.floor(camY / TILE_PX) - 1;
        const maxTileY = Math.ceil((camY + viewH) / TILE_PX) + 2; // +2 for 2-block-tall trees

        const minCx = Math.floor(minTileX / CHUNK_SIZE);
        const maxCx = Math.floor(maxTileX / CHUNK_SIZE);
        const minCy = Math.floor(minTileY / CHUNK_SIZE);
        const maxCy = Math.floor(maxTileY / CHUNK_SIZE);

        const visibleEntities: WorldEntity[] = [];
        const visibleChunks = [];
        for (let cy = minCy; cy <= maxCy; cy++) {
          for (let cx = minCx; cx <= maxCx; cx++) {
            const chunk = gen.getChunk(cx, cy);
            visibleChunks.push(chunk);
            for (const ent of chunk.entities) {
              visibleEntities.push(ent);
            }
          }
        }

        updateEcosystem(visibleEntities, gen, dt, (ev) => {
          const distToPlayer = Math.hypot(
            ev.x - playerRef.current.x,
            ev.y - playerRef.current.y
          );
          if (distToPlayer < 12) {
            showToast(ev.text);
          }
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
                const sx = Math.floor(tile.x * TILE_PX - camX);
                const sy = Math.floor(tile.y * TILE_PX - camY);

                drawSprite(ctx, tile.tile, sx, sy, TILE_PX, false);

                if (tile.prop) {
                  const propKey = tile.prop;
                  renderables.push({
                    sortY: tile.y + 0.9,
                    draw: () =>
                      drawSprite(
                        ctx,
                        propKey,
                        sx,
                        sy,
                        TILE_PX,
                        showLabelsRef.current
                      ),
                  });
                }
                if (tile.structure) {
                  const structKey = tile.structure;
                  renderables.push({
                    sortY: tile.y + 0.95,
                    draw: () =>
                      drawSprite(
                        ctx,
                        structKey,
                        sx,
                        sy,
                        TILE_PX,
                        showLabelsRef.current
                      ),
                  });
                }
              }
            }
          }

          // Collect alive animals for Y-sorting
          const timeSec = now / 1000;
          for (const ent of visibleEntities) {
            if (!ent.alive) continue;
            const sx = Math.floor((ent.x - 0.5) * TILE_PX - camX);
            const sy = Math.floor((ent.y - 0.5) * TILE_PX - camY);
            const entTile = gen.getTile(Math.floor(ent.x), Math.floor(ent.y));
            const entInWater =
              entTile.tile === 'water' || entTile.tile === 'deep_water';
            const entDef = CRITTER_CATALOG[ent.kind];
            renderables.push({
              sortY: ent.y,
              draw: () => {
                if (entInWater && !entDef.canFly) {
                  drawSwimRipple(ctx, sx, sy, TILE_PX, timeSec);
                }
                drawSprite(ctx, ent.kind, sx, sy, TILE_PX, showLabelsRef.current);
                drawAnimalStateBadge(ctx, sx, sy, TILE_PX, ent.state);
              },
            });
          }

          // Collect player for Y-sorting
          const px = Math.floor((playerRef.current.x - 0.5) * TILE_PX - camX);
          const py = Math.floor((playerRef.current.y - 0.5) * TILE_PX - camY);
          renderables.push({
            sortY: playerRef.current.y,
            draw: () => {
              if (playerInWater) {
                drawSwimRipple(ctx, px, py, TILE_PX, timeSec);
              }
              drawSprite(ctx, 'player', px, py, TILE_PX, showLabelsRef.current);
            },
          });

          // Pass 2: Y-sorted props, structures, animals & player
          renderables.sort((a, b) => a.sortY - b.sortY);
          for (const item of renderables) {
            item.draw();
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

          const currentTile = gen.getTile(tx, ty);
          setCurrentBiome(currentTile.biome);
          setIsSwimming(
            currentTile.tile === 'water' || currentTile.tile === 'deep_water'
          );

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

          // Find nearest interactable structure or critter within 1.8 tiles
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

          const { cx, cy } = worldToChunk(tx, ty);
          for (let cyOff = -1; cyOff <= 1; cyOff++) {
            for (let cxOff = -1; cxOff <= 1; cxOff++) {
              const ch = gen.getChunk(cx + cxOff, cy + cyOff);
              for (const ent of ch.entities) {
                if (!ent.alive) continue;
                const d = Math.hypot(
                  ent.x - playerRef.current.x,
                  ent.y - playerRef.current.y
                );
                if (d < bestDist) {
                  bestDist = d;
                  bestTarget = {
                    type: 'critter',
                    entity: ent,
                    label: ent.name,
                  };
                }
              }
            }
          }

          nearbyTargetRef.current = bestTarget;
          setNearbyPrompt(bestTarget ? `Press E / Talk: ${bestTarget.label}` : null);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [recordDiscovery, showToast]);

  const handleSeedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    initWorld(seedInput);
    showToast(`Generated world for seed "${seedInput.trim() || 'cozy-meadow'}"`);
  };

  const handleRandomSeed = () => {
    const pick =
      RANDOM_SEEDS[Math.floor(Math.random() * RANDOM_SEEDS.length)] +
      '-' +
      Math.floor(100 + Math.random() * 900);
    initWorld(pick);
    showToast(`New world seed: "${pick}"`);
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

  const biomeMeta = BIOME_CATALOG[currentBiome];
  const discoveryCount = Object.keys(discoveries).length;
  const totalDiscoverables =
    Object.keys(BIOME_CATALOG).length +
    Object.keys(STRUCTURE_CATALOG).length +
    Object.keys(CRITTER_CATALOG).length;

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-slate-950 text-slate-100 select-none">
      {/* Fullscreen Pixel Canvas */}
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* Top HUD */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-2 p-3 sm:p-4">
        {/* Left: Game Title, Biome & Coordinates */}
        <div className="pointer-events-auto flex flex-col gap-1.5 rounded-xl border border-white/10 bg-slate-900/80 px-3.5 py-2.5 backdrop-blur-md shadow-lg">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-300">
              Trailbit
            </span>
            <span className="text-slate-600">•</span>
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: biomeMeta.badgeColor }}
            />
            <span className="text-sm font-bold tracking-tight">
              {biomeMeta.name}
            </span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-slate-300">
              {coords.x}, {coords.y}
            </span>
            {isSwimming && (
              <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[11px] font-semibold text-sky-300 border border-sky-400/30">
                Swimming
              </span>
            )}
          </div>
          <p className="hidden text-[11px] text-slate-400 sm:block">
            WASD / Arrows to move • Shift to sprint • E / Space to interact
          </p>
        </div>

        {/* Right: Seed & Actions */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <form
            onSubmit={handleSeedSubmit}
            className="flex items-center gap-1 rounded-xl border border-white/10 bg-slate-900/80 p-1.5 backdrop-blur-md shadow-lg"
          >
            <input
              type="text"
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value)}
              placeholder="World seed..."
              aria-label="World seed"
              className="w-28 rounded-lg bg-slate-800/90 px-2.5 py-1 text-xs text-white placeholder-slate-400 outline-none focus:ring-1 focus:ring-indigo-400 sm:w-36"
            />
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              Load
            </button>
            <button
              type="button"
              onClick={handleRandomSeed}
              title="Randomize Seed"
              className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              🎲
            </button>
          </form>

          <button
            type="button"
            onClick={handleToggleLabels}
            className="rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-slate-200 backdrop-blur-md hover:bg-slate-800 shadow-lg"
          >
            Labels: {showLabels ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={() => setLogOpen(true)}
            className="rounded-xl border border-emerald-400/30 bg-emerald-950/80 px-3 py-2 text-xs font-semibold text-emerald-200 backdrop-blur-md hover:bg-emerald-900/80 shadow-lg"
          >
            Log ({discoveryCount}/{totalDiscoverables})
          </button>
        </div>
      </header>

      {/* Nearby Interaction Prompt */}
      {nearbyPrompt && (
        <div className="pointer-events-none fixed inset-x-0 bottom-28 z-20 flex justify-center px-4 md:bottom-10">
          <div className="rounded-full border border-amber-400/40 bg-slate-900/90 px-4 py-1.5 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur-sm">
            {nearbyPrompt}
          </div>
        </div>
      )}

      {/* Cozy Toast / Dialogue */}
      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-30 flex justify-center px-4">
          <div className="max-w-md rounded-2xl border border-white/15 bg-slate-900/95 px-4 py-2.5 text-center text-sm text-slate-100 shadow-2xl backdrop-blur-md">
            {toast}
          </div>
        </div>
      )}

      {/* Mobile Touch Controls */}
      <TouchControls
        onDirectionChange={handleDirectionChange}
        onInteract={handleInteract}
        canInteract={Boolean(nearbyPrompt)}
      />

      {/* Discovery Log Modal */}
      <DiscoveryLogModal
        open={logOpen}
        onClose={() => setLogOpen(false)}
        discoveries={discoveries}
      />

      {/* Subtle Seed Footer on Desktop */}
      <div className="pointer-events-none fixed bottom-3 left-4 z-10 hidden text-[11px] text-slate-400/80 md:block">
        Seed: <span className="font-mono text-slate-200">{seed}</span>
      </div>
    </div>
  );
}
