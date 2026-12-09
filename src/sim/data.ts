import type {
  AvatarCustomization,
  CropId,
  NeighborId,
  PlotTierId,
  SeasonId,
  WeatherType,
} from './types';

export const BALANCE = {
  time: {
    minutesPerTick: 1,
    ticksPerSecondDefault: 1,
    hoursPerDay: 24,
    daysPerSeason: 28,
    seasonsPerYear: 4,
  },
  player: {
    maxHydrationGal: 2.0,
    hydrationDrainPerMinuteBase: 0.0006,
    heatHydrationMultiplier: 2.25,
    maxCaloriesKcal: 3000,
    calorieDrainPerMinuteBase: 1.38,
    maxHygiene: 100,
    hygieneDrainPerMinute: 0.035,
    maxMorale: 100,
    moraleBaseDrainPerMinute: 0.015,
    maxRestHours: 16.0,
    restDrainPerMinute: 0.011,
  },
  homestead: {
    rvBaseIntegrity: 100,
    rvIntegrityDegradePerDay: 0.45,
    dustAccumulationPerHourBase: 0.08,
    dustPerStormEvent: 25.0,
    greywaterRecoveryRatio: 0.75,
  },
  inverter: {
    surgeMaxDurationSeconds: 5,
    efficiencyLossPercentage: 10.0,
  },
} as const;

export const DEFAULT_AVATAR: AvatarCustomization = {
  name: 'Rowan',
  skinTone: '#D9A57C',
  hairColor: '#4A3222',
  jacketColor: '#C85A32',
  hatStyle: 'SUN_HAT',
};

export const AVATAR_PRESETS = {
  skinTones: ['#F2C9AC', '#D9A57C', '#B67B52', '#7C4B32'],
  hairColors: ['#2C241E', '#4A3222', '#9C522B', '#D9B166', '#6E7A73'],
  jacketColors: ['#C85A32', '#3A7D5C', '#3B6E8C', '#B47B38', '#7A4E6D'],
};

export interface SeasonConfig {
  id: SeasonId;
  name: string;
  shortName: string;
  quarter: number;
  tempCurveFahrenheit: { min: number; max: number };
  solarWindowHours: { sunrise: number; sunset: number };
  peakInsolationWpm2: number;
  ambientWindSpeedMph: number;
  weatherProbabilities: Record<WeatherType, number>;
  ambientDustSeverity: number;
}

export const SEASON_ORDER: SeasonId[] = ['SPRING', 'SUMMER', 'FALL', 'WINTER'];

export const SEASONS: Record<SeasonId, SeasonConfig> = {
  SPRING: {
    id: 'SPRING',
    name: 'Spring (The High Winds)',
    shortName: 'Spring',
    quarter: 1,
    tempCurveFahrenheit: { min: 46, max: 78 },
    solarWindowHours: { sunrise: 6.2, sunset: 18.8 },
    peakInsolationWpm2: 880,
    ambientWindSpeedMph: 16.5,
    weatherProbabilities: { CLEAR: 0.65, WIND_DUST: 0.28, MONSOON_RAIN: 0.07, COLD_RAIN: 0 },
    ambientDustSeverity: 1.4,
  },
  SUMMER: {
    id: 'SUMMER',
    name: 'Summer (The Scorched Earth)',
    shortName: 'Summer',
    quarter: 2,
    tempCurveFahrenheit: { min: 74, max: 108 },
    solarWindowHours: { sunrise: 5.5, sunset: 20.0 },
    peakInsolationWpm2: 1050,
    ambientWindSpeedMph: 7.2,
    weatherProbabilities: { CLEAR: 0.78, WIND_DUST: 0.12, MONSOON_RAIN: 0.1, COLD_RAIN: 0 },
    ambientDustSeverity: 0.8,
  },
  FALL: {
    id: 'FALL',
    name: 'Fall (The Golden Sun)',
    shortName: 'Fall',
    quarter: 3,
    tempCurveFahrenheit: { min: 52, max: 82 },
    solarWindowHours: { sunrise: 6.5, sunset: 18.2 },
    peakInsolationWpm2: 920,
    ambientWindSpeedMph: 9.8,
    weatherProbabilities: { CLEAR: 0.82, WIND_DUST: 0.14, MONSOON_RAIN: 0.04, COLD_RAIN: 0 },
    ambientDustSeverity: 1.0,
  },
  WINTER: {
    id: 'WINTER',
    name: 'Winter (The Freezing Nights)',
    shortName: 'Winter',
    quarter: 4,
    tempCurveFahrenheit: { min: 28, max: 58 },
    solarWindowHours: { sunrise: 7.1, sunset: 16.9 },
    peakInsolationWpm2: 680,
    ambientWindSpeedMph: 12.0,
    weatherProbabilities: { CLEAR: 0.7, WIND_DUST: 0.18, MONSOON_RAIN: 0, COLD_RAIN: 0.12 },
    ambientDustSeverity: 0.6,
  },
};

export interface PlotTierConfig {
  id: PlotTierId;
  name: string;
  subtitle: string;
  description: string;
  dailyLeaseUsd: number;
  townTripFuelGal: number;
  townTripWearPct: number;
  townTripMinutes: number;
  dustMultiplier: number;
}

export const PLOT_TIERS: Record<PlotTierId, PlotTierConfig> = {
  TOWN_EDGE: {
    id: 'TOWN_EDGE',
    name: 'Tier A · Morongo Basin Edge',
    subtitle: 'Near Town Amenities',
    description:
      'Close to Joshua Tree Co-Op and municipal water taps. Low transit fuel and chassis wear, balanced by an $18/day land lease.',
    dailyLeaseUsd: 18,
    townTripFuelGal: 1.2,
    townTripWearPct: 2,
    townTripMinutes: 25,
    dustMultiplier: 1.0,
  },
  DEEP_MOJAVE: {
    id: 'DEEP_MOJAVE',
    name: 'Tier B · Deep Mojave Boundary',
    subtitle: 'Remote Off-Grid Parcel',
    description:
      'Zero land lease friction under open desert skies, but harsher dust storms and heavy washboard roads to town.',
    dailyLeaseUsd: 0,
    townTripFuelGal: 3.8,
    townTripWearPct: 6,
    townTripMinutes: 75,
    dustMultiplier: 1.45,
  },
};

export interface CropConfig {
  id: CropId;
  name: string;
  shortName: string;
  growthPerDayPct: number;
  evapMultiplier: number;
  sellValueUsd: number;
  snackKcal: number;
  snackMorale: number;
  leafColor: string;
  accentColor: string;
}

export const CROPS: Record<CropId, CropConfig> = {
  DESERT_GREENS: {
    id: 'DESERT_GREENS',
    name: 'Desert Greens & Arugula',
    shortName: 'Greens',
    growthPerDayPct: 55,
    evapMultiplier: 1.0,
    sellValueUsd: 18,
    snackKcal: 260,
    snackMorale: 8,
    leafColor: '#3A7D5C',
    accentColor: '#A3E635',
  },
  HEIRLOOM_TOMATOES: {
    id: 'HEIRLOOM_TOMATOES',
    name: 'Heirloom Desert Tomatoes',
    shortName: 'Tomatoes',
    growthPerDayPct: 40,
    evapMultiplier: 1.15,
    sellValueUsd: 26,
    snackKcal: 310,
    snackMorale: 11,
    leafColor: '#2F6F4E',
    accentColor: '#DC2626',
  },
  NOPALES_CACTUS: {
    id: 'NOPALES_CACTUS',
    name: 'Tender Nopales Pads',
    shortName: 'Nopales',
    growthPerDayPct: 45,
    evapMultiplier: 0.55,
    sellValueUsd: 22,
    snackKcal: 290,
    snackMorale: 7,
    leafColor: '#4D7C5B',
    accentColor: '#F59E0B',
  },
  MOJAVE_CHILI: {
    id: 'MOJAVE_CHILI',
    name: 'Sun-Cured Mojave Chili',
    shortName: 'Chili',
    growthPerDayPct: 38,
    evapMultiplier: 0.85,
    sellValueUsd: 32,
    snackKcal: 240,
    snackMorale: 9,
    leafColor: '#3F6E4A',
    accentColor: '#EA580C',
  },
};

export interface NeighborProfile {
  id: NeighborId;
  name: string;
  role: string;
  palette: { bg: string; skin: string; hair: string; shirt: string; accent: string };
}

export const NEIGHBORS: Record<NeighborId, NeighborProfile> = {
  ELENA: {
    id: 'ELENA',
    name: 'Elena Vance',
    role: 'Basin Roastery & Cafe',
    palette: { bg: '#FCE8D5', skin: '#C78A62', hair: '#2C241E', shirt: '#C85A32', accent: '#F59E0B' },
  },
  KOJI: {
    id: 'KOJI',
    name: 'Koji Takahashi',
    role: 'Mojave Weather Station',
    palette: { bg: '#E3EFE9', skin: '#E5B897', hair: '#1F2937', shirt: '#3A7D5C', accent: '#38BDF8' },
  },
  MATEO: {
    id: 'MATEO',
    name: 'Mateo Reyes',
    role: 'Co-Op Solar Tinkerer',
    palette: { bg: '#EFE6D8', skin: '#B5744B', hair: '#3B281E', shirt: '#475569', accent: '#D97706' },
  },
  SAMIRA: {
    id: 'SAMIRA',
    name: 'Samira Patel',
    role: 'High Desert Botanist',
    palette: { bg: '#E8F0E2', skin: '#9D623F', hair: '#1E1B18', shirt: '#6B7E5E', accent: '#E11D48' },
  },
};

export const ITEMS = {
  SOLAR_200W_ROOFTOP: {
    id: 'SOLAR_200W_ROOFTOP',
    name: '200W Rigid Mono Solar Panel',
    category: 'POWER_GENERATION',
    costUsd: 250,
    nominalWatts: 200,
    isSurgeCapable: false,
    weightLbs: 26,
    degradeRatePerYear: 0.01,
  },
  SOLAR_400W_GROUND: {
    id: 'SOLAR_400W_GROUND',
    name: '400W Bifacial Ground Array',
    category: 'POWER_GENERATION',
    costUsd: 480,
    nominalWatts: 400,
    isSurgeCapable: false,
    weightLbs: 52,
    degradeRatePerYear: 0.008,
  },
  WIND_400W_TURBINE: {
    id: 'WIND_400W_TURBINE',
    name: '400W High-Desert Wind Turbine',
    category: 'POWER_GENERATION',
    costUsd: 420,
    cutInSpeedMph: 6.0,
    ratedSpeedMph: 24.0,
    nominalWatts: 400,
  },
  BATT_LIFEPO4_1280WH: {
    id: 'BATT_LIFEPO4_1280WH',
    name: '1,280Wh LiFePO4 Battery Pack',
    category: 'STORAGE',
    costUsd: 450,
    nominalCapacityWh: 1280,
    usableDoDRatio: 0.9,
    continuousDischargeLimitA: 100,
  },
  INVERTER_2000W: {
    id: 'INVERTER_2000W',
    name: '2,000W Pure Sine Wave Inverter',
    category: 'ELECTRICAL',
    costUsd: 320,
    continuousWatts: 2000,
    surgeWatts: 4000,
    idleConsumptionW: 15,
  },
  DUAL_AXIS_SOLAR_TRACKER: {
    id: 'DUAL_AXIS_SOLAR_TRACKER',
    name: 'Dual-Axis Solar Tracker',
    category: 'POWER_GENERATION',
    costUsd: 850,
    yieldMultiplierBonus: 0.25,
  },
  FRIDGE_12V_COMPRESSOR: {
    id: 'FRIDGE_12V_COMPRESSOR',
    name: '12V RV Compressor Refrigerator',
    category: 'APPLIANCE',
    costUsd: 580,
    continuousWatts: 45,
    surgeWatts: 65,
    isDcNative: true,
    activeDutyCycle: 0.4,
  },
  LED_LIGHT_CIRCUIT: {
    id: 'LED_LIGHT_CIRCUIT',
    name: 'Low-Voltage LED Strip Network',
    category: 'APPLIANCE',
    costUsd: 45,
    continuousWatts: 10,
    surgeWatts: 10,
    isDcNative: true,
  },
  STARLINK_TERMINAL: {
    id: 'STARLINK_TERMINAL',
    name: 'Basin Emergency Mesh Dish',
    category: 'APPLIANCE',
    costUsd: 599,
    continuousWatts: 75,
    surgeWatts: 110,
    isDcNative: false,
    moralePerHourGain: 12,
  },
  EVAP_SWAMP_COOLER: {
    id: 'EVAP_SWAMP_COOLER',
    name: '12V High-Desert Evaporative Cooler',
    category: 'APPLIANCE',
    costUsd: 190,
    continuousWatts: 85,
    surgeWatts: 100,
    isDcNative: true,
    waterConsumptionGalPerHour: 0.75,
    coolingDeltaFahrenheitMax: 18,
  },
  PORTABLE_AC_UNIT: {
    id: 'PORTABLE_AC_UNIT',
    name: '8,000 BTU Inverter AC Unit',
    category: 'APPLIANCE',
    costUsd: 420,
    continuousWatts: 950,
    surgeWatts: 1100,
    isDcNative: false,
    coolingDeltaFahrenheitMax: 30,
  },
  INDUCTION_HOTPLATE: {
    id: 'INDUCTION_HOTPLATE',
    name: '1,200W Induction Cooktop',
    category: 'APPLIANCE',
    costUsd: 110,
    continuousWatts: 1200,
    surgeWatts: 1400,
    isDcNative: false,
  },
  CERAMIC_SPACE_HEATER: {
    id: 'CERAMIC_SPACE_HEATER',
    name: '600W Ceramic RV Space Heater',
    category: 'APPLIANCE',
    costUsd: 95,
    continuousWatts: 600,
    surgeWatts: 700,
    isDcNative: false,
    heatingDeltaFahrenheitMax: 24,
    targetTempF: 72,
  },
  THERMAL_WINDOW_QUILTS: {
    id: 'THERMAL_WINDOW_QUILTS',
    name: 'Thermal Reflective Window Quilts',
    category: 'RV_UPGRADE',
    costUsd: 140,
    heatReductionF: 7,
    coldRetentionF: 13,
  },
  SHADE_AWNING_KIT: {
    id: 'SHADE_AWNING_KIT',
    name: 'Desert Shade Awning & Pergola',
    category: 'RV_UPGRADE',
    costUsd: 340,
    heatReductionF: 5,
    gardenEvapReduction: 0.2,
  },
  ALL_TERRAIN_TIRES: {
    id: 'ALL_TERRAIN_TIRES',
    name: 'All-Terrain Radial Tire Set',
    category: 'RV_UPGRADE',
    costUsd: 180,
    wearMultiplier: 0.5,
  },
  EBIKE_CARGO_CART: {
    id: 'EBIKE_CARGO_CART',
    name: 'Solar E-Bike & Haul Cart',
    category: 'TRAVERSAL',
    costUsd: 360,
    neighborWhCost: 140,
    basinRunWhCost: 240,
    maxWaterGal: 25,
  },
  TV_MEDIA_SETUP: {
    id: 'TV_MEDIA_SETUP',
    name: '32-Inch LCD TV & VHS Tape Deck',
    category: 'LEISURE_ELECTRIC',
    costUsd: 200,
    continuousWatts: 120,
    surgeWatts: 140,
    isDcNative: false,
    durationHours: 1.0,
    moraleYieldTotal: 20,
    resilienceProgressIncrement: 0.0,
  },
  RV_FRESH_TANK: {
    id: 'RV_FRESH_TANK',
    name: '50-Gallon RV Onboard Fresh Tank',
    category: 'WATER_STORAGE',
    costUsd: 0,
    capacityGallons: 50,
  },
  IBC_TOTE_275GAL: {
    id: 'IBC_TOTE_275GAL',
    name: '275-Gallon Reconditioned IBC Tote',
    category: 'WATER_STORAGE',
    costUsd: 180,
    capacityGallons: 275,
  },
  RAIN_GUTTER_KIT: {
    id: 'RAIN_GUTTER_KIT',
    name: 'RV Awning Rain Catchment Kit',
    category: 'WATER_INFRA',
    costUsd: 220,
    collectionEfficiency: 0.85,
  },
  RAIN_CISTERN_550GAL: {
    id: 'RAIN_CISTERN_550GAL',
    name: '550-Gal Buried Rain Cistern',
    category: 'WATER_STORAGE',
    costUsd: 520,
    capacityGallons: 550,
  },
  GREYWATER_FILTER: {
    id: 'GREYWATER_FILTER',
    name: 'Sand/Biochar Greywater Filter',
    category: 'WATER_INFRA',
    costUsd: 150,
    dailyFlowCapGal: 40,
  },
  COMPOSTING_TOILET: {
    id: 'COMPOSTING_TOILET',
    name: 'Dual-Chamber Composting Toilet',
    category: 'WATER_INFRA',
    costUsd: 380,
    cycleDays: 14,
  },
  WICKING_GARDEN_BED: {
    id: 'WICKING_GARDEN_BED',
    name: 'Shaded Wicking Desert Garden Bed',
    category: 'AGRICULTURE',
    costUsd: 140,
  },
  TOWN_WATER_FILL: {
    id: 'TOWN_WATER_FILL',
    name: 'Town Bulk Municipal Water (50 Gal)',
    category: 'LOGISTICS',
    costUsd: 15,
    volumeGallons: 50,
    fuelCostGal: 2.5,
    vehicleWearIntegrityCost: 4,
  },
  WATER_TRUCK_DELIVERY: {
    id: 'WATER_TRUCK_DELIVERY',
    name: 'Commercial Water Delivery (250 Gal)',
    category: 'LOGISTICS',
    costUsd: 160,
    volumeGallons: 250,
    fuelCostGal: 0,
    vehicleWearIntegrityCost: 0,
  },
  DEEP_AQUIFER_WELL: {
    id: 'DEEP_AQUIFER_WELL',
    name: '450ft Drilled Well + Submersible Pump',
    category: 'LOGISTICS_ENDGAME',
    costUsd: 38000,
    continuousWatts: 800,
    surgeWatts: 2400,
    isDcNative: false,
    unlimitedSupply: true,
  },
  EMERGENCY_FUEL_CANISTER: {
    id: 'EMERGENCY_FUEL_CANISTER',
    name: '5-Gal Co-Op Fuel Canister Drop-Off',
    category: 'LOGISTICS',
    costUsd: 38,
    volumeGallons: 5,
  },
  GAS_STATION_BURRITO: {
    id: 'GAS_STATION_BURRITO',
    name: 'Gas Station Frozen Bean Burrito',
    category: 'FOOD',
    costUsd: 12,
    calorieYieldKcal: 720,
    moraleBoost: 8,
    hygienePenalty: 5,
    prepTimeMinutes: 2,
  },
  COOP_BEANS_AND_RICE: {
    id: 'COOP_BEANS_AND_RICE',
    name: 'Bulk Organic Pinto Beans & Brown Rice',
    category: 'FOOD',
    costUsd: 25,
    servingsCount: 10,
    calorieYieldKcal: 650,
    waterRequiredGalPerServing: 0.2,
    stoveTimeMinutesPerServing: 12,
    moraleBoost: 5,
  },
  PAPERBACK_NOVEL: {
    id: 'PAPERBACK_NOVEL',
    name: 'Paperback Western Fiction',
    category: 'LEISURE_ANALOG',
    costUsd: 10,
    wattageConsumption: 0,
    durationHours: 2.0,
    moraleYieldTotal: 18,
    resilienceProgressIncrement: 0.15,
  },
  ACOUSTIC_GUITAR: {
    id: 'ACOUSTIC_GUITAR',
    name: 'Used Dreadnought Acoustic Guitar',
    category: 'LEISURE_ANALOG',
    costUsd: 120,
    wattageConsumption: 0,
    durationHours: 1.5,
    moraleYieldTotal: 22,
    resilienceProgressIncrement: 0.25,
  },
} as const;

export interface ExpeditionConfig {
  stage: 1 | 2 | 3;
  id: string;
  title: string;
  routeSubtitle: string;
  fuelCostGal: number;
  wearIntegrityPct: number;
  wearTirePct: number;
  durationMinutes: number;
  minIntegrityPct: number;
  minTirePct: number;
  clueTitle: string;
  clueDetail: string;
  salvageSummary: string;
}

export const EXPEDITIONS: ExpeditionConfig[] = [
  {
    stage: 1,
    id: 'EXP_1_OUTER_WASH',
    title: '01. Outer Arroyo & Compound Gate',
    routeSubtitle: 'Follow flash-flood mudlines up toward Nicki’s lower road',
    fuelCostGal: 3.0,
    wearIntegrityPct: 5,
    wearTirePct: 8,
    durationMinutes: 90,
    minIntegrityPct: 50,
    minTirePct: 45,
    clueTitle: 'Brass Mail Gate & Project Trailer Stencil',
    clueDetail:
      'Mudlines buried the main drive six feet deep, but fresh tire tracks fork southeast before the washout. On the gatepost hangs an unburned stencil: "N.A. Desert Housing — Restored Trailers for Families."',
    salvageSummary: '+1× 200W Rooftop Solar Panel, +2 Beans & Rice servings, +$95 Co-Op parts',
  },
  {
    stage: 2,
    id: 'EXP_2_SWITCHGEAR_TERRACE',
    title: '02. Flooded Switchgear Terrace',
    routeSubtitle: 'Scout the smashed luxury solar shed above the canyon bend',
    fuelCostGal: 4.5,
    wearIntegrityPct: 7,
    wearTirePct: 10,
    durationMinutes: 120,
    minIntegrityPct: 72,
    minTirePct: 65,
    clueTitle: '1986 Studio Master Reel & Ridge Sketch',
    clueDetail:
      'Beneath snapped solar racking, a waterproof Pelican case holds Nicki Abdul’s 1986 analog tour cassette and a grease-pencil topo sketch pointing uphill—meaning she packed out on foot alive before the surge.',
    salvageSummary: '+1× 1,280Wh LiFePO4 Pack (70% charged) & +15% Trailer Integrity timber',
  },
  {
    stage: 3,
    id: 'EXP_3_ALKALI_OVERLOOK',
    title: '03. Upper Arroyo Ridge Beacon',
    routeSubtitle: 'Push the truck into deep boulder terrain to trace Nicki’s uphill path',
    fuelCostGal: 6.0,
    wearIntegrityPct: 9,
    wearTirePct: 14,
    durationMinutes: 150,
    minIntegrityPct: 80,
    minTirePct: 78,
    clueTitle: 'Blinking Ham Beacon & Seed Cache',
    clueDetail:
      'A pocket solar repeater still pulses on a ridge cairn beside a waterproof note: "Trailer families first. Heading across Old Alkali Wells—keep the grid lit. — N." Nicki survived the collapse and kept moving.',
    salvageSummary: '+1× 400W Ground Solar Array, +1× Shaded Chili Garden Bed & +4 gal siphoned gas',
  },
];

