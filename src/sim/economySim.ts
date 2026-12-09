import { getCopy, getItemName } from '../i18n';
import { BALANCE, CROPS, EXPEDITIONS, ITEMS, NEIGHBORS, PLOT_TIERS } from './data';
import type { ActionResult, CoOpGig, CropId, NeighborId } from './types';
import { clamp, deterministicHash, isHeatStressed, type SimContext } from './utils';

/**
 * Co-Op Neighbor Gigs, Catalog Purchases, 3-Tier Traversal (Walk / E-Bike / Truck),
 * and Nicki Abdul Desert Search Expeditions.
 */

export function generateGigsForDay(dayTotal: number): CoOpGig[] {
  const gigCopy = getCopy().gigs;
  const templates: Array<{
    requirementType: CoOpGig['requirementType'];
    rewardUsd: number;
    target: number;
  }> = [
    { requirementType: 'STARLINK_HOURS', rewardUsd: 185, target: 4 },
    { requirementType: 'INSTANT_REPAIR', rewardUsd: 115, target: 1 },
    { requirementType: 'TOWN_ERRAND', rewardUsd: 95, target: 1 },
    { requirementType: 'GARDEN_CROP', rewardUsd: 140, target: 2 },
    { requirementType: 'INSTANT_REPAIR', rewardUsd: 130, target: 1 },
    { requirementType: 'STARLINK_HOURS', rewardUsd: 110, target: 2 },
  ];

  const startIdx = Math.floor(deterministicHash(dayTotal * 41) * templates.length);
  const chosen: CoOpGig[] = [];
  for (let i = 0; i < 3; i++) {
    const idx = (startIdx + i * 2) % templates.length;
    const tpl = templates[idx];
    const text = gigCopy[idx];
    chosen.push({
      id: `gig-${dayTotal}-${i}`,
      neighborId: text.neighborId as NeighborId,
      title: text.title,
      description: text.description,
      neighborQuote: text.neighborQuote,
      rewardUsd: tpl.rewardUsd,
      requirementType: tpl.requirementType,
      progress: 0,
      target: tpl.target,
      accepted: false,
      completed: false,
      expiresDay: dayTotal + 3,
    });
  }
  return chosen;
}

export function updateCoOpProgressPerMinute(ctx: SimContext): void {
  const s = ctx.state;
  const acAvailable = !s.power.bmsCutoffActive && s.power.inverterOn && !s.power.inverterTripped;
  const starlinkPowered = acAvailable && s.power.activeAppliances.STARLINK_TERMINAL;
  const copy = getCopy();

  for (const gig of s.economy.gigs) {
    if (!gig.accepted || gig.completed) continue;
    if (gig.requirementType === 'STARLINK_HOURS' && starlinkPowered) {
      gig.progress = Number((gig.progress + 1 / 60).toFixed(3));
      if (gig.progress >= gig.target) {
        gig.progress = gig.target;
        gig.completed = true;
        s.player.cashUsd += gig.rewardUsd;
        s.economy.totalEarnedUsd += gig.rewardUsd;
        ctx.daily.cashEarned += gig.rewardUsd;
        const neighborName = copy.neighbors[gig.neighborId]?.name ?? NEIGHBORS[gig.neighborId].name;
        ctx.addLog(`Completed ${neighborName}'s Gig "${gig.title}" (+$${gig.rewardUsd}).`, 'good');
        ctx.emitDomainEvent('GIG_COMPLETED', { gigId: gig.id, rewardUsd: gig.rewardUsd });
      }
    }
  }
}

export function purchaseItemAction(ctx: SimContext, itemId: keyof typeof ITEMS): ActionResult {
  const s = ctx.state;
  const item = ITEMS[itemId];
  const itemName = getItemName(itemId);
  const copy = getCopy();

  if (s.story.prologueActive || !s.story.coopUnlocked) {
    return {
      ok: false,
      message: s.story.prologueActive
        ? copy.stations.rvCab.prologueCabLocked
        : copy.sim.coopLockedPreContact,
      soundHint: 'warn',
    };
  }
  if (!item || item.costUsd <= 0) {
    return { ok: false, message: 'Item unavailable.', soundHint: 'warn' };
  }
  if (itemId === 'WATER_TRUCK_DELIVERY') {
    return {
      ok: false,
      message: copy.sim.waterTruckBlocked,
      soundHint: 'warn',
    };
  }
  if (itemId === 'GAS_STATION_BURRITO' && s.economy.burritoStockRemaining <= 0) {
    return {
      ok: false,
      message: copy.sim.burritosSoldOut,
      soundHint: 'warn',
    };
  }
  if (s.player.cashUsd < item.costUsd) {
    return { ok: false, message: `Insufficient funds ($${item.costUsd} required).`, soundHint: 'warn' };
  }

  if (itemId === 'RAIN_GUTTER_KIT' && s.water.hasRainCatchment) {
    return { ok: false, message: `${itemName} already installed.`, soundHint: 'click' };
  }
  if (itemId === 'RAIN_CISTERN_550GAL' && s.water.hasRainCistern) {
    return { ok: false, message: `${itemName} already installed.`, soundHint: 'click' };
  }
  if (itemId === 'GREYWATER_FILTER' && s.water.hasGreywaterFilter) {
    return { ok: false, message: `${itemName} already installed.`, soundHint: 'click' };
  }
  if (itemId === 'COMPOSTING_TOILET' && s.water.hasCompostingToilet) {
    return { ok: false, message: `${itemName} already installed.`, soundHint: 'click' };
  }
  if (itemId === 'DEEP_AQUIFER_WELL' && s.water.hasDeepWell) {
    return { ok: false, message: `${itemName} already drilled.`, soundHint: 'click' };
  }
  if (itemId === 'DUAL_AXIS_SOLAR_TRACKER' && s.power.hasSolarTracker) {
    return { ok: false, message: `${itemName} already mounted.`, soundHint: 'click' };
  }
  if (itemId === 'THERMAL_WINDOW_QUILTS' && s.homestead.hasThermalInsulation) {
    return { ok: false, message: `${itemName} already fitted.`, soundHint: 'click' };
  }
  if (itemId === 'SHADE_AWNING_KIT' && s.homestead.hasShadeAwning) {
    return { ok: false, message: `${itemName} already built.`, soundHint: 'click' };
  }
  if (itemId === 'ALL_TERRAIN_TIRES' && s.homestead.hasAllTerrainTires && s.homestead.tireConditionPct >= 95) {
    return { ok: false, message: `${itemName} already fresh.`, soundHint: 'click' };
  }
  if (itemId === 'EBIKE_CARGO_CART' && s.homestead.hasEbikeCargoCart) {
    return { ok: false, message: `${itemName} already parked at the pedestal.`, soundHint: 'click' };
  }
  if (
    (itemId === 'STARLINK_TERMINAL' ||
      itemId === 'EVAP_SWAMP_COOLER' ||
      itemId === 'PORTABLE_AC_UNIT' ||
      itemId === 'CERAMIC_SPACE_HEATER' ||
      itemId === 'TV_MEDIA_SETUP') &&
    s.power.ownedAppliances[itemId]
  ) {
    return { ok: false, message: `${itemName} already installed.`, soundHint: 'click' };
  }
  if (itemId === 'ACOUSTIC_GUITAR' && s.player.ownedLeisure.guitar) {
    return { ok: false, message: `${itemName} already owned.`, soundHint: 'click' };
  }

  s.player.cashUsd -= item.costUsd;
  s.economy.totalSpentUsd += item.costUsd;
  ctx.daily.cashSpent += item.costUsd;

  switch (itemId) {
    case 'SOLAR_200W_ROOFTOP':
      s.power.rooftopPanels200W += 1;
      break;
    case 'SOLAR_400W_GROUND':
      s.power.groundPanels400W += 1;
      break;
    case 'WIND_400W_TURBINE':
      s.power.windTurbines400W += 1;
      break;
    case 'DUAL_AXIS_SOLAR_TRACKER':
      s.power.hasSolarTracker = true;
      break;
    case 'BATT_LIFEPO4_1280WH':
      s.power.batteryPacks += 1;
      s.power.batteryMaxWh += ITEMS.BATT_LIFEPO4_1280WH.nominalCapacityWh;
      s.power.batteryStoredWh += ITEMS.BATT_LIFEPO4_1280WH.nominalCapacityWh * 0.5;
      break;
    case 'STARLINK_TERMINAL':
    case 'EVAP_SWAMP_COOLER':
    case 'PORTABLE_AC_UNIT':
    case 'CERAMIC_SPACE_HEATER':
    case 'TV_MEDIA_SETUP':
      s.power.ownedAppliances[itemId] = true;
      break;
    case 'THERMAL_WINDOW_QUILTS':
      s.homestead.hasThermalInsulation = true;
      break;
    case 'SHADE_AWNING_KIT':
      s.homestead.hasShadeAwning = true;
      break;
    case 'ALL_TERRAIN_TIRES':
      s.homestead.hasAllTerrainTires = true;
      s.homestead.tireConditionPct = 100;
      break;
    case 'EBIKE_CARGO_CART':
      s.homestead.hasEbikeCargoCart = true;
      break;
    case 'IBC_TOTE_275GAL':
      s.water.ibcTotesCount += 1;
      s.water.freshCapacityGal += ITEMS.IBC_TOTE_275GAL.capacityGallons;
      break;
    case 'RAIN_GUTTER_KIT':
      s.water.hasRainCatchment = true;
      break;
    case 'RAIN_CISTERN_550GAL':
      s.water.hasRainCistern = true;
      s.water.freshCapacityGal += ITEMS.RAIN_CISTERN_550GAL.capacityGallons;
      break;
    case 'GREYWATER_FILTER':
      s.water.hasGreywaterFilter = true;
      break;
    case 'COMPOSTING_TOILET':
      s.water.hasCompostingToilet = true;
      s.water.blackPct = 0;
      break;
    case 'WICKING_GARDEN_BED':
      s.homestead.gardenBeds.push({
        id: `bed-${s.homestead.gardenBeds.length + 1}`,
        cropId: 'HEIRLOOM_TOMATOES',
        moisturePct: 65,
        growthPct: 10,
        readyHarvests: 0,
        shaded: true,
      });
      break;
    case 'EMERGENCY_FUEL_CANISTER':
      s.homestead.vehicleFuelGal = clamp(
        s.homestead.vehicleFuelGal + ITEMS.EMERGENCY_FUEL_CANISTER.volumeGallons,
        0,
        s.homestead.vehicleFuelMaxGal
      );
      break;
    case 'DEEP_AQUIFER_WELL':
      s.water.hasDeepWell = true;
      s.power.ownedAppliances.DEEP_AQUIFER_WELL = true;
      break;
    case 'GAS_STATION_BURRITO':
      s.economy.burritoStockRemaining = Math.max(0, s.economy.burritoStockRemaining - 1);
      s.player.pantry.burritos += 1;
      break;
    case 'COOP_BEANS_AND_RICE':
      s.player.pantry.beansAndRiceServings += ITEMS.COOP_BEANS_AND_RICE.servingsCount;
      break;
    case 'PAPERBACK_NOVEL':
      s.player.ownedLeisure.novel = true;
      break;
    case 'ACOUSTIC_GUITAR':
      s.player.ownedLeisure.guitar = true;
      break;
    default:
      break;
  }

  ctx.addLog(`Purchased & deployed ${itemName} (-$${item.costUsd}).`, 'good');
  ctx.recompute();
  ctx.emitDomainEvent('ITEM_PURCHASED', { itemId });
  return { ok: true, message: `Deployed ${itemName}.`, soundHint: 'cash', popupText: 'Installed!' };
}

export interface TownRunOptions {
  transportMode?: 'TRUCK' | 'EBIKE';
  buyWater50Gal: boolean;
  dumpBlackwater: boolean;
  refuelFull: boolean;
  repairRv: boolean;
  sellAllCrops: boolean;
  buyBurritos: number;
  buyBeansBags: number;
}

export function dispatchTownRunAction(ctx: SimContext, options: TownRunOptions): ActionResult {
  const s = ctx.state;
  const copy = getCopy();
  if (s.story.prologueActive || !s.story.coopUnlocked) {
    return {
      ok: false,
      message: s.story.prologueActive
        ? copy.stations.rvCab.prologueCabLocked
        : copy.sim.coopLockedPreContact,
      soundHint: 'warn',
    };
  }

  const tier = PLOT_TIERS[s.plotTier];
  const mode = options.transportMode ?? 'TRUCK';

  if (options.buyBurritos > s.economy.burritoStockRemaining) {
    return {
      ok: false,
      message:
        s.economy.burritoStockRemaining === 0
          ? copy.sim.burritosSoldOut
          : `Only ${s.economy.burritoStockRemaining} frozen burrito(s) remain in basin freezers.`,
      soundHint: 'warn',
    };
  }

  if (mode === 'EBIKE') {
    if (!s.homestead.hasEbikeCargoCart) {
      return { ok: false, message: `Purchase ${getItemName('EBIKE_CARGO_CART')} from the Mailbox first.`, soundHint: 'warn' };
    }
    if (s.power.bmsCutoffActive) {
      return { ok: false, message: 'Battery BMS cutoff active (<10% SOC). Recharge before taking the E-Bike.', soundHint: 'warn' };
    }
    const minFloorWh = s.power.batteryMaxWh * 0.12;
    const whCost = ITEMS.EBIKE_CARGO_CART.basinRunWhCost;
    if (s.power.batteryStoredWh - whCost < minFloorWh) {
      return { ok: false, message: `Need ${whCost}Wh spare charge above BMS safety reserve for E-Bike basin haul.`, soundHint: 'warn' };
    }
  } else {
    if (s.homestead.vehicleFuelGal < tier.townTripFuelGal) {
      return { ok: false, message: `Need ${tier.townTripFuelGal} gal pickup fuel for round-trip to Co-Op town.`, soundHint: 'warn' };
    }
    if (s.homestead.rvIntegrityPct < 15) {
      return { ok: false, message: 'Project trailer/chassis integrity too low for town run — repair first.', soundHint: 'warn' };
    }
    if (s.homestead.tireConditionPct < 10) {
      return { ok: false, message: `Tires bald (<10%) — order ${getItemName('ALL_TERRAIN_TIRES')} at the Mailbox first.`, soundHint: 'warn' };
    }
  }

  if (mode === 'TRUCK' && options.refuelFull && s.economy.lastFuelRationDay === s.dayTotal) {
    return {
      ok: false,
      message: 'Co-Op reserve fuel ration (+6 gal) already claimed today — return tomorrow or trade for a canister.',
      soundHint: 'warn',
    };
  }

  const blowoutOccurred = mode === 'TRUCK' && s.homestead.tireConditionPct < 25;
  let cost = blowoutOccurred ? 45 : 0;
  if (options.buyWater50Gal) cost += mode === 'EBIKE' ? 8 : 15;
  if (mode === 'TRUCK' && options.dumpBlackwater) cost += 10;
  const fuelNeeded =
    mode === 'TRUCK'
      ? Math.min(6, Math.max(0, s.homestead.vehicleFuelMaxGal - (s.homestead.vehicleFuelGal - tier.townTripFuelGal)))
      : 0;
  if (mode === 'TRUCK' && options.refuelFull) cost += Math.round(fuelNeeded * 4.25);
  if (mode === 'TRUCK' && options.repairRv) cost += 85;
  cost += options.buyBurritos * ITEMS.GAS_STATION_BURRITO.costUsd;
  cost += options.buyBeansBags * ITEMS.COOP_BEANS_AND_RICE.costUsd;

  let cropRevenue = 0;
  if (options.sellAllCrops) {
    for (const [cId, count] of Object.entries(s.player.pantry.crops) as Array<[CropId, number]>) {
      if (count > 0) {
        cropRevenue += count * CROPS[cId].sellValueUsd;
      }
    }
  }

  if (s.player.cashUsd + cropRevenue < cost) {
    return {
      ok: false,
      message: `Co-Op order costs $${cost}, but you have $${Math.floor(s.player.cashUsd)}.`,
      soundHint: 'warn',
    };
  }

  if (options.sellAllCrops && cropRevenue > 0) {
    for (const cId of Object.keys(s.player.pantry.crops) as CropId[]) {
      s.player.pantry.crops[cId] = 0;
    }
    s.player.cashUsd += cropRevenue;
    s.economy.totalEarnedUsd += cropRevenue;
    ctx.daily.cashEarned += cropRevenue;
    ctx.addLog(`Sold farmstand harvest at Co-Op market (+$${cropRevenue}).`, 'good');
  }

  s.player.cashUsd -= cost;
  s.economy.totalSpentUsd += cost;
  ctx.daily.cashSpent += cost;

  if (mode === 'EBIKE') {
    const whCost = ITEMS.EBIKE_CARGO_CART.basinRunWhCost;
    s.power.batteryStoredWh = clamp(s.power.batteryStoredWh - whCost, 0, s.power.batteryMaxWh);
    ctx.daily.consumedWh += whCost;
    if (options.buyWater50Gal) {
      s.water.freshGal = clamp(
        s.water.freshGal + ITEMS.EBIKE_CARGO_CART.maxWaterGal,
        0,
        s.water.freshCapacityGal
      );
    }
  } else {
    s.homestead.vehicleFuelGal = Math.max(0, s.homestead.vehicleFuelGal - tier.townTripFuelGal);
    s.homestead.rvIntegrityPct = clamp(s.homestead.rvIntegrityPct - tier.townTripWearPct, 0, 100);
    const tireWearMult = s.homestead.hasAllTerrainTires ? ITEMS.ALL_TERRAIN_TIRES.wearMultiplier : 1.0;
    s.homestead.tireConditionPct = clamp(
      s.homestead.tireConditionPct - tier.townTripWearPct * 1.4 * tireWearMult,
      0,
      100
    );
    if (blowoutOccurred) {
      s.homestead.tireConditionPct = clamp(Math.min(20, Math.max(15, s.homestead.tireConditionPct + 8)), 0, 100);
      ctx.addLog('Washboard tire blowout en route! Emergency spare limped home (+$45 & +45m).', 'warn');
    }

    if (options.buyWater50Gal) {
      s.water.freshGal = clamp(s.water.freshGal + 50, 0, s.water.freshCapacityGal);
    }
    if (options.dumpBlackwater) {
      s.water.blackPct = 0;
    }
    if (options.refuelFull) {
      s.homestead.vehicleFuelGal = clamp(
        s.homestead.vehicleFuelGal + fuelNeeded,
        0,
        s.homestead.vehicleFuelMaxGal
      );
      s.economy.lastFuelRationDay = s.dayTotal;
    }
    if (options.repairRv) {
      s.homestead.rvIntegrityPct = clamp(s.homestead.rvIntegrityPct + 25, 0, 100);
      s.homestead.tireConditionPct = clamp(s.homestead.tireConditionPct + 20, 0, 100);
    }
  }

  if (options.buyBurritos > 0) {
    s.economy.burritoStockRemaining = Math.max(0, s.economy.burritoStockRemaining - options.buyBurritos);
    s.player.pantry.burritos += options.buyBurritos;
  }
  if (options.buyBeansBags > 0) {
    s.player.pantry.beansAndRiceServings += options.buyBeansBags * ITEMS.COOP_BEANS_AND_RICE.servingsCount;
  }

  for (const gig of s.economy.gigs) {
    if (gig.accepted && !gig.completed && gig.requirementType === 'TOWN_ERRAND') {
      gig.progress += 1;
      if (gig.progress >= gig.target) {
        gig.completed = true;
        s.player.cashUsd += gig.rewardUsd;
        s.economy.totalEarnedUsd += gig.rewardUsd;
        ctx.daily.cashEarned += gig.rewardUsd;
        const neighborName = copy.neighbors[gig.neighborId]?.name ?? NEIGHBORS[gig.neighborId].name;
        ctx.addLog(`Completed ${neighborName}'s Errand (+$${gig.rewardUsd}).`, 'good');
        ctx.emitDomainEvent('GIG_COMPLETED', { gigId: gig.id, rewardUsd: gig.rewardUsd });
      }
    }
  }

  s.player.cabinFeverPct = clamp(s.player.cabinFeverPct - 18, 0, 100);
  const tripMins = mode === 'EBIKE' ? Math.round(tier.townTripMinutes * 1.45) : tier.townTripMinutes + (blowoutOccurred ? 45 : 0);
  ctx.tickMinutes(tripMins);

  if (mode === 'EBIKE') {
    ctx.addLog(`Completed E-Bike Co-Op haul (-$${cost}, -${ITEMS.EBIKE_CARGO_CART.basinRunWhCost}Wh, 0g fuel).`, 'info');
  } else {
    ctx.addLog(`Completed pickup Co-Op run (-$${cost}, -${tier.townTripFuelGal} gal fuel).`, 'info');
  }
  ctx.emitDomainEvent('TOWN_RUN_COMPLETED', { cost, cropRevenue, mode });
  return {
    ok: true,
    message:
      mode === 'EBIKE'
        ? `E-Bike Co-Op haul done (-$${cost}, -${ITEMS.EBIKE_CARGO_CART.basinRunWhCost}Wh).`
        : blowoutOccurred
        ? `Pickup run complete with +$45 blowout delay (-$${cost}).`
        : cropRevenue > 0
        ? `Pickup run complete (-$${cost}, sold crops +$${cropRevenue}).`
        : `Pickup run complete (-$${cost}).`,
    soundHint: blowoutOccurred ? 'warn' : mode === 'EBIKE' ? 'ebike' : 'engine',
    popupText: blowoutOccurred
      ? 'Tire Blowout -$45'
      : cropRevenue > 0
      ? `+$${cropRevenue} Crops`
      : mode === 'EBIKE'
      ? 'E-Bike Haul Done'
      : 'Pickup Run Done',
  };
}

export function visitNeighborAction(
  ctx: SimContext,
  neighborId: NeighborId,
  mode: 'WALK' | 'EBIKE'
): ActionResult {
  const s = ctx.state;
  const copy = getCopy();
  if (s.story.prologueActive || !s.story.coopUnlocked) {
    return {
      ok: false,
      message: s.story.prologueActive
        ? copy.stations.rvCab.prologueCabLocked
        : copy.sim.coopLockedPreContact,
      soundHint: 'warn',
    };
  }

  const neighborName = copy.neighbors[neighborId]?.name ?? NEIGHBORS[neighborId].name;
  const heat = isHeatStressed(s);

  if (mode === 'EBIKE') {
    if (!s.homestead.hasEbikeCargoCart) {
      return { ok: false, message: `Order ${getItemName('EBIKE_CARGO_CART')} at the Mailbox to ride.`, soundHint: 'warn' };
    }
    if (s.power.bmsCutoffActive) {
      return { ok: false, message: 'Battery BMS cutoff active (<10% SOC). Recharge before riding E-Bike.', soundHint: 'warn' };
    }
    const minReserve = s.power.batteryMaxWh * 0.12;
    const whCost = ITEMS.EBIKE_CARGO_CART.neighborWhCost;
    if (s.power.batteryStoredWh - whCost < minReserve) {
      return { ok: false, message: `Need ${whCost}Wh above BMS safety reserve to ride E-Bike.`, soundHint: 'warn' };
    }
    s.power.batteryStoredWh = clamp(s.power.batteryStoredWh - whCost, 0, s.power.batteryMaxWh);
    ctx.daily.consumedWh += whCost;
    s.player.hydrationGal = clamp(s.player.hydrationGal - 0.08, 0, BALANCE.player.maxHydrationGal);
    s.player.restHours = clamp(s.player.restHours - 0.35, 0, BALANCE.player.maxRestHours);
    ctx.tickMinutes(15);
  } else {
    const hydCost = heat ? 0.42 : 0.25;
    const restCost = heat ? 1.7 : 1.2;
    if (s.player.hydrationGal < hydCost + 0.2) {
      return { ok: false, message: copy.sim.walkDehydrated, soundHint: 'warn' };
    }
    if (s.player.restHours < restCost + 0.5) {
      return { ok: false, message: copy.sim.walkFatigued, soundHint: 'warn' };
    }
    s.player.hydrationGal = clamp(s.player.hydrationGal - hydCost, 0, BALANCE.player.maxHydrationGal);
    s.player.restHours = clamp(s.player.restHours - restCost, 0, BALANCE.player.maxRestHours);
    ctx.tickMinutes(heat ? 65 : 45);
  }

  s.player.cabinFeverPct = clamp(s.player.cabinFeverPct - 15, 0, 100);
  const alreadyVisitedToday = s.story.lastVisitedNeighbor[neighborId] === s.dayTotal;
  s.story.lastVisitedNeighbor[neighborId] = s.dayTotal;

  let perkText = copy.sim.visitCaughtUp;
  if (!alreadyVisitedToday) {
    if (neighborId === 'ELENA') {
      s.player.moralePct = clamp(s.player.moralePct + 10, 0, 100);
      s.player.pantry.beansAndRiceServings += 1;
      perkText = copy.sim.elenaPerk;
    } else if (neighborId === 'KOJI') {
      s.player.moralePct = clamp(s.player.moralePct + 7, 0, 100);
      s.power.batteryHealthPct = clamp(s.power.batteryHealthPct + 1, 0, 100);
      perkText = copy.sim.kojiPerk;
    } else if (neighborId === 'MATEO') {
      s.homestead.rvIntegrityPct = clamp(s.homestead.rvIntegrityPct + 5, 0, 100);
      s.homestead.tireConditionPct = clamp(s.homestead.tireConditionPct + 4, 0, 100);
      perkText = copy.sim.mateoPerk;
    } else {
      const targetBed = s.homestead.gardenBeds[0];
      if (targetBed) {
        targetBed.moisturePct = clamp(targetBed.moisturePct + 20, 0, 100);
        targetBed.growthPct = clamp(targetBed.growthPct + 18, 0, 100);
      }
      s.player.moralePct = clamp(s.player.moralePct + 6, 0, 100);
      perkText = copy.sim.samiraPerk;
    }
  } else {
    s.player.moralePct = clamp(s.player.moralePct + 4, 0, 100);
  }

  ctx.addLog(`Visited ${neighborName} (${mode === 'EBIKE' ? 'E-Bike 15m' : 'Walk'}): ${perkText}`, 'good');
  ctx.recompute();
  ctx.emitDomainEvent('NEIGHBOR_VISITED', { neighborId, mode });
  return {
    ok: true,
    message: `${neighborName}: ${perkText}`,
    soundHint: mode === 'EBIKE' ? 'ebike' : 'success',
    popupText: `Visited ${neighborName.split(' ')[0]}`,
  };
}

export function launchExpeditionAction(ctx: SimContext, stage: 1 | 2 | 3): ActionResult {
  const s = ctx.state;
  const copy = getCopy();
  if (s.story.prologueActive || !s.story.coopUnlocked) {
    return {
      ok: false,
      message: s.story.prologueActive
        ? copy.stations.rvCab.prologueCabLocked
        : copy.sim.coopLockedPreContact,
      soundHint: 'warn',
    };
  }

  const spec = EXPEDITIONS.find((e) => e.stage === stage);
  if (!spec) {
    return { ok: false, message: 'Unknown expedition sector.', soundHint: 'warn' };
  }
  const expCopy = copy.expeditions[spec.id as keyof typeof copy.expeditions] ?? spec;

  if (s.story.expeditionStage >= stage) {
    return { ok: false, message: `Sector ${stage} already searched — check your Clues Ledger.`, soundHint: 'click' };
  }
  if (s.story.clues.some((c) => c.foundDay === s.dayTotal)) {
    return {
      ok: false,
      message: 'Truck cooling & arroyo trail team resting — launch next search expedition tomorrow.',
      soundHint: 'warn',
    };
  }
  if (s.story.expeditionStage + 1 !== stage) {
    return { ok: false, message: `Search Sector ${s.story.expeditionStage + 1} first to clear the arroyo route.`, soundHint: 'warn' };
  }
  if (s.homestead.vehicleFuelGal < spec.fuelCostGal) {
    return {
      ok: false,
      message: `Need ${spec.fuelCostGal} gal pickup fuel for "${expCopy.title}". Save truck gas or trade for canisters.`,
      soundHint: 'warn',
    };
  }
  if (s.homestead.rvIntegrityPct < spec.minIntegrityPct) {
    return {
      ok: false,
      message: `Chassis integrity (${Math.round(s.homestead.rvIntegrityPct)}%) below ${spec.minIntegrityPct}% threshold for deep arroyo run.`,
      soundHint: 'warn',
    };
  }
  if (s.homestead.tireConditionPct < spec.minTirePct) {
    return {
      ok: false,
      message: `Tires (${Math.round(s.homestead.tireConditionPct)}%) too worn for ${spec.minTirePct}%+ boulder trail — repair or fit All-Terrains.`,
      soundHint: 'warn',
    };
  }

  s.homestead.vehicleFuelGal = clamp(s.homestead.vehicleFuelGal - spec.fuelCostGal, 0, s.homestead.vehicleFuelMaxGal);
  s.homestead.rvIntegrityPct = clamp(s.homestead.rvIntegrityPct - spec.wearIntegrityPct, 0, 100);
  const tireMult = s.homestead.hasAllTerrainTires ? ITEMS.ALL_TERRAIN_TIRES.wearMultiplier : 1.0;
  s.homestead.tireConditionPct = clamp(s.homestead.tireConditionPct - spec.wearTirePct * tireMult, 0, 100);

  s.story.expeditionStage = stage;
  s.story.clues.push({
    id: spec.id,
    stage: spec.stage,
    title: expCopy.clueTitle,
    detail: expCopy.clueDetail,
    salvageSummary: expCopy.salvageSummary,
    foundDay: s.dayTotal,
  });

  if (stage === 1) {
    s.power.rooftopPanels200W += 1;
    s.player.pantry.beansAndRiceServings += 2;
    s.player.cashUsd += 95;
    s.economy.totalEarnedUsd += 95;
    ctx.daily.cashEarned += 95;
  } else if (stage === 2) {
    s.power.batteryPacks += 1;
    s.power.batteryMaxWh += ITEMS.BATT_LIFEPO4_1280WH.nominalCapacityWh;
    s.power.batteryStoredWh = clamp(
      s.power.batteryStoredWh + Math.round(ITEMS.BATT_LIFEPO4_1280WH.nominalCapacityWh * 0.7),
      0,
      s.power.batteryMaxWh
    );
    s.homestead.rvIntegrityPct = clamp(s.homestead.rvIntegrityPct + 15, 0, 100);
  } else {
    s.power.groundPanels400W += 1;
    s.homestead.gardenBeds.push({
      id: `bed-${s.homestead.gardenBeds.length + 1}`,
      cropId: 'MOJAVE_CHILI',
      moisturePct: 75,
      growthPct: 35,
      readyHarvests: 0,
      shaded: true,
    });
    s.homestead.vehicleFuelGal = clamp(s.homestead.vehicleFuelGal + 4, 0, s.homestead.vehicleFuelMaxGal);
  }

  s.player.moralePct = clamp(s.player.moralePct + 12, 0, 100);
  s.player.cabinFeverPct = clamp(s.player.cabinFeverPct - 20, 0, 100);
  ctx.tickMinutes(spec.durationMinutes);
  ctx.addLog(`Expedition ${stage} ("${expCopy.title}"): ${expCopy.clueTitle}. Salvaged: ${expCopy.salvageSummary}`, 'good');
  ctx.recompute();
  ctx.emitDomainEvent('EXPEDITION_COMPLETED', { stage, clueId: spec.id });
  return {
    ok: true,
    message: `Expedition ${stage} Clue Found: ${expCopy.clueTitle}!`,
    soundHint: 'engine',
    popupText: `Clue #${stage} & Salvage!`,
  };
}

export function acceptGigAction(ctx: SimContext, gigId: string): ActionResult {
  const s = ctx.state;
  const copy = getCopy();
  if (s.story.prologueActive || !s.story.coopUnlocked) {
    return {
      ok: false,
      message: s.story.prologueActive
        ? copy.stations.rvCab.prologueCabLocked
        : copy.sim.coopLockedPreContact,
      soundHint: 'warn',
    };
  }
  const gig = s.economy.gigs.find((g) => g.id === gigId);
  if (!gig) return { ok: false, message: 'Gig no longer available.', soundHint: 'warn' };
  if (gig.accepted) return { ok: false, message: 'Gig already accepted.', soundHint: 'click' };
  const neighborName = copy.neighbors[gig.neighborId]?.name ?? NEIGHBORS[gig.neighborId].name;

  if (gig.requirementType === 'INSTANT_REPAIR') {
    if (s.minuteOfDay < 6 * 60 || s.minuteOfDay > 18 * 60) {
      return {
        ok: false,
        message: copy.sim.daylightShiftOnly,
        soundHint: 'warn',
      };
    }
    if (s.player.restHours < 3.5) {
      return { ok: false, message: copy.sim.needRestShift, soundHint: 'warn' };
    }
    gig.accepted = true;
    gig.progress = gig.target;
    gig.completed = true;
    ctx.tickMinutes(120);
    // Deduct additional ~1.7h on top of 120m ambient drain (total ~3.0h stamina spent)
    s.player.restHours = clamp(s.player.restHours - 1.7, 0, BALANCE.player.maxRestHours);
    s.player.cashUsd += gig.rewardUsd;
    s.economy.totalEarnedUsd += gig.rewardUsd;
    ctx.daily.cashEarned += gig.rewardUsd;
    ctx.addLog(`Helped ${neighborName} with "${gig.title}" (-3h stamina, +$${gig.rewardUsd}).`, 'good');
    ctx.emitDomainEvent('GIG_COMPLETED', { gigId: gig.id, rewardUsd: gig.rewardUsd });
    return { ok: true, message: `Earned +$${gig.rewardUsd} helping ${neighborName}!`, soundHint: 'cash', popupText: `+$${gig.rewardUsd}` };
  }

  gig.accepted = true;
  ctx.addLog(`Accepted ${neighborName}'s request: ${gig.title}.`, 'info');
  ctx.emitDomainEvent('GIG_ACCEPTED', { gigId: gig.id });
  return { ok: true, message: `Accepted "${gig.title}".`, soundHint: 'success' };
}


