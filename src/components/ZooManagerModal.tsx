'use client';

import React from 'react';

export type ZooBuildItemId =
  | 'wood_floor'
  | 'stone_path'
  | 'log_wall'
  | 'wood_fence'
  | 'torch'
  | 'campfire'
  | 'flower_patch'
  | 'berry_bush'
  | 'cozy_cabin';

interface ZooManagerModalProps {
  open: boolean;
  onClose: () => void;
  onBuildAtPlayer: (item: ZooBuildItemId, woodCost: number, stoneCost: number) => void;
  survivalResources?: { wood: number; stone: number };
  onSetBase?: () => void;
}

const BUILD_ITEMS: {
  id: ZooBuildItemId;
  label: string;
  desc: string;
  icon: string;
  woodCost: number;
  stoneCost: number;
}[] = [
  {
    id: 'wood_floor',
    label: 'Wood Floor',
    desc: 'Warm oak plank flooring for your base',
    icon: '🪵',
    woodCost: 1,
    stoneCost: 0,
  },
  {
    id: 'stone_path',
    label: 'Stone Path',
    desc: 'Pave clean walkways at your feet',
    icon: '🪨',
    woodCost: 0,
    stoneCost: 2,
  },
  {
    id: 'log_wall',
    label: 'Log Wall',
    desc: 'Solid timber wall for shelter rooms',
    icon: '🧱',
    woodCost: 2,
    stoneCost: 0,
  },
  {
    id: 'wood_fence',
    label: 'Wooden Fence',
    desc: 'Build animal rescue enclosures',
    icon: '🚧',
    woodCost: 1,
    stoneCost: 0,
  },
  {
    id: 'torch',
    label: 'Torch',
    desc: 'Warm glowing light for night safety',
    icon: '🔥',
    woodCost: 1,
    stoneCost: 0,
  },
  {
    id: 'flower_patch',
    label: 'Flower Patch',
    desc: 'Decorate your sanctuary grounds',
    icon: '🌸',
    woodCost: 1,
    stoneCost: 0,
  },
  {
    id: 'berry_bush',
    label: 'Berry Bush',
    desc: 'Plant wild berries & greenery',
    icon: '🫐',
    woodCost: 2,
    stoneCost: 0,
  },
  {
    id: 'campfire',
    label: 'Campfire',
    desc: 'Warm light & cozy gathering spot',
    icon: '🔥',
    woodCost: 3,
    stoneCost: 0,
  },
  {
    id: 'cozy_cabin',
    label: 'Rescue Cabin',
    desc: 'Build a sturdy base shelter',
    icon: '🏡',
    woodCost: 6,
    stoneCost: 4,
  },
];

export const ZooManagerModal: React.FC<ZooManagerModalProps> = ({
  open,
  onClose,
  onBuildAtPlayer,
  survivalResources,
  onSetBase,
}) => {
  if (!open) return null;

  const isSurvival = Boolean(survivalResources);
  const wood = survivalResources?.wood ?? 0;
  const stone = survivalResources?.stone ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-emerald-400/30 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-slate-950/60 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">{isSurvival ? '🏕️' : '🧱'}</span>
            <div>
              <h2 className="text-base font-extrabold text-emerald-200">
                {isSurvival ? 'Rescue Base Builder' : 'Creative Builder'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {isSurvival
                  ? 'Select an item to aim & place it on any nearby tile using Wood & Stone.'
                  : 'Select an item to aim & place it freely on any nearby tile!'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            Close
          </button>
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto p-5">
          {isSurvival && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/20 bg-slate-950/60 px-4 py-3">
              <div className="flex items-center gap-4 text-sm font-extrabold">
                <span className="text-amber-300">🪵 {wood} Wood</span>
                <span className="text-slate-300">🪨 {stone} Stone</span>
              </div>
              {onSetBase && (
                <button
                  type="button"
                  onClick={onSetBase}
                  className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow hover:bg-amber-400"
                >
                  🏕️ Set Base Respawn Here
                </button>
              )}
            </div>
          )}

          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
              Build at Your Current Location
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {BUILD_ITEMS.map((item) => {
                const canAfford =
                  !isSurvival || (wood >= item.woodCost && stone >= item.stoneCost);
                const costLabel = !isSurvival
                  ? 'Free'
                  : [
                      item.woodCost > 0 ? `${item.woodCost}🪵` : '',
                      item.stoneCost > 0 ? `${item.stoneCost}🪨` : '',
                    ]
                      .filter(Boolean)
                      .join(' ');
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!canAfford}
                    onClick={() =>
                      onBuildAtPlayer(
                        item.id,
                        isSurvival ? item.woodCost : 0,
                        isSurvival ? item.stoneCost : 0
                      )
                    }
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-800/70 px-3 py-2.5 text-left transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{item.icon}</span>
                      <div>
                        <div className="text-xs font-bold text-white">
                          {item.label}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {item.desc}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`ml-2 shrink-0 rounded-lg px-2 py-1 font-mono text-[11px] font-bold ${
                        canAfford
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {costLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
