import { getCopy, t } from '../i18n';
import { BALANCE, CROPS, ITEMS } from './data';
import { tripInverter } from './powerSim';
import type { ActionResult, CropId, SimState } from './types';
import { clamp, createEmptyDailyAccumulators, getSeasonConfig, isHeatStressed, type SimContext } from './utils';

/**
 * Player Vitals (Hydration, Calories, Hygiene, Rest, Cabin Fever, Morale),
 * Cooking, Leisure, Sleep, and Game-Over failure conditions.
 * Dead `useGalleyKitchen()` shortcut was removed; all kitchen meals flow via `cookRecipeAction`.
 */

export type RecipeId =
  | 'GREENS_BEAN_BOWL'
  | 'NOPALES_CHILI_SKILLET'
  | 'SOLAR_SUN_TEA'
  | 'BEANS_AND_RICE'
  | 'BURRITO';

export type LeisureKind = 'NOVEL' | 'GUITAR' | 'STARGAZE' | 'TV';

export function updatePlayerPerMinute(ctx: SimContext): void {
  const s = ctx.state;
  const p = s.player;
  const tempF = s.environment.interiorTempF;
  const heatStress = tempF > 92;
  const coldStress = tempF < 52;

  const hydMult = s.environment.ambientTempF > 95 || heatStress ? BALANCE.player.heatHydrationMultiplier : 1.0;
  p.hydrationGal = clamp(
    p.hydrationGal - BALANCE.player.hydrationDrainPerMinuteBase * hydMult,
    0,
    BALANCE.player.maxHydrationGal
  );

  if (p.hydrationGal < 0.65 && s.water.freshGal >= 0.25) {
    s.water.freshGal -= 0.25;
    ctx.daily.waterUsedGal += 0.25;
    p.hydrationGal = clamp(p.hydrationGal + 0.25, 0, BALANCE.player.maxHydrationGal);
  }

  const sleepCalMult = s.avatar.activity === 'SLEEP' ? 0.5 : 1.0;
  const coldCalMult = coldStress ? 1.35 : 1.0;
  p.caloriesKcal = clamp(
    p.caloriesKcal - BALANCE.player.calorieDrainPerMinuteBase * sleepCalMult * coldCalMult,
    0,
    BALANCE.player.maxCaloriesKcal
  );
  p.hygienePct = clamp(p.hygienePct - BALANCE.player.hygieneDrainPerMinute, 0, BALANCE.player.maxHygiene);
  p.restHours = clamp(p.restHours - BALANCE.player.restDrainPerMinute, 0, BALANCE.player.maxRestHours);

  // 12V Compressor Refrigerator spoilage protection for perishables (dry beans/rice are shelf-stable).
  // Capped at 240 warm-minutes (ambient equilibrium) so long power-offs chill down in <=60m at -4/min.
  const fridgeCooling = !s.power.bmsCutoffActive && s.power.activeAppliances.FRIDGE_12V_COMPRESSOR;
  const hasPerishables =
    p.pantry.burritos > 0 || (Object.values(p.pantry.crops) as number[]).some((count) => count > 0);
  if (fridgeCooling) {
    p.pantry.fridgeWarmMinutes = Math.max(0, p.pantry.fridgeWarmMinutes - 4);
  } else {
    p.pantry.fridgeWarmMinutes = Math.min(240, p.pantry.fridgeWarmMinutes + (tempF > 85 ? 2 : 1));
    if (p.pantry.fridgeWarmMinutes >= 240 && hasPerishables) {
      p.pantry.fridgeWarmMinutes = 120;
      const spoiledItems: string[] = [];
      if (p.pantry.burritos > 0) {
        p.pantry.burritos -= 1;
        spoiledItems.push('1 burrito');
      }
      for (const cId of ['DESERT_GREENS', 'HEIRLOOM_TOMATOES', 'MOJAVE_CHILI', 'NOPALES_CACTUS'] as const) {
        if (p.pantry.crops[cId] > 0) {
          p.pantry.crops[cId] -= 1;
          spoiledItems.push(`1 ${CROPS[cId].shortName}`);
          break;
        }
      }
      if (spoiledItems.length > 0) {
        p.moralePct = clamp(p.moralePct - 4, 0, 100);
        ctx.addLog(`12V Fridge unpowered — spoiled ${spoiledItems.join(' & ')}!`, 'warn');
      }
    }
  }

  if (s.environment.weather === 'WIND_DUST' || tempF > 95 || tempF < 44) {
    p.cabinFeverPct = clamp(p.cabinFeverPct + 0.025, 0, 100);
  } else {
    p.cabinFeverPct = clamp(p.cabinFeverPct - 0.008, 0, 100);
  }

  let moraleDelta = -BALANCE.player.moraleBaseDrainPerMinute * (p.isResilient ? 0.75 : 1.0);
  if (p.hygienePct < 30) moraleDelta -= 0.02;
  if (p.hydrationGal < 0.35) moraleDelta -= 0.04;
  if (p.caloriesKcal < 600) moraleDelta -= 0.03;
  if (heatStress) moraleDelta -= 0.025;
  if (coldStress) moraleDelta -= 0.025;
  if (s.water.blackPct >= 95 && !s.water.hasCompostingToilet) moraleDelta -= 0.035;
  if (p.cabinFeverPct > 65) moraleDelta -= 0.02;

  const acAvailable = !s.power.bmsCutoffActive && s.power.inverterOn && !s.power.inverterTripped;
  if (acAvailable && s.power.activeAppliances.STARLINK_TERMINAL) {
    moraleDelta += ITEMS.STARLINK_TERMINAL.moralePerHourGain / 60;
  }

  p.moralePct = clamp(p.moralePct + moraleDelta, 0, BALANCE.player.maxMorale);

  if (p.hydrationGal <= 0.01) p.dehydrationZeroMinutes += 1;
  else p.dehydrationZeroMinutes = 0;

  if (p.caloriesKcal <= 1) p.starvationZeroMinutes += 1;
  else p.starvationZeroMinutes = 0;

  if (p.moralePct <= 1) p.moraleZeroMinutes = (p.moraleZeroMinutes || 0) + 1;
  else p.moraleZeroMinutes = 0;

  if (tempF < 46) {
    p.hypothermiaMinutes = Math.min(600, (p.hypothermiaMinutes || 0) + (tempF < 38 ? 2 : 1));
  } else if (tempF >= 52) {
    p.hypothermiaMinutes = Math.max(0, (p.hypothermiaMinutes || 0) - 2);
  }

  const conds: string[] = [];
  if (p.hydrationGal >= 1.2) conds.push('Well-Hydrated');
  if (p.hydrationGal < 0.4) conds.push('Dehydrated');
  if (heatStress) conds.push('Heat Stress (-50% speed)');
  if (coldStress) conds.push('Cold Stress (+35% kcal burn)');
  if (p.hypothermiaMinutes >= 180) conds.push('Hypothermia Risk');
  if (p.pantry.fridgeWarmMinutes >= 120) conds.push('Fridge Warming');
  if (p.hygienePct < 30) conds.push('Poor Hygiene');
  if (p.cabinFeverPct > 60) conds.push('Cabin Fever');
  if (p.moralePct <= 10) conds.push('Desert Burnout');
  if (p.isResilient) conds.push('Resilient (-25% morale decay)');
  if (p.restHours < 3.0) conds.push('Fatigued');
  p.activeConditions = conds;
}

export function checkGameOverConditions(ctx: SimContext): void {
  const s = ctx.state;
  if (s.story.prologueActive) return;
  const p = s.player;
  if (p.dehydrationZeroMinutes >= 360) {
    s.phase = 'GAME_OVER';
    s.gameOverReason = 'Severe dehydration collapse in the high desert.';
    ctx.addLog(s.gameOverReason, 'alert');
  } else if (p.starvationZeroMinutes >= 720) {
    s.phase = 'GAME_OVER';
    s.gameOverReason = 'Caloric exhaustion — pantry ran dry for too long.';
    ctx.addLog(s.gameOverReason, 'alert');
  } else if (p.hypothermiaMinutes >= 480) {
    s.phase = 'GAME_OVER';
    s.gameOverReason = 'Severe hypothermia — RV interior stayed unheated through freezing desert cold.';
    ctx.addLog(s.gameOverReason, 'alert');
  } else if (p.moraleZeroMinutes >= 4320) {
    s.phase = 'GAME_OVER';
    s.gameOverReason = 'Severe desert burnout — morale stayed collapsed for 72 hours.';
    ctx.addLog(s.gameOverReason, 'alert');
  } else if (s.homestead.rvIntegrityPct <= 0) {
    s.phase = 'GAME_OVER';
    s.gameOverReason = '1998 Class-C RV structural failure rendered the homestead uninhabitable.';
    ctx.addLog(s.gameOverReason, 'alert');
  }
}

export function sleepUntilMorningAction(ctx: SimContext, resetDailyFn: () => void): ActionResult {
  const s = ctx.state;
  if (s.minuteOfDay >= 6 * 60 && s.minuteOfDay < 17 * 60) {
    return {
      ok: false,
      message: 'It is daytime — use Quick Power Nap (1–8h) or return after 17:00 to sleep until dawn.',
      soundHint: 'warn',
    };
  }
  const startDay = s.dayTotal;
  const minutesUntilDawn = ((24 * 60 - s.minuteOfDay + 360) % 1440) || 1440;
  const sleepHours = minutesUntilDawn / 60;

  s.avatar.activity = 'SLEEP';
  for (let i = 0; i < minutesUntilDawn; i++) {
    if (s.phase !== 'PLAYING') break;
    ctx.stepOneMinute();
  }
  s.avatar.activity = 'IDLE';

  if (s.phase === 'DAY4_FLOOD_SPLIT') {
    const socRatio = s.power.batteryStoredWh / Math.max(1, s.power.batteryMaxWh);
    if (s.story.prologueActive && socRatio >= 0.7) {
      s.story.prologueLesson3Done = true;
    }
    resetDailyFn();
    ctx.emitDomainEvent('SLEPT_TO_MORNING', { dayTotal: s.dayTotal });
    ctx.recompute();
    return {
      ok: true,
      message: getCopy().prologue.floodModal.title,
      soundHint: 'warn',
      popupText: 'FLOOD ALERT!',
    };
  }

  if (s.phase === 'PLAYING') {
    const socRatio = s.power.batteryStoredWh / Math.max(1, s.power.batteryMaxWh);
    if (s.story.prologueActive && startDay >= 2 && socRatio >= 0.45) {
      s.story.prologueLesson2Done = true;
    }
    if (s.story.prologueActive && startDay >= 3) {
      if (socRatio >= 0.7) s.story.prologueLesson3Done = true;
      resetDailyFn();
      s.phase = 'DAY4_FLOOD_SPLIT';
      ctx.addLog(getCopy().prologue.floodModal.title, 'alert');
      ctx.emitDomainEvent('SLEPT_TO_MORNING', { dayTotal: s.dayTotal });
      ctx.recompute();
      return {
        ok: true,
        message: getCopy().prologue.floodModal.title,
        soundHint: 'warn',
        popupText: 'FLOOD ALERT!',
      };
    }

    const bonus = s.environment.interiorTempF > 92 ? 0.72 : s.environment.interiorTempF < 52 ? 0.78 : 1.0;
    s.player.restHours = clamp(s.player.restHours + sleepHours * 1.5 * bonus, 0, BALANCE.player.maxRestHours);
    s.player.moralePct = clamp(s.player.moralePct + sleepHours * 1.1, 0, 100);

    const season = getSeasonConfig(s.seasonIndex);
    const seasonCopy = getCopy().seasons[season.id];
    const highlights: string[] = [];
    if (ctx.daily.harvestedCount > 0) highlights.push(`Harvested ${ctx.daily.harvestedCount} desert crop(s).`);
    if (s.environment.panelDustPct > 25) highlights.push('Solar arrays are dusty — rinse for peak morning yield.');
    if (s.homestead.gardenBeds.some((b) => b.readyHarvests > 0)) {
      highlights.push('Wicking beds have ripe produce ready to harvest!');
    }
    if (highlights.length === 0) highlights.push('Another peaceful night beneath the Mojave stars.');

    s.lastDaySummary = {
      dayCompleted: startDay,
      seasonName: seasonCopy.name,
      solarGeneratedWh: Math.round(ctx.daily.solarWh),
      windGeneratedWh: Math.round(ctx.daily.windWh),
      energyConsumedWh: Math.round(ctx.daily.consumedWh),
      waterUsedGal: Number(ctx.daily.waterUsedGal.toFixed(1)),
      cashEarnedUsd: Math.round(ctx.daily.cashEarned),
      cashSpentUsd: Math.round(ctx.daily.cashSpent),
      harvestedCount: ctx.daily.harvestedCount,
      highlights,
    };
    resetDailyFn();
    s.phase = 'DAY_SUMMARY';
    ctx.addLog(`Slept until 06:00 (Day ${s.dayTotal}).`, 'info');
    ctx.emitDomainEvent('SLEPT_TO_MORNING', { dayTotal: s.dayTotal });
  }

  ctx.recompute();
  return {
    ok: true,
    message: `Woke up refreshed at 06:00 (Day ${s.dayTotal}).`,
    soundHint: 'success',
    popupText: 'Good Morning!',
  };
}

export function drinkWaterAction(ctx: SimContext): ActionResult {
  const s = ctx.state;
  if (s.water.freshGal < 0.25) {
    return { ok: false, message: 'Fresh water tank is empty!', soundHint: 'warn' };
  }
  s.water.freshGal -= 0.25;
  ctx.daily.waterUsedGal += 0.25;
  s.player.hydrationGal = clamp(s.player.hydrationGal + 0.5, 0, BALANCE.player.maxHydrationGal);
  ctx.emitDomainEvent('WATER_DRUNK');
  return { ok: true, message: getCopy().sim.drinkWaterOk, soundHint: 'water', popupText: '+0.5g Hydration' };
}

export function takeSpongeBathAction(ctx: SimContext): ActionResult {
  const s = ctx.state;
  if (s.water.freshGal < 0.5) {
    return { ok: false, message: 'Need 0.5 gal fresh water for a sponge bath.', soundHint: 'warn' };
  }
  s.water.freshGal -= 0.5;
  ctx.daily.waterUsedGal += 0.5;
  s.water.greyGal = clamp(
    s.water.greyGal + 0.5 * BALANCE.homestead.greywaterRecoveryRatio,
    0,
    s.water.greyCapacityGal
  );
  s.player.hygienePct = clamp(s.player.hygienePct + 25, 0, 100);
  s.player.moralePct = clamp(s.player.moralePct + 4, 0, 100);
  ctx.tickMinutes(isHeatStressed(s) ? 30 : 15);
  ctx.addLog('Took sponge bath (-0.5 gal fresh, +0.38 gal greywater).', 'info');
  ctx.emitDomainEvent('BATH_TAKEN');
  return { ok: true, message: getCopy().sim.spongeBathOk, soundHint: 'water', popupText: '+25% Hygiene' };
}

export function restHoursAction(ctx: SimContext, hours: number): ActionResult {
  const s = ctx.state;
  const h = clamp(Math.round(hours), 1, 8);
  s.avatar.activity = 'SLEEP';
  ctx.tickMinutes(h * 60);
  s.avatar.activity = 'IDLE';
  if (s.phase !== 'PLAYING') {
    return { ok: true, message: 'Rest interrupted by event.', soundHint: 'warn' };
  }
  const bonus = s.environment.interiorTempF > 92 ? 0.7 : s.environment.interiorTempF < 52 ? 0.78 : 1.0;
  s.player.restHours = clamp(s.player.restHours + h * 1.45 * bonus, 0, BALANCE.player.maxRestHours);
  s.player.moralePct = clamp(s.player.moralePct + h * 1.2, 0, 100);
  ctx.addLog(`Rested ${h}h inside the RV.`, 'info');
  ctx.emitDomainEvent('REST_TAKEN', { hours: h });
  return { ok: true, message: `Rested for ${h} hours.`, soundHint: 'success', popupText: `+${h}h Rest` };
}

function runWithInductionHotplate(ctx: SimContext, minutes: number): ActionResult | null {
  const s = ctx.state;
  if (!s.power.ownedAppliances.INDUCTION_HOTPLATE) {
    return { ok: false, message: 'No induction cooktop installed in galley.', soundHint: 'warn' };
  }
  if (s.power.bmsCutoffActive) {
    return { ok: false, message: 'Battery BMS cutoff active (<10% SOC). Recharge before cooking.', soundHint: 'trip' };
  }
  if (!s.power.inverterOn || s.power.inverterTripped) {
    return { ok: false, message: 'Pure Sine Inverter AC power is required to run the Induction Cooktop.', soundHint: 'trip' };
  }

  const prevHotplate = s.power.activeAppliances.INDUCTION_HOTPLATE;
  ctx.recompute();
  const extraDraw = prevHotplate ? 0 : ITEMS.INDUCTION_HOTPLATE.continuousWatts;
  const projectedAc = s.power.telemetry.acLoadWatts + extraDraw;
  if (projectedAc > s.power.inverterContinuousMaxW) {
    s.power.activeAppliances.INDUCTION_HOTPLATE = true;
    tripInverter(ctx, `Galley cooktop (${Math.round(projectedAc)}W AC) exceeded 2,000W inverter rating.`);
    ctx.recompute();
    return {
      ok: false,
      message: 'Inverter tripped on cooking overload! Shed other AC loads first.',
      soundHint: 'trip',
      popupText: 'BREAKER TRIP!',
    };
  }

  s.power.activeAppliances.INDUCTION_HOTPLATE = true;
  ctx.tickMinutes(minutes);
  s.power.activeAppliances.INDUCTION_HOTPLATE = s.power.bmsCutoffActive ? false : prevHotplate;
  ctx.recompute();
  return null;
}

export function cookRecipeAction(ctx: SimContext, recipeId: RecipeId): ActionResult {
  const s = ctx.state;
  const p = s.player;

  if (recipeId === 'BURRITO') {
    if (p.pantry.burritos <= 0) return { ok: false, message: 'No burritos in pantry.', soundHint: 'warn' };
    const powerErr = runWithInductionHotplate(ctx, ITEMS.GAS_STATION_BURRITO.prepTimeMinutes);
    if (powerErr) return powerErr;
    p.pantry.burritos -= 1;
    p.caloriesKcal = clamp(p.caloriesKcal + ITEMS.GAS_STATION_BURRITO.calorieYieldKcal, 0, 3000);
    p.moralePct = clamp(p.moralePct + ITEMS.GAS_STATION_BURRITO.moraleBoost, 0, 100);
    p.hygienePct = clamp(p.hygienePct - ITEMS.GAS_STATION_BURRITO.hygienePenalty, 0, 100);
    ctx.emitDomainEvent('MEAL_COOKED', { recipeId });
    return {
      ok: true,
      message: `Heated burrito (+${ITEMS.GAS_STATION_BURRITO.calorieYieldKcal} kcal).`,
      soundHint: 'success',
      popupText: `+${ITEMS.GAS_STATION_BURRITO.calorieYieldKcal} kcal`,
    };
  }

  if (recipeId === 'SOLAR_SUN_TEA') {
    if (s.water.freshGal < 0.25) {
      return { ok: false, message: 'Need 0.25 gal fresh water to steep Sun-Tea.', soundHint: 'warn' };
    }
    s.water.freshGal -= 0.25;
    ctx.daily.waterUsedGal += 0.25;
    p.hydrationGal = clamp(p.hydrationGal + 0.25, 0, BALANCE.player.maxHydrationGal);
    p.moralePct = clamp(p.moralePct + 10, 0, 100);
    ctx.tickMinutes(10);
    ctx.addLog('Brewed Solar Sun-Tea on the trailer dash (0W, +10% Morale).', 'good');
    ctx.emitDomainEvent('MEAL_COOKED', { recipeId });
    return { ok: true, message: 'Steeped Solar Sun-Tea (0W, +10% Morale).', soundHint: 'water', popupText: '+10% Morale' };
  }

  if (recipeId === 'GREENS_BEAN_BOWL') {
    if (p.pantry.beansAndRiceServings <= 0 || p.pantry.crops.DESERT_GREENS <= 0) {
      return { ok: false, message: 'Requires 1 Beans & Rice + 1 Desert Greens.', soundHint: 'warn' };
    }
    if (s.water.freshGal < 0.2) {
      return { ok: false, message: 'Need 0.2 gal potable water to simmer.', soundHint: 'warn' };
    }
    const powerErr = runWithInductionHotplate(ctx, 12);
    if (powerErr) return powerErr;
    s.water.freshGal -= 0.2;
    ctx.daily.waterUsedGal += 0.2;
    p.pantry.beansAndRiceServings -= 1;
    p.pantry.crops.DESERT_GREENS -= 1;
    p.caloriesKcal = clamp(p.caloriesKcal + 820, 0, 3000);
    p.moralePct = clamp(p.moralePct + 14, 0, 100);
    ctx.addLog('Cooked Desert Greens & Bean Bowl (+820 kcal, +14% Morale).', 'good');
    ctx.emitDomainEvent('MEAL_COOKED', { recipeId });
    return { ok: true, message: 'Cooked Greens & Bean Bowl (+820 kcal).', soundHint: 'success', popupText: '+820 kcal · +14% Morale' };
  }

  if (recipeId === 'NOPALES_CHILI_SKILLET') {
    if (p.pantry.crops.NOPALES_CACTUS <= 0 || p.pantry.crops.MOJAVE_CHILI <= 0) {
      return { ok: false, message: 'Requires 1 Nopales + 1 Mojave Chili.', soundHint: 'warn' };
    }
    if (s.water.freshGal < 0.1) {
      return { ok: false, message: 'Need 0.1 gal potable water.', soundHint: 'warn' };
    }
    const powerErr = runWithInductionHotplate(ctx, 12);
    if (powerErr) return powerErr;
    s.water.freshGal -= 0.1;
    ctx.daily.waterUsedGal += 0.1;
    p.pantry.crops.NOPALES_CACTUS -= 1;
    p.pantry.crops.MOJAVE_CHILI -= 1;
    p.caloriesKcal = clamp(p.caloriesKcal + 760, 0, 3000);
    p.moralePct = clamp(p.moralePct + 16, 0, 100);
    p.hygienePct = clamp(p.hygienePct + 5, 0, 100);
    ctx.addLog('Seared Nopales & Mojave Chili Skillet (+760 kcal, +16% Morale).', 'good');
    ctx.emitDomainEvent('MEAL_COOKED', { recipeId });
    return { ok: true, message: 'Cooked Nopales & Chili Skillet (+16% Morale).', soundHint: 'success', popupText: '+16% Morale' };
  }

  if (p.pantry.beansAndRiceServings <= 0) {
    return { ok: false, message: 'No dry beans & rice servings left.', soundHint: 'warn' };
  }
  if (s.water.freshGal < ITEMS.COOP_BEANS_AND_RICE.waterRequiredGalPerServing) {
    return { ok: false, message: 'Need 0.2 gal potable water to cook beans & rice.', soundHint: 'warn' };
  }
  const powerErr = runWithInductionHotplate(ctx, ITEMS.COOP_BEANS_AND_RICE.stoveTimeMinutesPerServing);
  if (powerErr) return powerErr;
  s.water.freshGal -= ITEMS.COOP_BEANS_AND_RICE.waterRequiredGalPerServing;
  ctx.daily.waterUsedGal += ITEMS.COOP_BEANS_AND_RICE.waterRequiredGalPerServing;
  p.pantry.beansAndRiceServings -= 1;
  p.caloriesKcal = clamp(p.caloriesKcal + ITEMS.COOP_BEANS_AND_RICE.calorieYieldKcal, 0, 3000);
  p.moralePct = clamp(p.moralePct + ITEMS.COOP_BEANS_AND_RICE.moraleBoost, 0, 100);
  ctx.addLog(`Simmered organic beans & brown rice (+${ITEMS.COOP_BEANS_AND_RICE.calorieYieldKcal} kcal).`, 'good');
  ctx.emitDomainEvent('MEAL_COOKED', { recipeId });
  return {
    ok: true,
    message: `Cooked Co-Op beans & rice (+${ITEMS.COOP_BEANS_AND_RICE.calorieYieldKcal} kcal).`,
    soundHint: 'success',
    popupText: `+${ITEMS.COOP_BEANS_AND_RICE.calorieYieldKcal} kcal`,
  };
}

export function eatCropSnackAction(ctx: SimContext, cropId: CropId): ActionResult {
  const p = ctx.state.player;
  const cropName = getCopy().crops[cropId]?.shortName ?? CROPS[cropId].shortName;
  if ((p.pantry.crops[cropId] || 0) <= 0) {
    return { ok: false, message: `No ${cropName} in pantry.`, soundHint: 'warn' };
  }
  p.pantry.crops[cropId] -= 1;
  const cfg = CROPS[cropId];
  p.caloriesKcal = clamp(p.caloriesKcal + cfg.snackKcal, 0, 3000);
  p.moralePct = clamp(p.moralePct + cfg.snackMorale, 0, 100);
  ctx.emitDomainEvent('CROP_SNACK_EATEN', { cropId });
  return {
    ok: true,
    message: `Ate fresh ${cropName} (+${cfg.snackKcal} kcal, +${cfg.snackMorale}% Morale).`,
    soundHint: 'harvest',
    popupText: `+${cfg.snackMorale}% Morale`,
  };
}

function advanceResilience(ctx: SimContext, delta: number): void {
  const p = ctx.state.player;
  if (p.isResilient) return;
  p.resilienceProgress = clamp(p.resilienceProgress + delta, 0, 1);
  if (p.resilienceProgress >= 1) {
    p.isResilient = true;
    ctx.addLog('Trait Unlocked: RESILIENT (-25% baseline Morale decay)!', 'good');
  }
}

export function doLeisureAction(ctx: SimContext, kind: LeisureKind): ActionResult {
  const s = ctx.state;
  const p = s.player;
  const speedFactor = isHeatStressed(s) ? 1.5 : 1.0;

  if (kind === 'NOVEL') {
    if (!p.ownedLeisure.novel) return { ok: false, message: 'Purchase a novel first.', soundHint: 'warn' };
    s.avatar.activity = 'READ';
    ctx.tickMinutes(Math.round(ITEMS.PAPERBACK_NOVEL.durationHours * 60 * speedFactor));
    s.avatar.activity = 'IDLE';
    p.moralePct = clamp(p.moralePct + ITEMS.PAPERBACK_NOVEL.moraleYieldTotal, 0, 100);
    advanceResilience(ctx, ITEMS.PAPERBACK_NOVEL.resilienceProgressIncrement);
    ctx.addLog('Read paperback novel (0W draw, +18% Morale).', 'good');
    ctx.emitDomainEvent('LEISURE_DONE', { kind });
    return { ok: true, message: 'Read 2 hours analog (0W, +18% Morale).', soundHint: 'success', popupText: '+18% Morale' };
  }

  if (kind === 'GUITAR') {
    if (!p.ownedLeisure.guitar) return { ok: false, message: 'Purchase the acoustic guitar in Market first.', soundHint: 'warn' };
    s.avatar.activity = 'GUITAR';
    ctx.tickMinutes(Math.round(ITEMS.ACOUSTIC_GUITAR.durationHours * 60 * speedFactor));
    s.avatar.activity = 'IDLE';
    p.moralePct = clamp(p.moralePct + ITEMS.ACOUSTIC_GUITAR.moraleYieldTotal, 0, 100);
    p.cabinFeverPct = clamp(p.cabinFeverPct - 12, 0, 100);
    advanceResilience(ctx, ITEMS.ACOUSTIC_GUITAR.resilienceProgressIncrement);
    ctx.addLog('Played acoustic guitar under the desert awning (0W, +22% Morale).', 'good');
    ctx.emitDomainEvent('LEISURE_DONE', { kind });
    return { ok: true, message: 'Played guitar 1.5h (0W, +22% Morale).', soundHint: 'guitar', popupText: '♪ +22% Morale' };
  }

  if (kind === 'STARGAZE') {
    if (s.environment.weather === 'WIND_DUST') {
      return { ok: false, message: 'Cannot stargaze during an active dust storm.', soundHint: 'warn' };
    }
    ctx.tickMinutes(60);
    p.moralePct = clamp(p.moralePct + 10, 0, 100);
    p.cabinFeverPct = clamp(p.cabinFeverPct - 25, 0, 100);
    advanceResilience(ctx, 0.1);
    ctx.addLog('Stepped outside to stargaze/sketch Joshua trees (-25% Cabin Fever).', 'good');
    ctx.emitDomainEvent('LEISURE_DONE', { kind });
    return { ok: true, message: 'Stargazed 1h (0W, Cabin Fever eased).', soundHint: 'success', popupText: '-25% Cabin Fever' };
  }

  if (!s.power.ownedAppliances.TV_MEDIA_SETUP) {
    return { ok: false, message: 'Purchase the 32-Inch LCD TV in Market first.', soundHint: 'warn' };
  }
  if (!s.power.inverterOn || s.power.inverterTripped || s.power.bmsCutoffActive) {
    return { ok: false, message: 'AC Inverter power required to run TV.', soundHint: 'trip' };
  }
  const prevTv = s.power.activeAppliances.TV_MEDIA_SETUP;
  s.power.activeAppliances.TV_MEDIA_SETUP = true;
  ctx.tickMinutes(60);
  s.power.activeAppliances.TV_MEDIA_SETUP = prevTv;
  p.moralePct = clamp(p.moralePct + ITEMS.TV_MEDIA_SETUP.moraleYieldTotal, 0, 100);
  ctx.addLog('Watched TV for 1 hour (120W AC draw, +20% Morale).', 'info');
  ctx.emitDomainEvent('LEISURE_DONE', { kind });
  return { ok: true, message: 'Watched TV 1h (120W, +20% Morale).', soundHint: 'click', popupText: '+20% Morale' };
}

export type TimedActivityKind =
  | 'SLEEP_MORNING'
  | 'REST_HOURS'
  | 'LEISURE_NOVEL'
  | 'LEISURE_GUITAR'
  | 'LEISURE_STARGAZE'
  | 'LEISURE_TV';

export interface TimedActivitySession {
  kind: TimedActivityKind;
  label: string;
  totalMinutes: number;
  startDay: number;
  hoursRequested: number;
  prevTvState?: boolean;
}

export function prepareTimedActivity(
  ctx: SimContext,
  kind: TimedActivityKind,
  hours = 4
): { ok: true; session: TimedActivitySession } | ActionResult {
  const s = ctx.state;
  const p = s.player;
  const speedFactor = isHeatStressed(s) ? 1.5 : 1.0;

  if (kind === 'SLEEP_MORNING') {
    if (s.minuteOfDay >= 6 * 60 && s.minuteOfDay < 17 * 60) {
      return {
        ok: false,
        message: 'It is daytime — use Quick Power Nap (1–8h) or return after 17:00 to sleep until dawn.',
        soundHint: 'warn',
      };
    }
    const totalMinutes = ((24 * 60 - s.minuteOfDay + 360) % 1440) || 1440;
    s.avatar.activity = 'SLEEP';
    return {
      ok: true,
      session: {
        kind,
        label: 'Sleeping until Dawn (06:00)',
        totalMinutes,
        startDay: s.dayTotal,
        hoursRequested: totalMinutes / 60,
      },
    };
  }

  if (kind === 'REST_HOURS') {
    const h = clamp(Math.round(hours), 1, 8);
    s.avatar.activity = 'SLEEP';
    return {
      ok: true,
      session: {
        kind,
        label: `Resting (${h}h Power Nap)`,
        totalMinutes: h * 60,
        startDay: s.dayTotal,
        hoursRequested: h,
      },
    };
  }

  if (kind === 'LEISURE_NOVEL') {
    if (!p.ownedLeisure.novel) return { ok: false, message: 'Purchase a novel first.', soundHint: 'warn' };
    s.avatar.activity = 'READ';
    return {
      ok: true,
      session: {
        kind,
        label: 'Reading Paperback Novel',
        totalMinutes: Math.round(ITEMS.PAPERBACK_NOVEL.durationHours * 60 * speedFactor),
        startDay: s.dayTotal,
        hoursRequested: ITEMS.PAPERBACK_NOVEL.durationHours,
      },
    };
  }

  if (kind === 'LEISURE_GUITAR') {
    if (!p.ownedLeisure.guitar) {
      return { ok: false, message: 'Purchase the acoustic guitar in Market first.', soundHint: 'warn' };
    }
    s.avatar.activity = 'GUITAR';
    return {
      ok: true,
      session: {
        kind,
        label: 'Playing Acoustic Guitar',
        totalMinutes: Math.round(ITEMS.ACOUSTIC_GUITAR.durationHours * 60 * speedFactor),
        startDay: s.dayTotal,
        hoursRequested: ITEMS.ACOUSTIC_GUITAR.durationHours,
      },
    };
  }

  if (kind === 'LEISURE_STARGAZE') {
    if (s.environment.weather === 'WIND_DUST') {
      return { ok: false, message: 'Cannot stargaze during an active dust storm.', soundHint: 'warn' };
    }
    return {
      ok: true,
      session: {
        kind,
        label: 'Stargazing & Sketching',
        totalMinutes: 60,
        startDay: s.dayTotal,
        hoursRequested: 1,
      },
    };
  }

  if (!s.power.ownedAppliances.TV_MEDIA_SETUP) {
    return { ok: false, message: 'Purchase the 32-Inch LCD TV in Market first.', soundHint: 'warn' };
  }
  if (!s.power.inverterOn || s.power.inverterTripped || s.power.bmsCutoffActive) {
    return { ok: false, message: 'AC Inverter power required to run TV.', soundHint: 'trip' };
  }
  const prevTvState = s.power.activeAppliances.TV_MEDIA_SETUP;
  s.power.activeAppliances.TV_MEDIA_SETUP = true;
  ctx.recompute();
  return {
    ok: true,
    session: {
      kind,
      label: 'Watching 32" LCD TV',
      totalMinutes: 60,
      startDay: s.dayTotal,
      hoursRequested: 1,
      prevTvState,
    },
  };
}

export function finalizeTimedActivity(
  ctx: SimContext,
  session: TimedActivitySession,
  elapsedMinutes: number,
  cancelled: boolean,
  resetDailyFn: () => void
): ActionResult {
  const s = ctx.state;
  const p = s.player;
  s.avatar.activity = 'IDLE';

  if (session.kind === 'LEISURE_TV') {
    s.power.activeAppliances.TV_MEDIA_SETUP = s.power.bmsCutoffActive ? false : Boolean(session.prevTvState);
  }

  const ratio = clamp(elapsedMinutes / Math.max(1, session.totalMinutes), 0, 1);
  const elapsedHours = elapsedMinutes / 60;

  if (s.phase === 'DAY4_FLOOD_SPLIT') {
    const socRatio = s.power.batteryStoredWh / Math.max(1, s.power.batteryMaxWh);
    if (s.story.prologueActive && socRatio >= 0.7) {
      s.story.prologueLesson3Done = true;
    }
    resetDailyFn();
    ctx.emitDomainEvent('SLEPT_TO_MORNING', { dayTotal: s.dayTotal });
    ctx.recompute();
    return {
      ok: true,
      message: getCopy().prologue.floodModal.title,
      soundHint: 'warn',
      popupText: 'FLOOD ALERT!',
    };
  }

  if (s.phase !== 'PLAYING') {
    ctx.recompute();
    return { ok: true, message: 'Activity interrupted by desert event.', soundHint: 'warn' };
  }

  if (session.kind === 'SLEEP_MORNING') {
    const bonus = s.environment.interiorTempF > 92 ? 0.72 : s.environment.interiorTempF < 52 ? 0.78 : 1.0;
    p.restHours = clamp(p.restHours + elapsedHours * 1.5 * bonus, 0, BALANCE.player.maxRestHours);
    p.moralePct = clamp(p.moralePct + elapsedHours * 1.1, 0, 100);

    if (cancelled || ratio < 0.99) {
      ctx.addLog(`Woke early after ${elapsedHours.toFixed(1)}h rest.`, 'info');
      ctx.recompute();
      return {
        ok: true,
        message: `Woke up early (${elapsedHours.toFixed(1)}h rested).`,
        soundHint: 'click',
        popupText: `+${(elapsedHours * 1.5 * bonus).toFixed(1)}h Rest`,
      };
    }

    const socRatio = s.power.batteryStoredWh / Math.max(1, s.power.batteryMaxWh);
    if (s.story.prologueActive && session.startDay >= 2 && socRatio >= 0.45) {
      s.story.prologueLesson2Done = true;
    }
    if (s.story.prologueActive && session.startDay >= 3) {
      if (socRatio >= 0.7) s.story.prologueLesson3Done = true;
      resetDailyFn();
      s.phase = 'DAY4_FLOOD_SPLIT';
      ctx.addLog(getCopy().prologue.floodModal.title, 'alert');
      ctx.emitDomainEvent('SLEPT_TO_MORNING', { dayTotal: s.dayTotal });
      ctx.recompute();
      return {
        ok: true,
        message: getCopy().prologue.floodModal.title,
        soundHint: 'warn',
        popupText: 'FLOOD ALERT!',
      };
    }

    const season = getSeasonConfig(s.seasonIndex);
    const seasonCopy = getCopy().seasons[season.id];
    const highlights: string[] = [];
    if (ctx.daily.harvestedCount > 0) highlights.push(`Harvested ${ctx.daily.harvestedCount} desert crop(s).`);
    if (s.environment.panelDustPct > 25) highlights.push('Solar arrays are dusty — rinse for peak morning yield.');
    if (s.homestead.gardenBeds.some((b) => b.readyHarvests > 0)) {
      highlights.push('Wicking beds have ripe produce ready to harvest!');
    }
    if (highlights.length === 0) highlights.push('Another peaceful night beneath the Mojave stars.');

    s.lastDaySummary = {
      dayCompleted: session.startDay,
      seasonName: seasonCopy.name,
      solarGeneratedWh: Math.round(ctx.daily.solarWh),
      windGeneratedWh: Math.round(ctx.daily.windWh),
      energyConsumedWh: Math.round(ctx.daily.consumedWh),
      waterUsedGal: Number(ctx.daily.waterUsedGal.toFixed(1)),
      cashEarnedUsd: Math.round(ctx.daily.cashEarned),
      cashSpentUsd: Math.round(ctx.daily.cashSpent),
      harvestedCount: ctx.daily.harvestedCount,
      highlights,
    };
    resetDailyFn();
    s.phase = 'DAY_SUMMARY';
    ctx.addLog(`Slept until 06:00 (Day ${s.dayTotal}).`, 'info');
    ctx.emitDomainEvent('SLEPT_TO_MORNING', { dayTotal: s.dayTotal });
    ctx.recompute();
    return {
      ok: true,
      message: `Woke up refreshed at 06:00 (Day ${s.dayTotal}).`,
      soundHint: 'success',
      popupText: 'Good Morning!',
    };
  }

  if (session.kind === 'REST_HOURS') {
    const bonus = s.environment.interiorTempF > 92 ? 0.7 : s.environment.interiorTempF < 52 ? 0.78 : 1.0;
    const gainRest = elapsedHours * 1.45 * bonus;
    p.restHours = clamp(p.restHours + gainRest, 0, BALANCE.player.maxRestHours);
    p.moralePct = clamp(p.moralePct + elapsedHours * 1.2, 0, 100);
    ctx.addLog(`Rested ${elapsedHours.toFixed(1)}h inside the RV.`, 'info');
    if (!cancelled && ratio >= 0.75) {
      ctx.emitDomainEvent('REST_TAKEN', { hours: session.hoursRequested });
    }
    ctx.recompute();
    return {
      ok: true,
      message: `Rested for ${elapsedHours.toFixed(1)} hours.`,
      soundHint: 'success',
      popupText: `+${elapsedHours.toFixed(1)}h Rest`,
    };
  }

  if (session.kind === 'LEISURE_NOVEL') {
    const morGain = ITEMS.PAPERBACK_NOVEL.moraleYieldTotal * ratio;
    p.moralePct = clamp(p.moralePct + morGain, 0, 100);
    advanceResilience(ctx, ITEMS.PAPERBACK_NOVEL.resilienceProgressIncrement * ratio);
    ctx.addLog(`Read paperback novel (${elapsedHours.toFixed(1)}h, +${Math.round(morGain)}% Morale).`, 'good');
    if (!cancelled && ratio >= 0.75) ctx.emitDomainEvent('LEISURE_DONE', { kind: 'NOVEL' });
    ctx.recompute();
    return {
      ok: true,
      message: `Read ${elapsedHours.toFixed(1)}h analog (0W, +${Math.round(morGain)}% Morale).`,
      soundHint: 'success',
      popupText: `+${Math.round(morGain)}% Morale`,
    };
  }

  if (session.kind === 'LEISURE_GUITAR') {
    const morGain = ITEMS.ACOUSTIC_GUITAR.moraleYieldTotal * ratio;
    p.moralePct = clamp(p.moralePct + morGain, 0, 100);
    p.cabinFeverPct = clamp(p.cabinFeverPct - 12 * ratio, 0, 100);
    advanceResilience(ctx, ITEMS.ACOUSTIC_GUITAR.resilienceProgressIncrement * ratio);
    ctx.addLog(`Played acoustic guitar (${elapsedHours.toFixed(1)}h, +${Math.round(morGain)}% Morale).`, 'good');
    if (!cancelled && ratio >= 0.75) ctx.emitDomainEvent('LEISURE_DONE', { kind: 'GUITAR' });
    ctx.recompute();
    return {
      ok: true,
      message: `Played guitar ${elapsedHours.toFixed(1)}h (0W, +${Math.round(morGain)}% Morale).`,
      soundHint: 'guitar',
      popupText: `♪ +${Math.round(morGain)}% Morale`,
    };
  }

  if (session.kind === 'LEISURE_STARGAZE') {
    const morGain = 10 * ratio;
    const cfDrop = 25 * ratio;
    p.moralePct = clamp(p.moralePct + morGain, 0, 100);
    p.cabinFeverPct = clamp(p.cabinFeverPct - cfDrop, 0, 100);
    advanceResilience(ctx, 0.1 * ratio);
    ctx.addLog(`Stargazed at the overlook (-${Math.round(cfDrop)}% Cabin Fever).`, 'good');
    if (!cancelled && ratio >= 0.75) ctx.emitDomainEvent('LEISURE_DONE', { kind: 'STARGAZE' });
    ctx.recompute();
    return {
      ok: true,
      message: `Stargazed ${Math.round(elapsedMinutes)}m (-${Math.round(cfDrop)}% Cabin Fever).`,
      soundHint: 'success',
      popupText: `-${Math.round(cfDrop)}% Cabin Fever`,
    };
  }

  const morGain = ITEMS.TV_MEDIA_SETUP.moraleYieldTotal * ratio;
  p.moralePct = clamp(p.moralePct + morGain, 0, 100);
  ctx.addLog(`Watched TV (${Math.round(elapsedMinutes)}m, +${Math.round(morGain)}% Morale).`, 'info');
  if (!cancelled && ratio >= 0.75) ctx.emitDomainEvent('LEISURE_DONE', { kind: 'TV' });
  ctx.recompute();
  return {
    ok: true,
    message: `Watched TV ${Math.round(elapsedMinutes)}m (+${Math.round(morGain)}% Morale).`,
    soundHint: 'click',
    popupText: `+${Math.round(morGain)}% Morale`,
  };
}

export function formatArrivalLog(name: string, tierName: string, seasonName: string): string {
  return t(getCopy().sim.arrivedLog, { name, tier: tierName, season: seasonName });
}

export { createEmptyDailyAccumulators };
