export const DAY_CYCLE_SECONDS = 480;

export interface LightSource {
  x: number;
  y: number;
  radiusPx: number;
  warm: boolean;
}

export interface ShadowVector {
  offsetX: number;
  offsetY: number;
  scaleX: number;
  alpha: number;
}

/**
 * Computes sun-driven ground shadow direction, length, and opacity from dayPhase [0, 1).
 * Dawn (0.18): long shadows pointing West (-X).
 * Noon (0.50): short crisp shadows directly underneath.
 * Sunset (0.82): long shadows pointing East (+X).
 * Night: subtle ambient contact shadow.
 */
export function getShadowVector(phase: number): ShadowVector {
  if (phase >= 0.18 && phase < 0.82) {
    const sunProgress = (phase - 0.18) / 0.64; // 0 (dawn) -> 0.5 (noon) -> 1 (sunset)
    const sunAngle = (sunProgress - 0.5) * 2; // -1 -> 0 -> +1
    const absAngle = Math.abs(sunAngle);
    return {
      offsetX: sunAngle * 0.42,
      offsetY: 0.06 + absAngle * 0.09,
      scaleX: 0.88 + absAngle * 0.48,
      alpha: 0.32 - absAngle * 0.1,
    };
  }
  return {
    offsetX: 0,
    offsetY: 0.04,
    scaleX: 0.88,
    alpha: 0.15,
  };
}

export interface TimePhaseInfo {
  label: 'Dawn' | 'Day' | 'Sunset' | 'Night';
  icon: string;
  darkness: number;
  r: number;
  g: number;
  b: number;
}

export function getTimePhaseInfo(phase: number): TimePhaseInfo {
  // phase in [0, 1): 0.0-0.18 Night, 0.18-0.28 Dawn, 0.28-0.70 Day, 0.70-0.82 Sunset, 0.82-1.0 Night
  if (phase >= 0.28 && phase < 0.70) {
    return { label: 'Day', icon: '☀️', darkness: 0, r: 10, g: 18, b: 48 };
  }
  if (phase >= 0.18 && phase < 0.28) {
    const t = (phase - 0.18) / 0.1; // 0 -> 1
    return {
      label: 'Dawn',
      icon: '🌄',
      darkness: 0.44 * (1 - t),
      r: Math.round(15 + 140 * (1 - Math.abs(t - 0.5) * 2)),
      g: Math.round(23 + 60 * (1 - Math.abs(t - 0.5) * 2)),
      b: Math.round(52 + 20 * (1 - t)),
    };
  }
  if (phase >= 0.70 && phase < 0.82) {
    const t = (phase - 0.70) / 0.12; // 0 -> 1
    return {
      label: 'Sunset',
      icon: '🌅',
      darkness: 0.26 * t,
      r: Math.round(180 - 120 * t),
      g: Math.round(75 - 45 * t),
      b: Math.round(30 + 35 * t),
    };
  }
  // Dusk -> Night -> Pre-dawn
  if (phase >= 0.82 && phase < 0.90) {
    const t = (phase - 0.82) / 0.08;
    return {
      label: 'Night',
      icon: '🌙',
      darkness: 0.26 + 0.24 * t,
      r: 10,
      g: 16,
      b: 46,
    };
  }
  return {
    label: 'Night',
    icon: '🌙',
    darkness: 0.5,
    r: 10,
    g: 16,
    b: 46,
  };
}

export function renderDayNightLighting(
  ctx: CanvasRenderingContext2D,
  lightCanvas: HTMLCanvasElement,
  viewW: number,
  viewH: number,
  phase: number,
  lights: LightSource[],
  timeSec: number
): void {
  const info = getTimePhaseInfo(phase);
  if (info.darkness <= 0.01) return;

  const w = Math.max(1, Math.floor(viewW));
  const h = Math.max(1, Math.floor(viewH));
  if (lightCanvas.width !== w || lightCanvas.height !== h) {
    lightCanvas.width = w;
    lightCanvas.height = h;
  }

  const lctx = lightCanvas.getContext('2d');
  if (!lctx) return;

  lctx.clearRect(0, 0, w, h);
  lctx.globalCompositeOperation = 'source-over';
  lctx.fillStyle = `rgba(${info.r}, ${info.g}, ${info.b}, ${info.darkness.toFixed(3)})`;
  lctx.fillRect(0, 0, w, h);

  // Subtle twinkling stars during night
  if (info.label === 'Night' && info.darkness > 0.3) {
    const starAlpha = Math.min(0.45, (info.darkness - 0.25) * 1.4);
    for (let i = 0; i < 28; i++) {
      const sx = ((i * 197 + 43) % w);
      const sy = ((i * 113 + 29) % Math.max(1, Math.floor(h * 0.65)));
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(timeSec * 2 + i));
      lctx.fillStyle = `rgba(226, 232, 240, ${(starAlpha * twinkle).toFixed(2)})`;
      lctx.fillRect(sx, sy, 2, 2);
    }
  }

  // Carve out soft radial light circles for campfires, cabins, shrines, and player
  lctx.globalCompositeOperation = 'destination-out';
  for (const light of lights) {
    const flicker = light.warm ? 1 + Math.sin(timeSec * 7 + light.x) * 0.04 : 1;
    const r = light.radiusPx * flicker;
    const grad = lctx.createRadialGradient(light.x, light.y, r * 0.15, light.x, light.y, r);
    grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.55)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    lctx.fillStyle = grad;
    lctx.beginPath();
    lctx.arc(light.x, light.y, r, 0, Math.PI * 2);
    lctx.fill();
  }

  // Apply darkness mask onto main canvas
  ctx.drawImage(lightCanvas, 0, 0, viewW, viewH);

  // Add warm amber glow around campfires, cabins, and shrines
  ctx.save();
  for (const light of lights) {
    if (!light.warm) continue;
    const flicker = 1 + Math.sin(timeSec * 7 + light.x) * 0.05;
    const r = light.radiusPx * 0.85 * flicker;
    const glow = ctx.createRadialGradient(light.x, light.y, 2, light.x, light.y, r);
    const strength = Math.min(0.28, info.darkness * 0.55);
    glow.addColorStop(0, `rgba(251, 146, 60, ${strength.toFixed(3)})`);
    glow.addColorStop(0.6, `rgba(245, 158, 11, ${(strength * 0.35).toFixed(3)})`);
    glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(light.x, light.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
