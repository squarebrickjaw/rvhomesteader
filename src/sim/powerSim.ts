import { getCopy, getItemName } from '../i18n';
import { BALANCE, ITEMS } from './data';
import type { ActionResult, ApplianceId, SimState } from './types';
import { clamp, isHeatStressed, type SimContext } from './utils';

/**
 * Off-Grid Power System: Rooftop/Ground Solar, Wind Turbine, 12V/120V Bus,
 * 2,000W Pure Sine Inverter (overload & surge breaker), and LiFePO4 BMS protection.
 */

export function recomputePowerTelemetry(
  state: SimState,
  etaThermal: number,
  heaterDutyCycle = 0
): void {
  const { activeAppliances, bmsCutoffActive, inverterOn, inverterTripped } = state.power;
  const dcAvailable = !bmsCutoffActive;
  const acAvailable = !bmsCutoffActive && inverterOn && !inverterTripped;

  const solarNominalWatts =
    state.power.rooftopPanels200W * ITEMS.SOLAR_200W_ROOFTOP.nominalWatts +
    state.power.groundPanels400W * ITEMS.SOLAR_400W_GROUND.nominalWatts;

  const etaDust = 1.0 - state.environment.panelDustPct / 100;
  const trackerMult = state.power.hasSolarTracker ? 1 + ITEMS.DUAL_AXIS_SOLAR_TRACKER.yieldMultiplierBonus : 1.0;
  const solarOutputWatts =
    (state.environment.insolationWpm2 / 1000) * solarNominalWatts * etaDust * etaThermal * trackerMult;

  let windPerTurbine = 0;
  const windSpeedMph = state.environment.windSpeedMph;
  if (windSpeedMph >= ITEMS.WIND_400W_TURBINE.cutInSpeedMph) {
    const ratio = clamp(
      (windSpeedMph - ITEMS.WIND_400W_TURBINE.cutInSpeedMph) /
        (ITEMS.WIND_400W_TURBINE.ratedSpeedMph - ITEMS.WIND_400W_TURBINE.cutInSpeedMph),
      0,
      1
    );
    windPerTurbine = ITEMS.WIND_400W_TURBINE.nominalWatts * Math.pow(ratio, 1.5);
  }
  const windOutputWatts = windPerTurbine * state.power.windTurbines400W;
  const totalGenerationWatts = solarOutputWatts + windOutputWatts;

  let dcLoadWatts = 0;
  let acLoadWatts = 0;

  if (dcAvailable) {
    if (activeAppliances.FRIDGE_12V_COMPRESSOR) {
      dcLoadWatts += ITEMS.FRIDGE_12V_COMPRESSOR.continuousWatts * ITEMS.FRIDGE_12V_COMPRESSOR.activeDutyCycle;
    }
    if (activeAppliances.LED_LIGHT_CIRCUIT) {
      dcLoadWatts += ITEMS.LED_LIGHT_CIRCUIT.continuousWatts;
    }
    if (activeAppliances.EVAP_SWAMP_COOLER && state.water.freshGal > 0.05) {
      dcLoadWatts += ITEMS.EVAP_SWAMP_COOLER.continuousWatts;
    }
  }

  if (acAvailable) {
    if (activeAppliances.STARLINK_TERMINAL) acLoadWatts += ITEMS.STARLINK_TERMINAL.continuousWatts;
    if (activeAppliances.PORTABLE_AC_UNIT) acLoadWatts += ITEMS.PORTABLE_AC_UNIT.continuousWatts;
    if (activeAppliances.TV_MEDIA_SETUP) acLoadWatts += ITEMS.TV_MEDIA_SETUP.continuousWatts;
    if (activeAppliances.INDUCTION_HOTPLATE) acLoadWatts += ITEMS.INDUCTION_HOTPLATE.continuousWatts;
    if (activeAppliances.CERAMIC_SPACE_HEATER) {
      acLoadWatts += ITEMS.CERAMIC_SPACE_HEATER.continuousWatts * heaterDutyCycle;
    }
    if (activeAppliances.DEEP_AQUIFER_WELL) acLoadWatts += ITEMS.DEEP_AQUIFER_WELL.continuousWatts;
  }

  const inverterEff = 1 - BALANCE.inverter.efficiencyLossPercentage / 100;
  const inverterIdleW = acAvailable ? ITEMS.INVERTER_2000W.idleConsumptionW : 0;
  const acBatteryDrawW = acAvailable ? acLoadWatts / inverterEff + inverterIdleW : 0;
  const inverterOverheadWatts = acAvailable ? acBatteryDrawW - acLoadWatts : 0;
  const totalDrawWatts = dcLoadWatts + acBatteryDrawW;
  const netWatts = totalGenerationWatts - totalDrawWatts;

  const minFloorWh = state.power.batteryMaxWh * 0.1;
  const usableAboveFloor = Math.max(0, state.power.batteryStoredWh - minFloorWh);
  const estimatedRuntimeHours = netWatts < -1 ? Number((usableAboveFloor / Math.abs(netWatts)).toFixed(1)) : null;

  state.power.telemetry = {
    solarNominalWatts,
    solarOutputWatts: Number(solarOutputWatts.toFixed(1)),
    windOutputWatts: Number(windOutputWatts.toFixed(1)),
    totalGenerationWatts: Number(totalGenerationWatts.toFixed(1)),
    dcLoadWatts: Number(dcLoadWatts.toFixed(1)),
    acLoadWatts: Number(acLoadWatts.toFixed(1)),
    inverterOverheadWatts: Number(inverterOverheadWatts.toFixed(1)),
    totalDrawWatts: Number(totalDrawWatts.toFixed(1)),
    netWatts: Number(netWatts.toFixed(1)),
    thermalDeratingPct: Number(((1 - etaThermal) * 100).toFixed(1)),
    estimatedRuntimeHours,
  };
}

export function tripInverter(ctx: SimContext, reason: string): void {
  ctx.state.power.inverterTripped = true;
  ctx.state.power.inverterTripReason = reason;
  ctx.addLog(`INVERTER TRIPPED: ${reason}`, 'alert');
}

export function updatePowerPerMinute(ctx: SimContext): void {
  const s = ctx.state;
  const t = s.power.telemetry;
  ctx.daily.solarWh += t.solarOutputWatts / 60;
  ctx.daily.windWh += t.windOutputWatts / 60;
  ctx.daily.consumedWh += t.totalDrawWatts / 60;

  if (s.power.inverterOn && !s.power.inverterTripped && t.acLoadWatts > s.power.inverterContinuousMaxW) {
    tripInverter(ctx, `Continuous AC draw (${Math.round(t.acLoadWatts)}W) exceeded 2,000W rating.`);
  }

  const deltaWh = t.netWatts / 60;
  s.power.batteryStoredWh = clamp(s.power.batteryStoredWh + deltaWh, 0, s.power.batteryMaxWh);

  const floorWh = s.power.batteryMaxWh * 0.1;
  if (!s.power.bmsCutoffActive && s.power.batteryStoredWh <= floorWh) {
    s.power.bmsCutoffActive = true;
    s.power.bmsCutoffTrips += 1;
    s.power.batteryHealthPct = clamp(s.power.batteryHealthPct - 0.5, 60, 100);
    s.power.batteryMaxWh = Math.round(
      s.power.batteryPacks * ITEMS.BATT_LIFEPO4_1280WH.nominalCapacityWh * (s.power.batteryHealthPct / 100)
    );
    s.power.inverterOn = false;
    for (const appId of Object.keys(s.power.activeAppliances) as ApplianceId[]) {
      s.power.activeAppliances[appId] = false;
    }
    ctx.recompute();
    ctx.addLog('Battery BMS triggered low-voltage cutoff at 10% DoD! Inverter & all active loads tripped OFF.', 'alert');
  } else if (s.power.bmsCutoffActive && s.power.batteryStoredWh >= s.power.batteryMaxWh * 0.14) {
    s.power.bmsCutoffActive = false;
    ctx.addLog('Battery recovered above 14% SOC. Switch essential circuits back ON when ready.', 'good');
  }
}

export function toggleApplianceAction(ctx: SimContext, id: ApplianceId): ActionResult {
  const s = ctx.state;
  if (!s.power.ownedAppliances[id]) {
    return { ok: false, message: 'Appliance not installed on homestead.', soundHint: 'warn' };
  }
  const next = !s.power.activeAppliances[id];
  const item = ITEMS[id];

  if (next) {
    if (s.power.bmsCutoffActive) {
      return { ok: false, message: 'Battery BMS cutoff active (<10% SOC). Recharge first.', soundHint: 'warn' };
    }
    if (!item.isDcNative) {
      if (!s.power.inverterOn) {
        return { ok: false, message: 'Turn on Pure Sine Inverter before enabling AC loads.', soundHint: 'warn' };
      }
      if (s.power.inverterTripped) {
        return { ok: false, message: 'Inverter breaker is tripped. Reset breaker first.', soundHint: 'trip' };
      }

      ctx.recompute();
      const projectedContinuous = s.power.telemetry.acLoadWatts + item.continuousWatts;
      const projectedSurge = s.power.telemetry.acLoadWatts + item.surgeWatts;
      if (projectedContinuous > s.power.inverterContinuousMaxW) {
        s.power.activeAppliances[id] = true;
        tripInverter(ctx, `Continuous load (${Math.round(projectedContinuous)}W) exceeded 2,000W.`);
        ctx.recompute();
        return { ok: false, message: 'Inverter tripped from continuous overload!', soundHint: 'trip', popupText: 'BREAKER TRIP!' };
      }
      if (projectedSurge > s.power.inverterSurgeMaxW) {
        s.power.activeAppliances[id] = true;
        tripInverter(ctx, `${getItemName(id)} surge (${Math.round(projectedSurge)}W) exceeded 4,000W surge limit.`);
        ctx.recompute();
        return { ok: false, message: 'Inverter tripped on startup surge!', soundHint: 'trip', popupText: 'SURGE TRIP!' };
      }
    }
  }

  s.power.activeAppliances[id] = next;
  ctx.recompute();
  ctx.emitDomainEvent('APPLIANCE_TOGGLED', { id, active: next });
  return { ok: true, message: `${getItemName(id)} ${next ? 'enabled' : 'disabled'}.`, soundHint: 'click' };
}

export function toggleInverterAction(ctx: SimContext): ActionResult {
  const s = ctx.state;
  if (s.power.inverterTripped) {
    s.power.inverterTripped = false;
    s.power.inverterTripReason = null;
    s.power.inverterOn = true;
    ctx.recompute();
    if (s.power.telemetry.acLoadWatts > s.power.inverterContinuousMaxW) {
      s.power.activeAppliances.PORTABLE_AC_UNIT = false;
      s.power.activeAppliances.INDUCTION_HOTPLATE = false;
      s.power.activeAppliances.CERAMIC_SPACE_HEATER = false;
      s.power.activeAppliances.DEEP_AQUIFER_WELL = false;
      ctx.recompute();
    }
    ctx.addLog('Inverter breaker manually reset.', 'good');
    ctx.emitDomainEvent('INVERTER_RESET');
    return { ok: true, message: getCopy().sim.inverterResetOk, soundHint: 'success', popupText: 'Breaker Reset!' };
  }

  s.power.inverterOn = !s.power.inverterOn;
  ctx.recompute();
  ctx.emitDomainEvent('INVERTER_TOGGLED', { inverterOn: s.power.inverterOn });
  return {
    ok: true,
    message: s.power.inverterOn ? getCopy().sim.inverterOnMsg : getCopy().sim.inverterOffMsg,
    soundHint: 'click',
    popupText: s.power.inverterOn ? 'Inverter ON' : 'Inverter OFF',
  };
}

export function cleanSolarPanelsAction(ctx: SimContext): ActionResult {
  const s = ctx.state;
  if (s.environment.panelDustPct < 0.5) {
    return { ok: false, message: 'Solar panels are already spotless.', soundHint: 'click' };
  }
  if (s.water.freshGal < 1.0) {
    return { ok: false, message: 'Need 1.0 gal potable water to rinse panels.', soundHint: 'warn' };
  }
  s.water.freshGal -= 1.0;
  ctx.daily.waterUsedGal += 1.0;
  s.water.greyGal = clamp(
    s.water.greyGal + 1.0 * BALANCE.homestead.greywaterRecoveryRatio,
    0,
    s.water.greyCapacityGal
  );
  s.environment.panelDustPct = 0;
  ctx.tickMinutes(isHeatStressed(s) ? 30 : 15);
  ctx.addLog('Cleaned solar arrays (-1.0 gal water). Efficiency restored to 100%.', 'good');
  ctx.emitDomainEvent('PANEL_CLEANED');
  return { ok: true, message: getCopy().sim.solarCleanOk, soundHint: 'water', popupText: 'Panels 100%' };
}
