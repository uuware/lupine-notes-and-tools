// the pictures of the focus timer, painted on a Canvas: an hourglass, a candle, an incense stick
import type { Context2D } from 'lupine.native.core';
import { FocusAnimation } from '../../data/models';

export interface Frame {
  /** 0 at the start, 1 when the time is up */
  progress: number;
  /** running: sand falls, the flame and the tip burn */
  lit: boolean;
  /** ms, for the flicker and the smoke */
  time: number;
  /** lines that follow the theme */
  ink: string;
}

const hourglass = (ctx: Context2D, w: number, h: number, f: Frame) => {
  const cx = w / 2;
  const bar = 10;
  const top = bar + 6;
  const bottom = h - bar - 6;
  const neck = h / 2;
  const half = Math.min(w * 0.42, (bottom - top) * 0.32);
  const bulb = neck - top;
  const bulbPath = (dir: 1 | -1) => {
    const edge = dir === 1 ? top : bottom;
    ctx.beginPath();
    ctx.moveTo(cx - half, edge);
    ctx.lineTo(cx + half, edge);
    ctx.bezierCurveTo(cx + half, edge + dir * bulb * 0.65, cx + 6, neck - dir * bulb * 0.22, cx + 4, neck);
    ctx.lineTo(cx - 4, neck);
    ctx.bezierCurveTo(cx - 6, neck - dir * bulb * 0.22, cx - half, edge + dir * bulb * 0.65, cx - half, edge);
    ctx.closePath();
  };
  const sand = '#f4b942';
  const rest = 1 - f.progress;
  // the sand: what is left in the top, the heap in the bottom (the bulbs are about cones)
  const full = bulb * 0.82;
  const upper = full * Math.sqrt(Math.max(0, rest));
  const lower = full * (1 - Math.sqrt(Math.max(0, 1 - f.progress)));
  ctx.save();
  bulbPath(1);
  ctx.clip();
  ctx.fillStyle = sand;
  ctx.fillRect(cx - half, neck - upper, half * 2, upper + 1);
  ctx.restore();
  ctx.save();
  bulbPath(-1);
  ctx.clip();
  ctx.fillStyle = sand;
  ctx.fillRect(cx - half, bottom - lower, half * 2, lower + 1);
  if (lower > 2) {
    ctx.beginPath();
    ctx.moveTo(cx - half, bottom - lower);
    ctx.quadraticCurveTo(cx, bottom - lower - Math.min(14, lower * 0.6), cx + half, bottom - lower);
    ctx.fill();
  }
  ctx.restore();
  // the falling sand
  if (f.lit && rest > 0) {
    ctx.fillStyle = sand;
    const end = bottom - lower - 4;
    for (let y = neck + ((f.time / 25) % 7); y < end; y += 7) ctx.fillRect(cx - 1, y, 2, 4);
  }
  // the glass and the frame
  for (const dir of [1, -1] as const) {
    bulbPath(dir);
    ctx.fillStyle = 'rgba(140,180,230,0.12)';
    ctx.fill();
    ctx.strokeStyle = f.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = '#8d6e63';
  ctx.beginPath();
  ctx.roundRect(cx - half - 16, 2, half * 2 + 32, bar, 4);
  ctx.roundRect(cx - half - 16, h - bar - 2, half * 2 + 32, bar, 4);
  ctx.fill();
  ctx.fillRect(cx - half - 12, 2 + bar, 4, h - 4 - bar * 2);
  ctx.fillRect(cx + half + 8, 2 + bar, 4, h - 4 - bar * 2);
};

const flame = (ctx: Context2D, x: number, y: number, size: number, time: number) => {
  const s = size * (1 + 0.08 * Math.sin(time / 90) + 0.05 * Math.sin(time / 37));
  const sway = Math.sin(time / 160) * 2;
  const glow = ctx.createRadialGradient(x, y - s * 0.4, 2, x, y - s * 0.4, s * 2.4);
  glow.addColorStop(0, 'rgba(255,200,60,0.35)');
  glow.addColorStop(1, 'rgba(255,200,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y - s * 0.4, s * 2.4, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(x, y - s * 0.25, 1, x, y - s * 0.35, s);
  g.addColorStop(0, '#fffbe0');
  g.addColorStop(0.35, '#ffd54f');
  g.addColorStop(1, '#ff7043');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x + sway, y - s * 1.3);
  ctx.bezierCurveTo(x + s * 0.55, y - s * 0.6, x + s * 0.45, y, x, y);
  ctx.bezierCurveTo(x - s * 0.45, y, x - s * 0.55, y - s * 0.6, x + sway, y - s * 1.3);
  ctx.fill();
};

const smoke = (ctx: Context2D, x: number, y: number, height: number, time: number, alpha: number) => {
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const phase = time / 700 + i * 2.1;
    ctx.strokeStyle = `rgba(160,160,170,${(alpha * (3 - i)) / 3})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 1; k <= 12; k++) {
      const t = k / 12;
      ctx.lineTo(x + Math.sin(phase + t * 5) * 10 * t + i * 2, y - t * height);
    }
    ctx.stroke();
  }
};

const candle = (ctx: Context2D, w: number, h: number, f: Frame) => {
  const cx = w / 2;
  const width = Math.min(w * 0.3, h * 0.2);
  const base = h - 16;
  const max = h * 0.66;
  const body = Math.max(0.06, 1 - f.progress) * max;
  const top = base - body;
  // the plate
  ctx.fillStyle = '#9e9e9e';
  ctx.beginPath();
  ctx.ellipse(cx, base + 4, width * 1.1, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // the body, its melted top and the wick
  const g = ctx.createLinearGradient(cx - width / 2, 0, cx + width / 2, 0);
  g.addColorStop(0, '#fbeccb');
  g.addColorStop(0.6, '#f1d9a4');
  g.addColorStop(1, '#d9bd7e');
  ctx.fillStyle = g;
  ctx.fillRect(cx - width / 2, top, width, body);
  ctx.beginPath();
  ctx.ellipse(cx, base, width / 2, 5, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#e8cf95';
  ctx.beginPath();
  ctx.ellipse(cx, top, width / 2, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3e2723';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, top);
  ctx.lineTo(cx, top - 9);
  ctx.stroke();
  if (f.lit) flame(ctx, cx, top - 6, Math.min(26, h * 0.1), f.time);
  else if (f.progress >= 1) smoke(ctx, cx, top - 10, 50, f.time, 0.5);
};

const incense = (ctx: Context2D, w: number, h: number, f: Frame) => {
  const cx = w / 2;
  const bowl = Math.min(w * 0.36, h * 0.24);
  const rim = h - 44;
  // the stick: a red handle and the part that burns
  const max = rim - h * 0.3;
  const handle = max * 0.16;
  const burn = (max - handle) * Math.max(0, 1 - f.progress);
  const tip = rim - handle - burn;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#c62828';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, rim + 6);
  ctx.lineTo(cx, rim - handle);
  ctx.stroke();
  if (burn > 0) {
    ctx.strokeStyle = '#8d6e63';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, rim - handle);
    ctx.lineTo(cx, tip);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  // the glowing tip, or ash
  if (f.lit && burn > 0) {
    const glow = ctx.createRadialGradient(cx, tip, 1, cx, tip, 14);
    glow.addColorStop(0, 'rgba(255,120,30,0.9)');
    glow.addColorStop(1, 'rgba(255,120,30,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, tip, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = Math.sin(f.time / 200) > 0 ? '#ff6d00' : '#ff3d00';
    ctx.beginPath();
    ctx.arc(cx, tip, 3.5, 0, Math.PI * 2);
    ctx.fill();
    smoke(ctx, cx, tip - 4, Math.min(90, tip - 6), f.time, 0.55);
  } else if (burn > 0) {
    ctx.fillStyle = '#9e9e9e';
    ctx.beginPath();
    ctx.arc(cx, tip, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // the bowl with its ash
  ctx.fillStyle = '#6d4c41';
  ctx.beginPath();
  ctx.moveTo(cx - bowl, rim);
  ctx.bezierCurveTo(cx - bowl, rim + 42, cx + bowl, rim + 42, cx + bowl, rim);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#bcaaa4';
  ctx.beginPath();
  ctx.ellipse(cx, rim, bowl, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = f.ink;
  ctx.lineWidth = 1;
  ctx.stroke();
};

export const drawFocus = (ctx: Context2D, kind: FocusAnimation, w: number, h: number, f: Frame) => {
  if (kind === 'candle') candle(ctx, w, h, f);
  else if (kind === 'incense') incense(ctx, w, h, f);
  else hourglass(ctx, w, h, f);
};
