import { getCopy } from '../i18n';
import { CROPS, ITEMS } from './data';
import type { ActionResult, CropId } from './types';
import { clamp, type SimContext } from './utils';

/**
 * Water Hydrology (Fresh, Greywater Bio-Filter, Rain Catchment, Well, Blackwater)
 * and Shaded Wicking Garden Beds.
 */

export function updateWaterAndGardenPerMinute(ctx: SimContext): void {
  const s = ctx.state;
  const { activeAppliances, bmsCutoffActive, inverterOn, inverterTripped } = s.power;
  const dcAvailable = !bmsCutoffActive;
  const acAvailable = !bmsCutoffActive && inverterOn && !inverterTripped;

  if (dcAvailable && activeAppliances.EVAP_SWAMP_COOLER && s.water.freshGal > 0) {
    const used = ITEMS.EVAP_SWAMP_COOLER.waterConsumptionGalPerHour / 60;
    s.water.freshGal = Math.max(0, s.water.freshGal - used);
    ctx.daily.waterUsedGal += used;
    if (s.water.freshGal <= 0.02) {
      s.power.activeAppliances.EVAP_SWAMP_COOLER = false;
      ctx.addLog('Fresh tank empty — Swamp Cooler shut off.', 'warn');
    }
  }

  if (s.water.hasDeepWell && acAvailable && activeAppliances.DEEP_AQUIFER_WELL) {
    const pumped = 2.5 / 60;
    s.water.freshGal = clamp(s.water.freshGal + pumped, 0, s.water.freshCapacityGal);
    if (s.water.freshGal >= s.water.freshCapacityGal) {
      s.power.activeAppliances.DEEP_AQUIFER_WELL = false;
      ctx.addLog('Water storage full. Deep well pump stopped automatically.', 'good');
    }
  }

  if (
    s.water.hasRainCatchment &&
    (s.environment.weather === 'MONSOON_RAIN' || s.environment.weather === 'COLD_RAIN')
  ) {
    const cisternMult = s.water.hasRainCistern ? 2.0 : 1.0;
    const collected = (1.6 / 60) * ITEMS.RAIN_GUTTER_KIT.collectionEfficiency * cisternMult;
    s.water.freshGal = clamp(s.water.freshGal + collected, 0, s.water.freshCapacityGal);
  }

  if (!s.water.hasCompostingToilet) {
    s.water.blackPct = clamp(s.water.blackPct + 14 / 1440, 0, 100);
  }

  const heatEvapFactor = s.environment.ambientTempF > 90 ? 1.5 : 1.0;
  const awningEvapMult = s.homestead.hasShadeAwning ? 1 - ITEMS.SHADE_AWNING_KIT.gardenEvapReduction : 1.0;
  const cropCopy = getCopy().crops;
  for (const bed of s.homestead.gardenBeds) {
    const crop = CROPS[bed.cropId || 'DESERT_GREENS'];
    const cropName = cropCopy[bed.cropId || 'DESERT_GREENS'].name;
    if (s.water.hasGreywaterFilter && bed.moisturePct < 55 && s.water.greyGal >= 0.45) {
      s.water.greyGal = Math.max(0, s.water.greyGal - 0.4);
      bed.moisturePct = clamp(bed.moisturePct + 12, 0, 100);
    }

    const evapPerMin =
      (18 / 1440) * heatEvapFactor * crop.evapMultiplier * (bed.shaded ? 0.65 : 1.0) * awningEvapMult;
    bed.moisturePct = clamp(bed.moisturePct - evapPerMin, 0, 100);

    const frostFactor = s.environment.ambientTempF < 36 ? (bed.cropId === 'NOPALES_CACTUS' ? 0.8 : 0.4) : 1.0;
    if (bed.moisturePct > 25 && bed.readyHarvests < 3) {
      const growthRate = (crop.growthPerDayPct / 1440) * (bed.moisturePct / 75) * frostFactor;
      bed.growthPct += growthRate;
      if (bed.growthPct >= 100) {
        bed.growthPct -= 100;
        bed.readyHarvests += 1;
        ctx.addLog(`${cropName} in ${bed.id} is ready to harvest!`, 'good');
      }
    }
  }
}

export function plantCropInBedAction(ctx: SimContext, bedId: string, cropId: CropId): ActionResult {
  const bed = ctx.state.homestead.gardenBeds.find((b) => b.id === bedId);
  if (!bed) return { ok: false, message: 'Garden bed not found.', soundHint: 'warn' };
  const cropText = getCopy().crops[cropId];
  if (bed.cropId === cropId) return { ok: true, message: `${cropText.name} already planted here.`, soundHint: 'click' };
  bed.cropId = cropId;
  bed.growthPct = 0;
  bed.readyHarvests = 0;
  ctx.addLog(`Planted ${cropText.name} in ${bedId}.`, 'info');
  ctx.emitDomainEvent('CROP_PLANTED', { bedId, cropId });
  return { ok: true, message: `Planted ${cropText.name}.`, soundHint: 'harvest', popupText: `Planted ${cropText.shortName}` };
}

export function irrigateGardenBedAction(ctx: SimContext, bedId: string): ActionResult {
  const s = ctx.state;
  const bed = s.homestead.gardenBeds.find((b) => b.id === bedId);
  if (!bed) return { ok: false, message: 'Garden bed not found.', soundHint: 'warn' };

  if (s.water.hasGreywaterFilter && s.water.greyGal >= 1.5) {
    s.water.greyGal -= 1.5;
    bed.moisturePct = clamp(bed.moisturePct + 45, 0, 100);
    ctx.emitDomainEvent('BED_WATERED', { bedId, source: 'grey' });
    return { ok: true, message: 'Irrigated bed using filtered greywater (-1.5g grey).', soundHint: 'water', popupText: 'Watered (Grey)' };
  }
  if (s.water.freshGal >= 1.5) {
    s.water.freshGal -= 1.5;
    ctx.daily.waterUsedGal += 1.5;
    bed.moisturePct = clamp(bed.moisturePct + 45, 0, 100);
    ctx.emitDomainEvent('BED_WATERED', { bedId, source: 'fresh' });
    return { ok: true, message: 'Watered wicking bed (-1.5 gal fresh).', soundHint: 'water', popupText: 'Watered Bed' };
  }
  return { ok: false, message: 'Not enough greywater (with bio-filter) or fresh water.', soundHint: 'warn' };
}

export function harvestGardenBedAction(ctx: SimContext, bedId: string): ActionResult {
  const s = ctx.state;
  const bed = s.homestead.gardenBeds.find((b) => b.id === bedId);
  if (!bed || bed.readyHarvests <= 0) {
    return { ok: false, message: 'Garden crops are still growing.', soundHint: 'click' };
  }
  const count = bed.readyHarvests;
  const cropId = bed.cropId || 'DESERT_GREENS';
  const cropText = getCopy().crops[cropId];
  bed.readyHarvests = 0;
  s.player.pantry.crops[cropId] = (s.player.pantry.crops[cropId] || 0) + count;
  ctx.daily.harvestedCount += count;

  const neighborCopy = getCopy().neighbors;
  for (const gig of s.economy.gigs) {
    if (gig.accepted && !gig.completed && gig.requirementType === 'GARDEN_CROP') {
      gig.progress = Math.min(gig.target, gig.progress + count);
      if (gig.progress >= gig.target) {
        gig.completed = true;
        s.player.cashUsd += gig.rewardUsd;
        s.economy.totalEarnedUsd += gig.rewardUsd;
        ctx.daily.cashEarned += gig.rewardUsd;
        ctx.addLog(`Delivered harvest to ${neighborCopy[gig.neighborId].name} (+$${gig.rewardUsd}).`, 'good');
        ctx.emitDomainEvent('GIG_COMPLETED', { gigId: gig.id, rewardUsd: gig.rewardUsd });
      }
    }
  }

  ctx.addLog(`Harvested ${count}× ${cropText.name}!`, 'good');
  ctx.emitDomainEvent('CROP_HARVESTED', { bedId, cropId, count });
  return { ok: true, message: `Harvested ${count}× ${cropText.shortName}!`, soundHint: 'harvest', popupText: `+${count} ${cropText.shortName}` };
}
