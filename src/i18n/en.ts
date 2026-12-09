/**
 * ============================================================================
 * WRITER & TRANSLATION STRING CATALOG (ENGLISH BASELINE)
 * ============================================================================
 * Zero DOM dependencies so SimCore (Godot-portable), React UI, and the Live
 * Writer Studio all share one canonical dictionary with runtime override support.
 */

export const EN_COPY = {
  app: {
    brandTitle: 'Joshua Tree RV Homestead',
    brandShort: 'Joshua Tree Homestead',
    tagline: 'High Desert Off-Grid Homestead · 14-Day Slice to 112-Day Year',
    subtitle:
      'Interview off-grid legend Nicki Abdul through a 3-day solar masterclass—then haul her half-restored 1998 trailer into the Joshua Tree Co-Op after the Long Blackout flood.',
    saveError: 'Could not read saved run from browser storage.',
    invalidJson: 'Invalid JSON format.',
    clearedSave: 'Cleared browser localStorage save.',
  },

  setup: {
    sectionAvatar: '1. Customize Homesteader / Journalist',
    sectionParcel: '2. Choose Desert Parcel',
    sectionSeason: '3. Starting Season & Story Mode',
    nameLabel: 'Name',
    hatLabel: 'Hat & Style',
    skinLabel: 'Skin Tone',
    hairLabel: 'Hair Color',
    jacketLabel: 'Jacket Color',
    hats: {
      SUN_HAT: 'Sun Hat',
      BEANIE: 'Beanie',
      BANDANA: 'Bandana',
      NONE: 'No Hat',
    },
    startModeLabel: 'Opening Chapter',
    modePrologueTitle: '3-Day Nicki Prologue',
    modePrologueDesc: 'Start at Nicki Abdul’s luxury solar compound (Days 1–3) -> Day 4 Flood Split.',
    modeSurvivalTitle: 'Direct Co-Op Survival',
    modeSurvivalDesc: 'Skip prologue & begin directly on your bare-bones Joshua Tree Co-Op parcel.',
    controlsSummary: 'Controls: Click or A/D Walk · W/S Ladder · Space Use · F Crops · P Pause · 1/2/3 Speed',
    leaseTag: '${usd}/day lease',
    noLeaseTag: 'No lease',
    townRunPreview: 'Town run: {fuel}g fuel · -{wear}% wear · {mins}m',
    peakInsolation: '{watts} W/m² peak',
    startButton: 'Start Homestead',
    resumeButton: 'Resume Saved Run',
    importToggle: 'Import Save JSON',
    importPlaceholder: 'Paste Godot-compatible SimCore JSON snapshot here...',
    importLoadButton: 'Load JSON State',
    writerPortalLink: 'Writer Studio',
  },

  telemetry: {
    cash: 'Cash',
    pause: 'Pause',
    monitorToggle: 'Monitor',
    actionToggle: 'Quests & Act',
    qaToggle: 'QA',
    writerToggle: 'Writer',
    pausedActionBlocked: 'Clock is paused — press P or 1x/2x/3x speed to act (or toggle QA Pause Bypass).',
    alarms: {
      inverterTripped: 'Inverter Tripped',
      bmsCutoff: 'Battery Cutoff',
      waterLow: 'Water Low',
      heatStress: 'Heat Stress',
      cabinCold: 'Cabin Cold',
      fridgeWarm: 'Fridge Warm',
      tiresWorn: 'Tires Worn',
    },
  },

  monitor: {
    title: 'System Monitor',
    tabLive: 'Live',
    tabLog: 'Log',
    allNominal: 'All Homestead Systems Nominal',
    powerHeading: 'Power ({packs}× LiFePO4)',
    genLabel: 'Gen',
    solarBreakdown: 'Solar +{watts}W',
    windBreakdown: 'Wind +{watts}W',
    drawLabel: 'Draw',
    netLabel: 'Net',
    waterGardenHeading: 'Water & Garden',
    vitalsSuffix: 'Vitals',
    hydration: 'Hydration',
    calories: 'Calories',
    hygiene: 'Hygiene',
    rest: 'Rest',
    morale: 'Morale',
    statusLabel: 'Status:',
    statusSteady: 'Steady Baseline',
    pantry: 'Pantry',
    rvLabel: 'Trailer',
    tomorrow: 'Tomorrow',
    forecastTitle: '3-Day Forecast',
    logTitle: 'Homestead Log',
    alerts: {
      inverterTripped: 'Inverter Tripped (Reset at Pedestal/Wall)',
      bmsCutoff: 'Battery BMS Cutoff (<10% SOC)',
      waterLow: 'Water Low ({gal}g)',
      cabinHeat: 'Cabin Heat ({temp}°F)',
      cabinCold: 'Cabin Cold ({temp}°F)',
      fridgeWarm: 'Fridge Warm (Perishables at Risk)',
      tiresWorn: 'Trailer Tires Worn ({pct}% — Blowout Risk)',
      solarDusty: 'Solar Dusty ({dust}%)',
      dehydrated: 'Dehydrated (Drink Water)',
      hungry: 'Hungry (Cook at Galley)',
    },
  },

  actionTablet: {
    tabQuests: 'Field Guide',
    tabPrologue: 'Nicki Brief',
    tabStationFallback: 'Station Panel',
    qaQuestLoopHeader: 'Mojave Field Guide ({done}/{total})',
    replayLoop: 'Replay Guide',
    stepMeta: 'Tip {step} · From {neighbor} · Any order',
    expectedPrefix: 'Field Note:',
    replayNote: 'Guide replayed',
    rewardPrefix: 'Co-Op Stipend: {summary}',
    nextStepBadge: 'Next Active Step',
    prologueNextStepBadge: 'Evening Prep · Bunk After 17:00',
    prologueRestTitle: 'Day {day} Exercise Complete — Prep for Dusk',
    prologueRestBody:
      'Explore the compound, inspect the turbine, or rest at the Cabover Bunk (Power Nap 1–8h or 20x speed). Night sleep opens at 17:00.',
    completedGroupLabel: 'Completed Steps ({count}/{total})',
    openPrimerBtn: 'Read Off-Grid Science Primer',
    openLessonBtn: 'Open Primer Lesson',
    coopPreContactTitle: 'Joshua Tree Co-Op Welcome Post',
    coopPreContactBody:
      'Nicki radioed the Co-Op at 05:50 AM to sign her reserved Parcel 4 staging pad over to you as you hauled her 1998 trailer out of the washout. Walk west to the Co-Op Post to meet Elena & Mateo—that unlocks Neighbor Gigs, the Parts Catalog, and your Field Guide.',
    coopPreContactBtn: 'Walk to Co-Op Post',
    toggleGigsExpand: 'Co-Op Neighbor Gigs ({count})',
    allVerifiedTitle: 'Mojave Field Guide Complete!',
    allVerifiedBody:
      'Every off-grid system on your parcel is up and running. Keep checking the Co-Op Notice Board for seasonal neighbor requests.',
    coopHeading: 'Co-Op Neighbor Dialogue & Gigs',
    helpOut: 'Help Out',
    accept: 'Accept',
    done: 'Done',
    noStationTitle: 'No World Station Active',
    noStationBody:
      'Walk up to any structure on your desert parcel or inside the trailer and press Space (or click it) to operate it here while keeping your Monitor visible on the left.',
    stationDirectory: 'Walk To Station',
    openAction: 'Walk',
    stationLabels: {
      POWER_PANEL: 'Breaker Panel',
      MAILBOX: 'Co-Op & Catalog',
      RV_CAB: 'Pickup & Travel',
      KITCHEN: 'Galley Kitchen',
      SLEEP: 'Cabover Bunk',
      LEISURE: 'Leisure Nook',
      GARDEN: 'Wicking Bed',
    },
    directoryOutside: {
      MAILBOX_NAME: 'Co-Op Mailbox & Catalog',
      MAILBOX_DESC: 'Accept gigs & order gear',
      RV_CAB_NAME: 'Pickup Cab & Travel',
      RV_CAB_DESC: 'Visit neighbors, Co-Op hauls & expeditions',
      POWER_PANEL_NAME: 'Power Pedestal',
      POWER_PANEL_DESC: 'Inverter & appliance switches',
      WIND_TURBINE_NAME: '400W Desert Wind Turbine',
      WIND_TURBINE_DESC: 'Inspect rotor speed & wind watts',
      GARDEN_NAME: 'Wicking Garden Bed',
      GARDEN_DESC: 'Water, harvest & swap crops',
    },
    directoryInside: {
      POWER_PANEL_NAME: 'Trailer Breaker Wall',
      POWER_PANEL_DESC: 'Inverter & appliance switches',
      SLEEP_NAME: 'Cabover Bunk',
      SLEEP_DESC: 'Power nap or Sleep Until Dawn',
      KITCHEN_NAME: 'Galley Kitchen & Fridge',
      KITCHEN_DESC: 'Cook meals, tea & crop snacks',
      LEISURE_NAME: 'Leisure Nook',
      LEISURE_DESC: 'Read novel, guitar, or watch VHS',
    },
  },

  stations: {
    power: {
      trippedTitle: '2,000W Inverter Breaker Tripped',
      inverterTitle: 'Pure Sine Inverter',
      resetBreaker: 'Reset Breaker',
      inverterOn: 'Inverter ON',
      inverterOff: 'Inverter OFF',
      active: 'Active',
      off: 'Off',
      dcBusLabel: '12V DC Bus',
      acBusLabel: '120V AC Bus (+{loss}W inv. overhead)',
      testBenchBadge: 'Day 2 · 1,280Wh Breaker Test Bench',
      testBenchBody:
        'Nicki isolated one 1,280Wh pack & shed roof panels so you can feel Amps × Volts and 2,000W breaker limits firsthand.',
      primerLinkBtn: 'Open 6th-Grade Off-Grid Primer',
    },
    mailbox: {
      boardTitle: 'Co-Op Notice Board & Catalog',
      catalogDescriptions: {
        EBIKE_CARGO_CART: '140Wh neighbor hops · 240Wh Co-Op hauls (0g gas)',
        SOLAR_400W_GROUND: '400W ground array · spawns on plot',
        SOLAR_200W_ROOFTOP: '200W rooftop panel',
        WIND_400W_TURBINE: '400W high-desert wind generator',
        DUAL_AXIS_SOLAR_TRACKER: '+25% solar array harvest efficiency',
        BATT_LIFEPO4_1280WH: '+1,280Wh LiFePO4 storage pack',
        IBC_TOTE_275GAL: '+275 gal water tote on plot',
        RAIN_CISTERN_550GAL: '+550 gal buried cistern · 2× rain yield',
        GREYWATER_FILTER: 'Auto-drips garden beds (1:1 greywater efficiency)',
        RAIN_GUTTER_KIT: 'Captures monsoon & winter rain',
        COMPOSTING_TOILET: 'Eliminates blackwater · 14d humus boost',
        WICKING_GARDEN_BED: 'Adds shaded desert crop bed',
        STARLINK_TERMINAL: '75W AC · Koji emergency mesh for Co-Op gigs',
        EVAP_SWAMP_COOLER: '85W DC · -18°F cooling',
        PORTABLE_AC_UNIT: '950W AC · -30°F cooling',
        CERAMIC_SPACE_HEATER: '600W AC · warms cabin up to 72°F',
        THERMAL_WINDOW_QUILTS: 'Passive trailer insulation (-7°F heat / +13°F cold)',
        SHADE_AWNING_KIT: '-5°F trailer shade · -20% garden evaporation',
        ALL_TERRAIN_TIRES: 'Restores 100% tread · -50% tire wear',
        ACOUSTIC_GUITAR: '0W analog leisure',
        TV_MEDIA_SETUP: '120W AC · plays salvaged VHS tapes',
        EMERGENCY_FUEL_CANISTER: '+5 gal pickup gas ration (keeps expeditions alive)',
        DEEP_AQUIFER_WELL: '800W/2400W surge · groundwater',
      },
    },
    rvCab: {
      tabNeighbors: 'Neighbors',
      tabSupplyRun: 'Supply Run',
      tabSearchNicki: 'Find Nicki',
      walkBtn: 'Walk (45m)',
      ebikeBtn: 'E-Bike (15m · 140Wh)',
      ebikeLockedHint: 'Unlock Solar E-Bike & Haul Cart at the Mailbox ($360) for fast zero-gas Co-Op trips.',
      prologueCabLocked:
        'You are interviewing Nicki at her private arroyo compound. Neighbor hops & desert expeditions unlock after Day 4!',
      modeTruckLabel: 'Pickup Truck',
      modeEbikeLabel: 'Solar E-Bike Cart',
      sellCrops: 'Sell Harvested Crops',
      waterRefill: 'Co-Op Standpipe Water (+50g Truck / +25g Cart)',
      dumpBlackwater: 'Dump Blackwater',
      topOffFuel: 'Siphon Reserve Pickup Fuel',
      fuelRationHint: '+{gal}g max today (6g/day Co-Op ration)',
      fuelRationClaimed: 'Post-blackout ration claimed today (+6g max/day)',
      chassisTuneUp: 'Mateo Chassis Tune-Up (+25%)',
      pantryRowLabel: 'Burritos ($12 · {stock} left) · Beans ($25)',
      costSummaryExpenses: 'Trip Expenses',
      costSummaryCredit: 'Crop Trade Credit',
      costSummaryNet: 'Net Trip Cash',
      costSummaryAfter: 'Projected Cash',
      dispatchButton: 'Dispatch {mode} ({mins}m)',
      expeditionHeader: 'Arroyo Search for Nicki Abdul',
      expeditionSub: 'Fuel-gated pickup trips out toward the washed-out luxury compound (max 1 search per day).',
      expeditionCooldownHint: 'One canyon search per day — rest until dawn before the next push.',
      launchExpedition: 'Launch Trip (-{fuel}g fuel)',
      cluesHeader: 'Recovered Field Clues ({count}/3)',
      noCluesYet: 'No clues logged yet. Launch Expedition 01 when your pickup gas and tires are ready.',
    },
    kitchen: {
      greensBowlTitle: 'Desert Greens & Bean Bowl',
      greensBowlDesc: '+820 kcal, +14% Morale (1B + 1G · 1.2kW)',
      nopalesSkilletTitle: 'Nopales & Mojave Chili Skillet',
      nopalesSkilletDesc: '+760 kcal, +16% Morale (1N + 1Ch · 1.2kW)',
      beansRiceTitle: 'Co-Op Beans & Rice ({count})',
      beansRiceDesc: '+650 kcal · 0.2g water · 1.2kW',
      burritosTitle: 'Frozen Burritos ({count})',
      burritosDesc: '+720 kcal · -5% Hygiene · 1.2kW',
      sunTeaTitle: 'Solar Sun-Tea (0W)',
      sunTeaDesc: '0.25g water · +0.25g Hyd · +10% Mor',
      cookBtn: 'Cook',
      eatBtn: 'Eat',
      steepBtn: 'Steep',
    },
    sleep: {
      sleepDawnBtn: 'Sleep Until Morning (06:00)',
      sleepDisabledHint: 'Night sleep opens after 17:00 — use Quick Power Nap below during daylight.',
      powerNapTitle: 'Quick Power Nap',
      restBtn: 'Rest {hours}h',
    },
    leisure: {
      readNovel: 'Read Paperback Novel',
      novelMeta: '0W · 2h · +18% Mor',
      playGuitar: 'Play Acoustic Guitar',
      guitarMeta: '0W · 1.5h · +22%',
      watchTv: 'Watch Salvaged VHS Tape',
      tvMeta: '120W · 1h · +20%',
    },
    garden: {
      waterBtn: 'Water (-1.5g)',
      harvestBtn: 'Harvest ({count})',
      plantHeading: 'Plant / Swap Desert Crop',
    },
  },

  items: {
    SOLAR_200W_ROOFTOP: '200W Rigid Mono Solar Panel',
    SOLAR_400W_GROUND: '400W Bifacial Ground Array',
    WIND_400W_TURBINE: '400W High-Desert Wind Turbine',
    BATT_LIFEPO4_1280WH: '1,280Wh LiFePO4 Battery Pack',
    INVERTER_2000W: '2,000W Pure Sine Wave Inverter',
    DUAL_AXIS_SOLAR_TRACKER: 'Dual-Axis Solar Tracker',
    FRIDGE_12V_COMPRESSOR: '12V RV Compressor Refrigerator',
    LED_LIGHT_CIRCUIT: 'Low-Voltage LED Strip Network',
    STARLINK_TERMINAL: 'Basin Emergency Mesh Dish',
    EVAP_SWAMP_COOLER: '12V High-Desert Evaporative Cooler',
    PORTABLE_AC_UNIT: '8,000 BTU Inverter AC Unit',
    INDUCTION_HOTPLATE: '1,200W Induction Cooktop',
    CERAMIC_SPACE_HEATER: '600W Ceramic RV Space Heater',
    THERMAL_WINDOW_QUILTS: 'Thermal Reflective Window Quilts',
    SHADE_AWNING_KIT: 'Desert Shade Awning & Pergola',
    ALL_TERRAIN_TIRES: 'All-Terrain Radial Tire Set',
    EBIKE_CARGO_CART: 'Solar E-Bike & Haul Cart',
    TV_MEDIA_SETUP: '32-Inch LCD TV & VHS Tape Deck',
    RV_FRESH_TANK: '50-Gallon RV Onboard Fresh Tank',
    IBC_TOTE_275GAL: '275-Gallon Reconditioned IBC Tote',
    RAIN_GUTTER_KIT: 'RV Awning Rain Catchment Kit',
    RAIN_CISTERN_550GAL: '550-Gal Buried Rain Cistern',
    GREYWATER_FILTER: 'Sand/Biochar Greywater Filter',
    COMPOSTING_TOILET: 'Dual-Chamber Composting Toilet',
    WICKING_GARDEN_BED: 'Shaded Wicking Desert Garden Bed',
    TOWN_WATER_FILL: 'Town Bulk Municipal Water (50 Gal)',
    WATER_TRUCK_DELIVERY: 'Commercial Water Delivery (250 Gal)',
    DEEP_AQUIFER_WELL: '450ft Drilled Well + Submersible Pump',
    EMERGENCY_FUEL_CANISTER: '5-Gal Co-Op Fuel Canister Drop-Off',
    GAS_STATION_BURRITO: 'Gas Station Frozen Bean Burrito',
    COOP_BEANS_AND_RICE: 'Bulk Organic Pinto Beans & Brown Rice',
    PAPERBACK_NOVEL: 'Paperback Western Fiction',
    ACOUSTIC_GUITAR: 'Used Dreadnought Acoustic Guitar',
  },

  expeditions: {
    EXP_1_OUTER_WASH: {
      title: '01. Outer Arroyo & Compound Gate',
      routeSubtitle: 'Follow flash-flood mudlines up toward Nicki’s lower road',
      clueTitle: 'Brass Mail Gate & Project Trailer Stencil',
      clueDetail:
        'Mudlines buried the main drive six feet deep, but fresh tire tracks fork southeast before the washout. On the gatepost hangs an unburned stencil: "N.A. Desert Housing — Restored Trailers for Families."',
      salvageSummary: '+1× 200W Rooftop Solar Panel, +2 Beans & Rice servings, +$95 Co-Op parts',
    },
    EXP_2_SWITCHGEAR_TERRACE: {
      title: '02. Flooded Switchgear Terrace',
      routeSubtitle: 'Scout the smashed luxury solar shed above the canyon bend',
      clueTitle: '1986 Studio Master Reel & Ridge Sketch',
      clueDetail:
        'Beneath snapped solar racking, a waterproof Pelican case holds Nicki Abdul’s 1986 analog tour cassette and a grease-pencil topo sketch pointing uphill—meaning she packed out on foot alive before the surge.',
      salvageSummary: '+1× 1,280Wh LiFePO4 Pack (70% charged) & +15% Trailer Integrity timber',
    },
    EXP_3_ALKALI_OVERLOOK: {
      title: '03. Upper Arroyo Ridge Beacon',
      routeSubtitle: 'Push the truck into deep boulder terrain to trace Nicki’s uphill path',
      clueTitle: 'Blinking Ham Beacon & Seed Cache',
      clueDetail:
        'A pocket solar repeater still pulses on a ridge cairn beside a waterproof note: "Trailer families first. Heading across Old Alkali Wells—keep the grid lit. — N." Nicki survived the collapse and kept moving.',
      salvageSummary: '+1× 400W Ground Solar Array, +1× Shaded Chili Garden Bed & +4 gal siphoned gas',
    },
  },

  prologue: {
    badge: 'Nicki’s Off-Grid Primer · Days 1–3 of 3',
    compoundName: 'Nicki Abdul’s Desert Studio & Restoration Pad',
    talkBtn: 'Interview Nicki',
    skipBtn: 'Skip Prologue',
    shortwaveHeader: 'Shortwave Radio Wire',
    lessonHeader: 'Primer Field Exercise',
    chapterStartedLog: 'Primer Chapter Started: {title}.',
    lessonCompletedLog: 'Primer Exercise Verified: {lesson}.',
    day1: {
      title: 'Day 1 · Sunlight to Watts vs. Watt-Hours',
      nickiQuote:
        'In ’87 the labels wanted twenty more arenas and three handlers in my dressing room. I bought six dry acres past Joshua Tree and wrote a kids’ off-grid primer so nobody grows up afraid of a breaker box.',
      shortwaveNote:
        'Shortwave Wire: Rolling voltage sags reported across three eastern substations—utility officials blame "unusual summer load spikes."',
      lessonTitle: 'Rinse Rooftop Solar OR Compare DC vs. AC Watts',
      lessonBody:
        'Climb the rear ladder (W) to wash desert dust off Nicki’s rooftop panels, inspect the spinning 400W Wind Turbine, OR toggle an appliance on the Power Pedestal while watching Solar + Wind Watts swing.',
      lessonDoneNote: 'Verified! Sunlight + wind fill your Watt-hour bucket, while desert dust shades the cells.',
    },
    day2: {
      title: 'Day 2 · Test Bench: Amps, 12V DC vs. 120V AC & Surge',
      nickiQuote:
        'For Chapter Two of the Primer I flipped off my big ground arrays so you’re running on one 1,280Wh pack. Watch why your 950W air conditioner pulls huge battery Amps while the 85W swamp cooler sips.',
      shortwaveNote:
        'Shortwave Wire: Commercial diesel freight corridors paused along I-40; municipal water tankers rationing countywide.',
      lessonTitle: 'Run Test Bench Cooktop Without Tripping 2,000W (>= 45% SOC)',
      lessonBody:
        'On today’s isolated 1,280Wh Test Bench, switch off heavy AC loads before firing the 1,200W Induction Cooktop (950W AC + 1,200W = 2,150W trips the 2,000W breaker!), then keep >= 45% SOC into Day 3.',
      lessonDoneNote: 'Test Bench mastered! Shedding AC loads prevents 2,000W breaker trips and saves your 12V pack.',
    },
    day3: {
      title: 'Day 3 · 06:00 Outage & Storm Charging (>= 70%)',
      nickiQuote:
        'Rough wake-up—canyon wind whipped a loose feeder cable at 06:00 and shorted our morning bank! I swapped in an empty 0% spare crate from my shed, so leave big AC loads OFF while solar and wind lift us back above 70% before the 15:00 monsoon.',
      shortwaveNote:
        'Emergency Tone: Nationwide grid sync lost—Long Blackout protocol triggered. Severe flash-flood warning across Morongo Arroyo.',
      outageLog:
        '06:00 Power Outage: Overnight canyon wind gusts shorted the morning feeder! Nicki swapped in an uncharged 0% backup crate—keep heavy loads OFF until solar + wind lift past 14% BMS recovery and >=70% before the 15:00 storm.',
      lessonTitle: 'Recover from 0% Outage to >= 70% SOC Before Dusk',
      lessonBody:
        'Your 06:00 spare battery bank starts at 0% in BMS protection. Keep heavy AC loads OFF so solar + wind lift past 14% BMS unlock and recharge above 70% ahead of the afternoon storm, then turn in after 17:00.',
      lessonDoneNote: 'Recovered from 0% and banked >=70% ahead of the storm! Head to the bunk after 17:00.',
    },
    primerChapters: {
      day1: [
        {
          title: 'Page 1 · Why Nicki Is Talking Now',
          speakerLine:
            'Welcome to my workshop—and off the record, thank you for hauling your recorder out past the wash. People think I vanished in 1988 to sulk in the sand, when really I have been rebuilding beat-up ’90s trailers for families and writing "Nicki’s Off-Grid Primer" for kids.',
          primerTitle: 'Volts, Amps & Watts (The Garden Hose)',
          primerEquation: 'Watts (W) = Volts (V) × Amps (A)',
          primerTakeaway:
            'Think of electricity like water in a hose: Volts is the pressure pushing it, Amps is how wide the stream is, and Watts is total power work happening right this second.',
        },
        {
          title: 'Page 2 · Watts vs. Watt-Hours (The Bucket)',
          speakerLine:
            'My solar panels and that spinning desert wind turbine pump Watts into the lithium bank all afternoon. A thin film of Mojave dust acts like sunglasses on the solar glass, chopping your Watt harvest until you rinse it off.',
          primerTitle: 'Power vs. Energy Storage',
          primerEquation: 'Watt-Hours (Wh) = Watts (W) × Hours Running',
          primerTakeaway:
            'Watts is speed; Watt-Hours (Wh) is the size of your fuel bucket. A 5,120Wh battery bank can run a 50W fridge for ~100 hours—or a 1,000W AC unit for just 5 hours.',
        },
      ],
      day2: [
        {
          title: 'Page 1 · Today’s 1,280Wh Test Bench',
          speakerLine:
            'Morning! Before you panic about the quieter gauges—I unplugged my ground array and three batteries on purpose for Chapter Two. Running on one 1,280Wh pack is the fastest way to feel why 12-volt appliances and 120-volt plugs behave differently.',
          primerTitle: '12V DC Native vs. 120V AC Inverter',
          primerEquation: '950W ÷ 12V ≈ 79 Amps (vs. 85W ÷ 12V ≈ 7 Amps)',
          primerTakeaway:
            'Batteries natively store 12V DC. Running 120V AC appliances requires an Inverter, which costs an extra 22W idle + ~10% conversion heat—meaning AC drains a 12V pack 10× harder than a DC swamp cooler.',
        },
        {
          title: 'Page 2 · Why the 2,000W Breaker Trips',
          speakerLine:
            'Every wire inside a trailer has a safety limit. Turn on the 950W AC Unit and fire the 1,200W Induction Cooktop at the same time and you’re asking for 2,150 Watts—so the 2,000W Pure Sine Inverter snaps its breaker to keep the copper from melting.',
          primerTitle: 'Continuous Rating & Motor Surge',
          primerEquation: '950W AC + 1,200W Cooktop = 2,150W > 2,000W Limit',
          primerTakeaway:
            'Always toggle off big heating or AC loads before cooking or pumping well water. Never leave a tripped breaker unaddressed when your 12V pack is near 10% BMS shutoff.',
        },
      ],
      day3: [
        {
          title: 'Page 1 · 06:00 Short Circuit & Storm Charging',
          speakerLine:
            'Sorry for the dark coffee pot—that pre-dawn gust whipped a feeder cable and shorted our overnight battery pack! I bolted in a factory-fresh 0% spare crate (5,120Wh total), so keep big AC appliances switched OFF until morning sun unlocks the BMS at 14% and charges us past 70% before the 15:00 anvil clouds hit.',
          primerTitle: 'BMS Recovery & Storm Reserve Margins',
          primerEquation: '0% Outage -> 14% BMS Unlock -> >=70% Storm Target',
          primerTakeaway:
            'Trying to run heavy AC loads while charging steals the Watts meant for your battery bank. Shed extra loads early so solar + wind push above 70% before rain cuts solar yield by two-thirds.',
        },
      ],
    },
    coopWelcome: {
      speakerName: 'Elena Vance',
      speakerRole: 'Basin Roastery & Cafe',
      badge: 'Day 4 · Co-Op Check-In & Primer Hand-Off',
      confirmBtn: 'Check In & Unlock Field Guide',
      cards: [
        {
          title: 'Page 1 · Nicki’s Reserved Pad Is Yours',
          speakerName: 'Elena Vance',
          speakerRole: 'Basin Roastery & Cafe',
          speakerLine:
            'Thank goodness you cleared Morongo Arroyo before the crest—and that’s Nicki Abdul’s ’98 project rig on your hitch! She reached us on shortwave at 05:50 AM and transferred Parcel 4—her own Co-Op staging lot—straight into your name.',
          primerTitle: 'Nicki’s Glovebox Note',
          primerEquation: '1× 200W Panel · 1× 1,280Wh Pack · 64% Trailer',
          primerTakeaway:
            'Parcel 4 was already cleared and waiting for Nicki’s trailer projects. You now hold the lease, though you only escaped with one 200W panel and one 1,280Wh battery—make every watt count.',
        },
        {
          title: 'Page 2 · Tools, Gigs & Searching Uphill',
          speakerName: 'Mateo Reyes',
          speakerRole: 'Co-Op Solar Tinkerer',
          speakerLine:
            'Once your pickup cools down, our Notice Board has neighbor gigs, spare panels, and all-terrain tires. Fuel is rationed to 6 gallons a day down here, so pace your repair work and check the Pickup Cab when you are ready to trace where Nicki hiked uphill.',
          primerTitle: 'Co-Op Survival Loop Unlocked',
          primerEquation: 'Field Guide (8 Tips) + Neighbor Gigs + Catalog',
          primerTakeaway:
            'Checking in here unlocks the Mojave Field Guide, Co-Op Supply Catalog, Neighbor Visits, and Arroyo Search Expeditions.',
        },
      ],
    },
    primerReference: [
      {
        title: 'Lesson 1 · Volts, Amps & Watts',
        speakerLine:
          'Nicki’s Rule #1: Watts (W) tell you how much electrical work is happening right now. Multiply Volts (push) times Amps (flow) to find Watts for any plug on your breaker wall.',
        primerTitle: 'Ohm’s Power Formula',
        primerEquation: 'Watts (W) = Volts (V) × Amps (A)',
        primerTakeaway: 'A 600W heater on 120V AC draws 5A at the wall—but ~55A from a 12V battery after inverter loss!',
      },
      {
        title: 'Lesson 2 · Watts vs. Watt-Hours',
        speakerLine:
          'Nicki’s Rule #2: Panels make Watts instantaneously; batteries store Watt-Hours (Wh). One 1,280Wh LiFePO4 battery is like a 1,280-gallon cistern you refill each sunny noon.',
        primerTitle: 'Runtime Budgeting',
        primerEquation: 'Hours Left = Usable Wh ÷ Net Draw Watts',
        primerTakeaway: 'Keep net Watts positive during midday sun so your battery reaches nightfall above 70% SOC.',
      },
      {
        title: 'Lesson 3 · 12V DC vs. 120V AC Inverter',
        speakerLine:
          'Nicki’s Rule #3: Your solar panels and LiFePO4 packs speak 12V DC. Turning that into household 120V AC costs an idle inverter tax (22W) plus conversion heat (~10%).',
        primerTitle: 'Switch Off the Inverter Overnight',
        primerEquation: 'DC Fridge (55W) vs. AC Cooler + Inverter (1,060W+)',
        primerTakeaway: 'Whenever you aren’t actively cooking or running AC gear, flipping the Inverter OFF saves ~500Wh every day.',
      },
      {
        title: 'Lesson 4 · Dust, Heat & Wind Turbines',
        speakerLine:
          'Mateo & Koji Note: Hot 100°F afternoons reduce solar silicon voltage (thermal derating), and dust coats the glass. High-desert winds still spin a 400W turbine at night when solar reads zero!',
        primerTitle: 'Hybrid Solar + Wind Harvesting',
        primerEquation: 'Clean Glass + Cool Air + Wind Gusts = Peak Charge',
        primerTakeaway: 'Walk up to the wind turbine anytime to verify wind mph and Watts, and rinse dusty panels before noon.',
      },
      {
        title: 'Lesson 5 · Breaker Trips & BMS Cutoff',
        speakerLine:
          'Mateo Note: Exceeding 2,000W continuous (or 4,000W motor surge) snaps the breaker to save the wiring. Draining batteries under 10% trips the BMS cutoff to protect the lithium cells.',
        primerTitle: 'Safety Cutoff Recovery',
        primerEquation: 'Shed Heavy Loads -> Reset Breaker -> Recharge',
        primerTakeaway: 'Always turn off portable AC or well pumps before running the 1,200W induction cooktop.',
      },
    ],
    windTurbineCardPrologue: {
      title: 'Nicki’s 400W Desert Wind Turbine',
      speakerLine:
        'That mast keeps my battery bank humming after sundown and right through monsoon overcast. Even a brisk canyon breeze kicks in free DC Watts without needing the inverter at all.',
      primerTitle: 'Wind Speed Cubed Harvest',
      primerEquation: '{count}× 400W Rotor · {mph} mph Wind -> +{watts}W DC',
      primerTakeaway:
        'Unlike solar panels, wind turbines feed straight into your 12V battery bus and keep charging through windy desert nights when solar reads zero.',
    },
    windTurbineCard: {
      title: '400W Desert Wind Generator',
      speakerLine:
        'A horizontal-axis desert wind turbine kicks in above ~4.5 mph and generates clean DC power even after sunset or under heavy monsoon storm clouds.',
      primerTitle: 'Wind Speed Cubed Harvest',
      primerEquation: '{count}× 400W Rotor · {mph} mph Wind -> +{watts}W DC',
      primerTakeaway:
        'Unlike solar panels, wind turbines skip inverter loss straight into the 12V battery bus and keep trickle-charging through windy desert nights.',
    },
    nickiExtraQuotes: [
      'Nicki: "My mama taught me two things—never trust a promoter’s smile, and always size your battery bank for two cloudy days."',
      'Nicki: "That ’98 trailer out front? Stripped the rotted subfloor last week for a young family in Yucca. Needs exterior seals, one more solar panel, and good tires."',
      'Nicki: "You write this article honest, alright? Off-grid isn’t marble countertops—it’s knowing how many amps your tea kettle pulls before midnight."',
    ],
    floodModal: {
      kicker: 'Day 4 · 05:40 AM · The Long Blackout & Mojave Flash Flood',
      title: 'Canyon Arroyo Burst — Haul Out Now',
      storyParagraph1:
        'A wall of monsoon runoff slammed down the upper canyon before dawn, snapping Nicki’s ground solar racking and flooding the luxury compound pad waist-deep.',
      storyParagraph2:
        'Nicki slaps the keys to her weathered pickup into your palm, slips the waterproofed Off-Grid Primer onto the seat, and shouts over the roar: "I just radioed Elena to sign my Parcel 4 staging pad at the Joshua Tree Co-Op over to you! Take the truck and the ’98 rig down there and check in at their welcome post—go!"',
      lostGearNote:
        'Left behind in the flood: Adobe studio, Class-A luxury rig, 5,120Wh battery bank, ground array, cisterns, Starlink, Portable AC, and garden beds.',
      salvagedRigNote:
        'Escaping with: Weathered Pickup (7.5g gas) + 1998 Project Trailer (64% integrity, 62% tires, 1× 200W dusty panel, 1,280Wh pack at 45%, 24/50g water, $450, Nicki’s Primer).',
      departBtn: 'Haul Out to Joshua Tree Co-Op',
    },
  },

  quests: {
    TUT_1_SOLAR_DUST: {
      title: '01. Wash the Rooftop Solar',
      shortLabel: 'Solar',
      instruction:
        'Walk right to the rear trailer ladder (D), climb onto the roof (W), and press Space on the solar panels to rinse off desert dust.',
      expectedBehavior:
        'Uses 1.0 gal fresh water, resets panel dust to 0%, and boosts incoming solar Watts on the Monitor.',
      rewardSummary: '+$35 Co-Op welcome stipend',
    },
    TUT_2_POWER_PANEL: {
      title: '02. Test the Breaker & Inverter',
      shortLabel: 'Power',
      instruction:
        'Climb down (S) to the Power Pedestal east of the trailer (or use the Breaker Wall inside) and press Space to toggle an appliance or inverter.',
      expectedBehavior:
        'Toggling loads updates DC/AC Draw (W), Net Delta, and battery runtime live on the Monitor tablet.',
      rewardSummary: '+$35 electrical check bonus',
    },
    TUT_3_WATER_TAP: {
      title: '03. Drink from the Water Spigot',
      shortLabel: 'Hydrate',
      instruction:
        'Walk west past the pickup to the timber Water Totes & Spigot and press Space to drink cool water.',
      expectedBehavior:
        'Draws 0.25 gal from Fresh Tank and raises Body Hydration (+0.50 gal) on the System Monitor.',
      rewardSummary: '+$25 hydration check',
    },
    TUT_4_GARDEN_CARE: {
      title: '04. Tend Your Wicking Garden Bed',
      shortLabel: 'Garden',
      instruction:
        'Head east past the Power Pedestal to the shaded Wicking Bed. Press Space to water/harvest, or press F (or click) to swap crops.',
      expectedBehavior:
        'Watering adds +45% Moisture (-1.5g); swapping crops resets growth to the chosen desert seed.',
      rewardSummary: '+$35 desert crop boost',
    },
    TUT_5_MAILBOX_COOP: {
      title: '05. Check Co-Op Mailbox & Catalog',
      shortLabel: 'Mailbox',
      instruction:
        'Walk to the west Co-Op Mailbox and press Space to open Neighbor Requests & the Catalog. Accept a gig or order a homestead upgrade.',
      expectedBehavior:
        'Accepted gigs track in Active Quests; purchased gear spawns onto your desert parcel right away.',
      rewardSummary: '+$40 Co-Op advance',
    },
    TUT_6_RV_CAB_TOWN: {
      title: '06. Open Pickup Cab (Travel & Supply)',
      shortLabel: 'Pickup Cab',
      instruction:
        'Stand beside the unhitched Pickup Truck left of the trailer and press Space to visit Co-Op neighbors, run supplies, or search for Nicki.',
      expectedBehavior:
        'Dispatches your chosen traversal tier (Walk, Solar E-Bike, or Fuel-Budgeted Pickup) and updates water, pantry, clues, or morale.',
      rewardSummary: '+$45 supply shuttle bonus',
    },
    TUT_7_RV_GALLEY_CARE: {
      title: '07. Cook, Wash & Relax Inside Trailer',
      shortLabel: 'Trailer Care',
      instruction:
        'Enter the trailer door (Space). Use the Galley Kitchen to cook/steep tea, take a Sponge Bath at the Sink, or unwind at the Leisure Nook.',
      expectedBehavior:
        'Updates Calories, Hydration, Hygiene, or Morale on the System Monitor while advancing time cleanly.',
      rewardSummary: '+$40 homestead living grant',
    },
    TUT_8_BUNK_SLEEP: {
      title: '08. Rest or Sleep at the Cabover Bunk',
      shortLabel: 'Sleep',
      instruction:
        'Walk to the Cabover Bunk inside the trailer, press Space, and take a Power Nap or Sleep Until Morning (06:00).',
      expectedBehavior:
        'Rest restores Stamina; sleeping until dawn opens your End-of-Day telemetry summary and starts the next day.',
      rewardSummary: '+$60 full loop completion',
    },
  },

  neighbors: {
    ELENA: {
      name: 'Elena Vance',
      role: 'Basin Roastery & Cafe',
      perkHint: 'West mesa cafe · Shares chicory coffee (+10% Morale) & dry beans.',
      greeting:
        'Keep the kettle steady and your DC fridge colder than the afternoon dust. Here’s a fresh bag of roasted chicory and dry pinto rations for the 1998 rig!',
    },
    KOJI: {
      name: 'Koji Takahashi',
      role: 'Mojave Weather Station',
      perkHint: 'North ridge mast · Calibrates BMS (+1% Batt Health) & weather logs.',
      greeting:
        'My anemometer logged crisp gusts across the ridge—don’t overlook wind Watts overnight when solar panels read zero. Let me balance your BMS cells while you’re here.',
    },
    MATEO: {
      name: 'Mateo Reyes',
      role: 'Co-Op Solar Tinkerer',
      perkHint: 'South wash yard · Welds trailer patches (+5% Integrity) & tire checks.',
      greeting:
        'Always check your Amps before flipping a 120V AC burner on top of cooling loads. I spotted some weld rod on your trailer frame and topped up your tire valves.',
    },
    SAMIRA: {
      name: 'Samira Patel',
      role: 'High Desert Botanist',
      perkHint: 'East arroyo hoops · Shares desert mulch (+18% Crop Growth, +20% Moisture).',
      greeting:
        'Shaded wicking beds cut desert evaporation in half! Take these biochar mulch cuttings back to your parcel—they’ll boost moisture right through noon heat.',
    },
    NICKI: {
      name: 'Nicki Abdul',
      role: 'Off-Grid Legend & Restorer',
    },
  },

  gigs: [
    {
      neighborId: 'KOJI' as const,
      title: 'Basin Mesh Telemetry Sync',
      description: 'Keep the Basin Mesh Dish powered 4 cumulative hours to relay weather logs.',
      neighborQuote: 'Fiber lines are still dead after the blackout—mind lending your dish bandwidth on the local relay?',
    },
    {
      neighborId: 'SAMIRA' as const,
      title: 'Joshua Tree Trail & Wash Care',
      description: '2-hour daylight conservation shift (06:00–18:00 · uses 3h rest stamina).',
      neighborQuote: 'Flood silt buried the south wash markers. Chicory coffee is on me afterward!',
    },
    {
      neighborId: 'ELENA' as const,
      title: 'Basin Cafe Supply Shuttle',
      description: 'Haul roasted beans & Co-Op mail on your next Pickup or E-Bike supply run.',
      neighborQuote: 'If you are rolling down to the Co-Op depot anyway, could you bring up our green coffee sack?',
    },
    {
      neighborId: 'ELENA' as const,
      title: 'Fresh Wicking Bed Harvest Basket',
      description: 'Harvest 2 bundles of any desert crops from your shaded wicking beds.',
      neighborQuote: 'Folks at the weekend patio need fresh desert greens and chilies since town deliveries stopped!',
    },
    {
      neighborId: 'MATEO' as const,
      title: 'Neighbor Charge Controller Tune-Up',
      description: 'Daylight solar busbar repair shift (06:00–18:00 · uses 3h rest stamina).',
      neighborQuote: 'Got a corroded MC4 lug down the wash—bring your multimeter and earn some Co-Op script.',
    },
    {
      neighborId: 'KOJI' as const,
      title: 'Mesh Atmospheric Upload',
      description: 'Power the Basin Mesh Dish for 2 hours to sync dust storm telemetry.',
      neighborQuote: 'Need a clean 2-hour local packet relay window before the evening wind picks up.',
    },
  ],

  seasons: {
    SPRING: { name: 'Spring (The High Winds)', shortName: 'Spring' },
    SUMMER: { name: 'Summer (The Scorched Earth)', shortName: 'Summer' },
    FALL: { name: 'Fall (The Golden Sun)', shortName: 'Fall' },
    WINTER: { name: 'Winter (The Freezing Nights)', shortName: 'Winter' },
  },

  plotTiers: {
    TOWN_EDGE: {
      name: 'Tier A · Morongo Basin Edge',
      subtitle: 'Near Town Amenities',
      description:
        'Close to Joshua Tree Co-Op and municipal water taps. Low transit fuel and chassis wear, balanced by an $18/day land lease.',
    },
    DEEP_MOJAVE: {
      name: 'Tier B · Deep Mojave Boundary',
      subtitle: 'Remote Off-Grid Parcel',
      description:
        'Zero land lease friction under open desert skies, but harsher dust storms and heavy washboard roads to town.',
    },
  },

  crops: {
    DESERT_GREENS: { name: 'Desert Greens & Arugula', shortName: 'Greens' },
    HEIRLOOM_TOMATOES: { name: 'Heirloom Desert Tomatoes', shortName: 'Tomatoes' },
    NOPALES_CACTUS: { name: 'Tender Nopales Pads', shortName: 'Nopales' },
    MOJAVE_CHILI: { name: 'Sun-Cured Mojave Chili', shortName: 'Chili' },
  },

  modals: {
    daySummary: {
      kicker: 'Dawn Ledger · {season}',
      heading: 'Day {day} Complete',
      generated: 'Solar + Wind Generated',
      consumed: 'Energy Consumed',
      waterUsed: 'Water Used',
      netCash: 'Net Cash Flow',
      startMorning: 'Start Morning (06:00)',
    },
    outcome: {
      victoryKicker: '14-Day Vertical Slice Complete',
      gameOverKicker: 'Homestead Run Ended',
      victoryTitle: 'You Thrived in the High Desert',
      gameOverTitle: 'Desert Collapse',
      victoryBody:
        'You balanced Joshua Tree solar insolation, battery health, water hydrology, and desert morale across 14 full days. Continue into the full 112-day seasonal cycle or start a fresh parcel.',
      gameOverFallback: 'Your homestead systems failed under Mojave conditions.',
      daysSurvived: 'Days Survived',
      cashReserve: 'Cash Reserve',
      morale: 'Morale',
      playAgain: 'Play Again',
      continueBtn: 'Continue to Day 112',
    },
  },

  canvas: {
    hintOutside: 'Click or A/D Walk · W/S Ladder · Space Use · F Crops · P Pause · 1/2/3 Speed',
    hintInside: 'Click or A/D Walk Trailer · Space Use · P Pause · 1/2/3 Speed',
    climbRoof: '[W] Climb Trailer Roof',
    zoneInside: 'Inside 1998 Project Trailer',
    zoneRoof: 'Rooftop Solar Deck',
    zoneOutside: 'Mojave Co-Op Parcel',
    zonePrologue: 'Nicki Abdul’s Compound',
  },

  sim: {
    arrivedLog: '{name} arrived at {tier} in {season}. Solar array online.',
    arrivedPrologueLog: '{name} arrived at Nicki Abdul’s off-grid compound in {season} for a 3-day magazine feature.',
    questStartedLog: 'Field Guide Started: "{title}".',
    questCompleteLog: 'Field Guide Complete: "{title}" ({reward}).',
    questReplayLog: 'Field Guide Re-verified: "{title}".',
    allQuestsDoneLog: 'Mojave Field Guide complete! Every off-grid system on your parcel is online.',
    questLoopResetMsg: 'Field Guide reset! Ready to test another homestead setup.',
    coopLockedPreContact: 'Check in at the Joshua Tree Co-Op Welcome Post (west gate) first to unlock Gigs, Catalog & Travel.',
    coopContactUnlockedLog: 'Checked in at Joshua Tree Co-Op! Field Guide, Parts Catalog, Neighbor Gigs & Arroyo Search unlocked.',
    windInspectedMsg: 'Inspected {count}× 400W Wind Turbine ({mph} mph desert breeze -> +{watts}W DC charge).',
    enteredRvMsg: 'Stepped inside the 1998 project trailer.',
    exitedRvMsg: 'Stepped outside onto the Mojave parcel.',
    milestone14Log: 'Reached Day 15! You survived the 14-day Joshua Tree homestead slice.',
    continueMilestoneLog: '14-Day milestone cleared! Continuing toward a full 112-day desert year.',
    waterTruckBlocked:
      'Commercial water tankers stopped running after the Long Blackout. Haul from the Co-Op standpipe or collect rain!',
    burritosSoldOut:
      'No frozen burritos left in local freezers — cook Co-Op Beans & Rice or desert crops!',
    walkDehydrated: 'Too dehydrated to hike across the desert wash — drink water first.',
    walkFatigued: 'Too fatigued to walk the parcel trail — nap inside the trailer first.',
    visitCaughtUp: 'Caught up on basin radio news (-15% Cabin Fever).',
    elenaPerk: 'Elena poured chicory coffee & shared dry rations (+10% Morale, +1 Beans & Rice).',
    kojiPerk: 'Koji balanced your BMS telemetry & shared dust logs (+7% Morale, +1% Battery Health).',
    mateoPerk: 'Mateo spotted welding wire & checked trailer lugs (+5% Trailer Integrity, +4% Tires).',
    samiraPerk: 'Samira sent desert mulch cuttings (+18% Crop Growth, +20% Bed Moisture).',
    daylightShiftOnly: 'Neighbor field shifts only run during daylight (06:00–18:00).',
    needRestShift: 'Need at least 3.5h rest energy to take this neighbor shift.',
    drinkWaterOk: 'Drank 0.25 gal cool water.',
    spongeBathOk: 'Hygiene +25%, greywater captured.',
    solarCleanOk: 'Panels washed clean! Dust loss reset to 0%.',
    inverterResetOk: 'Inverter breaker reset and online.',
    inverterOnMsg: 'Pure Sine Inverter switched ON.',
    inverterOffMsg: 'Pure Sine Inverter switched OFF.',
  },

  writer: {
    title: 'Live Writer Studio',
    subtitle: 'Edit every dialogue line, clue, quest & label live with safe fallback.',
    signInBtn: 'Google Sign-In ({email})',
    signOutBtn: 'Sign Out',
    signedInAs: 'Verified Editor: {email}',
    wrongAccountWarn: 'Signed in as {actual} — publishing is locked strictly to {expected}.',
    searchPlaceholder: 'Search keys, Nicki dialogue, clues, buttons...',
    allSections: 'All Sections',
    modifiedOnly: 'Edited Only',
    draftBadge: 'Local Draft',
    publishedBadge: 'Live Cloud',
    saveDraftHint: 'Edits preview immediately in-game via local draft storage.',
    publishBtn: 'Publish Live',
    publishingBtn: 'Publishing...',
    exportJsonBtn: 'Export JSON',
    importJsonBtn: 'Import JSON',
    resetDraftBtn: 'Clear Local Drafts',
    revertKeyBtn: 'Revert',
    tokenWarning: 'Missing placeholder token(s): {tokens}',
    revLabel: 'Cloud Rev {rev}',
    noCloudYet: 'Using baseline code script (no cloud overrides published yet).',
    loadBaselineNote: '{shown} of {total} text keys shown',
  },
} as const;
