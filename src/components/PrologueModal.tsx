'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';

interface PrologueModalProps {
  open: boolean;
  onComplete: () => void;
}

interface CutsceneSlide {
  image: string;
  label: string;
  caption: string;
}

interface DialogueLine {
  speaker: 'You' | 'Lyra';
  role: string;
  text: string;
  choiceLabel?: string;
}

const CUTSCENE_SLIDES: CutsceneSlide[] = [
  {
    image: '/images/prologue_jeep.png',
    label: 'The Expedition Jeep',
    caption:
      "Deep in the Wildlands, the Apex Hunter's crew laughs and celebrates in the jeep... while you sit quietly in the back.",
  },
  {
    image: '/images/prologue_glare.png',
    label: 'The Betrayal',
    caption:
      "Suddenly, the Apex Hunter's expression turns cold. He glares back at you — he spotted the bandages and rescue supplies in your pack.",
  },
  {
    image: '/images/prologue_thrown.png',
    label: 'Left for Dead',
    caption:
      'The next second, he throws you straight out of the moving jeep onto the jungle floor. Everything fades to black as your eyes close...',
  },
];

const WAKEUP_DIALOGUE: DialogueLine[] = [
  {
    speaker: 'You',
    role: 'Explorer',
    text: 'Ugh... my head... What just happened to me?',
    choiceLabel: 'Look around',
  },
  {
    speaker: 'Lyra',
    role: 'Jungle Rescuer',
    text: 'Easy now! They threw you right out of that jeep and sped off into the trees.',
    choiceLabel: 'Continue',
  },
  {
    speaker: 'You',
    role: 'Explorer',
    text: 'My boss — the Apex Hunter... He realized I was secretly caring for the animals instead of hunting them. That is why he was glaring at me like that during the ride.',
    choiceLabel: 'Ask who saved you',
  },
  {
    speaker: 'You',
    role: 'Explorer',
    text: 'Wait — who are you? What are you doing out here alone?',
    choiceLabel: 'Listen',
  },
  {
    speaker: 'Lyra',
    role: 'Jungle Rescuer',
    text: 'I am Lyra. I left my tribe because I wanted to protect wildlife, not hunt it. When I saw you fall, I dragged you to this campfire and tended your wounds.',
    choiceLabel: 'Make your vow',
  },
  {
    speaker: 'You',
    role: 'Explorer',
    text: 'Thank you, Lyra. I left that hunting life behind for good. I am going to keep rescuing these animals — and stop the Apex Hunter before he steals the 6 Sanctuary Keys!',
    choiceLabel: 'Continue',
  },
  {
    speaker: 'Lyra',
    role: 'Partner',
    text: 'Then we are in this together! Rest by the fire, gather berries and wood, and I will help you watch over camp. Ready to begin?',
    choiceLabel: 'Begin Adventure ▶',
  },
];

type Phase = 'cutscene' | 'blackout' | 'dialogue';

export const PrologueModal: React.FC<PrologueModalProps> = ({
  open,
  onComplete,
}) => {
  const [phase, setPhase] = useState<Phase>('cutscene');
  const [slideIdx, setSlideIdx] = useState(0);
  const [lineIdx, setLineIdx] = useState(0);

  const finishPrologue = () => {
    setPhase('cutscene');
    setSlideIdx(0);
    setLineIdx(0);
    onComplete();
  };

  useEffect(() => {
    if (!open || phase !== 'blackout') return;
    const timer = window.setTimeout(() => {
      setPhase('dialogue');
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [open, phase]);

  const handleAdvance = () => {
    if (phase === 'cutscene') {
      if (slideIdx < CUTSCENE_SLIDES.length - 1) {
        setSlideIdx((s) => s + 1);
      } else {
        setPhase('blackout');
      }
      return;
    }
    if (phase === 'blackout') {
      setPhase('dialogue');
      return;
    }
    if (lineIdx < WAKEUP_DIALOGUE.length - 1) {
      setLineIdx((l) => l + 1);
    } else {
      finishPrologue();
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleAdvance();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        finishPrologue();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!open) return null;

  if (phase === 'blackout') {
    return (
      <div
        onClick={handleAdvance}
        className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-black text-center transition-opacity duration-700"
      >
        <p className="animate-pulse text-sm font-semibold tracking-widest text-slate-400 uppercase">
          Opening your eyes...
        </p>
      </div>
    );
  }

  if (phase === 'cutscene') {
    const slide = CUTSCENE_SLIDES[slideIdx];
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-4 backdrop-blur-md">
        <div className="w-full max-w-3xl overflow-hidden rounded-3xl border border-amber-400/25 bg-slate-900 shadow-2xl">
          {/* Top Bar */}
          <div className="flex items-center justify-between border-b border-white/10 bg-slate-950/70 px-5 py-3">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              <span className="text-[11px] font-extrabold tracking-widest text-amber-300 uppercase">
                Prologue • {slide.label}
              </span>
            </div>
            <button
              type="button"
              onClick={finishPrologue}
              className="rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            >
              Skip Intro
            </button>
          </div>

          {/* Illustrated Cutscene Frame */}
          <div className="relative aspect-video w-full overflow-hidden bg-slate-950">
            <Image
              src={slide.image}
              alt={slide.label}
              fill
              unoptimized
              className="object-cover"
              style={{ imageRendering: 'pixelated' }}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />
          </div>

          {/* Caption & Controls */}
          <div className="bg-slate-950/90 px-6 py-4">
            <p className="min-h-[3rem] text-sm leading-relaxed text-slate-200 sm:text-base">
              {slide.caption}
            </p>
            <div className="mt-4 flex items-center justify-between">
              <div className="flex gap-1.5">
                {CUTSCENE_SLIDES.map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-2 rounded-full transition-all ${
                      idx === slideIdx ? 'w-6 bg-amber-400' : 'w-2 bg-slate-700'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={handleAdvance}
                className="rounded-xl bg-amber-500 px-5 py-2 text-xs font-extrabold text-slate-950 shadow hover:bg-amber-400"
              >
                {slideIdx === CUTSCENE_SLIDES.length - 1
                  ? 'Close Eyes...'
                  : 'Next →'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Phase: 'dialogue' — Live In-World Wake-Up Conversation with Lyra
  const current = WAKEUP_DIALOGUE[lineIdx];
  const isLyra = current.speaker === 'Lyra';

  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex flex-col justify-end bg-slate-950/25 p-4 pb-6 sm:p-6">
      {/* Top-right Skip */}
      <div className="pointer-events-auto fixed top-4 right-4">
        <button
          type="button"
          onClick={finishPrologue}
          className="rounded-xl border border-white/15 bg-slate-950/80 px-3 py-1.5 text-xs font-semibold text-slate-300 backdrop-blur hover:bg-slate-900 hover:text-white"
        >
          Skip Dialogue
        </button>
      </div>

      {/* Bottom RPG Dialogue Box */}
      <div className="pointer-events-auto mx-auto w-full max-w-2xl rounded-2xl border-2 border-amber-400/40 bg-slate-950/92 p-4 text-slate-100 shadow-2xl backdrop-blur-md sm:p-5">
        <div className="flex items-start gap-4">
          {/* Pixel Sprite Portrait */}
          <div
            className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 bg-slate-900/90 ${
              isLyra ? 'border-emerald-400/50' : 'border-amber-400/50'
            }`}
          >
            <div
              className="h-14 w-14"
              style={{
                backgroundImage: `url(${
                  isLyra ? '/sprites/companion_move.png' : '/sprites/player_move.png'
                })`,
                backgroundSize: '600% 500%',
                backgroundPosition: '0% 0%',
                imageRendering: 'pixelated',
              }}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span
                className={`text-sm font-extrabold ${
                  isLyra ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {current.speaker}
              </span>
              <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-bold tracking-wide text-slate-400 uppercase">
                {current.role}
              </span>
              <span className="ml-auto text-[11px] font-semibold text-slate-500">
                {lineIdx + 1} / {WAKEUP_DIALOGUE.length}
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
                onClick={handleAdvance}
                className={`rounded-xl px-4 py-2 text-xs font-extrabold shadow transition ${
                  lineIdx === WAKEUP_DIALOGUE.length - 1
                    ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                }`}
              >
                {current.choiceLabel || 'Continue →'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
