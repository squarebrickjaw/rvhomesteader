import { ASSET_MANIFEST, loadManifestImage } from '../../assets/assetManifest';
import { SEASON_ORDER, SEASONS } from '../../sim/data';
import type { SimState } from '../../sim/types';
import { VIEW_H, VIEW_W } from '../../sim/worldGeometry';

export interface SkyStar {
  x: number;
  y: number;
  r: number;
  twinkleOffset: number;
}

function lerpColor(a: [number, number, number], b: [number, number, number], t: number): string {
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(a[0] + (b[0] - a[0]) * k);
  const g = Math.round(a[1] + (b[1] - a[1]) * k);
  const bl = Math.round(a[2] + (b[2] - a[2]) * k);
  return `rgb(${r}, ${g}, ${bl})`;
}

export function drawMojaveSky(
  ctx: CanvasRenderingContext2D,
  s: SimState,
  hour: number,
  now: number,
  stars: SkyStar[],
  camX: number
): void {
  const nightTop: [number, number, number] = [12, 19, 43];
  const nightBot: [number, number, number] = [34, 42, 74];
  const dawnTop: [number, number, number] = [66, 52, 92];
  const dawnBot: [number, number, number] = [243, 166, 120];
  const dayTop: [number, number, number] = [108, 174, 212];
  const dayBot: [number, number, number] = [242, 224, 194];
  const sunsetTop: [number, number, number] = [74, 58, 108];
  const sunsetBot: [number, number, number] = [226, 118, 84];

  let topCol = lerpColor(nightTop, nightTop, 0);
  let botCol = lerpColor(nightBot, nightBot, 0);
  let nightAlpha = 0;

  if (hour < 5.0 || hour >= 20.5) {
    topCol = lerpColor(nightTop, nightTop, 0);
    botCol = lerpColor(nightBot, nightBot, 0);
    nightAlpha = 1;
  } else if (hour >= 5.0 && hour < 6.8) {
    const t = (hour - 5.0) / 1.8;
    topCol = lerpColor(nightTop, dawnTop, t);
    botCol = lerpColor(nightBot, dawnBot, t);
    nightAlpha = 1 - t;
  } else if (hour >= 6.8 && hour < 8.5) {
    const t = (hour - 6.8) / 1.7;
    topCol = lerpColor(dawnTop, dayTop, t);
    botCol = lerpColor(dawnBot, dayBot, t);
  } else if (hour >= 8.5 && hour < 16.8) {
    topCol = lerpColor(dayTop, dayTop, 0);
    botCol = lerpColor(dayBot, dayBot, 0);
  } else if (hour >= 16.8 && hour < 18.8) {
    const t = (hour - 16.8) / 2.0;
    topCol = lerpColor(dayTop, sunsetTop, t);
    botCol = lerpColor(dayBot, sunsetBot, t);
    nightAlpha = t * 0.25;
  } else {
    const t = (hour - 18.8) / 1.7;
    topCol = lerpColor(sunsetTop, nightTop, t);
    botCol = lerpColor(sunsetBot, nightBot, t);
    nightAlpha = 0.25 + t * 0.75;
  }

  const grad = ctx.createLinearGradient(0, 0, 0, 490);
  grad.addColorStop(0, topCol);
  grad.addColorStop(1, botCol);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Optional painted sky overlay from ASSET_MANIFEST
  const skyImg = loadManifestImage(ASSET_MANIFEST.sky.backdropOverlay);
  if (skyImg) {
    ctx.drawImage(skyImg, 0, 0, VIEW_W, VIEW_H);
  }

  // Stars & crescent moon at night
  if (nightAlpha > 0.05) {
    ctx.save();
    for (const st of stars) {
      const twinkle = 0.55 + Math.sin(now * 0.003 + st.twinkleOffset) * 0.45;
      ctx.fillStyle = `rgba(255, 250, 235, ${(nightAlpha * twinkle * 0.88).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc((st.x - camX * 0.05 + VIEW_W) % VIEW_W, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    const mx = 740 - camX * 0.06;
    const my = 96;
    ctx.fillStyle = `rgba(254, 243, 199, ${nightAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(mx, my, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = topCol;
    ctx.beginPath();
    ctx.arc(mx + 8, my - 5, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Sun arc across desert sky
  const season = SEASONS[SEASON_ORDER[s.seasonIndex % 4]];
  const { sunrise, sunset } = season.solarWindowHours;
  if (hour >= sunrise - 0.3 && hour <= sunset + 0.3) {
    const p = Math.max(0, Math.min(1, (hour - sunrise) / (sunset - sunrise)));
    const sx = 120 + p * 720 - camX * 0.08;
    const sy = 365 - Math.sin(p * Math.PI) * 285;
    const glow = ctx.createRadialGradient(sx, sy, 6, sx, sy, 62);
    glow.addColorStop(0, 'rgba(255, 247, 205, 0.95)');
    glow.addColorStop(0.35, 'rgba(253, 186, 116, 0.45)');
    glow.addColorStop(1, 'rgba(253, 186, 116, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, 62, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFF7D6';
    ctx.beginPath();
    ctx.arc(sx, sy, 19, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far parallax desert mountains (0.2x)
  ctx.save();
  const farShift = -camX * 0.2;
  ctx.fillStyle = nightAlpha > 0.5 ? '#262F4D' : hour > 16.5 || hour < 7.5 ? '#9E7678' : '#A99C9B';
  ctx.beginPath();
  ctx.moveTo(0, 490);
  const farPts = [
    [0, 340],
    [140, 290],
    [290, 325],
    [470, 260],
    [650, 315],
    [820, 275],
    [1020, 330],
    [1220, 270],
    [1420, 315],
  ];
  for (const [px, py] of farPts) {
    ctx.lineTo(px + farShift, py);
  }
  ctx.lineTo(VIEW_W + 400, 490);
  ctx.closePath();
  ctx.fill();

  // Midground Mojave mesas & granite outcrops (0.45x)
  const midShift = -camX * 0.45;
  ctx.fillStyle = nightAlpha > 0.5 ? '#1D2238' : '#B69578';
  ctx.beginPath();
  ctx.moveTo(0, 490);
  const midPts = [
    [0, 390],
    [180, 365],
    [260, 365],
    [340, 405],
    [540, 385],
    [710, 350],
    [790, 350],
    [880, 395],
    [1090, 370],
    [1250, 405],
    [1440, 368],
  ];
  for (const [px, py] of midPts) {
    ctx.lineTo(px + midShift, py);
  }
  ctx.lineTo(VIEW_W + 400, 490);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
