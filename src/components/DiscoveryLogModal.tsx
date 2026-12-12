'use client';

import React from 'react';
import {
  BIOME_CATALOG,
  CRITTER_CATALOG,
  STRUCTURE_CATALOG,
} from '@/game/biomes';
import { BOSS_CATALOG } from '@/game/bosses';
import { DiscoveryEntry, KeyId } from '@/game/types';

interface DiscoveryLogModalProps {
  open: boolean;
  onClose: () => void;
  discoveries: Record<string, DiscoveryEntry>;
  collectedKeys: KeyId[];
  hunterDefeated: boolean;
}

export function DiscoveryLogModal({
  open,
  onClose,
  discoveries,
  collectedKeys,
  hunterDefeated,
}: DiscoveryLogModalProps) {
  if (!open) return null;

  const allBiomes = Object.values(BIOME_CATALOG);
  const allStructures = Object.entries(STRUCTURE_CATALOG);
  const allCritters = Object.entries(CRITTER_CATALOG);

  const totalCount =
    allBiomes.length + allStructures.length + allCritters.length;
  const foundCount = Object.keys(discoveries).length;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-slate-900 p-5 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight">
              Explorer&apos;s Discovery Log
            </h2>
            <p className="text-xs text-slate-400">
              {foundCount} / {totalCount} discovered in this world
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            Close
          </button>
        </div>

        {/* Boss Guardians & Keys */}
        <section className="mb-5">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-yellow-400">
            Biome Guardians &amp; Keys ({collectedKeys.length}/6)
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {Object.values(BOSS_CATALOG).map((boss) => {
              const unlocked =
                boss.id === 'apex_hunter'
                  ? hunterDefeated
                  : Boolean(boss.keyId && collectedKeys.includes(boss.keyId));
              return (
                <div
                  key={boss.id}
                  className={`rounded-xl border p-3 ${
                    unlocked
                      ? 'border-yellow-500/40 bg-slate-800/80'
                      : 'border-white/5 bg-slate-950/50 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">
                      {boss.name}
                    </span>
                    <span className="rounded bg-yellow-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-yellow-300">
                      {unlocked
                        ? boss.keyName ?? 'Defeated ★'
                        : boss.keyName ?? 'Final Boss'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {unlocked
                      ? boss.description
                      : boss.id === 'apex_hunter'
                      ? 'Appears once all 6 Biome Keys are united.'
                      : `Defeat this Guardian in ${boss.biome.replace('_', ' ')} to claim its Key.`}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Biomes */}
        <section className="mb-5">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
            Biomes
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {allBiomes.map((b) => {
              const unlocked = Boolean(discoveries[`biome:${b.id}`]);
              return (
                <div
                  key={b.id}
                  className={`rounded-xl border p-3 ${
                    unlocked
                      ? 'border-emerald-500/30 bg-slate-800/80'
                      : 'border-white/5 bg-slate-950/50 opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block h-3 w-3 rounded-sm"
                      style={{ backgroundColor: b.badgeColor }}
                    />
                    <span className="text-sm font-semibold">
                      {unlocked ? b.name : '???'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {unlocked
                      ? b.description
                      : 'Explore further to discover this biome.'}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Structures */}
        <section className="mb-5">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-amber-400">
            Structures
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {allStructures.map(([id, s]) => {
              const unlocked = Boolean(discoveries[`structure:${id}`]);
              return (
                <div
                  key={id}
                  className={`rounded-xl border p-3 ${
                    unlocked
                      ? 'border-amber-500/30 bg-slate-800/80'
                      : 'border-white/5 bg-slate-950/50 opacity-60'
                  }`}
                >
                  <div className="text-sm font-semibold">
                    {unlocked ? s.name : '???'}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {unlocked
                      ? s.description
                      : 'Interact with structures you find in the wild.'}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Wildlife & Animals */}
        <section>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-sky-400">
            Wildlife &amp; Animals ({allCritters.length})
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {allCritters.map(([id, c]) => {
              const unlocked = Boolean(discoveries[`critter:${id}`]);
              return (
                <div
                  key={id}
                  className={`rounded-xl border p-3 ${
                    unlocked
                      ? 'border-sky-500/30 bg-slate-800/80'
                      : 'border-white/5 bg-slate-950/50 opacity-60'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-semibold">
                      {unlocked ? c.name : '???'}
                    </span>
                    {unlocked && c.ambushPredator && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        Ambush
                      </span>
                    )}
                    {unlocked && c.hunts.length > 0 && (
                      <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300">
                        Hunts {c.hunts.map((h) => CRITTER_CATALOG[h].name).join(', ')}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {unlocked
                      ? c.description
                      : 'Approach and greet wild animals.'}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
