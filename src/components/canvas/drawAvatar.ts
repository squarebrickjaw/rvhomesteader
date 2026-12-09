import { ASSET_MANIFEST, loadManifestImage } from '../../assets/assetManifest';
import type { SimState } from '../../sim/types';

export function drawSideAvatar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 'up' | 'down' | 'left' | 'right',
  isMoving: boolean,
  walkPhase: number,
  s: SimState
): void {
  const { skinTone, hairColor, jacketColor, hatStyle, name } = s.avatar.customization;
  const bob = isMoving ? Math.abs(Math.sin(walkPhase)) * 3 : 0;
  const stride = isMoving ? Math.sin(walkPhase) * 6 : 0;

  ctx.save();
  ctx.translate(x, y);

  // Ground shadow
  ctx.fillStyle = 'rgba(44, 36, 30, 0.26)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  const spriteImg = loadManifestImage(ASSET_MANIFEST.avatar.standingSprite);
  if (spriteImg) {
    ctx.save();
    if (facing === 'left') ctx.scale(-1, 1);
    ctx.drawImage(spriteImg, -22, -52 - bob, 44, 52);
    ctx.restore();
  } else {
    // Legs / boots
    ctx.strokeStyle = '#3B2C22';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -12 - bob);
    ctx.lineTo(-4 + stride, 0);
    ctx.moveTo(4, -12 - bob);
    ctx.lineTo(4 - stride, 0);
    ctx.stroke();

    // Torso / jacket
    ctx.fillStyle = jacketColor;
    ctx.beginPath();
    ctx.roundRect(-9, -28 - bob, 18, 17, 5);
    ctx.fill();
    ctx.strokeStyle = '#2C241E';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Head
    ctx.fillStyle = skinTone;
    ctx.beginPath();
    ctx.arc(0, -35 - bob, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair & hat
    if (hatStyle === 'SUN_HAT') {
      ctx.fillStyle = '#D9B67C';
      ctx.beginPath();
      ctx.ellipse(0, -40 - bob, 14, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#C49A5B';
      ctx.beginPath();
      ctx.arc(0, -41 - bob, 7.5, Math.PI, 0);
      ctx.fill();
    } else if (hatStyle === 'BEANIE') {
      ctx.fillStyle = '#C85A32';
      ctx.beginPath();
      ctx.arc(0, -38 - bob, 8.5, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
    } else if (hatStyle === 'BANDANA') {
      ctx.fillStyle = hairColor;
      ctx.beginPath();
      ctx.arc(0, -37 - bob, 8.2, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#3A7D5C';
      ctx.fillRect(-8.5, -39 - bob, 17, 4);
    } else {
      ctx.fillStyle = hairColor;
      ctx.beginPath();
      ctx.arc(0, -37 - bob, 8.4, Math.PI, 0);
      ctx.fill();
    }

    // Eyes facing left/right/down
    if (facing !== 'up') {
      const ex = facing === 'left' ? -3.5 : facing === 'right' ? 3.5 : 0;
      ctx.fillStyle = '#2C241E';
      ctx.beginPath();
      ctx.arc(-2 + ex, -34 - bob, 1.3, 0, Math.PI * 2);
      ctx.arc(2 + ex, -34 - bob, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Nameplate
  ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(252, 249, 244, 0.88)';
  ctx.fillText(name, 0.5, -51 - bob);
  ctx.fillStyle = '#2C241E';
  ctx.fillText(name, 0, -51 - bob);

  ctx.restore();
}
