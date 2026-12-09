import { ASSET_MANIFEST, loadManifestImage } from '../../assets/assetManifest';
import type { SimState } from '../../sim/types';
import { INTERIOR_FLOOR_Y, VIEW_H, VIEW_W } from '../../sim/worldGeometry';
import { drawSideAvatar } from './drawAvatar';

export function drawInteriorRV(
  ctx: CanvasRenderingContext2D,
  s: SimState,
  pos: { x: number; y: number; facing: 'up' | 'down' | 'left' | 'right'; isMoving: boolean; walkPhase: number },
  hour: number
): void {
  const floorY = INTERIOR_FLOOR_Y;
  const ceilingY = 185;
  const wallLeft = 82;
  const wallRight = 878;

  ctx.save();
  ctx.fillStyle = 'rgba(20, 16, 12, 0.35)';
  ctx.fillRect(0, 0, VIEW_W, ceilingY);
  ctx.fillRect(0, floorY, VIEW_W, VIEW_H - floorY);

  const customInterior = loadManifestImage(ASSET_MANIFEST.structures.rvInteriorBackdrop);
  if (customInterior) {
    ctx.drawImage(customInterior, wallLeft, ceilingY, wallRight - wallLeft, floorY - ceilingY);
    drawSideAvatar(ctx, pos.x, pos.y, pos.facing, pos.isMoving, pos.walkPhase, s);
    ctx.restore();
    return;
  }

  // Warm honey birch RV interior walls
  ctx.fillStyle = '#E8D5B7';
  ctx.fillRect(wallLeft, ceilingY, wallRight - wallLeft, floorY - ceilingY);

  // Wood paneling trim & floor planks
  ctx.fillStyle = '#B88B5E';
  ctx.fillRect(wallLeft, floorY - 12, wallRight - wallLeft, 12);
  ctx.fillStyle = '#8C623E';
  ctx.fillRect(wallLeft, floorY, wallRight - wallLeft, 24);
  ctx.fillStyle = '#D8B994';
  ctx.fillRect(wallLeft, ceilingY, wallRight - wallLeft, 14);

  // Overhead LED strip glow
  const ledsOn = s.power.activeAppliances.LED_LIGHT_CIRCUIT && !s.power.bmsCutoffActive;
  ctx.fillStyle = ledsOn ? '#FEF08A' : '#94A3B8';
  ctx.fillRect(240, ceilingY + 14, 480, 5);
  if (ledsOn && (hour < 7 || hour >= 18.5)) {
    const glow = ctx.createLinearGradient(0, ceilingY + 20, 0, floorY);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.25)');
    glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(wallLeft, ceilingY + 18, wallRight - wallLeft, floorY - ceilingY - 18);
  }

  // Scenic RV windows revealing live Mojave sky behind (or Thermal Window Quilts border)
  for (const wx of [245, 445, 735]) {
    ctx.save();
    ctx.clearRect(wx, 238, 92, 68);
    if (s.homestead.hasThermalInsulation) {
      ctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
      ctx.fillRect(wx, 238, 92, 68);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 3;
      ctx.strokeRect(wx + 2, 240, 88, 64);
    }
    ctx.strokeStyle = '#6E5641';
    ctx.lineWidth = 4;
    ctx.strokeRect(wx, 238, 92, 68);
    ctx.fillStyle = '#C85A32';
    ctx.fillRect(wx - 6, 234, 14, 74);
    ctx.fillRect(wx + 84, 234, 14, 74);
    ctx.restore();
  }

  // Woven desert rug
  ctx.fillStyle = '#C85A32';
  ctx.fillRect(290, floorY - 4, 340, 6);
  ctx.fillStyle = '#3A7D5C';
  ctx.fillRect(320, floorY - 4, 280, 3);

  // 1. Exit door
  ctx.fillStyle = '#F6F1E7';
  ctx.fillRect(108, floorY - 140, 68, 140);
  ctx.strokeStyle = '#6E5641';
  ctx.lineWidth = 3;
  ctx.strokeRect(108, floorY - 140, 68, 140);
  ctx.fillStyle = '#334155';
  ctx.fillRect(122, floorY - 122, 40, 44);
  ctx.fillStyle = '#C85A32';
  ctx.fillRect(162, floorY - 72, 6, 12);

  // 1b. Breaker & thermostat wall panel
  ctx.fillStyle = '#3B332D';
  ctx.fillRect(184, floorY - 118, 26, 46);
  ctx.strokeStyle = s.power.inverterTripped ? '#DC2626' : '#3A7D5C';
  ctx.lineWidth = 2;
  ctx.strokeRect(184, floorY - 118, 26, 46);
  ctx.fillStyle = s.power.inverterTripped ? '#EF4444' : s.power.inverterOn ? '#4ADE80' : '#94A3B8';
  ctx.fillRect(189, floorY - 110, 7, 7);
  ctx.fillStyle = s.power.activeAppliances.LED_LIGHT_CIRCUIT ? '#FACC15' : '#64748B';
  ctx.fillRect(199, floorY - 110, 7, 7);
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(189, floorY - 96, 17, 14);

  // 2. Cabover bunk
  ctx.fillStyle = '#7C5D41';
  ctx.fillRect(218, floorY - 48, 138, 48);
  ctx.fillStyle = '#FCF9F4';
  ctx.fillRect(222, floorY - 62, 130, 18);
  ctx.fillStyle = '#3A7D5C';
  ctx.fillRect(256, floorY - 64, 96, 22);
  ctx.fillStyle = '#F6F1E7';
  ctx.beginPath();
  ctx.roundRect(224, floorY - 72, 28, 14, 4);
  ctx.fill();

  // 3. Galley kitchen & 12V fridge
  ctx.fillStyle = '#7C5D41';
  ctx.fillRect(398, floorY - 66, 86, 66);
  ctx.fillStyle = '#D6D3CD';
  ctx.fillRect(394, floorY - 70, 94, 8);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(416, floorY - 75, 42, 5);
  ctx.fillStyle = '#EAE0D0';
  ctx.fillRect(488, floorY - 110, 46, 110);
  ctx.strokeStyle = '#6E5641';
  ctx.lineWidth = 2;
  ctx.strokeRect(488, floorY - 110, 46, 110);

  // 4. Sink & wash station
  ctx.fillStyle = '#7C5D41';
  ctx.fillRect(568, floorY - 66, 98, 66);
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(584, floorY - 72, 46, 8);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(607, floorY - 72);
  ctx.lineTo(607, floorY - 92);
  ctx.lineTo(616, floorY - 92);
  ctx.stroke();

  // 5. Structural decor anchor frames (ready for future interiorDecor items)
  ctx.strokeStyle = 'rgba(110, 93, 79, 0.35)';
  ctx.setLineDash([4, 3]);
  ctx.strokeRect(248, 336, 48, 38);
  ctx.strokeRect(612, 326, 42, 42);
  ctx.setLineDash([]);

  // Side table + novel
  ctx.fillStyle = '#8C623E';
  ctx.fillRect(722, floorY - 46, 54, 46);
  ctx.fillStyle = '#C85A32';
  ctx.fillRect(734, floorY - 54, 24, 8);

  if (s.player.ownedLeisure.guitar) {
    ctx.save();
    ctx.translate(822, floorY - 36);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#B47B38';
    ctx.beginPath();
    ctx.ellipse(0, 12, 13, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4A3222';
    ctx.fillRect(-2.5, -28, 5, 30);
    ctx.restore();
  }

  if (s.power.ownedAppliances.TV_MEDIA_SETUP) {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(722, 260, 74, 44);
    ctx.fillStyle = s.power.activeAppliances.TV_MEDIA_SETUP ? '#38BDF8' : '#334155';
    ctx.fillRect(726, 264, 66, 36);
  }

  if (s.power.ownedAppliances.CERAMIC_SPACE_HEATER) {
    const heating =
      s.power.activeAppliances.CERAMIC_SPACE_HEATER &&
      !s.power.bmsCutoffActive &&
      s.power.inverterOn &&
      !s.power.inverterTripped;
    ctx.fillStyle = '#334155';
    ctx.fillRect(362, floorY - 34, 24, 34);
    ctx.fillStyle = heating ? '#F97316' : '#64748B';
    ctx.fillRect(366, floorY - 26, 16, 16);
  }

  drawSideAvatar(ctx, pos.x, pos.y, pos.facing, pos.isMoving, pos.walkPhase, s);

  ctx.restore();
}
