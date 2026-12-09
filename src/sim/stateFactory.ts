import { DEFAULT_AVATAR, ITEMS, SEASON_ORDER, SEASONS } from './data';
import { generateGigsForDay } from './economySim';
import { buildForecast } from './environmentSim';
import { createInitialTutorialRecords, TUTORIAL_QUESTS } from './tutorialQuests';
import type { AvatarCustomization, PlotTierId, SeasonId, SimState, StartMode } from './types';

/**
 * Factory, Flood-Split Transition & Save-Migration helpers for SimState snapshots.
 */

export function createDefaultState(
  plotTier: PlotTierId,
  startSeason: SeasonId,
  customization: AvatarCustomization,
  startMode: StartMode = 'COOP_SURVIVAL'
): SimState {
  const isPrologue = startMode === 'PROLOGUE';
  const seasonIndex = Math.max(0, SEASON_ORDER.indexOf(startSeason));
  const startMinute = 7 * 60; // 07:00 crisp morning arrival

  const baseState: SimState = {
    phase: 'TITLE_MENU',
    plotTier,
    totalMinutes: startMinute,
    seasonIndex,
    dayInSeason: 1,
    minuteOfDay: startMinute,
    dayTotal: 1,
    milestone14Shown: false,
    gameOverReason: null,
    avatar: {
      scene: 'OUTSIDE',
      onRoof: false,
      x: 680,
      y: 485,
      facing: 'right',
      isMoving: false,
      activity: 'IDLE',
      customization: {
        name: customization.name?.trim() || DEFAULT_AVATAR.name,
        skinTone: customization.skinTone || DEFAULT_AVATAR.skinTone,
        hairColor: customization.hairColor || DEFAULT_AVATAR.hairColor,
        jacketColor: customization.jacketColor || DEFAULT_AVATAR.jacketColor,
        hatStyle: customization.hatStyle || DEFAULT_AVATAR.hatStyle,
      },
    },
    lastDaySummary: null,
    environment: {
      weather: 'CLEAR',
      forcedHeatwaveMinutes: 0,
      stormMinutesRemaining: 0,
      ambientTempF: 65,
      interiorTempF: 68,
      windSpeedMph: SEASONS[startSeason].ambientWindSpeedMph,
      insolationWpm2: 320,
      panelDustPct: isPrologue ? 22 : 18,
      forecast: [],
    },
    power: isPrologue
      ? {
          rooftopPanels200W: 3,
          groundPanels400W: 3,
          windTurbines400W: 1,
          batteryPacks: 4,
          batteryHealthPct: 100,
          batteryMaxWh: ITEMS.BATT_LIFEPO4_1280WH.nominalCapacityWh * 4,
          batteryStoredWh: Math.round(ITEMS.BATT_LIFEPO4_1280WH.nominalCapacityWh * 4 * 0.85),
          bmsCutoffActive: false,
          bmsCutoffTrips: 0,
          inverterInstalled: true,
          inverterOn: true,
          inverterTripped: false,
          inverterTripReason: null,
          inverterContinuousMaxW: ITEMS.INVERTER_2000W.continuousWatts,
          inverterSurgeMaxW: ITEMS.INVERTER_2000W.surgeWatts,
          ownedAppliances: {
            FRIDGE_12V_COMPRESSOR: true,
            LED_LIGHT_CIRCUIT: true,
            STARLINK_TERMINAL: true,
            EVAP_SWAMP_COOLER: true,
            PORTABLE_AC_UNIT: true,
            TV_MEDIA_SETUP: true,
            INDUCTION_HOTPLATE: true,
            CERAMIC_SPACE_HEATER: true,
            DEEP_AQUIFER_WELL: false,
          },
          activeAppliances: {
            FRIDGE_12V_COMPRESSOR: true,
            LED_LIGHT_CIRCUIT: false,
            STARLINK_TERMINAL: false,
            EVAP_SWAMP_COOLER: false,
            PORTABLE_AC_UNIT: false,
            TV_MEDIA_SETUP: false,
            INDUCTION_HOTPLATE: false,
            CERAMIC_SPACE_HEATER: true,
            DEEP_AQUIFER_WELL: false,
          },
          hasSolarTracker: true,
          telemetry: {
            solarNominalWatts: 1800,
            solarOutputWatts: 0,
            windOutputWatts: 0,
            totalGenerationWatts: 0,
            dcLoadWatts: 0,
            acLoadWatts: 0,
            inverterOverheadWatts: 0,
            totalDrawWatts: 0,
            netWatts: 0,
            thermalDeratingPct: 0,
            estimatedRuntimeHours: null,
          },
        }
      : {
          rooftopPanels200W: 1,
          groundPanels400W: 0,
          windTurbines400W: 0,
          batteryPacks: 1,
          batteryHealthPct: 100,
          batteryMaxWh: ITEMS.BATT_LIFEPO4_1280WH.nominalCapacityWh,
          batteryStoredWh: 960,
          bmsCutoffActive: false,
          bmsCutoffTrips: 0,
          inverterInstalled: true,
          inverterOn: true,
          inverterTripped: false,
          inverterTripReason: null,
          inverterContinuousMaxW: ITEMS.INVERTER_2000W.continuousWatts,
          inverterSurgeMaxW: ITEMS.INVERTER_2000W.surgeWatts,
          ownedAppliances: {
            FRIDGE_12V_COMPRESSOR: true,
            LED_LIGHT_CIRCUIT: true,
            STARLINK_TERMINAL: false,
            EVAP_SWAMP_COOLER: false,
            PORTABLE_AC_UNIT: false,
            TV_MEDIA_SETUP: false,
            INDUCTION_HOTPLATE: true,
            CERAMIC_SPACE_HEATER: false,
            DEEP_AQUIFER_WELL: false,
          },
          activeAppliances: {
            FRIDGE_12V_COMPRESSOR: true,
            LED_LIGHT_CIRCUIT: false,
            STARLINK_TERMINAL: false,
            EVAP_SWAMP_COOLER: false,
            PORTABLE_AC_UNIT: false,
            TV_MEDIA_SETUP: false,
            INDUCTION_HOTPLATE: false,
            CERAMIC_SPACE_HEATER: false,
            DEEP_AQUIFER_WELL: false,
          },
          hasSolarTracker: false,
          telemetry: {
            solarNominalWatts: 200,
            solarOutputWatts: 0,
            windOutputWatts: 0,
            totalGenerationWatts: 0,
            dcLoadWatts: 0,
            acLoadWatts: 0,
            inverterOverheadWatts: 0,
            totalDrawWatts: 0,
            netWatts: 0,
            thermalDeratingPct: 0,
            estimatedRuntimeHours: null,
          },
        },
    water: isPrologue
      ? {
          freshGal: 460,
          freshCapacityGal: ITEMS.RV_FRESH_TANK.capacityGallons + ITEMS.IBC_TOTE_275GAL.capacityGallons * 2,
          ibcTotesCount: 2,
          greyGal: 12,
          greyCapacityGal: 40,
          blackPct: 0,
          hasCompostingToilet: true,
          compostProgressDays: 8,
          hasGreywaterFilter: true,
          hasRainCatchment: true,
          hasRainCistern: false,
          hasDeepWell: false,
        }
      : {
          freshGal: 38,
          freshCapacityGal: ITEMS.RV_FRESH_TANK.capacityGallons,
          ibcTotesCount: 0,
          greyGal: 4,
          greyCapacityGal: 40,
          blackPct: 12,
          hasCompostingToilet: false,
          compostProgressDays: 0,
          hasGreywaterFilter: false,
          hasRainCatchment: false,
          hasRainCistern: false,
          hasDeepWell: false,
        },
    homestead: isPrologue
      ? {
          rvIntegrityPct: 100,
          vehicleFuelGal: 24,
          vehicleFuelMaxGal: 26,
          tireConditionPct: 100,
          hasThermalInsulation: true,
          hasShadeAwning: true,
          hasAllTerrainTires: true,
          hasEbikeCargoCart: false,
          gardenBeds: [
            { id: 'bed-1', cropId: 'DESERT_GREENS', moisturePct: 82, growthPct: 65, readyHarvests: 1, shaded: true },
            { id: 'bed-2', cropId: 'HEIRLOOM_TOMATOES', moisturePct: 78, growthPct: 50, readyHarvests: 0, shaded: true },
            { id: 'bed-3', cropId: 'MOJAVE_CHILI', moisturePct: 75, growthPct: 40, readyHarvests: 0, shaded: true },
          ],
          interiorDecor: [
            { slotId: 'wall-poster', label: 'Cabover Wall Art', itemId: null },
            { slotId: 'dinette-plant', label: 'Dinette Planter', itemId: null },
            { slotId: 'counter-decor', label: 'Galley Shelf', itemId: null },
          ],
        }
      : {
          rvIntegrityPct: 64,
          vehicleFuelGal: 7.5,
          vehicleFuelMaxGal: 26,
          tireConditionPct: 62,
          hasThermalInsulation: false,
          hasShadeAwning: false,
          hasAllTerrainTires: false,
          hasEbikeCargoCart: false,
          gardenBeds: [
            {
              id: 'bed-1',
              cropId: 'DESERT_GREENS',
              moisturePct: 62,
              growthPct: 35,
              readyHarvests: 0,
              shaded: true,
            },
          ],
          interiorDecor: [
            { slotId: 'wall-poster', label: 'Cabover Wall Art', itemId: null },
            { slotId: 'dinette-plant', label: 'Dinette Planter', itemId: null },
            { slotId: 'counter-decor', label: 'Galley Shelf', itemId: null },
          ],
        },
    player: {
      cashUsd: isPrologue ? 2400 : 1250,
      hydrationGal: 1.75,
      caloriesKcal: 2350,
      hygienePct: 85,
      restHours: 14.0,
      moralePct: 84,
      cabinFeverPct: 4,
      resilienceProgress: 0,
      isResilient: false,
      dehydrationZeroMinutes: 0,
      starvationZeroMinutes: 0,
      moraleZeroMinutes: 0,
      hypothermiaMinutes: 0,
      activeConditions: ['Well-Hydrated'],
      pantry: {
        burritos: isPrologue ? 4 : 2,
        beansAndRiceServings: isPrologue ? 8 : 4,
        fridgeWarmMinutes: 0,
        crops: {
          DESERT_GREENS: isPrologue ? 2 : 1,
          HEIRLOOM_TOMATOES: isPrologue ? 1 : 0,
          NOPALES_CACTUS: 0,
          MOJAVE_CHILI: 0,
        },
      },
      ownedLeisure: {
        novel: true,
        guitar: isPrologue,
      },
    },
    economy: {
      gigs: [],
      lastGigRotationDay: 1,
      totalEarnedUsd: 0,
      totalSpentUsd: 0,
      burritoStockRemaining: 6,
    },
    story: {
      startMode,
      prologueActive: isPrologue,
      prologueLesson1Done: false,
      prologueLesson2Done: false,
      prologueLesson3Done: false,
      prologueTestBenchActive: false,
      coopUnlocked: !isPrologue,
      primerUnlocked: true,
      nickiQuoteIndex: 0,
      expeditionStage: 0,
      clues: [],
      lastVisitedNeighbor: {
        ELENA: 0,
        KOJI: 0,
        MATEO: 0,
        SAMIRA: 0,
      },
    },
    quests: {
      tutorialEnabled: !isPrologue,
      records: createInitialTutorialRecords(),
      recentEvents: [],
    },
    eventLog: [],
  };

  baseState.environment.forecast = buildForecast(baseState.seasonIndex, baseState.dayInSeason, baseState.dayTotal);
  if (isPrologue && baseState.environment.forecast[2]) {
    baseState.environment.forecast[2].weather = 'MONSOON_RAIN';
  }
  baseState.economy.gigs = generateGigsForDay(1);
  return baseState;
}

/**
 * Transitions the player from Nicki Abdul's washed-out luxury compound
 * onto the Joshua Tree Co-Op parcel with the bare-bones 1998 project trailer.
 */
export function applyFloodSplitReset(state: SimState): void {
  state.phase = 'PLAYING';
  state.dayTotal = 4;
  state.dayInSeason = 4;
  state.minuteOfDay = 7 * 60;
  state.totalMinutes = 3 * 1440 + 7 * 60;
  state.lastDaySummary = null;

  state.avatar.scene = 'OUTSIDE';
  state.avatar.onRoof = false;
  state.avatar.x = 680;
  state.avatar.y = 485;
  state.avatar.activity = 'IDLE';

  state.environment.weather = 'CLEAR';
  state.environment.stormMinutesRemaining = 0;
  state.environment.forcedHeatwaveMinutes = 0;
  state.environment.panelDustPct = 24;
  state.environment.forecast = buildForecast(state.seasonIndex, state.dayInSeason, state.dayTotal);

  state.power = {
    rooftopPanels200W: 1,
    groundPanels400W: 0,
    windTurbines400W: 0,
    batteryPacks: 1,
    batteryHealthPct: 100,
    batteryMaxWh: ITEMS.BATT_LIFEPO4_1280WH.nominalCapacityWh,
    batteryStoredWh: 580,
    bmsCutoffActive: false,
    bmsCutoffTrips: 0,
    inverterInstalled: true,
    inverterOn: true,
    inverterTripped: false,
    inverterTripReason: null,
    inverterContinuousMaxW: ITEMS.INVERTER_2000W.continuousWatts,
    inverterSurgeMaxW: ITEMS.INVERTER_2000W.surgeWatts,
    ownedAppliances: {
      FRIDGE_12V_COMPRESSOR: true,
      LED_LIGHT_CIRCUIT: true,
      STARLINK_TERMINAL: false,
      EVAP_SWAMP_COOLER: false,
      PORTABLE_AC_UNIT: false,
      TV_MEDIA_SETUP: false,
      INDUCTION_HOTPLATE: true,
      CERAMIC_SPACE_HEATER: false,
      DEEP_AQUIFER_WELL: false,
    },
    activeAppliances: {
      FRIDGE_12V_COMPRESSOR: true,
      LED_LIGHT_CIRCUIT: false,
      STARLINK_TERMINAL: false,
      EVAP_SWAMP_COOLER: false,
      PORTABLE_AC_UNIT: false,
      TV_MEDIA_SETUP: false,
      INDUCTION_HOTPLATE: false,
      CERAMIC_SPACE_HEATER: false,
      DEEP_AQUIFER_WELL: false,
    },
    hasSolarTracker: false,
    telemetry: state.power.telemetry,
  };

  state.water = {
    freshGal: 24,
    freshCapacityGal: ITEMS.RV_FRESH_TANK.capacityGallons,
    ibcTotesCount: 0,
    greyGal: 2,
    greyCapacityGal: 40,
    blackPct: 10,
    hasCompostingToilet: false,
    compostProgressDays: 0,
    hasGreywaterFilter: false,
    hasRainCatchment: false,
    hasRainCistern: false,
    hasDeepWell: false,
  };

  state.homestead = {
    ...state.homestead,
    rvIntegrityPct: 64,
    vehicleFuelGal: 7.5,
    vehicleFuelMaxGal: 26,
    tireConditionPct: 62,
    hasThermalInsulation: false,
    hasShadeAwning: false,
    hasAllTerrainTires: false,
    hasEbikeCargoCart: false,
    gardenBeds: [
      {
        id: 'bed-1',
        cropId: 'DESERT_GREENS',
        moisturePct: 58,
        growthPct: 30,
        readyHarvests: 0,
        shaded: true,
      },
    ],
  };

  state.player.cashUsd = 450;
  state.player.hydrationGal = 1.5;
  state.player.caloriesKcal = 2150;
  state.player.hygienePct = 78;
  state.player.restHours = 12.0;
  state.player.moralePct = 72;
  state.player.cabinFeverPct = 6;
  state.player.pantry = {
    burritos: 2,
    beansAndRiceServings: 4,
    fridgeWarmMinutes: 0,
    crops: {
      DESERT_GREENS: 1,
      HEIRLOOM_TOMATOES: 0,
      NOPALES_CACTUS: 0,
      MOJAVE_CHILI: 0,
    },
  };
  state.player.ownedLeisure = {
    novel: true,
    guitar: false,
  };

  state.economy.gigs = generateGigsForDay(4);
  state.economy.lastGigRotationDay = 4;
  state.economy.burritoStockRemaining = 6;

  state.story.prologueActive = false;
  state.story.prologueTestBenchActive = false;
  state.story.coopUnlocked = false;
  state.story.primerUnlocked = true;
  state.story.expeditionStage = 0;
  state.story.clues = [];
  state.quests.tutorialEnabled = false;
  state.quests.records = createInitialTutorialRecords();
}

export function normalizeImportedState(candidate: SimState): SimState {
  if (!candidate.avatar) {
    candidate.avatar = {
      scene: 'OUTSIDE',
      onRoof: false,
      x: 680,
      y: 485,
      facing: 'right',
      isMoving: false,
      activity: 'IDLE',
      customization: { ...DEFAULT_AVATAR },
    };
  } else {
    if (!candidate.avatar.scene) candidate.avatar.scene = 'OUTSIDE';
    if (typeof candidate.avatar.onRoof !== 'boolean') candidate.avatar.onRoof = false;
  }
  if (!candidate.homestead.interiorDecor) {
    candidate.homestead.interiorDecor = [
      { slotId: 'wall-poster', label: 'Cabover Wall Art', itemId: null },
      { slotId: 'dinette-plant', label: 'Dinette Planter', itemId: null },
      { slotId: 'counter-decor', label: 'Galley Shelf', itemId: null },
    ];
  }
  if (!candidate.quests) {
    candidate.quests = { tutorialEnabled: true, records: createInitialTutorialRecords(), recentEvents: [] };
  } else if (!candidate.quests.records || candidate.quests.records.length !== TUTORIAL_QUESTS.length) {
    candidate.quests.records = createInitialTutorialRecords();
  }
  if (typeof candidate.player.moraleZeroMinutes !== 'number') {
    candidate.player.moraleZeroMinutes = 0;
  }
  if (typeof candidate.player.hypothermiaMinutes !== 'number') {
    candidate.player.hypothermiaMinutes = 0;
  }
  if (typeof candidate.player.pantry.fridgeWarmMinutes !== 'number') {
    candidate.player.pantry.fridgeWarmMinutes = 0;
  }
  if (typeof candidate.power.hasSolarTracker !== 'boolean') {
    candidate.power.hasSolarTracker = false;
  }
  if (typeof candidate.power.ownedAppliances.CERAMIC_SPACE_HEATER !== 'boolean') {
    candidate.power.ownedAppliances.CERAMIC_SPACE_HEATER = false;
  }
  if (typeof candidate.power.activeAppliances.CERAMIC_SPACE_HEATER !== 'boolean') {
    candidate.power.activeAppliances.CERAMIC_SPACE_HEATER = false;
  }
  if (typeof candidate.water.hasRainCistern !== 'boolean') {
    candidate.water.hasRainCistern = false;
  }
  if (typeof candidate.homestead.hasThermalInsulation !== 'boolean') {
    candidate.homestead.hasThermalInsulation = false;
  }
  if (typeof candidate.homestead.hasShadeAwning !== 'boolean') {
    candidate.homestead.hasShadeAwning = false;
  }
  if (typeof candidate.homestead.hasAllTerrainTires !== 'boolean') {
    candidate.homestead.hasAllTerrainTires = false;
  }
  if (typeof candidate.homestead.hasEbikeCargoCart !== 'boolean') {
    candidate.homestead.hasEbikeCargoCart = false;
  }
  if (typeof candidate.economy.burritoStockRemaining !== 'number') {
    candidate.economy.burritoStockRemaining = 6;
  }
  if (!candidate.story) {
    candidate.story = {
      startMode: 'COOP_SURVIVAL',
      prologueActive: false,
      prologueLesson1Done: false,
      prologueLesson2Done: false,
      prologueLesson3Done: false,
      prologueTestBenchActive: false,
      coopUnlocked: true,
      primerUnlocked: true,
      nickiQuoteIndex: 0,
      expeditionStage: 0,
      clues: [],
      lastVisitedNeighbor: { ELENA: 0, KOJI: 0, MATEO: 0, SAMIRA: 0 },
    };
  } else {
    if (!candidate.story.startMode) candidate.story.startMode = 'COOP_SURVIVAL';
    if (typeof candidate.story.prologueActive !== 'boolean') candidate.story.prologueActive = false;
    if (typeof candidate.story.prologueLesson1Done !== 'boolean') candidate.story.prologueLesson1Done = false;
    if (typeof candidate.story.prologueLesson2Done !== 'boolean') candidate.story.prologueLesson2Done = false;
    if (typeof candidate.story.prologueLesson3Done !== 'boolean') candidate.story.prologueLesson3Done = false;
    if (typeof candidate.story.prologueTestBenchActive !== 'boolean') candidate.story.prologueTestBenchActive = false;
    if (typeof candidate.story.coopUnlocked !== 'boolean') candidate.story.coopUnlocked = !candidate.story.prologueActive;
    if (typeof candidate.story.primerUnlocked !== 'boolean') candidate.story.primerUnlocked = true;
    if (typeof candidate.story.nickiQuoteIndex !== 'number') candidate.story.nickiQuoteIndex = 0;
  }
  return JSON.parse(JSON.stringify(candidate));
}
