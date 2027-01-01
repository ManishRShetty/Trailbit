'use client';

import React, { useEffect, useState } from 'react';

export interface StoryDialogueLine {
  speaker: string;
  role: string;
  spriteSrc: string;
  accent: 'amber' | 'emerald' | 'rose';
  text: string;
  buttonLabel?: string;
}

interface StoryEventModalProps {
  open: boolean;
  lines: StoryDialogueLine[];
  onComplete: () => void;
}

export const StoryEventModal: React.FC<StoryEventModalProps> = ({
  open,
  lines,
  onComplete,
}) => {
  const [idx, setIdx] = useState(0);

  const finish = () => {
    setIdx(0);
    onComplete();
  };

  const advance = () => {
    if (idx < lines.length - 1) {
      setIdx((i) => i + 1);
    } else {
      finish();
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        advance();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!open || lines.length === 0) return null;

  const current = lines[Math.min(idx, lines.length - 1)];
  const borderClass =
    current.accent === 'emerald'
      ? 'border-emerald-400/50'
      : current.accent === 'rose'
      ? 'border-rose-400/50'
      : 'border-amber-400/50';
  const nameClass =
    current.accent === 'emerald'
      ? 'text-emerald-300'
      : current.accent === 'rose'
      ? 'text-rose-300'
      : 'text-amber-300';

  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex flex-col justify-end bg-slate-950/35 p-4 pb-6 sm:p-6">
      <div className="pointer-events-auto mx-auto w-full max-w-2xl rounded-2xl border-2 border-rose-500/40 bg-slate-950/92 p-4 text-slate-100 shadow-2xl backdrop-blur-md sm:p-5">
        <div className="flex items-start gap-4">
          <div
            className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 bg-slate-900/90 ${borderClass}`}
          >
            <div
              className="h-14 w-14"
              style={{
                backgroundImage: `url(${current.spriteSrc})`,
                backgroundSize: '600% 500%',
                backgroundPosition: '0% 0%',
                imageRendering: 'pixelated',
              }}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className={`text-sm font-extrabold ${nameClass}`}>
                {current.speaker}
              </span>
              <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-bold tracking-wide text-slate-400 uppercase">
                {current.role}
              </span>
              <span className="ml-auto text-[11px] font-semibold text-slate-500">
                {idx + 1} / {lines.length}
              </span>
            </div>

            <p className="mt-2 text-sm leading-relaxed text-slate-100 sm:text-base">
              “{current.text}”
            </p>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-[11px] text-slate-500">
                Press <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300">Enter</kbd> or click to continue
              </span>
              <button
                type="button"
                onClick={advance}
                className="rounded-xl bg-rose-500 px-4 py-2 text-xs font-extrabold text-white shadow transition hover:bg-rose-400"
              >
                {current.buttonLabel || (idx === lines.length - 1 ? 'Fight!' : 'Continue →')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
