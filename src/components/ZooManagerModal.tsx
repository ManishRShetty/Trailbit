'use client';

import React from 'react';

export type ZooBuildItemId =
  | 'stone_path'
  | 'flower_patch'
  | 'berry_bush'
  | 'campfire'
  | 'cozy_cabin';

interface ZooManagerModalProps {
  open: boolean;
  onClose: () => void;
  onBuildAtPlayer: (item: ZooBuildItemId) => void;
}

const BUILD_ITEMS: {
  id: ZooBuildItemId;
  label: string;
  desc: string;
  icon: string;
}[] = [
  {
    id: 'stone_path',
    label: 'Stone Path',
    desc: 'Pave clean walkways at your feet',
    icon: '🪨',
  },
  {
    id: 'flower_patch',
    label: 'Flower Patch',
    desc: 'Decorate your sanctuary grounds',
    icon: '🌸',
  },
  {
    id: 'berry_bush',
    label: 'Berry Bush',
    desc: 'Plant wild berries & greenery',
    icon: '🫐',
  },
  {
    id: 'campfire',
    label: 'Campfire',
    desc: 'Warm light & cozy gathering spot',
    icon: '🔥',
  },
  {
    id: 'cozy_cabin',
    label: 'Cozy Cabin',
    desc: 'Build a shelter or enclosure post',
    icon: '🏡',
  },
];

export const ZooManagerModal: React.FC<ZooManagerModalProps> = ({
  open,
  onClose,
  onBuildAtPlayer,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-emerald-400/30 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-slate-950/60 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">🧱</span>
            <div>
              <h2 className="text-base font-extrabold text-emerald-200">
                Creative Builder
              </h2>
              <p className="text-[11px] text-slate-400">
                Build paths, campfires, cabins, and nature freely anywhere you stand!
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
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
              Build at Your Current Location
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {BUILD_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onBuildAtPlayer(item.id)}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-800/70 px-3 py-2.5 text-left transition hover:bg-slate-800"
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
                  <span className="ml-2 shrink-0 rounded-lg bg-emerald-500/20 px-2 py-1 font-mono text-[11px] font-bold text-emerald-300">
                    Free
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
