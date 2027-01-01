'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { sfx } from '@/game/sound';

interface PrologueModalProps {
  open: boolean;
  onComplete: () => void;
}

interface CutsceneSlide {
  image: string;
  label: string;
  caption: string;
  motionClass: string;
  durationMs: number;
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
      "Deep in the Wildlands, the Apex Hunter's crew laughs in the jeep... while you sit quietly in the back.",
    motionClass: 'animate-[prologuePanLeft_7s_ease-in-out_infinite_alternate]',
    durationMs: 6200,
  },
  {
    image: '/images/prologue_glare.png',
    label: 'The Betrayal',
    caption:
      "A cold glare... He spotted the rescue bandages in your pack. Everything starts spinning as his expression turns furious.",
    motionClass: 'animate-[prologueDizzy_6s_ease-in-out_infinite]',
    durationMs: 6200,
  },
  {
    image: '/images/prologue_thrown.png',
    label: 'Left for Dead',
    caption:
      'Thrown from the moving jeep onto the jungle floor... Your head throbs, the trees blur, and your eyes slowly close...',
    motionClass: 'animate-[prologueDizzy_5.5s_ease-in-out_infinite]',
    durationMs: 6000,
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

type Phase = 'intro_open' | 'cutscene' | 'closing' | 'opening' | 'dialogue';

/** Soft oval eyelid overlay using an SVG mask with feathered edges. */
const OvalEyelidOverlay: React.FC<{ mode: 'open' | 'close' }> = ({ mode }) => {
  const anim =
    mode === 'open'
      ? 'animate-[ovalEyeOpen_1.9s_ease-in-out_forwards]'
      : 'animate-[ovalEyeClose_1.8s_ease-in-out_forwards]';

  return (
    <svg
      className="pointer-events-none fixed inset-0 z-20 h-full w-full"
      viewBox="0 0 1000 1000"
      preserveAspectRatio="none"
    >
      <defs>
        <filter id="eyelidFeather" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="28" />
        </filter>
        <mask id="ovalEyeMask">
          <rect x="0" y="0" width="1000" height="1000" fill="white" />
          <g
            style={{ transformOrigin: '500px 500px' }}
            className={anim}
          >
            <ellipse
              cx="500"
              cy="500"
              rx="660"
              ry="520"
              fill="black"
              filter="url(#eyelidFeather)"
            />
          </g>
        </mask>
      </defs>
      <rect
        x="0"
        y="0"
        width="1000"
        height="1000"
        fill="black"
        mask="url(#ovalEyeMask)"
      />
    </svg>
  );
};

export const PrologueModal: React.FC<PrologueModalProps> = ({
  open,
  onComplete,
}) => {
  const [phase, setPhase] = useState<Phase>('intro_open');
  const [slideIdx, setSlideIdx] = useState(0);
  const [lineIdx, setLineIdx] = useState(0);
  const [fadingOutToWhite, setFadingOutToWhite] = useState(false);

  const finishPrologue = () => {
    setPhase('intro_open');
    setSlideIdx(0);
    setLineIdx(0);
    setFadingOutToWhite(false);
    onComplete();
  };

  // Dreamy chilling ambient sound during intro, memories, and closing
  useEffect(() => {
    if (
      !open ||
      (phase !== 'intro_open' && phase !== 'cutscene' && phase !== 'closing')
    ) {
      return;
    }
    const stopAmbience = sfx.startPrologueAmbience();
    return () => stopAmbience();
  }, [open, phase]);

  // Intro: start black and smoothly open oval eye into the first memory
  useEffect(() => {
    if (!open || phase !== 'intro_open') return;
    const timer = window.setTimeout(() => {
      setPhase('cutscene');
    }, 1900);
    return () => window.clearTimeout(timer);
  }, [open, phase]);

  // Autoplay cutscene slides with slow white fade-out BEFORE switching, then slow white fade-in
  useEffect(() => {
    if (!open || phase !== 'cutscene') return;
    const currentSlide = CUTSCENE_SLIDES[slideIdx];
    const isLastSlide = slideIdx === CUTSCENE_SLIDES.length - 1;

    if (isLastSlide) {
      const closeTimer = window.setTimeout(() => {
        setPhase('closing');
      }, currentSlide.durationMs);
      return () => window.clearTimeout(closeTimer);
    }

    const fadeOutLeadMs = 1800;
    const fadeOutTimer = window.setTimeout(() => {
      setFadingOutToWhite(true);
    }, Math.max(500, currentSlide.durationMs - fadeOutLeadMs));

    const nextTimer = window.setTimeout(() => {
      setSlideIdx((s) => s + 1);
      setFadingOutToWhite(false);
    }, currentSlide.durationMs);

    return () => {
      window.clearTimeout(fadeOutTimer);
      window.clearTimeout(nextTimer);
    };
  }, [open, phase, slideIdx]);

  // Smoothly close oval eye (1.9s), then smoothly open oval eye onto the live world (2.0s)
  useEffect(() => {
    if (!open) return;
    if (phase === 'closing') {
      const timer = window.setTimeout(() => setPhase('opening'), 1900);
      return () => window.clearTimeout(timer);
    }
    if (phase === 'opening') {
      const timer = window.setTimeout(() => setPhase('dialogue'), 2000);
      return () => window.clearTimeout(timer);
    }
  }, [open, phase]);

  const handleAdvance = () => {
    if (phase === 'intro_open') {
      setPhase('cutscene');
      return;
    }
    if (phase === 'cutscene') {
      if (slideIdx < CUTSCENE_SLIDES.length - 1) {
        setFadingOutToWhite(false);
        setSlideIdx((s) => s + 1);
      } else {
        setPhase('closing');
      }
      return;
    }
    if (phase === 'closing') {
      setPhase('opening');
      return;
    }
    if (phase === 'opening') {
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

  const sharedKeyframes = `
    @keyframes prologuePanLeft {
      0% {
        transform: scale(1.14) translateX(4%);
        filter: blur(1.4px) brightness(1.06) contrast(0.92);
      }
      50% {
        transform: scale(1.16) translateX(0%) rotate(-0.5deg);
        filter: blur(2.2px) brightness(1.1) contrast(0.9);
      }
      100% {
        transform: scale(1.15) translateX(-4%) rotate(0.4deg);
        filter: blur(1.6px) brightness(1.06) contrast(0.92);
      }
    }
    @keyframes prologueDizzy {
      0% {
        transform: scale(1.14) translate(2%, 0.8%) rotate(-1.1deg);
        filter: blur(1.8px) brightness(1.06) contrast(0.9);
      }
      35% {
        transform: scale(1.2) translate(-1.8%, -1%) rotate(1.2deg);
        filter: blur(3.2px) brightness(1.14) contrast(0.86);
      }
      70% {
        transform: scale(1.16) translate(1.4%, -0.7%) rotate(-0.8deg);
        filter: blur(2.4px) brightness(1.08) contrast(0.9);
      }
      100% {
        transform: scale(1.14) translate(2%, 0.8%) rotate(-1.1deg);
        filter: blur(1.8px) brightness(1.06) contrast(0.9);
      }
    }
    @keyframes prologueWhiteFadeIn {
      0% { opacity: 0.96; }
      100% { opacity: 0; }
    }
    @keyframes prologueWhiteFadeOut {
      0% { opacity: 0; }
      100% { opacity: 0.98; }
    }
    @keyframes ovalEyeOpen {
      0% { transform: scaleY(0); }
      28% { transform: scaleY(0.32); }
      48% { transform: scaleY(0.14); }
      100% { transform: scaleY(1.35); }
    }
    @keyframes ovalEyeClose {
      0% { transform: scaleY(1.35); }
      100% { transform: scaleY(0); }
    }
    @keyframes wakeLightFade {
      0% { opacity: 0.75; }
      100% { opacity: 0; }
    }
  `;

  if (phase === 'opening') {
    return (
      <div
        onClick={handleAdvance}
        className="pointer-events-auto fixed inset-0 z-50 cursor-pointer overflow-hidden"
      >
        <style>{sharedKeyframes}</style>
        {/* Warm white/amber light bloom fading out as your eyes open onto the live world */}
        <div className="pointer-events-none absolute inset-0 bg-amber-50 animate-[wakeLightFade_2s_ease-out_forwards]" />
        <OvalEyelidOverlay mode="open" />
      </div>
    );
  }

  if (phase === 'intro_open' || phase === 'cutscene' || phase === 'closing') {
    const slide = CUTSCENE_SLIDES[slideIdx];
    const isClosing = phase === 'closing';
    const isIntroOpen = phase === 'intro_open';

    return (
      <div
        onClick={handleAdvance}
        className="fixed inset-0 z-50 cursor-pointer overflow-hidden bg-black"
      >
        <style>{sharedKeyframes}</style>

        {/* Fullscreen Animated Memory Illustration */}
        <Image
          key={slide.image}
          src={slide.image}
          alt={slide.label}
          fill
          unoptimized
          className={`object-cover ${slide.motionClass}`}
          style={{ imageRendering: 'pixelated' }}
        />

        {/* Dreamy White Memory Vignette */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at center, rgba(255,255,255,0.06) 30%, rgba(241,245,249,0.52) 76%, rgba(255,255,255,0.88) 100%)',
          }}
        />

        {/* Slow White Fade-In when a new memory appears (slides 1 & 2) */}
        {phase === 'cutscene' && slideIdx > 0 && !fadingOutToWhite && (
          <div
            key={`in-${slideIdx}`}
            className="pointer-events-none absolute inset-0 bg-white animate-[prologueWhiteFadeIn_2s_ease-out_forwards]"
          />
        )}

        {/* Slow White Fade-Out BEFORE transitioning to the next memory */}
        {phase === 'cutscene' && fadingOutToWhite && (
          <div
            key={`out-${slideIdx}`}
            className="pointer-events-none absolute inset-0 bg-white animate-[prologueWhiteFadeOut_1.8s_ease-in_forwards]"
          />
        )}

        {/* Oval Eye Opening (at start) / Oval Eye Closing (at end) */}
        {isIntroOpen && <OvalEyelidOverlay mode="open" />}
        {isClosing && <OvalEyelidOverlay mode="close" />}

        {/* Subtle Top-Right Skip */}
        {!isClosing && (
          <div
            className="fixed top-4 right-5 z-30"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={finishPrologue}
              className="rounded-full border border-white/20 bg-slate-950/60 px-3.5 py-1.5 text-xs font-semibold text-slate-200 backdrop-blur-sm transition hover:bg-slate-900/90 hover:text-white"
            >
              Skip Intro
            </button>
          </div>
        )}

        {/* Bottom Subtitle Only */}
        {!isClosing && !isIntroOpen && (
          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex justify-center bg-gradient-to-t from-black/90 via-black/60 to-transparent px-6 pt-16 pb-8">
            <p className="max-w-3xl text-center text-base leading-relaxed font-medium text-slate-100 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-lg">
              {slide.caption}
            </p>
          </div>
        )}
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
