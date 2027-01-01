'use client';

import React from 'react';
import { GameMode, ToolId } from '@/game/types';

export interface VirtualInputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

interface TouchControlsProps {
  mode: GameMode;
  activeTool: ToolId;
  onDirectionChange: (dir: keyof VirtualInputState, pressed: boolean) => void;
  onInteract: () => void;
  onUseTool: () => void;
  canInteract: boolean;
}

export function TouchControls({
  mode,
  activeTool,
  onDirectionChange,
  onInteract,
  onUseTool,
  canInteract,
}: TouchControlsProps) {
  const bindPad = (dir: keyof VirtualInputState) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      onDirectionChange(dir, true);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      onDirectionChange(dir, false);
    },
    onPointerLeave: () => onDirectionChange(dir, false),
    onPointerCancel: () => onDirectionChange(dir, false),
  });

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex items-end justify-between px-4 sm:px-6 md:hidden">
      {/* D-Pad */}
      <div className="pointer-events-auto grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-900/65 p-2 backdrop-blur-sm border border-white/10 select-none touch-none">
        <div />
        <button
          type="button"
          aria-label="Move Up"
          className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800/90 text-lg font-bold text-white active:bg-indigo-600"
          {...bindPad('up')}
        >
          ▲
        </button>
        <div />
        <button
          type="button"
          aria-label="Move Left"
          className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800/90 text-lg font-bold text-white active:bg-indigo-600"
          {...bindPad('left')}
        >
          ◀
        </button>
        <div className="h-12 w-12 rounded-xl bg-slate-950/50" />
        <button
          type="button"
          aria-label="Move Right"
          className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800/90 text-lg font-bold text-white active:bg-indigo-600"
          {...bindPad('right')}
        >
          ▶
        </button>
        <div />
        <button
          type="button"
          aria-label="Move Down"
          className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800/90 text-lg font-bold text-white active:bg-indigo-600"
          {...bindPad('down')}
        >
          ▼
        </button>
        <div />
      </div>

      {/* Action Buttons */}
      <div className="pointer-events-auto flex items-center gap-2.5">
        <button
          type="button"
          onClick={onUseTool}
          className={`flex h-14 w-14 items-center justify-center rounded-full border-2 text-[11px] font-bold uppercase tracking-wider text-white shadow-lg active:scale-95 select-none touch-none ${
            activeTool === 'knife'
              ? 'border-rose-400/70 bg-rose-600/90'
              : activeTool === 'axe'
              ? 'border-amber-400/70 bg-amber-600/90'
              : 'border-sky-400/70 bg-sky-600/90'
          }`}
        >
          {activeTool === 'knife'
            ? 'Knife'
            : activeTool === 'axe'
            ? 'Axe'
            : 'Pick'}
        </button>
        <button
          type="button"
          onClick={onInteract}
          className={`flex h-16 w-16 items-center justify-center rounded-full border-2 text-xs font-bold uppercase tracking-wider shadow-lg transition select-none touch-none ${
            canInteract
              ? 'border-amber-300 bg-amber-500 text-slate-950 scale-105 animate-pulse'
              : 'border-white/20 bg-slate-900/75 text-slate-200 active:bg-slate-700'
          }`}
        >
          {mode === 'survival' ? 'Feed/Talk' : mode === 'zoo' ? 'Adopt/Talk' : 'Talk'}
        </button>
      </div>
    </div>
  );
}
