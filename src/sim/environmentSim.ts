import { BALANCE, ITEMS, PLOT_TIERS, SEASON_ORDER, SEASONS } from './data';
import type { ForecastDay, SimState, WeatherType } from './types';
import { clamp, deterministicHash, getSeasonConfig, type SimContext } from './utils';

/**
 * Mojave Weather, Solar Insolation, Wind Speed, Interior RV Thermodynamics,
 * Panel Soiling, and Deterministic 3-Day Forecast.
 */

export function buildForecast(seasonIndex: number, dayInSeason: number, dayTotal: number): ForecastDay[] {
  const out: ForecastDay[] = [];
  for (let offset = 1; offset <= 3; offset++) {
    let d = dayInSeason + offset;
    let sIdx = seasonIndex;
    if (d > BALANCE.time.daysPerSeason) {
      d -= BALANCE.time.daysPerSeason;
      sIdx = (sIdx + 1) % 4;
    }
    const season = SEASONS[SEASON_ORDER[sIdx]];
    const roll = deterministicHash((dayTotal + offset) * 97 + sIdx * 13);
    let weather: WeatherType = 'CLEAR';
    let accum = 0;
    for (const [wKey, prob] of Object.entries(season.weatherProbabilities) as Array<[WeatherType, number]>) {
      accum += prob;
      if (roll <= accum) {
        weather = wKey;
        break;
      }
    }
    const variance = Math.round((deterministicHash((dayTotal + offset) * 53) - 0.5) * 6);
    const solarRatingPct = weather === 'CLEAR' ? 96 : weather === 'WIND_DUST' ? 45 : 30;
    out.push({
      dayOffset: offset,
      seasonId: season.id,
      dayInSeason: d,
      weather,
      tempMinF: season.tempCurveFahrenheit.min + variance,
      tempMaxF: season.tempCurveFahrenheit.max + variance,
      windMph: Math.round(season.ambientWindSpeedMph + (weather === 'WIND_DUST' ? 14 : variance * 0.5)),
      solarRatingPct,
    });
  }
  return out;
}

export function applyWeatherTransition(ctx: SimContext, nextWeather: WeatherType): void {
  const s = ctx.state;
  const prev = s.environment.weather;
  s.environment.weather = nextWeather;
  if (nextWeather === 'WIND_DUST' && prev !== 'WIND_DUST') {
    const spike = 15 + Math.round(deterministicHash(s.dayTotal * 19) * 20);
    s.environment.panelDustPct = clamp(s.environment.panelDustPct + spike, 0, 95);
    s.environment.stormMinutesRemaining = 180 + Math.floor(deterministicHash(s.dayTotal * 7) * 180);
    ctx.addLog(`High-desert dust storm rolled in! Solar arrays soiled (-${spike}% efficiency).`, 'warn');
  } else if ((nextWeather === 'MONSOON_RAIN' || nextWeather === 'COLD_RAIN') && prev !== nextWeather) {
    s.environment.stormMinutesRemaining = 120;
    ctx.addLog(`Desert rain front arrived (${nextWeather === 'MONSOON_RAIN' ? 'Monsoon' : 'Cold Rain'}).`, 'good');
  } else {
    s.environment.stormMinutesRemaining = 0;
  }
}

export function updateWeatherPerMinute(ctx: SimContext): void {
  const s = ctx.state;
  if (s.environment.forcedHeatwaveMinutes > 0) {
    s.environment.forcedHeatwaveMinutes -= 1;
  }
  if (s.environment.stormMinutesRemaining > 0) {
    s.environment.stormMinutesRemaining -= 1;
    if (s.environment.stormMinutesRemaining === 0 && s.environment.weather !== 'CLEAR') {
      s.environment.weather = 'CLEAR';
      ctx.addLog('Desert skies cleared.', 'info');
    }
  }

  const season = getSeasonConfig(s.seasonIndex);
  const tier = PLOT_TIERS[s.plotTier];
  const weatherMult = s.environment.weather === 'WIND_DUST' ? 2.5 : 1.0;
  const dustPerMin =
    (BALANCE.homestead.dustAccumulationPerHourBase / 60) *
    season.ambientDustSeverity *
    tier.dustMultiplier *
    weatherMult;

  if (s.environment.weather === 'MONSOON_RAIN' || s.environment.weather === 'COLD_RAIN') {
    s.environment.panelDustPct = clamp(s.environment.panelDustPct - 0.06, 0, 95);
  } else {
    s.environment.panelDustPct = clamp(s.environment.panelDustPct + dustPerMin, 0, 95);
  }
}

export function recomputeEnvironmentConditions(state: SimState): {
  ambientTempF: number;
  etaThermal: number;
  heaterDutyCycle: number;
} {
  const season = getSeasonConfig(state.seasonIndex);
  const hour = state.minuteOfDay / 60;

  const tempPhase = Math.sin(((hour - 9.25) / 24) * Math.PI * 2);
  const dayNoise = (deterministicHash(state.dayTotal * 31) - 0.5) * 6;
  const minT = season.tempCurveFahrenheit.min + dayNoise;
  let maxT = season.tempCurveFahrenheit.max + dayNoise;
  if (state.environment.forcedHeatwaveMinutes > 0) {
    maxT = Math.max(maxT, 112);
  }
  const midT = (minT + maxT) / 2;
  const ampT = (maxT - minT) / 2;
  let ambientTempF = midT + ampT * tempPhase;
  if (state.environment.forcedHeatwaveMinutes > 0) {
    ambientTempF = Math.max(ambientTempF, 108);
  }
  state.environment.ambientTempF = Number(ambientTempF.toFixed(1));

  const t = state.totalMinutes / 45;
  const noise =
    Math.sin(t * 1.1) * 0.45 + Math.sin(t * 2.3 + 1.7) * 0.35 + Math.cos(t * 0.47 + 0.9) * 0.2;
  const stormWindBoost = state.environment.weather === 'WIND_DUST' ? 14.5 : 0;
  const windSpeedMph = Math.max(0.5, season.ambientWindSpeedMph + noise * 5.5 + stormWindBoost);
  state.environment.windSpeedMph = Number(windSpeedMph.toFixed(1));

  const { sunrise, sunset } = season.solarWindowHours;
  let insolation = 0;
  if (hour > sunrise && hour < sunset) {
    const sCurve = Math.sin((Math.PI * (hour - sunrise)) / (sunset - sunrise));
    insolation = season.peakInsolationWpm2 * Math.max(0, sCurve);
    if (state.environment.weather === 'WIND_DUST') insolation *= 0.45;
    if (state.environment.weather === 'MONSOON_RAIN' || state.environment.weather === 'COLD_RAIN') {
      insolation *= 0.3;
    }
  }
  state.environment.insolationWpm2 = Math.round(insolation);

  let interiorTempF = ambientTempF + (insolation > 350 ? 6.5 : 1.0);
  if (state.homestead.hasShadeAwning && insolation > 250) {
    interiorTempF -= ITEMS.SHADE_AWNING_KIT.heatReductionF;
  }
  if (state.homestead.hasThermalInsulation) {
    if (ambientTempF > 78) {
      interiorTempF -= ITEMS.THERMAL_WINDOW_QUILTS.heatReductionF;
    } else if (ambientTempF < 62) {
      interiorTempF += ITEMS.THERMAL_WINDOW_QUILTS.coldRetentionF;
    }
  }

  const { activeAppliances, bmsCutoffActive, inverterOn, inverterTripped } = state.power;
  const dcAvailable = !bmsCutoffActive;
  const acAvailable = !bmsCutoffActive && inverterOn && !inverterTripped;

  if (dcAvailable && activeAppliances.EVAP_SWAMP_COOLER && state.water.freshGal > 0.05) {
    const effectiveness = state.environment.weather === 'MONSOON_RAIN' ? 0.5 : 1.0;
    interiorTempF -= ITEMS.EVAP_SWAMP_COOLER.coolingDeltaFahrenheitMax * effectiveness;
  }
  if (acAvailable && activeAppliances.PORTABLE_AC_UNIT) {
    interiorTempF -= ITEMS.PORTABLE_AC_UNIT.coolingDeltaFahrenheitMax;
  }

  let heaterDutyCycle = 0;
  const thermostatSetpointF = state.story.prologueActive ? 68 : 58;
  if (acAvailable && activeAppliances.CERAMIC_SPACE_HEATER && interiorTempF < thermostatSetpointF) {
    heaterDutyCycle = clamp((thermostatSetpointF - interiorTempF) / 36, 0.12, 0.55);
    interiorTempF = Math.min(
      state.story.prologueActive ? 70 : ITEMS.CERAMIC_SPACE_HEATER.targetTempF,
      interiorTempF + ITEMS.CERAMIC_SPACE_HEATER.heatingDeltaFahrenheitMax
    );
  }
  state.environment.interiorTempF = Number(Math.max(ambientTempF - 32, interiorTempF).toFixed(1));

  const etaThermal = 1.0 - Math.max(0, ambientTempF - 77) * 0.004;
  return { ambientTempF, etaThermal, heaterDutyCycle };
}
