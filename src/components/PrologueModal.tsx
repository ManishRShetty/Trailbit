'use client';

import React, { useState } from 'react';

interface PrologueModalProps {
  open: boolean;
  onComplete: () => void;
}

const PROLOGUE_CARDS = [
  {
    badge: 'PROLOGUE • 1 / 4',
    title: 'Abandoned in the Wildlands',
    icon: '🚁',
    accent: 'text-rose-300',
    border: 'border-rose-400/30',
    text: 'Raised and trained by the ruthless Apex Human Hunter, you flew into the Wildlands on his expedition. When he discovered you were secretly healing animals instead of hunting them, he drove you deep into the forest by jeep and threw you out with nothing but your knife.',
  },
  {
    badge: 'PROLOGUE • 2 / 4',
    title: 'Saved by a Kindred Spirit',
    icon: '🔥',
    accent: 'text-amber-300',
    border: 'border-amber-400/30',
    text: 'You wake up beside a warm campfire, your wounds bandaged by Lyra — a young woman who left her own hostile Tribe because she refused to hunt innocent wildlife.',
  },
  {
    badge: 'PROLOGUE • 3 / 4',
    title: 'The Golden Apex Statue',
    icon: '🗝️',
    accent: 'text-yellow-300',
    border: 'border-yellow-400/30',
    text: 'You warn Lyra about what your former mentor is truly after: the 6 Ancient Sanctuary Keys that unlock the priceless Golden Statue of the Apex Animal God. If he claims them first, the Wildlands will never be safe.',
  },
  {
    badge: 'PROLOGUE • 4 / 4',
    title: 'Your Journey Begins',
    icon: '🌿',
    accent: 'text-emerald-300',
    border: 'border-emerald-400/30',
    text: 'Survive on berries and mushrooms, gather wood and stone to build a Rescue Base, calm the 6 frenzied Biome Guardians, and claim the Keys before the Apex Hunter does!',
  },
];

export const PrologueModal: React.FC<PrologueModalProps> = ({
  open,
  onComplete,
}) => {
  const [step, setStep] = useState(0);

  if (!open) return null;

  const card = PROLOGUE_CARDS[step];
  const isLast = step === PROLOGUE_CARDS.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md">
      <div
        className={`w-full max-w-lg rounded-3xl border ${card.border} bg-slate-900/95 p-6 text-slate-100 shadow-2xl`}
      >
        <div className="mb-3 flex items-center justify-between">
          <span
            className={`text-[11px] font-extrabold tracking-widest uppercase ${card.accent}`}
          >
            {card.badge}
          </span>
          <button
            type="button"
            onClick={() => {
              setStep(0);
              onComplete();
            }}
            className="rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            Skip Intro
          </button>
        </div>

        <div className="my-4 flex flex-col items-center text-center">
          <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-slate-950/70 text-4xl shadow-inner">
            {card.icon}
          </div>
          <h2 className="text-xl font-extrabold tracking-tight text-white">
            {card.title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            {card.text}
          </p>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <div className="flex gap-1.5">
            {PROLOGUE_CARDS.map((_, idx) => (
              <span
                key={idx}
                className={`h-2 rounded-full transition-all ${
                  idx === step ? 'w-6 bg-amber-400' : 'w-2 bg-slate-700'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              if (isLast) {
                setStep(0);
                onComplete();
              } else {
                setStep((s) => s + 1);
              }
            }}
            className="rounded-xl bg-amber-500 px-5 py-2 text-xs font-extrabold text-slate-950 shadow hover:bg-amber-400"
          >
            {isLast ? 'Begin Adventure ▶' : 'Next →'}
          </button>
        </div>
      </div>
    </div>
  );
};
