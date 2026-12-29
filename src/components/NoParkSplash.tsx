"use client";

import React, { useEffect, useState } from "react";

export interface NoParkSplashProps {
    /** Called when the ~5s splash sequence finishes */
    onComplete?: () => void;
    /** Subtitle shown under the assembled logo (pass "" to hide) */
    subtitle?: string;
    /** Optional audio/mp4 file played when the full logo assembles */
    audioSrc?: string;
    /** Optional sound effect played when the split ring spins */
    spinAudioSrc?: string;
    /** Backdrop color (defaults to "#08090d") */
    backgroundColor?: string;
    /** CSS z-index for the fullscreen overlay (defaults to 99999) */
    zIndex?: number;
}

/**
 * Self-contained No Park boot splash screen component.
 * Zero external CSS dependencies — drop this single file into any React / Next.js / Vite project.
 *
 * Usage:
 *   <NoParkSplash onComplete={() => setReady(true)} />
 */
export function NoParkSplash({
    onComplete,
    subtitle = "PRESENTS",
    // audioSrc = "/assets/nopark-splash.mp4",
    // spinAudioSrc = "/assets/nopark-woosh.mp3",
    backgroundColor = "#08090d",
    zIndex = 99999,
}: NoParkSplashProps) {
    // Sound disabled for now — uncomment audio refs/effects below when adding splash audio files
    // const audioRef = useRef<HTMLAudioElement | null>(null);
    // const spinAudioRef = useRef<HTMLAudioElement | null>(null);
    // const spinBufferRef = useRef<{ ctx: AudioContext; buffer: AudioBuffer; offset: number } | null>(
    //     null
    // );
    const [phase, setPhase] = useState<
        "join" | "split" | "spin" | "assemble" | "hold" | "fadeout" | "done"
    >("join");

    // // Preload and decode spin audio so it triggers with zero latency & zero leading silence
    // useEffect(() => {
    //     if (!spinAudioSrc || typeof window === "undefined") return;
    //     let cancelled = false;
    //     const AudioCtx =
    //         window.AudioContext ||
    //         (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    //     if (!AudioCtx) return;
    //
    //     const ctx = new AudioCtx();
    //     fetch(spinAudioSrc)
    //         .then((res) => res.arrayBuffer())
    //         .then((buf) => ctx.decodeAudioData(buf))
    //         .then((decoded) => {
    //             if (cancelled) return;
    //             // Find first non-silent sample (> 0.015) to skip any MP3 leading silence
    //             const data = decoded.getChannelData(0);
    //             let firstSample = 0;
    //             for (let i = 0; i < data.length; i++) {
    //                 if (Math.abs(data[i]) > 0.015) {
    //                     firstSample = i;
    //                     break;
    //                 }
    //             }
    //             const offset = firstSample / decoded.sampleRate;
    //             spinBufferRef.current = { ctx, buffer: decoded, offset };
    //         })
    //         .catch(() => { });
    //
    //     return () => {
    //         cancelled = true;
    //         ctx.close().catch(() => { });
    //     };
    // }, [spinAudioSrc]);

    useEffect(() => {
        const timers = [
            window.setTimeout(() => setPhase("split"), 350),
            window.setTimeout(() => {
                setPhase("spin");
                // const decoded = spinBufferRef.current;
                // if (decoded) {
                //     if (decoded.ctx.state === "suspended") {
                //         decoded.ctx.resume().catch(() => { });
                //     }
                //     const src = decoded.ctx.createBufferSource();
                //     src.buffer = decoded.buffer;
                //     src.connect(decoded.ctx.destination);
                //     src.start(0, decoded.offset, 1);
                // } else if (spinAudioRef.current) {
                //     spinAudioRef.current.currentTime = 0;
                //     spinAudioRef.current.play().catch(() => { });
                //     window.setTimeout(() => spinAudioRef.current?.pause(), 1000);
                // }
            }, 700),
            window.setTimeout(() => {
                setPhase("assemble");
                // if (audioRef.current) {
                //     audioRef.current.currentTime = 0;
                //     audioRef.current.volume = 1;
                //     audioRef.current.play().catch(() => { });
                // }
            }, 1650),
            window.setTimeout(() => setPhase("hold"), 2700),
            window.setTimeout(() => setPhase("fadeout"), 4300),
            window.setTimeout(() => {
                setPhase("done");
                onComplete?.();
            }, 4950),
        ];

        return () => timers.forEach((t) => window.clearTimeout(t));
    }, [onComplete]);

    if (phase === "done") return null;

    const isSplit = phase !== "join";
    const isSpinning = phase === "spin";
    const isAssembled = phase === "assemble" || phase === "hold" || phase === "fadeout";

    return (
        <div
            className={`np-splash-root ${phase === "fadeout" ? "is-fading" : ""}`}
            style={{ background: backgroundColor, zIndex }}
            role="status"
            aria-label="No Park Splash Screen"
        >
            <style>{`
        .np-splash-root {
          position: fixed;
          inset: 0;
          z-index: 99999;
          background: #08090d;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 28px;
          overflow: hidden;
          transition: opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .np-splash-root.is-fading {
          opacity: 0;
          pointer-events: none;
        }

        .np-splash-stage {
          position: relative;
          width: min(340px, 70vw);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .np-splash-svg {
          width: 100%;
          height: auto;
          overflow: visible;
        }

        @keyframes npPopIn {
          0% { opacity: 0; transform: scale(0.45); }
          100% { opacity: 1; transform: scale(1); }
        }

        /* Center the ring at (562, 263) before assembling, then slide to logo position */
        .np-logo-group {
          transform-origin: 977px 220px;
          transform: translateX(415px) scale(1.25);
          transition: transform 0.95s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .np-logo-group.assembled {
          transform: translateX(0) scale(1);
        }

        /* Split Ring Arcs */
        .np-ring-cluster {
          transform-origin: 562px 263px;
          animation: npPopIn 0.38s cubic-bezier(0.22, 1, 0.36, 1) both;
          will-change: transform;
        }

        .np-ring-cluster.spinning {
          animation: npSpringSpin 0.88s cubic-bezier(0.42, 0.0, 0.18, 1) forwards;
        }

        @keyframes npSpringSpin {
          0% { transform: rotate(0deg) scale(1); }
          45% { transform: rotate(360deg) scale(1.06); }
          100% { transform: rotate(720deg) scale(1); }
        }

        .np-arc-crimson {
          transform-origin: 562px 263px;
          transform: translate(10px, 10px);
          transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .np-arc-teal {
          transform-origin: 562px 263px;
          transform: translate(-10px, -10px);
          transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .np-ring-cluster.is-split .np-arc-crimson {
          transform: translate(-5px, -5px);
        }

        .np-ring-cluster.is-split .np-arc-teal {
          transform: translate(5px, 5px);
        }

        .np-ring-cluster.spinning .np-arc-crimson,
        .np-ring-cluster.spinning .np-arc-teal,
        .np-logo-group.assembled .np-arc-crimson,
        .np-logo-group.assembled .np-arc-teal {
          transform: translate(0, 0);
        }

        /* Left ("N") and Right ("Park") text fly-in */
        .np-text-left {
          opacity: 0;
          transform: translateX(-140px);
          transition:
            opacity 0.65s ease 0.15s,
            transform 0.85s cubic-bezier(0.22, 1, 0.36, 1) 0.15s;
        }

        .np-text-right {
          opacity: 0;
          transform: translateX(140px);
          transition:
            opacity 0.65s ease 0.2s,
            transform 0.85s cubic-bezier(0.22, 1, 0.36, 1) 0.2s;
        }

        .np-logo-group.assembled .np-text-left,
        .np-logo-group.assembled .np-text-right {
          opacity: 1;
          transform: translateX(0);
        }

        .np-splash-sub {
          font-family: system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
          font-size: 0.68rem;
          font-weight: 600;
          letter-spacing: 0.26em;
          color: rgba(244, 245, 247, 0.65);
          opacity: 0;
          transform: translateY(10px);
          transition:
            opacity 0.6s ease 0.45s,
            transform 0.7s cubic-bezier(0.22, 1, 0.36, 1) 0.45s;
        }

        .np-splash-sub.visible {
          opacity: 1;
          transform: translateY(0);
        }
      `}</style>

            {/* {audioSrc && <audio ref={audioRef} src={audioSrc} preload="auto" />} */}
            {/* {spinAudioSrc && <audio ref={spinAudioRef} src={spinAudioSrc} preload="auto" />} */}

            <div className="np-splash-stage">
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 1953.97 440.61"
                    className="np-splash-svg"
                >
                    <g className={`np-logo-group ${isAssembled ? "assembled" : ""}`}>
                        {/* Split Ring (Crimson + Glacier Teal) */}
                        <g
                            className={`np-ring-cluster ${isSplit ? "is-split" : ""} ${isSpinning ? "spinning" : ""
                                }`}
                        >
                            <path
                                className="np-arc-teal"
                                fill="#85ced1"
                                d="M736.64,269.45c-2.33,84.4-59.43,152.6-142.28,168-47.18,8.78-91.17-.8-131-28.29-4.54-3.13-5.87-4.95-1.29-9.53,18.68-18.71,37-37.73,55.31-56.84,3.45-3.61,6.09-3.63,10.47-1.54,52.19,24.94,109.69-9.42,113.43-67.65,1.18-18.28-.89-36-9.89-52.33-1.78-3.23-1-5.2,1.24-7.54,19.74-20.11,39.5-40.2,59.07-60.48,4.14-4.28,5.87-.91,8,1.71,18.09,22.09,28.5,47.69,33.93,75.44A184.92,184.92,0,0,1,736.64,269.45Z"
                            />
                            <path
                                className="np-arc-crimson"
                                fill="#bb2649"
                                d="M388.24,257.35c2.43-59.16,28.19-113.46,88.08-145.66,61-32.8,122.8-28.95,182.7,5.9,7.31,4.26,7.33,7.39,1.42,13.2-18.23,17.92-35.93,36.37-53.88,54.57-2.58,2.6-4.53,4.86-9.5,2.68-58.76-25.82-117.83,15.81-113.76,79.89.86,13.41,2.79,26.6,9,38.72,1.65,3.2,1,5.05-1.4,7.47-19.53,19.91-39,39.84-58.25,60-4.34,4.56-6,1.59-8.42-1.52C399.58,340.89,388.77,304.56,388.24,257.35Z"
                            />
                        </g>

                        {/* Left Text: "N" */}
                        <path
                            className="np-text-left"
                            fill="#f4f5f7"
                            d="M353.4,23.5V413a11.8,11.8,0,0,1-11.8,11.8H290.71a11.81,11.81,0,0,1-9.31-4.55L92.45,177.55V413a11.8,11.8,0,0,1-11.8,11.8H0V23.5A11.79,11.79,0,0,1,11.8,11.71H59.19a11.79,11.79,0,0,1,9.3,4.54L260.37,262.08V23.5a11.79,11.79,0,0,1,11.8-11.79H341.6A11.79,11.79,0,0,1,353.4,23.5Z"
                        />

                        {/* Right Text: "Park" */}
                        <g className="np-text-right" fill="#f4f5f7">
                            <path d="M1061.26,71.85a121.74,121.74,0,0,0-50.32-45.35q-31.89-15.79-71.09-15.8H781.74a15.08,15.08,0,0,0-15.08,15.08V408.7a15.08,15.08,0,0,0,15.08,15.08H844a15.08,15.08,0,0,0,15.08-15.08V288.49a15.08,15.08,0,0,1,15.08-15.08h65.66q39.2,0,71.09-15.8a121.72,121.72,0,0,0,50.32-45.34q18.43-29.53,18.43-69.92Q1079.69,101.4,1061.26,71.85ZM979.05,174.53a52,52,0,0,1-21.94,20.19,69,69,0,0,1-30.72,6.72H859.11V82.67h67.28a69.05,69.05,0,0,1,30.72,6.73,52.2,52.2,0,0,1,21.94,20.18q8.19,13.47,8.19,32.77Q987.24,161.09,979.05,174.53Z" />
                            <path d="M1306,151v10.87a103,103,0,0,0-26.62-18.2q-23.12-11.1-51.78-11.12-39.21,0-69.92,19t-48.56,52.66q-17.85,33.65-17.85,76.35t17.85,75.77A139.37,139.37,0,0,0,1158,409q31,19.61,69.63,19.6,29.25,0,52.37-11.11a101.11,101.11,0,0,0,26-17.77v10.43a12.6,12.6,0,0,0,12.6,12.6h63.15a12.6,12.6,0,0,0,12.6-12.6V151a12.6,12.6,0,0,0-12.6-12.6h-63.15A12.6,12.6,0,0,0,1306,151Zm-13.75,177.56q-17.26,18.74-45.93,18.72-18.13,0-32.47-8.48a61.87,61.87,0,0,1-22.82-23.7q-8.49-15.21-8.48-34.52t8.48-34.52a61.91,61.91,0,0,1,22.82-23.69,62.58,62.58,0,0,1,32.47-8.49q18.72,0,33.35,8.49a55.92,55.92,0,0,1,22.24,23.4q7.59,14.93,7.6,34.23Q1309.53,309.86,1292.27,328.58Z" />
                            <path d="M1655,171.08l-34.49,44a15.73,15.73,0,0,1-19.48,4.4c-1.25-.64-2.57-1.24-4-1.79a53.28,53.28,0,0,0-19.9-3.51q-22.82,0-36,13.75t-13.17,41.25V409a15.82,15.82,0,0,1-15.82,15.82h-58.46A15.82,15.82,0,0,1,1438,409V156.24a15.82,15.82,0,0,1,15.82-15.82h58.46a15.82,15.82,0,0,1,15.82,15.82v6.15l.3-.32q26.61-27.49,72.84-27.5,20.47,0,36,6.15a74.67,74.67,0,0,1,14.07,7.36A15.86,15.86,0,0,1,1655,171.08Z" />
                            <path d="M1940.77,424.78h-73a13.19,13.19,0,0,1-11-5.84l-88.53-132V411.6a13.18,13.18,0,0,1-13.18,13.18H1691.4a13.18,13.18,0,0,1-13.18-13.18V13.18A13.18,13.18,0,0,1,1691.4,0h63.74a13.18,13.18,0,0,1,13.18,13.18v255.2l87.92-122.47a13.16,13.16,0,0,1,10.7-5.49h66.45a13.18,13.18,0,0,1,10.43,21.23L1863,266.28a13.16,13.16,0,0,0-.23,15.81l88.67,121.76A13.17,13.17,0,0,1,1940.77,424.78Z" />
                        </g>
                    </g>
                </svg>
            </div>

            {subtitle && (
                <span className={`np-splash-sub ${isAssembled ? "visible" : ""}`}>{subtitle}</span>
            )}
        </div>
    );
}
