import type { HomesteadScene, SimState } from './types';

export type InteractableKind =
  | 'SOLAR'
  | 'RV_DOOR'
  | 'RV_EXIT'
  | 'RV_CAB'
  | 'GARDEN'
  | 'WATER'
  | 'POWER_PANEL'
  | 'MAILBOX'
  | 'STARGAZE'
  | 'SLEEP'
  | 'KITCHEN'
  | 'BATH'
  | 'LEISURE'
  | 'NICKI'
  | 'WIND_TURBINE';

export interface WorldInteractable {
  id: string;
  kind: InteractableKind;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  requiresRoof?: boolean;
  promptText: string;
  label: string;
  sublabel: string;
}

export const VIEW_W = 960;
export const VIEW_H = 640;

export const EXTERIOR_W = 1600;
export const EXTERIOR_GROUND_Y = 485;
export const EXTERIOR_ROOF_Y = 304;
export const LADDER_X_MIN = 816;
export const LADDER_X_MAX = 856;
export const ROOF_X_MIN = 582;
export const ROOF_X_MAX = 852;

export const INTERIOR_W = 960;
export const INTERIOR_FLOOR_Y = 472;
export const INTERIOR_X_MIN = 100;
export const INTERIOR_X_MAX = 860;

export function getWorldInteractables(s: SimState, scene: HomesteadScene): WorldInteractable[] {
  if (scene === 'INSIDE_RV') {
    const hasGuitar = s.player.ownedLeisure.guitar;
    const hasTv = s.power.ownedAppliances.TV_MEDIA_SETUP;
    const leisureHint = hasGuitar
      ? 'Read, Play Guitar (0W), or Watch TV'
      : hasTv
      ? 'Read Novel (0W) or Watch TV (120W)'
      : 'Read Paperback Novel (0W) & Nook';

    return [
      {
        id: 'rv-exit',
        kind: 'RV_EXIT',
        x: 105,
        y: 340,
        w: 68,
        h: 150,
        cx: 139,
        cy: 410,
        promptText: '[Space] Step Outside',
        label: 'RV Cabin Door',
        sublabel: s.story.prologueActive
          ? 'Step onto Nicki Abdul’s desert compound'
          : 'Exit onto your Joshua Tree desert parcel',
      },
      {
        id: 'rv-power',
        kind: 'POWER_PANEL',
        x: 180,
        y: 335,
        w: 34,
        h: 110,
        cx: 197,
        cy: 400,
        promptText: s.power.inverterTripped
          ? '[Space] Breaker Tripped! Open Panel'
          : '[Space] Open RV Breaker & Appliance Wall',
        label: '12V/120V RV Breaker Wall',
        sublabel: 'Toggle Lights, Fridge, Swamp Cooler, AC & Inverter',
      },
      {
        id: 'rv-bed',
        kind: 'SLEEP',
        x: 220,
        y: 350,
        w: 140,
        h: 135,
        cx: 290,
        cy: 415,
        promptText: '[Space] Open Bunk (Sleep or Power Nap)',
        label: 'Cozy Cabover Bunk',
        sublabel: `Rest ${s.player.restHours.toFixed(1)}/16h · Sleep until dawn or nap 1–8h`,
      },
      {
        id: 'rv-kitchen',
        kind: 'KITCHEN',
        x: 395,
        y: 355,
        w: 140,
        h: 130,
        cx: 465,
        cy: 420,
        promptText: '[Space] Open Galley Kitchen & Pantry',
        label: 'Galley Kitchen & 12V Fridge',
        sublabel: `Calories ${Math.round(s.player.caloriesKcal)}/3000 kcal · Cook meals, tea & snacks`,
      },
      {
        id: 'rv-bath',
        kind: 'BATH',
        x: 565,
        y: 360,
        w: 105,
        h: 125,
        cx: 618,
        cy: 420,
        promptText: '[Space] Sponge Bath (-0.5g · +25% Hyg)',
        label: 'RV Sink & Wash Station',
        sublabel: `Hygiene ${Math.round(s.player.hygienePct)}% · Recovers 75% greywater`,
      },
      {
        id: 'rv-leisure',
        kind: 'LEISURE',
        x: 705,
        y: 345,
        w: 145,
        h: 140,
        cx: 778,
        cy: 415,
        promptText: '[Space] Open Leisure Nook',
        label: 'Leisure & Entertainment Nook',
        sublabel: `${leisureHint} · Morale ${Math.round(s.player.moralePct)}%`,
      },
    ];
  }

  // EXTERIOR SIDE-SCROLLER INTERACTABLES
  const list: WorldInteractable[] = [];
  if (!s.story.prologueActive) {
    list.push({
      id: 'coop-mailbox',
      kind: 'MAILBOX',
      x: 112,
      y: 410,
      w: 56,
      h: 90,
      cx: 140,
      cy: 445,
      promptText: s.story.coopUnlocked
        ? '[Space] Open Co-Op Mailbox & Catalog'
        : '[Space] Check In at Joshua Tree Co-Op Post',
      label: s.story.coopUnlocked ? 'Co-Op Parcel Post & Catalog' : 'Joshua Tree Co-Op Welcome Post',
      sublabel: s.story.coopUnlocked
        ? `${s.economy.gigs.filter((g) => !g.completed).length} neighbor requests · Order upgrades`
        : 'Meet Elena & Mateo at the gate post to unlock the Field Guide & Catalog',
    });
  }
  list.push(
    {
      id: 'water-station',
      kind: 'WATER',
      x: 245,
      y: 365,
      w: 165,
      h: 135,
      cx: 328,
      cy: 430,
      promptText: `[Space] Drink Cool Water (-0.25g · ${s.water.freshGal.toFixed(1)}g left)`,
      label: 'Water Totes & Drinking Spigot',
      sublabel: `${s.water.freshGal.toFixed(1)}/${s.water.freshCapacityGal} gal fresh · ${s.water.greyGal.toFixed(1)} gal greywater`,
    },
    {
      id: 'rv-cab',
      kind: 'RV_CAB',
      x: 456,
      y: 382,
      w: 100,
      h: 112,
      cx: 506,
      cy: 438,
      promptText: s.story.prologueActive
        ? '[Space] Check Nicki’s Pickup Truck'
        : '[Space] Open Pickup Cab (Co-Op Travel & Search)',
      label: s.story.prologueActive
        ? 'Nicki’s Weathered Pickup Truck'
        : s.homestead.hasEbikeCargoCart
        ? 'Unhitched Pickup & Solar E-Bike'
        : 'Unhitched Desert Pickup Truck',
      sublabel: s.story.prologueActive
        ? `Fuel ${s.homestead.vehicleFuelGal.toFixed(1)}g · Parked beside the unhitched 1998 restoration project`
        : `Fuel ${s.homestead.vehicleFuelGal.toFixed(1)}g · Visit neighbors, haul supplies, or search for Nicki`,
    },
    {
      id: 'rv-door',
      kind: 'RV_DOOR',
      x: 646,
      y: 375,
      w: 64,
      h: 120,
      cx: 678,
      cy: 435,
      promptText: s.story.prologueActive ? '[Space] Enter Guest Trailer' : '[Space] Enter 1998 Project Trailer',
      label: s.story.prologueActive ? 'Nicki’s Restored Guest Rig' : '1998 Project RV Trailer',
      sublabel: `Restoration Integrity ${Math.round(s.homestead.rvIntegrityPct)}% · Interior ${Math.round(s.environment.interiorTempF)}°F`,
    },
    {
      id: 'rooftop-solar',
      kind: 'SOLAR',
      x: 595,
      y: 268,
      w: 170,
      h: 44,
      cx: 680,
      cy: 290,
      requiresRoof: true,
      promptText: `[Space] Wash Rooftop Solar (${Math.round(s.environment.panelDustPct)}% dust)`,
      label: `Rooftop Solar (${s.power.rooftopPanels200W}×200W)`,
      sublabel: `Dust ${Math.round(s.environment.panelDustPct)}% · Output ${Math.round(s.power.telemetry.solarOutputWatts)}W`,
    },
    {
      id: 'power-pedestal',
      kind: 'POWER_PANEL',
      x: 874,
      y: 412,
      w: 60,
      h: 82,
      cx: 904,
      cy: 445,
      promptText: s.power.inverterTripped
        ? '[Space] Breaker Tripped! Open Switchboard'
        : '[Space] Open Power Pedestal & Switches',
      label: s.power.inverterTripped ? 'Inverter Tripped!' : 'Power Pedestal & LiFePO4',
      sublabel: s.power.inverterTripped
        ? 'Breaker tripped — Open panel to reset'
        : `SOC ${Math.round((s.power.batteryStoredWh / Math.max(1, s.power.batteryMaxWh)) * 100)}% · Toggle Inverter & Loads`,
    }
  );

  if (s.story.prologueActive) {
    list.push({
      id: 'nicki-abdul',
      kind: 'NICKI',
      x: 758,
      y: 392,
      w: 52,
      h: 98,
      cx: 784,
      cy: 442,
      promptText: '[Space] Interview Nicki Abdul',
      label: 'Nicki Abdul',
      sublabel: '1980s icon turned off-grid solar restorer · Click or press Space to talk',
    });
  }

  if (s.power.windTurbines400W > 0) {
    list.push({
      id: 'wind-turbine',
      kind: 'WIND_TURBINE',
      x: 1148,
      y: 290,
      w: 56,
      h: 196,
      cx: 1176,
      cy: 430,
      promptText: `[Space] Inspect Wind Turbine (+${Math.round(s.power.telemetry.windOutputWatts)}W)`,
      label: `${s.power.windTurbines400W}× 400W Desert Wind Turbine`,
      sublabel: `Wind ${s.environment.windSpeedMph.toFixed(1)} mph · Generating +${Math.round(s.power.telemetry.windOutputWatts)}W`,
    });
  }

  if (s.power.groundPanels400W > 0) {
    list.push({
      id: 'ground-solar',
      kind: 'SOLAR',
      x: 980,
      y: 415,
      w: Math.min(180, s.power.groundPanels400W * 64),
      h: 82,
      cx: 1044,
      cy: 455,
      promptText: `[Space] Wash Ground Solar (${Math.round(s.environment.panelDustPct)}% dust)`,
      label: `Ground Bifacial Array (${s.power.groundPanels400W}×400W)`,
      sublabel: `Dust ${Math.round(s.environment.panelDustPct)}% · Output ${Math.round(s.power.telemetry.solarOutputWatts)}W`,
    });
  }

  s.homestead.gardenBeds.forEach((bed, idx) => {
    const bx = 1235 + idx * 78;
    const by = 432;
    list.push({
      id: bed.id,
      kind: 'GARDEN',
      x: bx,
      y: by,
      w: 68,
      h: 64,
      cx: bx + 34,
      cy: by + 32,
      promptText:
        bed.readyHarvests > 0
          ? `[Space] Harvest Bed #${idx + 1} · [F] Crops`
          : `[Space] Water Bed #${idx + 1} (${Math.round(bed.moisturePct)}%) · [F] Crops`,
      label: `Shaded Wicking Bed #${idx + 1}`,
      sublabel:
        bed.readyHarvests > 0
          ? `${bed.readyHarvests} ready · Click or [F] to swap crop`
          : `Moisture ${Math.round(bed.moisturePct)}% · Growth ${Math.round(bed.growthPct)}%`,
    });
  });

  list.push({
    id: 'joshua-overlook',
    kind: 'STARGAZE',
    x: 1500,
    y: 350,
    w: 75,
    h: 145,
    cx: 1538,
    cy: 430,
    promptText: '[Space] Stargaze & Sketch Desert (0W · 1h)',
    label: 'Joshua Tree Overlook',
    sublabel: 'Zero-watt analog leisure · Eases Cabin Fever',
  });

  return list;
}

export function findNearestSideInteractable(
  ax: number,
  ay: number,
  onRoof: boolean,
  interactables: WorldInteractable[],
  maxDist = 54
): WorldInteractable | null {
  let best: WorldInteractable | null = null;
  let bestDist = Infinity;

  for (const item of interactables) {
    if (item.requiresRoof && !onRoof) continue;
    if (!item.requiresRoof && onRoof) continue;

    const dx = Math.abs(ax - item.cx);
    const dy = Math.abs(ay - (item.y + item.h));
    if (dx <= item.w / 2 + maxDist && dy <= 95) {
      if (dx < bestDist) {
        bestDist = dx;
        best = item;
      }
    }
  }
  return best;
}
