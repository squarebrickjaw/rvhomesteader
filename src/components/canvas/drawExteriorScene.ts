import { ASSET_MANIFEST, loadManifestImage } from '../../assets/assetManifest';
import { CROPS } from '../../sim/data';
import type { SimState } from '../../sim/types';
import { EXTERIOR_GROUND_Y, EXTERIOR_W, VIEW_H } from '../../sim/worldGeometry';
import { drawSideAvatar } from './drawAvatar';

export interface AvatarRenderPos {
  x: number;
  y: number;
  facing: 'up' | 'down' | 'left' | 'right';
  isMoving: boolean;
  walkPhase: number;
  onRoof: boolean;
}

export function drawExteriorWorld(
  ctx: CanvasRenderingContext2D,
  s: SimState,
  camX: number,
  pos: AvatarRenderPos,
  turbineAngle: number,
  hour: number,
  now: number,
  dustPuffs: Array<{ x: number; y: number; r: number; life: number }>
): void {
  // Distant valley shelf & Co-Op neighbor compounds on the horizon (0.48x parallax, before foreground world translate)
  if (!s.story.prologueActive) {
    drawDistantNeighbors(ctx, camX, hour, now);
  } else {
    drawPrologueCanyonRim(ctx, camX, hour);
  }

  ctx.save();
  ctx.translate(-camX, 0);

  // Foreground desert floor & gravel track
  ctx.fillStyle = s.story.prologueActive
    ? '#D7BC99'
    : s.plotTier === 'DEEP_MOJAVE'
    ? '#D6B995'
    : '#DFC7A7';
  ctx.fillRect(0, 485, EXTERIOR_W, VIEW_H - 485);

  ctx.fillStyle = s.story.prologueActive ? '#B89A78' : '#C7AA84';
  ctx.fillRect(0, 485, EXTERIOR_W, 12);

  ctx.fillStyle = 'rgba(110, 82, 54, 0.2)';
  for (let i = 0; i < 45; i++) {
    ctx.fillRect((i * 113 + 30) % EXTERIOR_W, 505 + ((i * 37) % 110), 6, 3);
  }

  // Luxury Compound Flagstone Terrace & Adobe Homestead Studio backdrop (Days 1-3 Prologue ONLY)
  if (s.story.prologueActive) {
    drawPrologueCompoundBackdrop(ctx, hour, now);
  }

  // Joshua trees
  drawSideJoshuaTree(ctx, 72, 485, 0.95);
  drawSideJoshuaTree(ctx, 418, 485, 0.8);
  drawSideJoshuaTree(ctx, 1198, 485, 0.78);
  drawSideJoshuaTree(ctx, 1538, 485, 1.15);

  // West Co-Op Mailbox (only present on Co-Op parcel, not inside Nicki's private canyon compound)
  if (!s.story.prologueActive) {
    drawSideMailbox(
      ctx,
      128,
      485,
      !s.story.coopUnlocked || s.economy.gigs.some((g) => !g.completed)
    );
  }

  // Water totes & drinking spigot
  drawSideWaterStation(ctx, s);

  // Unhitched Pickup Truck + Trailer (Sleek Class-A Guest Rig in Prologue, Battered 1998 Project Trailer in Co-Op)
  drawSideRV(ctx, s, hour, now);

  if (s.story.prologueActive) {
    drawNickiAbdulNpc(ctx, 784, 485, hour, now);
  }

  // Power pedestal & inverter
  drawSidePowerPedestal(ctx, s, now);

  // Solar E-Bike & Haul Cart Dock beside power pedestal
  if (s.homestead.hasEbikeCargoCart) {
    drawSideEbikeDock(ctx, s, 932, 485);
  }

  // Ground bifacial solar arrays
  if (s.power.groundPanels400W > 0) {
    const count = Math.min(3, s.power.groundPanels400W);
    for (let i = 0; i < count; i++) {
      drawSideSolarRack(ctx, 984 + i * 62, 485, s.environment.panelDustPct);
    }
  }

  // Wind turbine mast
  if (s.power.windTurbines400W > 0) {
    drawSideWindTurbine(
      ctx,
      1175,
      485,
      turbineAngle,
      s.power.telemetry.windOutputWatts,
      s.environment.windSpeedMph
    );
  }

  // Shaded wicking garden beds
  drawSideWickingBeds(ctx, s, now);

  // Sand dust puffs behind walking feet
  for (const puff of dustPuffs) {
    ctx.fillStyle = `rgba(180, 148, 108, ${(puff.life * 1.1).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Walkable avatar
  drawSideAvatar(ctx, pos.x, pos.y, pos.facing, pos.isMoving, pos.walkPhase, s);

  // Ambient night tint on ground structures
  if (hour < 6 || hour >= 19.2) {
    const darkness = hour < 5.2 || hour >= 20.4 ? 0.34 : 0.16;
    ctx.fillStyle = `rgba(12, 19, 43, ${darkness})`;
    ctx.fillRect(0, 485, EXTERIOR_W, VIEW_H - 485);
  }

  ctx.restore();
}

function drawNickiAbdulNpc(ctx: CanvasRenderingContext2D, x: number, groundY: number, hour: number, now: number) {
  const bob = Math.sin(now * 0.003) * 1.4;
  ctx.save();
  ctx.translate(x, groundY - 12);

  // Ground shadow
  ctx.fillStyle = 'rgba(44, 36, 30, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Boots & desert trousers
  ctx.fillStyle = '#334155';
  ctx.fillRect(-7, -20, 6, 30);
  ctx.fillRect(1, -20, 6, 30);

  // Flowing burnt-gold & sage desert poncho
  ctx.fillStyle = '#B45309';
  ctx.strokeStyle = '#2C241E';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-13, -18 + bob);
  ctx.lineTo(-9, -48 + bob);
  ctx.lineTo(9, -48 + bob);
  ctx.lineTo(13, -18 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sage trim & clipboard in hand
  ctx.fillStyle = '#3A7D5C';
  ctx.fillRect(-9, -46 + bob, 18, 6);
  ctx.fillStyle = '#EAB308';
  ctx.fillRect(9, -32 + bob, 8, 11);

  // Head & sculpted 80s architectural flat-top
  ctx.fillStyle = '#6F422B';
  ctx.beginPath();
  ctx.arc(0, -58 + bob, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#191615';
  ctx.fillRect(-9, -74 + bob, 18, 10);

  // Gold hoop earrings
  ctx.strokeStyle = '#EAB308';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(-9.5, -55 + bob, 2.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(9.5, -55 + bob, 2.5, 0, Math.PI * 2);
  ctx.stroke();

  // Face
  ctx.fillStyle = hour < 6 || hour >= 20 ? '#1E293B' : '#191615';
  ctx.beginPath();
  ctx.arc(-3.5, -58 + bob, 1.3, 0, Math.PI * 2);
  ctx.arc(3.5, -58 + bob, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Name badge above Nicki
  ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(44, 36, 30, 0.85)';
  ctx.beginPath();
  ctx.roundRect(-34, -95 + bob, 68, 17, 5);
  ctx.fill();
  ctx.fillStyle = '#FDE68A';
  ctx.fillText('Nicki Abdul', 0, -83 + bob);
  ctx.restore();
}

function drawSideJoshuaTree(ctx: CanvasRenderingContext2D, x: number, groundY: number, scale: number) {
  const treeImg = loadManifestImage(ASSET_MANIFEST.structures.joshuaTree);
  if (treeImg) {
    ctx.save();
    ctx.translate(x, groundY);
    ctx.scale(scale, scale);
    ctx.drawImage(treeImg, -46, -120, 92, 120);
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);

  ctx.strokeStyle = '#6E5641';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -82);
  ctx.moveTo(0, -52);
  ctx.lineTo(-26, -78);
  ctx.moveTo(0, -64);
  ctx.lineTo(24, -92);
  ctx.stroke();

  const rosettes = [
    [0, -90, 17],
    [-28, -84, 14],
    [26, -98, 15],
  ];
  for (const [rx, ry, rr] of rosettes) {
    ctx.fillStyle = '#4B6B4D';
    ctx.beginPath();
    ctx.arc(rx, ry, rr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#638964';
    ctx.beginPath();
    ctx.arc(rx - 3, ry - 3, rr * 0.58, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSideMailbox(ctx: CanvasRenderingContext2D, x: number, groundY: number, hasMail: boolean) {
  const customImg = loadManifestImage(ASSET_MANIFEST.structures.mailbox);
  if (customImg) {
    ctx.drawImage(customImg, x - 20, groundY - 96, 56, 96);
    return;
  }

  ctx.save();
  ctx.fillStyle = '#6E5641';
  ctx.fillRect(x, groundY - 62, 8, 62);
  ctx.fillStyle = '#3B6E8C';
  ctx.beginPath();
  ctx.roundRect(x - 10, groundY - 78, 34, 20, [8, 8, 2, 2]);
  ctx.fill();
  if (hasMail) {
    ctx.fillStyle = '#C85A32';
    ctx.fillRect(x + 14, groundY - 94, 4, 18);
    ctx.fillRect(x + 14, groundY - 94, 13, 7);
  }
  ctx.restore();
}

function drawSideWaterStation(ctx: CanvasRenderingContext2D, s: SimState) {
  const groundY = EXTERIOR_GROUND_Y;
  const pct = s.water.freshGal / Math.max(1, s.water.freshCapacityGal);

  ctx.save();
  ctx.fillStyle = '#7C5D41';
  ctx.fillRect(250, groundY - 12, 155, 12);
  ctx.fillStyle = '#B45309';
  ctx.fillRect(243, groundY - 34, 15, 5);
  ctx.fillRect(243, groundY - 34, 5, 10);
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(244, groundY - 16, 4, 4);

  ctx.fillStyle = '#DCD2C2';
  ctx.fillRect(258, groundY - 64, 46, 52);
  ctx.fillStyle = '#3B82A6';
  ctx.fillRect(261, groundY - 14 - pct * 46, 40, pct * 46);
  ctx.strokeStyle = '#5D5248';
  ctx.lineWidth = 2;
  ctx.strokeRect(258, groundY - 64, 46, 52);

  for (let i = 0; i < Math.min(2, s.water.ibcTotesCount); i++) {
    const tx = 312 + i * 48;
    ctx.fillStyle = '#ECE6DA';
    ctx.fillRect(tx, groundY - 76, 42, 64);
    ctx.fillStyle = '#2F7CA3';
    ctx.fillRect(tx + 3, groundY - 14 - pct * 58, 36, pct * 58);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(tx, groundY - 76, 42, 64);
    ctx.beginPath();
    ctx.moveTo(tx, groundY - 44);
    ctx.lineTo(tx + 42, groundY - 44);
    ctx.stroke();
  }

  if (s.water.hasGreywaterFilter) {
    ctx.fillStyle = '#C85A32';
    ctx.beginPath();
    ctx.roundRect(216, groundY - 44, 28, 44, 4);
    ctx.fill();
    ctx.fillStyle = '#3A7D5C';
    ctx.fillRect(220, groundY - 50, 20, 8);
  }

  if (s.water.hasDeepWell) {
    ctx.fillStyle = '#4E5D6C';
    ctx.fillRect(412, groundY - 52, 26, 52);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(418, groundY - 42, 14, 14);
  }
  if (s.water.hasRainCistern) {
    ctx.fillStyle = '#475569';
    ctx.fillRect(184, groundY - 22, 28, 22);
    ctx.fillStyle = '#2F7CA3';
    ctx.beginPath();
    ctx.arc(198, groundY - 22, 12, Math.PI, 0);
    ctx.fill();
  }
  ctx.restore();
}

function drawPrologueCanyonRim(ctx: CanvasRenderingContext2D, camX: number, hour: number) {
  const dusk = hour < 6.5 || hour >= 18.2;
  ctx.save();
  ctx.translate(-camX * 0.45, 0);
  // Warm private canyon shelf behind Nicki's adobe homestead
  ctx.fillStyle = dusk ? '#292234' : '#C89F79';
  ctx.beginPath();
  ctx.moveTo(0, 486);
  ctx.lineTo(0, 424);
  ctx.lineTo(280, 412);
  ctx.lineTo(620, 428);
  ctx.lineTo(1060, 405);
  ctx.lineTo(1480, 422);
  ctx.lineTo(1800, 486);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPrologueCompoundBackdrop(ctx: CanvasRenderingContext2D, hour: number, now: number) {
  const groundY = EXTERIOR_GROUND_Y;
  const lit = hour < 6.5 || hour >= 18.2;
  ctx.save();

  // Warm adobe privacy garden wall & flagstone terrace pad
  ctx.fillStyle = '#B89B82';
  ctx.fillRect(230, groundY - 4, 1020, 8);
  ctx.fillStyle = '#D5B293';
  ctx.fillRect(548, groundY - 68, 412, 68);
  ctx.fillStyle = '#B58969';
  ctx.fillRect(548, groundY - 72, 412, 6);

  // Nicki's Two-Tier Adobe Workshop & Desert Studio behind the Class-A Coach (x=760..958)
  ctx.fillStyle = '#DFC0A3';
  ctx.fillRect(765, groundY - 178, 195, 178);
  ctx.fillStyle = '#EBD3BC';
  ctx.fillRect(830, groundY - 214, 118, 42); // upper adobe clerestory loft
  ctx.strokeStyle = '#9E7456';
  ctx.lineWidth = 2;
  ctx.strokeRect(765, groundY - 178, 195, 178);

  // Exposed cedar vigas (roof beams) along Adobe roofline
  ctx.fillStyle = '#6E4E34';
  for (let vx = 776; vx <= 948; vx += 24) {
    ctx.fillRect(vx, groundY - 176, 8, 8);
  }
  // Upper clerestory glass & pergola eaves
  ctx.fillStyle = lit ? '#FDE68A' : '#527994';
  ctx.fillRect(844, groundY - 202, 90, 18);
  // Arched wooden studio double-door & amber porch sconce
  ctx.fillStyle = '#6B4226';
  ctx.beginPath();
  ctx.roundRect(855, groundY - 96, 46, 96, [22, 22, 0, 0]);
  ctx.fill();
  ctx.fillStyle = lit ? '#FBBF24' : '#FDE68A';
  ctx.beginPath();
  ctx.arc(912, groundY - 76, 4, 0, Math.PI * 2);
  ctx.fill();
  if (lit) {
    const glow = ctx.createRadialGradient(912, groundY - 76, 3, 912, groundY - 70, 54);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.35)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(850, groundY - 125, 120, 125);
  }

  // Flagstone patio trim & warm café bistro string lights along wall
  ctx.strokeStyle = '#57534E';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(765, groundY - 108);
  ctx.quadraticCurveTo(860, groundY - 94, 960, groundY - 108);
  ctx.stroke();
  for (let bx = 780; bx <= 945; bx += 22) {
    const sway = Math.sin(now * 0.002 + bx) * 0.6;
    ctx.fillStyle = lit ? '#FDE047' : '#FEF3C7';
    ctx.beginPath();
    ctx.arc(bx, groundY - 100 + sway, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawDistantNeighbors(ctx: CanvasRenderingContext2D, camX: number, hour: number, now: number) {
  // Distant valley basin plane at y=424, anchored with 0.48x horizon parallax behind foreground dirt
  const groundY = 424;
  const duskOrNight = hour < 6.5 || hour >= 18.2;
  const silColor = duskOrNight ? '#2B3148' : '#967E6D';
  const roofColor = duskOrNight ? '#1E2336' : '#7A6354';
  const hazeAlpha = duskOrNight ? 0.88 : 0.68;

  ctx.save();
  ctx.translate(-camX * 0.48, 0);

  // Soft distant basin valley floor blending horizon mesas (y~395) down toward foreground road (y=485)
  const basinGrad = ctx.createLinearGradient(0, groundY - 16, 0, 488);
  basinGrad.addColorStop(0, duskOrNight ? '#222842' : '#CEB296');
  basinGrad.addColorStop(1, duskOrNight ? '#2C2F46' : '#D9BE9E');
  ctx.fillStyle = basinGrad;
  ctx.fillRect(0, groundY - 10, 1600, 100);

  ctx.globalAlpha = hazeAlpha;

  // 1. Elena Vance — Basin Roastery & Cafe Trailer (west basin, x=150)
  ctx.fillStyle = silColor;
  ctx.beginPath();
  ctx.roundRect(130, groundY - 28, 62, 28, [5, 5, 0, 0]);
  ctx.fill();
  ctx.fillStyle = duskOrNight ? '#9A4326' : '#B96444';
  ctx.fillRect(190, groundY - 24, 24, 5); // cafe patio awning
  ctx.fillRect(196, groundY - 19, 3, 19);
  if (duskOrNight) {
    ctx.fillStyle = '#FCD34D';
    ctx.fillRect(145, groundY - 20, 12, 8);
    ctx.fillRect(198, groundY - 18, 6, 5);
  }

  // 2. Koji Takahashi — Mojave Weather Station & Tall Telemetry Mast (north-west ridge, x=410)
  ctx.fillStyle = silColor;
  ctx.fillRect(390, groundY - 26, 48, 26);
  ctx.fillStyle = roofColor;
  ctx.beginPath();
  ctx.arc(414, groundY - 26, 12, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = roofColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(452, groundY);
  ctx.lineTo(452, groundY - 76); // tall weather mast
  ctx.moveTo(440, groundY - 62);
  ctx.lineTo(464, groundY - 62);
  ctx.stroke();
  if (Math.sin(now * 0.005) > 0) {
    ctx.fillStyle = duskOrNight ? '#38BDF8' : '#0284C7';
    ctx.beginPath();
    ctx.arc(452, groundY - 78, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Mateo Reyes — Solar Workshop & Salvage Yard (east basin, x=790)
  ctx.fillStyle = silColor;
  ctx.fillRect(760, groundY - 32, 58, 32);
  ctx.fillStyle = roofColor;
  ctx.fillRect(822, groundY - 18, 30, 12); // solar test bench rows
  ctx.fillRect(822, groundY - 6, 30, 6);
  if (duskOrNight) {
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(774, groundY - 22, 16, 9);
  }

  // 4. Samira Patel — High Desert Hoop-House Greenhouse (far east arroyo, x=1060)
  ctx.fillStyle = silColor;
  ctx.beginPath();
  ctx.arc(1055, groundY, 34, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(1096, groundY - 26, 18, 26); // elevated water cistern
  if (duskOrNight) {
    ctx.fillStyle = '#86EFAC';
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(1055, groundY, 24, Math.PI, 0);
    ctx.fill();
  }

  ctx.restore();
}

function drawSideEbikeDock(ctx: CanvasRenderingContext2D, s: SimState, x: number, groundY: number) {
  ctx.save();
  // Charging tether from pedestal
  ctx.strokeStyle = s.power.bmsCutoffActive ? '#64748B' : '#3A7D5C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(924, groundY - 26);
  ctx.quadraticCurveTo(932, groundY - 14, x + 8, groundY - 24);
  ctx.stroke();

  // E-Bike wheels
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x + 8, groundY - 10, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 34, groundY - 10, 9, 0, Math.PI * 2);
  ctx.stroke();

  // Cargo Cart frame & crate behind bike
  ctx.fillStyle = '#C85A32';
  ctx.fillRect(x - 18, groundY - 23, 20, 12);
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x - 10, groundY - 7, 6, 0, Math.PI * 2);
  ctx.stroke();

  // E-Bike frame & solar battery downtube
  ctx.strokeStyle = '#3B6E8C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 8, groundY - 10);
  ctx.lineTo(x + 20, groundY - 24);
  ctx.lineTo(x + 31, groundY - 24);
  ctx.lineTo(x + 34, groundY - 10);
  ctx.moveTo(x + 20, groundY - 24);
  ctx.lineTo(x + 17, groundY - 31); // saddle
  ctx.moveTo(x + 31, groundY - 24);
  ctx.lineTo(x + 29, groundY - 33); // handlebars
  ctx.stroke();
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(x + 20, groundY - 21, 9, 5);
  ctx.restore();
}

function drawSideRV(ctx: CanvasRenderingContext2D, s: SimState, hour: number, now: number) {
  const groundY = EXTERIOR_GROUND_Y;
  const bodyTop = 306;

  const customRv = loadManifestImage(ASSET_MANIFEST.structures.rvExterior);
  if (customRv) {
    ctx.drawImage(customRv, 468, bodyTop - 16, 382, groundY - bodyTop + 16);
    return;
  }

  ctx.save();
  if (s.environment.interiorTempF > 92) {
    const alpha = 0.25 + Math.sin(now * 0.007) * 0.12;
    ctx.strokeStyle = `rgba(217, 119, 6, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(578, bodyTop - 6, 268, 165, 14);
    ctx.stroke();
  }

  // 1. PICKUP TRUCK (Clean midnight-slate in Prologue, weathered restoration pickup in Co-Op)
  const tx = 458;
  ctx.fillStyle = s.story.prologueActive ? '#264653' : '#4B6B82';
  ctx.strokeStyle = '#3E3630';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tx, groundY - 18);
  ctx.lineTo(tx, groundY - 52);
  ctx.lineTo(tx + 28, groundY - 56);
  ctx.lineTo(tx + 36, groundY - 82);
  ctx.lineTo(tx + 62, groundY - 82);
  ctx.lineTo(tx + 64, groundY - 56);
  ctx.lineTo(tx + 96, groundY - 56);
  ctx.lineTo(tx + 96, groundY - 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!s.story.prologueActive) {
    // Primer/rust restoration patch & red gas can on post-flood truck
    ctx.fillStyle = '#B47B56';
    ctx.fillRect(tx + 38, groundY - 46, 20, 14);
    ctx.fillStyle = '#B91C1C';
    ctx.fillRect(tx + 78, groundY - 70, 12, 14);
  } else {
    // Clean chrome trim bar & rolled bed cover on Nicki's compound truck
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(tx + 4, groundY - 36, 90, 3);
  }
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(tx + 30, groundY - 56);
  ctx.lineTo(tx + 37, groundY - 77);
  ctx.lineTo(tx + 57, groundY - 77);
  ctx.lineTo(tx + 57, groundY - 56);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(tx + 1, groundY - 42, 5, 7);
  for (const pwx of [tx + 18, tx + 78]) {
    ctx.fillStyle = '#27272A';
    ctx.beginPath();
    ctx.arc(pwx, groundY - 16, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.arc(pwx, groundY - 16, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. HITCH GAP & TONGUE JACK
  ctx.fillStyle = '#7C5D41';
  ctx.fillRect(567, groundY - 9, 14, 9);
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(584, groundY - 30);
  ctx.lineTo(564, groundY - 26);
  ctx.moveTo(574, groundY - 28);
  ctx.lineTo(574, groundY - 9);
  ctx.stroke();

  // 3. GUEST RIG: Sleek Luxury Class-A Tourer in Prologue VS Weathered 1998 Project Trailer Post-Flood
  const trX = 584;
  // Rear ladder
  ctx.strokeStyle = s.story.prologueActive ? '#D6D3D1' : '#94A3B8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(824, bodyTop + 2);
  ctx.lineTo(824, groundY - 10);
  ctx.moveTo(846, bodyTop + 2);
  ctx.lineTo(846, groundY - 10);
  for (let ry = bodyTop + 18; ry < groundY - 12; ry += 22) {
    ctx.moveTo(824, ry);
    ctx.lineTo(846, ry);
  }
  ctx.stroke();

  // Main RV body shell
  ctx.fillStyle = s.story.prologueActive
    ? '#FBF8F3'
    : s.homestead.rvIntegrityPct >= 85
    ? '#F6F1E7'
    : '#E7DCC8';
  ctx.strokeStyle = s.story.prologueActive ? '#2C241E' : '#5D5248';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(
    trX,
    bodyTop,
    256,
    groundY - bodyTop - 24,
    s.story.prologueActive ? [26, 16, 6, 8] : [14, 10, 4, 6]
  );
  ctx.fill();
  ctx.stroke();

  if (s.story.prologueActive) {
    // Sleek Luxury Class-A gold/terracotta architectural striping & panoramic smoked glass
    ctx.fillStyle = '#B45309';
    ctx.fillRect(trX + 4, groundY - 76, 248, 10);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(trX + 4, groundY - 64, 248, 4);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(trX + 12, bodyTop + 28, 50, 34);
    ctx.fillRect(trX + 138, bodyTop + 38, 92, 48);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(trX + 12, bodyTop + 28, 50, 34);
    ctx.strokeRect(trX + 138, bodyTop + 38, 92, 48);
  } else {
    // Weathered restoration patches when integrity < 85%
    if (s.homestead.rvIntegrityPct < 85) {
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(trX + 16, bodyTop + 62, 34, 24);
      ctx.fillStyle = '#D6A684';
      ctx.fillRect(trX + 188, groundY - 68, 42, 22);
    }
    ctx.fillStyle = '#C85A32';
    ctx.fillRect(trX + 6, groundY - 72, 244, 8);
    ctx.fillStyle = '#3A7D5C';
    ctx.fillRect(trX + 6, groundY - 62, 244, 6);

    const litW = (hour < 6.2 || hour >= 19) && s.power.activeAppliances.LED_LIGHT_CIRCUIT && !s.power.bmsCutoffActive;
    ctx.fillStyle = litW ? '#FDE68A' : '#475569';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.fillRect(trX + 16, bodyTop + 34, 42, 28);
    ctx.strokeRect(trX + 16, bodyTop + 34, 42, 28);
    ctx.fillRect(trX + 144, bodyTop + 44, 84, 44);
    ctx.strokeRect(trX + 144, bodyTop + 44, 84, 44);
  }

  const lit =
    (hour < 6.2 || hour >= 19) &&
    (s.story.prologueActive || s.power.activeAppliances.LED_LIGHT_CIRCUIT) &&
    !s.power.bmsCutoffActive;

  // Cabin door
  ctx.fillStyle = s.story.prologueActive ? '#F5EFE6' : '#EAE0D0';
  ctx.fillRect(652, groundY - 126, 52, 100);
  ctx.strokeStyle = '#5D5248';
  ctx.strokeRect(652, groundY - 126, 52, 100);
  ctx.fillStyle = lit ? '#FDE68A' : '#475569';
  ctx.fillRect(661, groundY - 114, 34, 34);
  ctx.fillStyle = '#2C241E';
  ctx.fillRect(694, groundY - 74, 5, 10);

  // Awning
  ctx.fillStyle = s.homestead.hasShadeAwning ? '#B45309' : '#D97A54';
  const awningRight = s.homestead.hasShadeAwning ? 842 : 822;
  ctx.beginPath();
  ctx.moveTo(712, bodyTop + 24);
  ctx.lineTo(awningRight, bodyTop + 44);
  ctx.lineTo(awningRight, bodyTop + 56);
  ctx.lineTo(712, bodyTop + 36);
  ctx.closePath();
  ctx.fill();
  if (s.homestead.hasShadeAwning) {
    ctx.strokeStyle = '#6E5641';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(awningRight - 4, bodyTop + 56);
    ctx.lineTo(awningRight - 4, groundY);
    ctx.stroke();
  }

  if (lit) {
    const glow = ctx.createRadialGradient(755, groundY - 70, 6, 755, groundY - 40, 88);
    glow.addColorStop(0, 'rgba(253, 224, 140, 0.36)');
    glow.addColorStop(1, 'rgba(253, 224, 140, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(665, bodyTop + 40, 175, 140);
  }

  // Tandem trailer axle wheels
  for (const wx of [trX + 128, trX + 174]) {
    ctx.fillStyle = '#27272A';
    ctx.beginPath();
    ctx.arc(wx, groundY - 20, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = s.story.prologueActive ? '#E2E8F0' : '#CBD5E1';
    ctx.beginPath();
    ctx.arc(wx, groundY - 20, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rooftop AC shroud
  ctx.fillStyle = '#E2DDD4';
  ctx.fillRect(592, bodyTop - 16, 32, 16);
  ctx.strokeRect(592, bodyTop - 16, 32, 16);

  // Rooftop solar panels
  const panelCount = Math.min(3, s.power.rooftopPanels200W);
  for (let i = 0; i < panelCount; i++) {
    const px = 630 + i * 48;
    ctx.fillStyle = '#1E3A5F';
    ctx.fillRect(px, bodyTop - 14, 42, 10);
    ctx.strokeStyle = s.power.hasSolarTracker ? '#4ADE80' : '#94A3B8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px, bodyTop - 14, 42, 10);
    if (s.environment.panelDustPct > 15) {
      const alpha = Math.min(0.8, ((s.environment.panelDustPct - 15) / 80) * 0.8 + 0.15);
      ctx.fillStyle = `rgba(217, 180, 122, ${alpha.toFixed(2)})`;
      ctx.fillRect(px, bodyTop - 14, 42, 10);
    }
  }

  if (s.power.ownedAppliances.STARLINK_TERMINAL) {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.ellipse(792, bodyTop - 14, 12, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = s.power.activeAppliances.STARLINK_TERMINAL ? '#3A7D5C' : '#64748B';
    ctx.stroke();
  }

  ctx.restore();
}

function drawSidePowerPedestal(ctx: CanvasRenderingContext2D, s: SimState, now: number) {
  const groundY = EXTERIOR_GROUND_Y;
  ctx.save();
  ctx.fillStyle = '#47403A';
  ctx.fillRect(884, groundY - 64, 42, 64);
  ctx.strokeStyle = s.power.inverterTripped ? '#DC2626' : '#3A7D5C';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(884, groundY - 64, 42, 64);

  const soc = s.power.batteryStoredWh / Math.max(1, s.power.batteryMaxWh);
  ctx.fillStyle = s.power.bmsCutoffActive ? '#DC2626' : soc > 0.3 ? '#4ADE80' : '#F59E0B';
  ctx.fillRect(890, groundY - 54, Math.max(4, 30 * soc), 10);

  if (s.power.inverterTripped) {
    const pulse = Math.sin(now * 0.009) * 3;
    ctx.fillStyle = '#B91C1C';
    ctx.beginPath();
    ctx.arc(905, groundY - 78 + pulse, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 905, groundY - 74 + pulse);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

function drawSideSolarRack(ctx: CanvasRenderingContext2D, x: number, groundY: number, dustPct: number) {
  ctx.save();
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 12, groundY);
  ctx.lineTo(x + 18, groundY - 38);
  ctx.moveTo(x + 42, groundY);
  ctx.lineTo(x + 36, groundY - 24);
  ctx.stroke();

  ctx.save();
  ctx.translate(x + 26, groundY - 34);
  ctx.rotate(0.42);
  ctx.fillStyle = '#1E3A5F';
  ctx.fillRect(-26, -8, 52, 12);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-26, -8, 52, 12);
  if (dustPct > 15) {
    const alpha = Math.min(0.8, ((dustPct - 15) / 80) * 0.8 + 0.15);
    ctx.fillStyle = `rgba(217, 180, 122, ${alpha.toFixed(2)})`;
    ctx.fillRect(-26, -8, 52, 12);
  }
  ctx.restore();
  ctx.restore();
}

function drawSideWindTurbine(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  angle: number,
  windOutputWatts: number,
  windMph: number
) {
  ctx.save();
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(x - 3, groundY - 195, 6, 195);

  // Small telemetry junction box on turbine mast
  ctx.fillStyle = '#334155';
  ctx.fillRect(x - 10, groundY - 52, 20, 26);
  ctx.fillStyle = windOutputWatts > 5 ? '#4ADE80' : '#94A3B8';
  ctx.beginPath();
  ctx.arc(x, groundY - 43, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(44, 36, 30, 0.82)';
  ctx.beginPath();
  ctx.roundRect(x - 30, groundY - 82, 60, 20, 5);
  ctx.fill();
  ctx.fillStyle = windOutputWatts > 5 ? '#86EFAC' : '#E2E8F0';
  ctx.fillText(`+${Math.round(windOutputWatts)}W`, x, groundY - 69);

  ctx.save();
  ctx.translate(x, groundY - 195);
  ctx.rotate(angle);
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  for (let b = 0; b < 3; b++) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.lineTo(44, 0);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = windMph > 6 ? '#3A7D5C' : '#C85A32';
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawSideWickingBeds(ctx: CanvasRenderingContext2D, s: SimState, now: number) {
  const groundY = EXTERIOR_GROUND_Y;
  const count = s.homestead.gardenBeds.length;
  const pergolaW = Math.max(88, count * 78 + 16);

  ctx.save();
  ctx.strokeStyle = '#7C5D41';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(1230, groundY);
  ctx.lineTo(1230, groundY - 96);
  ctx.moveTo(1230 + pergolaW, groundY);
  ctx.lineTo(1230 + pergolaW, groundY - 96);
  ctx.stroke();
  ctx.fillStyle = 'rgba(60, 48, 36, 0.7)';
  ctx.fillRect(1224, groundY - 102, pergolaW + 12, 8);
  ctx.restore();

  s.homestead.gardenBeds.forEach((bed, idx) => {
    const bx = 1235 + idx * 78;
    const crop = CROPS[bed.cropId || 'DESERT_GREENS'];
    const dry = bed.moisturePct < 30;

    ctx.save();
    ctx.fillStyle = '#8B6244';
    ctx.fillRect(bx, groundY - 30, 68, 30);
    ctx.fillStyle = dry ? '#D7CCC8' : bed.moisturePct > 55 ? '#5D4037' : '#8D6E63';
    ctx.fillRect(bx + 3, groundY - 34, 62, 6);

    const hScale = 0.45 + (bed.growthPct / 100) * 0.65 + (bed.readyHarvests > 0 ? 0.2 : 0);
    for (const sx of [bx + 18, bx + 34, bx + 50]) {
      ctx.fillStyle = dry ? '#A3A87C' : crop.leafColor;
      ctx.beginPath();
      ctx.ellipse(sx, groundY - 34 - 11 * hScale, 7, 13 * hScale, 0, 0, Math.PI * 2);
      ctx.fill();
      if (bed.growthPct > 55 || bed.readyHarvests > 0) {
        ctx.fillStyle = crop.accentColor;
        ctx.beginPath();
        ctx.arc(sx + 2, groundY - 34 - 16 * hScale, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (bed.readyHarvests > 0) {
      const pulse = 5 + Math.sin(now * 0.008) * 1.5;
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(bx + 58, groundY - 58, pulse, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}
