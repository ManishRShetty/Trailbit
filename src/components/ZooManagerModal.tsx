'use client';

import React from 'react';
import { ZooExhibit } from '@/game/types';

export type ZooBuildItemId =
  | 'stone_path'
  | 'flower_patch'
  | 'berry_bush'
  | 'campfire'
  | 'cozy_cabin';

interface ZooManagerModalProps {
  open: boolean;
  onClose: () => void;
  coins: number;
  happiness: number;
  exhibits: ZooExhibit[];
  onBuildAtPlayer: (item: ZooBuildItemId, cost: number) => void;
  onFeedAll: () => void;
  onCallExhibit: (exhibitId: string) => void;
  freeBuild?: boolean;
}

const BUILD_ITEMS: {
  id: ZooBuildItemId;
  label: string;
  desc: string;
  cost: number;
  icon: string;
}[] = [
  {
    id: 'stone_path',
    label: 'Stone Pavement',
    desc: 'Connects zoo exhibits cleanly',
    cost: 5,
    icon: '🧱',
  },
  {
    id: 'flower_patch',
    label: 'Flower Garden',
    desc: 'Brightens enclosure (+2% joy)',
    cost: 8,
    icon: '🌸',
  },
  {
    id: 'berry_bush',
    label: 'Berry Bush',
    desc: 'Natural snack shrub (+3% joy)',
    cost: 12,
    icon: '🫐',
  },
  {
    id: 'campfire',
    label: 'Warm Campfire',
    desc: 'Cozy night lighting (+4% joy)',
    cost: 15,
    icon: '🔥',
  },
  {
    id: 'cozy_cabin',
    label: 'Keeper Cabin',
    desc: 'Animal shelter & visitor hub (+6% joy)',
    cost: 35,
    icon: '🏡',
  },
];

export const ZooManagerModal: React.FC<ZooManagerModalProps> = ({
  open,
  onClose,
  coins,
  happiness,
  exhibits,
  onBuildAtPlayer,
  onFeedAll,
  onCallExhibit,
  freeBuild = false,
}) => {
  if (!open) return null;

  const incomePerTick = Math.max(
    2,
    Math.round((2 + exhibits.length * 3) * (happiness / 100))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-amber-400/30 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-slate-950/60 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">{freeBuild ? '🧱' : '🦁'}</span>
            <div>
              <h2 className="text-base font-extrabold text-amber-200">
                {freeBuild ? 'Creative Builder' : 'Zoo Sanctuary Manager'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {freeBuild ? (
                  <>
                    Build paths, campfires, cabins, and nature freely anywhere you stand!
                  </>
                ) : (
                  <>
                    Press <kbd className="rounded bg-slate-800 px-1 text-slate-200">E</kbd> near wild animals to adopt them into your zoo!
                  </>
                )}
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
          {!freeBuild && (
            <>
              {/* Stats Bar */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-amber-400/20 bg-slate-950/60 p-3">
                  <div className="text-[11px] text-slate-400">Zoo Coins</div>
                  <div className="mt-0.5 text-lg font-extrabold text-amber-300">
                    💰 {coins}
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-400/20 bg-slate-950/60 p-3">
                  <div className="text-[11px] text-slate-400">Happiness</div>
                  <div className="mt-0.5 text-lg font-extrabold text-emerald-300">
                    😊 {happiness}%
                  </div>
                </div>
                <div className="rounded-xl border border-sky-400/20 bg-slate-950/60 p-3">
                  <div className="text-[11px] text-slate-400">Visitor Income</div>
                  <div className="mt-0.5 text-lg font-extrabold text-sky-300">
                    +{incomePerTick} 💰/tick
                  </div>
                </div>
              </div>

              {/* Care Action */}
              <div className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-950/30 px-4 py-3">
                <div>
                  <div className="text-xs font-bold text-emerald-200">
                    Feed &amp; Care for All Animals
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Boosts Zoo Happiness (+15%) and increases visitor ticket income
                  </div>
                </div>
                <button
                  type="button"
                  disabled={coins < 10}
                  onClick={onFeedAll}
                  className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Feed All (10 💰)
                </button>
              </div>
            </>
          )}

          {/* Build at Player Position */}
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-amber-300">
              Build at Your Current Location
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {BUILD_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={!freeBuild && coins < item.cost}
                  onClick={() => onBuildAtPlayer(item.id, freeBuild ? 0 : item.cost)}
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
                      freeBuild
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {freeBuild ? 'Free' : `${item.cost} 💰`}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Exhibits Roster */}
          {!freeBuild && (
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-indigo-300">
              Adopted Zoo Exhibits ({exhibits.length})
            </h3>
            {exhibits.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-slate-950/50 p-4 text-center text-xs text-slate-400">
                No animals in your zoo yet. Walk up to any wild animal and press{' '}
                <strong className="text-white">E</strong> to adopt it!
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {exhibits.map((ex) => (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-800/50 px-3 py-2"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">
                        {ex.name}
                      </div>
                      <div className="text-[10px] text-emerald-300">
                        Happiness: {ex.happiness}%
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onCallExhibit(ex.id)}
                      className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-500"
                    >
                      Call Here
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          )}
        </div>
      </div>
    </div>
  );
};
