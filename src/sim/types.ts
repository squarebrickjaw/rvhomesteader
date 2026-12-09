export type SeasonId = 'SPRING' | 'SUMMER' | 'FALL' | 'WINTER';
export type PlotTierId = 'TOWN_EDGE' | 'DEEP_MOJAVE';
export type WeatherType = 'CLEAR' | 'WIND_DUST' | 'MONSOON_RAIN' | 'COLD_RAIN';
export type StartMode = 'PROLOGUE' | 'COOP_SURVIVAL';
export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'DAY_SUMMARY' | 'DAY4_FLOOD_SPLIT' | 'MILESTONE_14' | 'GAME_OVER';

export type ApplianceId =
  | 'FRIDGE_12V_COMPRESSOR'
  | 'LED_LIGHT_CIRCUIT'
  | 'STARLINK_TERMINAL'
  | 'EVAP_SWAMP_COOLER'
  | 'PORTABLE_AC_UNIT'
  | 'TV_MEDIA_SETUP'
  | 'INDUCTION_HOTPLATE'
  | 'CERAMIC_SPACE_HEATER'
  | 'DEEP_AQUIFER_WELL';

export type CropId = 'DESERT_GREENS' | 'HEIRLOOM_TOMATOES' | 'NOPALES_CACTUS' | 'MOJAVE_CHILI';

export type NeighborId = 'ELENA' | 'KOJI' | 'MATEO' | 'SAMIRA';

export type HatStyle = 'SUN_HAT' | 'BEANIE' | 'BANDANA' | 'NONE';

export interface AvatarCustomization {
  name: string;
  skinTone: string;
  hairColor: string;
  jacketColor: string;
  hatStyle: HatStyle;
}

export type HomesteadScene = 'OUTSIDE' | 'INSIDE_RV';

export interface PlayerAvatarState {
  scene: HomesteadScene;
  onRoof: boolean;
  x: number;
  y: number;
  facing: 'up' | 'down' | 'left' | 'right';
  isMoving: boolean;
  activity: 'IDLE' | 'WALK' | 'GUITAR' | 'READ' | 'SLEEP';
  customization: AvatarCustomization;
}

export interface InteriorDecorSlot {
  slotId: string;
  label: string;
  itemId: string | null;
}

export interface ForecastDay {
  dayOffset: number;
  seasonId: SeasonId;
  dayInSeason: number;
  weather: WeatherType;
  tempMinF: number;
  tempMaxF: number;
  windMph: number;
  solarRatingPct: number;
}

export interface GardenBedState {
  id: string;
  cropId: CropId;
  moisturePct: number;
  growthPct: number;
  readyHarvests: number;
  shaded: boolean;
}

export interface CoOpGig {
  id: string;
  neighborId: NeighborId;
  title: string;
  description: string;
  neighborQuote: string;
  rewardUsd: number;
  requirementType: 'STARLINK_HOURS' | 'TOWN_ERRAND' | 'GARDEN_CROP' | 'INSTANT_REPAIR';
  progress: number;
  target: number;
  accepted: boolean;
  completed: boolean;
  expiresDay: number;
}

export interface LogEntry {
  id: string;
  dayTotal: number;
  seasonId: SeasonId;
  dayInSeason: number;
  timeStr: string;
  message: string;
  severity: 'info' | 'good' | 'warn' | 'alert';
}

export interface PowerTelemetry {
  solarNominalWatts: number;
  solarOutputWatts: number;
  windOutputWatts: number;
  totalGenerationWatts: number;
  dcLoadWatts: number;
  acLoadWatts: number;
  inverterOverheadWatts: number;
  totalDrawWatts: number;
  netWatts: number;
  thermalDeratingPct: number;
  estimatedRuntimeHours: number | null;
}

export interface DaySummarySnapshot {
  dayCompleted: number;
  seasonName: string;
  solarGeneratedWh: number;
  windGeneratedWh: number;
  energyConsumedWh: number;
  waterUsedGal: number;
  cashEarnedUsd: number;
  cashSpentUsd: number;
  harvestedCount: number;
  highlights: string[];
}

// Forward-compatible Quest / Tutorial hook structures
export type SimDomainEventType =
  | 'PANEL_CLEANED'
  | 'BED_WATERED'
  | 'CROP_HARVESTED'
  | 'CROP_PLANTED'
  | 'INVERTER_RESET'
  | 'INVERTER_TOGGLED'
  | 'APPLIANCE_TOGGLED'
  | 'WATER_DRUNK'
  | 'BATH_TAKEN'
  | 'REST_TAKEN'
  | 'LEISURE_DONE'
  | 'ITEM_PURCHASED'
  | 'CROP_SNACK_EATEN'
  | 'GIG_ACCEPTED'
  | 'GIG_COMPLETED'
  | 'TOWN_RUN_COMPLETED'
  | 'NEIGHBOR_VISITED'
  | 'EXPEDITION_COMPLETED'
  | 'NICKI_SPOKEN'
  | 'COOP_CONTACT'
  | 'WIND_INSPECTED'
  | 'SLEPT_TO_MORNING'
  | 'MEAL_COOKED';

export interface SimDomainEvent {
  type: SimDomainEventType;
  totalMinutes: number;
  payload?: Record<string, string | number | boolean>;
}

export interface QuestRecord {
  id: string;
  title: string;
  status: 'LOCKED' | 'ACTIVE' | 'COMPLETED';
  stepIndex: number;
  progress: number;
  target: number;
  rewardClaimed?: boolean;
}

export interface StoryClueRecord {
  id: string;
  stage: 1 | 2 | 3;
  title: string;
  detail: string;
  salvageSummary: string;
  foundDay: number;
}

export interface SimState {
  phase: GamePhase;
  plotTier: PlotTierId;
  totalMinutes: number;
  seasonIndex: number; // 0..3
  dayInSeason: number; // 1..28
  minuteOfDay: number; // 0..1439
  dayTotal: number; // 1..112+
  milestone14Shown: boolean;
  gameOverReason: string | null;

  avatar: PlayerAvatarState;
  lastDaySummary: DaySummarySnapshot | null;

  environment: {
    weather: WeatherType;
    forcedHeatwaveMinutes: number;
    stormMinutesRemaining: number;
    ambientTempF: number;
    interiorTempF: number;
    windSpeedMph: number;
    insolationWpm2: number;
    panelDustPct: number;
    forecast: ForecastDay[];
  };

  power: {
    rooftopPanels200W: number;
    groundPanels400W: number;
    windTurbines400W: number;
    batteryPacks: number;
    batteryHealthPct: number;
    batteryMaxWh: number;
    batteryStoredWh: number;
    bmsCutoffActive: boolean;
    bmsCutoffTrips: number;
    inverterInstalled: boolean;
    inverterOn: boolean;
    inverterTripped: boolean;
    inverterTripReason: string | null;
    inverterContinuousMaxW: number;
    inverterSurgeMaxW: number;
    ownedAppliances: Record<ApplianceId, boolean>;
    activeAppliances: Record<ApplianceId, boolean>;
    hasSolarTracker: boolean;
    telemetry: PowerTelemetry;
  };

  water: {
    freshGal: number;
    freshCapacityGal: number;
    ibcTotesCount: number;
    greyGal: number;
    greyCapacityGal: number;
    blackPct: number;
    hasCompostingToilet: boolean;
    compostProgressDays: number;
    hasGreywaterFilter: boolean;
    hasRainCatchment: boolean;
    hasRainCistern: boolean;
    hasDeepWell: boolean;
  };

  homestead: {
    rvIntegrityPct: number;
    vehicleFuelGal: number;
    vehicleFuelMaxGal: number;
    tireConditionPct: number;
    hasThermalInsulation: boolean;
    hasShadeAwning: boolean;
    hasAllTerrainTires: boolean;
    hasEbikeCargoCart: boolean;
    gardenBeds: GardenBedState[];
    interiorDecor: InteriorDecorSlot[];
  };

  player: {
    cashUsd: number;
    hydrationGal: number;
    caloriesKcal: number;
    hygienePct: number;
    restHours: number;
    moralePct: number;
    cabinFeverPct: number;
    resilienceProgress: number; // 0..1
    isResilient: boolean;
    dehydrationZeroMinutes: number;
    starvationZeroMinutes: number;
    moraleZeroMinutes: number;
    hypothermiaMinutes: number;
    activeConditions: string[];
    pantry: {
      burritos: number;
      beansAndRiceServings: number;
      fridgeWarmMinutes: number;
      crops: Record<CropId, number>;
    };
    ownedLeisure: {
      novel: boolean;
      guitar: boolean;
    };
  };

  economy: {
    gigs: CoOpGig[];
    lastGigRotationDay: number;
    totalEarnedUsd: number;
    totalSpentUsd: number;
    burritoStockRemaining: number;
    lastFuelRationDay?: number;
  };

  story: {
    startMode: StartMode;
    prologueActive: boolean;
    prologueLesson1Done: boolean;
    prologueLesson2Done: boolean;
    prologueLesson3Done: boolean;
    prologueTestBenchActive: boolean;
    coopUnlocked: boolean;
    primerUnlocked: boolean;
    nickiQuoteIndex: number;
    expeditionStage: 0 | 1 | 2 | 3;
    clues: StoryClueRecord[];
    lastVisitedNeighbor: Record<NeighborId, number>;
  };

  // Dormant quest state branch ready for next round's tutorial loop
  quests: {
    tutorialEnabled: boolean;
    records: QuestRecord[];
    recentEvents: SimDomainEvent[];
  };

  eventLog: LogEntry[];
}

export interface ActionResult {
  ok: boolean;
  message: string;
  soundHint?: 'click' | 'success' | 'water' | 'warn' | 'trip' | 'cash' | 'guitar' | 'harvest' | 'engine' | 'ebike' | 'dawn';
  popupText?: string;
}
