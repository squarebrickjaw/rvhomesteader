import React, { useState } from 'react';
import { Compass, Footprints, MapPin, Truck, Zap } from 'lucide-react';
import { getCopy, getItemName, t } from '../../i18n';
import { CROPS, EXPEDITIONS, ITEMS, NEIGHBORS, PLOT_TIERS } from '../../sim/data';
import type { ActionResult, CropId, NeighborId, SimState } from '../../sim/types';
import { NeighborPortrait } from '../NeighborPortrait';

export const MailboxCatalogView: React.FC<{
  simState: SimState;
  onAction: (res: ActionResult) => void;
  acceptGig: (gigId: string) => ActionResult;
  purchaseItem: (itemId: keyof typeof ITEMS) => ActionResult;
}> = ({ simState, onAction, acceptGig, purchaseItem }) => {
  const copy = getCopy();
  const mCopy = copy.stations.mailbox;
  if (simState.story.prologueActive || !simState.story.coopUnlocked) {
    return (
      <div className="p-3 rounded-xl bg-[#F5EFE6] border border-[#2C241E]/10 space-y-2">
        <div className="font-semibold text-[#C85A32]">{mCopy.boardTitle}</div>
        <p className="text-[11px] text-[#2C241E]/90 leading-relaxed">
          {simState.story.prologueActive ? copy.stations.rvCab.prologueCabLocked : copy.sim.coopLockedPreContact}
        </p>
      </div>
    );
  }
  const catalogEntries = Object.entries(mCopy.catalogDescriptions) as Array<[keyof typeof ITEMS, string]>;

  return (
    <>
      <div className="flex items-center justify-between font-mono tabular-nums text-[#3A7D5C] font-semibold">
        <span className="font-sans text-[#6E5D4F]">{mCopy.boardTitle}</span>
        <span>
          {copy.telemetry.cash}: ${Math.floor(simState.player.cashUsd)}
        </span>
      </div>

      <div className="space-y-2">
        {simState.economy.gigs.map((gig) => (
          <div key={gig.id} className="p-2.5 rounded-xl bg-[#F5EFE6] space-y-1.5">
            <div className="flex items-start gap-2.5">
              <NeighborPortrait neighborId={gig.neighborId} size={36} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold truncate">{gig.title}</span>
                  <span className="font-mono tabular-nums font-semibold text-[#3A7D5C] shrink-0">
                    +${gig.rewardUsd}
                  </span>
                </div>
                <p className="text-[11px] italic mt-0.5">"{gig.neighborQuote}"</p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#6E5D4F]">
              <span>{gig.description}</span>
              {!gig.completed && (
                <button
                  type="button"
                  disabled={gig.accepted && gig.requirementType !== 'INSTANT_REPAIR'}
                  onClick={() => onAction(acceptGig(gig.id))}
                  className="px-2.5 py-1 font-semibold rounded-md bg-[#3A7D5C] text-white disabled:bg-[#EAE0D0] disabled:text-[#6E5D4F] whitespace-nowrap shrink-0"
                >
                  {gig.accepted
                    ? `Active (${gig.progress.toFixed(1)}/${gig.target})`
                    : gig.requirementType === 'INSTANT_REPAIR'
                    ? copy.actionTablet.helpOut
                    : copy.actionTablet.accept}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="pt-2 border-t border-[#2C241E]/10 divide-y divide-[#2C241E]/10">
        {catalogEntries.map(([itemId, desc]) => {
          const item = ITEMS[itemId];
          const canAfford = simState.player.cashUsd >= item.costUsd;
          const alreadyOwned =
            (itemId === 'RAIN_GUTTER_KIT' && simState.water.hasRainCatchment) ||
            (itemId === 'RAIN_CISTERN_550GAL' && simState.water.hasRainCistern) ||
            (itemId === 'GREYWATER_FILTER' && simState.water.hasGreywaterFilter) ||
            (itemId === 'COMPOSTING_TOILET' && simState.water.hasCompostingToilet) ||
            (itemId === 'DEEP_AQUIFER_WELL' && simState.water.hasDeepWell) ||
            (itemId === 'DUAL_AXIS_SOLAR_TRACKER' && simState.power.hasSolarTracker) ||
            (itemId === 'THERMAL_WINDOW_QUILTS' && simState.homestead.hasThermalInsulation) ||
            (itemId === 'SHADE_AWNING_KIT' && simState.homestead.hasShadeAwning) ||
            (itemId === 'ALL_TERRAIN_TIRES' &&
              simState.homestead.hasAllTerrainTires &&
              simState.homestead.tireConditionPct >= 95) ||
            (itemId === 'EBIKE_CARGO_CART' && simState.homestead.hasEbikeCargoCart) ||
            (itemId === 'ACOUSTIC_GUITAR' && simState.player.ownedLeisure.guitar) ||
            ((itemId === 'STARLINK_TERMINAL' ||
              itemId === 'EVAP_SWAMP_COOLER' ||
              itemId === 'PORTABLE_AC_UNIT' ||
              itemId === 'CERAMIC_SPACE_HEATER' ||
              itemId === 'TV_MEDIA_SETUP') &&
              simState.power.ownedAppliances[itemId]);

          return (
            <div key={itemId} className="py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold truncate">{getItemName(itemId)}</div>
                <div className="text-[11px] text-[#6E5D4F]">{desc}</div>
              </div>
              <button
                type="button"
                disabled={alreadyOwned || !canAfford}
                onClick={() => onAction(purchaseItem(itemId))}
                className={`px-2.5 py-1 font-mono font-semibold rounded-md whitespace-nowrap shrink-0 ${
                  alreadyOwned
                    ? 'bg-[#3A7D5C]/15 text-[#3A7D5C]'
                    : 'bg-[#2C241E] text-[#FCF9F4] hover:bg-[#C85A32] disabled:opacity-35'
                }`}
              >
                {alreadyOwned ? 'Installed' : `$${item.costUsd.toLocaleString()}`}
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
};

type CabSubTab = 'NEIGHBORS' | 'SUPPLY' | 'EXPEDITION';

export const RvCabRunView: React.FC<{
  simState: SimState;
  onAction: (res: ActionResult) => void;
  dispatchTownRun: (opts: {
    transportMode?: 'TRUCK' | 'EBIKE';
    buyWater50Gal: boolean;
    dumpBlackwater: boolean;
    refuelFull: boolean;
    repairRv: boolean;
    sellAllCrops: boolean;
    buyBurritos: number;
    buyBeansBags: number;
  }) => ActionResult;
  visitNeighbor: (neighborId: NeighborId, mode: 'WALK' | 'EBIKE') => ActionResult;
  launchExpedition: (stage: 1 | 2 | 3) => ActionResult;
}> = ({ simState, onAction, dispatchTownRun, visitNeighbor, launchExpedition }) => {
  const [subTab, setSubTab] = useState<CabSubTab>('NEIGHBORS');
  const [transportMode, setTransportMode] = useState<'TRUCK' | 'EBIKE'>('TRUCK');
  const [townWater, setTownWater] = useState(true);
  const [townDump, setTownDump] = useState(false);
  const [townRefuel, setTownRefuel] = useState(false);
  const [townRepair, setTownRepair] = useState(false);
  const [townSellCrops, setTownSellCrops] = useState(true);
  const [townBurritos, setTownBurritos] = useState(Math.min(1, simState.economy.burritoStockRemaining));
  const [townBeans, setTownBeans] = useState(1);

  const copy = getCopy();
  const cCopy = copy.stations.rvCab;
  const tier = PLOT_TIERS[simState.plotTier];
  const hasEbike = simState.homestead.hasEbikeCargoCart;
  const activeMode = hasEbike && transportMode === 'EBIKE' ? 'EBIKE' : 'TRUCK';
  const totalCropValue = (Object.entries(simState.player.pantry.crops) as Array<[CropId, number]>).reduce(
    (sum, [cId, count]) => sum + count * CROPS[cId].sellValueUsd,
    0
  );
  const tripMinutes = activeMode === 'EBIKE' ? Math.round(tier.townTripMinutes * 1.45) : tier.townTripMinutes;
  const burritoMax = simState.economy.burritoStockRemaining;
  const alreadyFueledToday = simState.economy.lastFuelRationDay === simState.dayTotal;
  const fuelNeeded =
    activeMode === 'TRUCK'
      ? Math.min(
          6,
          Math.max(0, simState.homestead.vehicleFuelMaxGal - (simState.homestead.vehicleFuelGal - tier.townTripFuelGal))
        )
      : 0;
  const blowoutCost = activeMode === 'TRUCK' && simState.homestead.tireConditionPct < 25 ? 45 : 0;
  const waterCost = townWater ? (activeMode === 'EBIKE' ? 8 : 15) : 0;
  const dumpCost = activeMode === 'TRUCK' && !simState.water.hasCompostingToilet && townDump ? 10 : 0;
  const fuelCost =
    activeMode === 'TRUCK' && townRefuel && !alreadyFueledToday ? Math.round(fuelNeeded * 4.25) : 0;
  const repairCost = activeMode === 'TRUCK' && townRepair ? 85 : 0;
  const effectiveBurritos = Math.min(townBurritos, burritoMax);
  const pantryCost =
    effectiveBurritos * ITEMS.GAS_STATION_BURRITO.costUsd +
    townBeans * ITEMS.COOP_BEANS_AND_RICE.costUsd;
  const grossExpenses = blowoutCost + waterCost + dumpCost + fuelCost + repairCost + pantryCost;
  const cropCredit = townSellCrops ? totalCropValue : 0;
  const netDelta = cropCredit - grossExpenses;
  const projectedCash = simState.player.cashUsd + netDelta;
  const searchedToday = simState.story.clues.some((c) => c.foundDay === simState.dayTotal);

  if (simState.story.prologueActive || !simState.story.coopUnlocked) {
    return (
      <div className="p-3 rounded-xl bg-[#F5EFE6] border border-[#2C241E]/10 space-y-2">
        <div className="flex items-center gap-2 font-semibold text-[#C85A32]">
          <Truck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{cCopy.modeTruckLabel}</span>
        </div>
        <p className="text-[11px] text-[#2C241E]/90 leading-relaxed">
          {simState.story.prologueActive ? cCopy.prologueCabLocked : copy.sim.coopLockedPreContact}
        </p>
        <div className="text-[11px] font-mono text-[#6E5D4F]">
          Fuel: {simState.homestead.vehicleFuelGal.toFixed(1)}g · Trailer Integrity: {Math.round(simState.homestead.rvIntegrityPct)}%
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* 3-Tier Traversal Sub-Tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#EAE0D0]" role="tablist" aria-label="Travel modes">
        <button
          type="button"
          onClick={() => setSubTab('NEIGHBORS')}
          className={`py-1.5 px-1.5 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
            subTab === 'NEIGHBORS' ? 'bg-[#FCF9F4] text-[#3A7D5C] shadow-xs' : 'text-[#6E5D4F] hover:text-[#2C241E]'
          }`}
        >
          <Footprints className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{cCopy.tabNeighbors}</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('SUPPLY')}
          className={`py-1.5 px-1.5 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
            subTab === 'SUPPLY' ? 'bg-[#FCF9F4] text-[#C85A32] shadow-xs' : 'text-[#6E5D4F] hover:text-[#2C241E]'
          }`}
        >
          <Truck className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{cCopy.tabSupplyRun}</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('EXPEDITION')}
          className={`py-1.5 px-1.5 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
            subTab === 'EXPEDITION' ? 'bg-[#FCF9F4] text-[#C85A32] shadow-xs' : 'text-[#6E5D4F] hover:text-[#2C241E]'
          }`}
        >
          <Compass className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{cCopy.tabSearchNicki}</span>
        </button>
      </div>

      {subTab === 'NEIGHBORS' && (
        <div className="space-y-2">
          {!hasEbike && (
            <div className="p-2 rounded-lg bg-[#F5EFE6] text-[11px] text-[#6E5D4F] leading-snug">
              {cCopy.ebikeLockedHint}
            </div>
          )}
          {(Object.keys(NEIGHBORS) as NeighborId[]).map((nId) => {
            const prof = copy.neighbors[nId];
            const visitedToday = simState.story.lastVisitedNeighbor[nId] === simState.dayTotal;
            return (
              <div key={nId} className="p-2.5 rounded-xl bg-[#F5EFE6] space-y-2">
                <div className="flex items-start gap-2.5">
                  <NeighborPortrait neighborId={nId} size={34} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#2C241E] truncate">{prof.name}</span>
                      <span className="text-[10px] font-mono text-[#3A7D5C] shrink-0">
                        {visitedToday ? 'Visited today' : prof.role}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6E5D4F] mt-0.5 leading-snug">{prof.perkHint}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAction(visitNeighbor(nId, 'WALK'))}
                    className="py-1.5 px-2 rounded-lg bg-[#FCF9F4] hover:bg-[#EAE0D0] border border-[#2C241E]/15 text-[11px] font-semibold text-[#2C241E] whitespace-nowrap"
                  >
                    {cCopy.walkBtn}
                  </button>
                  <button
                    type="button"
                    disabled={!hasEbike}
                    onClick={() => onAction(visitNeighbor(nId, 'EBIKE'))}
                    className="py-1.5 px-2 rounded-lg bg-[#3A7D5C] hover:bg-[#2E6349] disabled:bg-[#EAE0D0] disabled:text-[#6E5D4F] text-white text-[11px] font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    <Zap className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{cCopy.ebikeBtn}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'SUPPLY' && (
        <div className="space-y-3">
          {/* Mode selector */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setTransportMode('TRUCK')}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-colors ${
                activeMode === 'TRUCK'
                  ? 'bg-[#2C241E] text-[#FCF9F4] border-[#2C241E]'
                  : 'bg-[#F5EFE6] text-[#6E5D4F] border-[#2C241E]/10'
              }`}
            >
              {cCopy.modeTruckLabel} (-{tier.townTripFuelGal}g)
            </button>
            <button
              type="button"
              disabled={!hasEbike}
              onClick={() => setTransportMode('EBIKE')}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-colors ${
                activeMode === 'EBIKE'
                  ? 'bg-[#3A7D5C] text-white border-[#3A7D5C]'
                  : 'bg-[#F5EFE6] text-[#6E5D4F] border-[#2C241E]/10 disabled:opacity-45'
              }`}
            >
              {cCopy.modeEbikeLabel} ({ITEMS.EBIKE_CARGO_CART.basinRunWhCost}Wh)
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums text-[#6E5D4F]">
            <span>
              {activeMode === 'TRUCK'
                ? `Gas: ${simState.homestead.vehicleFuelGal.toFixed(1)}g (-${tier.townTripFuelGal}g)`
                : `Battery: ${Math.round(simState.power.batteryStoredWh)}Wh (-240Wh · 0g gas)`}
            </span>
            <span>
              Trailer: {Math.round(simState.homestead.rvIntegrityPct)}% · Tires:{' '}
              <strong className={simState.homestead.tireConditionPct < 25 ? 'text-[#B91C1C]' : 'text-[#2C241E]'}>
                {Math.round(simState.homestead.tireConditionPct)}%
              </strong>
            </span>
          </div>

          {activeMode === 'TRUCK' && simState.homestead.tireConditionPct < 25 && (
            <div className="p-2 rounded-lg bg-[#FEF2F2] border border-[#B91C1C]/25 text-[#991B1B] text-[11px]">
              {simState.homestead.tireConditionPct < 10
                ? 'Tires bald (<10%): order All-Terrain Tires at the Co-Op Mailbox before driving.'
                : 'Worn tires (<25%): high washboard blowout risk (+$45 / +45m delay) unless repaired or replaced.'}
            </div>
          )}

          <div className="p-3 rounded-xl bg-[#F5EFE6] space-y-2">
            {totalCropValue > 0 && (
              <label className="flex items-center justify-between gap-2 cursor-pointer text-[#3A7D5C] font-semibold">
                <span>{cCopy.sellCrops}</span>
                <span className="flex items-center gap-2 font-mono">
                  +${totalCropValue}
                  <input
                    type="checkbox"
                    checked={townSellCrops}
                    onChange={(e) => setTownSellCrops(e.target.checked)}
                    className="accent-[#3A7D5C]"
                  />
                </span>
              </label>
            )}
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span>{cCopy.waterRefill}</span>
              <span className="flex items-center gap-2 font-mono">
                {activeMode === 'EBIKE' ? '$8' : '$15'}
                <input type="checkbox" checked={townWater} onChange={(e) => setTownWater(e.target.checked)} className="accent-[#C85A32]" />
              </span>
            </label>
            {activeMode === 'TRUCK' && !simState.water.hasCompostingToilet && (
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span>{cCopy.dumpBlackwater}</span>
                <span className="flex items-center gap-2 font-mono">
                  $10
                  <input type="checkbox" checked={townDump} onChange={(e) => setTownDump(e.target.checked)} className="accent-[#C85A32]" />
                </span>
              </label>
            )}
            {activeMode === 'TRUCK' && (
              <>
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <div>
                    <div>{cCopy.topOffFuel}</div>
                    <div className="text-[10px] text-[#6E5D4F]">
                      {alreadyFueledToday
                        ? cCopy.fuelRationClaimed
                        : t(cCopy.fuelRationHint, { gal: fuelNeeded.toFixed(1) })}
                    </div>
                  </div>
                  <span className="flex items-center gap-2 font-mono shrink-0">
                    {alreadyFueledToday ? 'Used' : `~$${fuelNeeded > 0 ? Math.round(fuelNeeded * 4.25) : 0}`}
                    <input
                      type="checkbox"
                      disabled={alreadyFueledToday || fuelNeeded <= 0.05}
                      checked={!alreadyFueledToday && townRefuel}
                      onChange={(e) => setTownRefuel(e.target.checked)}
                      className="accent-[#C85A32]"
                    />
                  </span>
                </label>
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span>{cCopy.chassisTuneUp}</span>
                  <span className="flex items-center gap-2 font-mono">
                    $85
                    <input type="checkbox" checked={townRepair} onChange={(e) => setTownRepair(e.target.checked)} className="accent-[#C85A32]" />
                  </span>
                </label>
              </>
            )}
            <div className="flex items-center justify-between gap-2 pt-1">
              <span>{t(cCopy.pantryRowLabel, { stock: burritoMax })}</span>
              <div className="flex items-center gap-2 font-mono">
                <input
                  type="number"
                  min={0}
                  max={burritoMax}
                  disabled={burritoMax <= 0}
                  value={effectiveBurritos}
                  onChange={(e) => setTownBurritos(Math.max(0, Math.min(burritoMax, Number(e.target.value))))}
                  className="w-11 px-1.5 py-0.5 bg-[#FCF9F4] border border-[#2C241E]/20 rounded disabled:opacity-40"
                  aria-label="Burritos quantity"
                />
                <input
                  type="number"
                  min={0}
                  max={5}
                  value={townBeans}
                  onChange={(e) => setTownBeans(Math.max(0, Number(e.target.value)))}
                  className="w-11 px-1.5 py-0.5 bg-[#FCF9F4] border border-[#2C241E]/20 rounded"
                  aria-label="Bulk beans quantity"
                />
              </div>
            </div>
          </div>

          {/* Live Town Run Cost Summary Ledger */}
          <div className="p-2.5 rounded-xl bg-[#FCF9F4] border border-[#2C241E]/15 space-y-1 font-mono tabular-nums text-[11px]">
            <div className="flex items-center justify-between text-[#6E5D4F]">
              <span className="font-sans">{cCopy.costSummaryExpenses}</span>
              <span>-${grossExpenses}</span>
            </div>
            {cropCredit > 0 && (
              <div className="flex items-center justify-between text-[#3A7D5C]">
                <span className="font-sans">{cCopy.costSummaryCredit}</span>
                <span>+${cropCredit}</span>
              </div>
            )}
            <div className="flex items-center justify-between font-bold border-t border-[#2C241E]/10 pt-1 text-[#2C241E]">
              <span className="font-sans">{cCopy.costSummaryNet}</span>
              <span className={netDelta >= 0 ? 'text-[#3A7D5C]' : 'text-[#C85A32]'}>
                {netDelta >= 0 ? `+$${netDelta}` : `-$${Math.abs(netDelta)}`}
              </span>
            </div>
            <div className="flex items-center justify-between text-[10px] text-[#6E5D4F]">
              <span className="font-sans">{cCopy.costSummaryAfter}</span>
              <span className={projectedCash < 0 ? 'text-[#B91C1C] font-bold' : ''}>
                ${Math.floor(projectedCash)}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={projectedCash < 0}
            onClick={() =>
              onAction(
                dispatchTownRun({
                  transportMode: activeMode,
                  buyWater50Gal: townWater,
                  dumpBlackwater: activeMode === 'TRUCK' ? townDump : false,
                  refuelFull: activeMode === 'TRUCK' && !alreadyFueledToday ? townRefuel : false,
                  repairRv: activeMode === 'TRUCK' ? townRepair : false,
                  sellAllCrops: townSellCrops,
                  buyBurritos: effectiveBurritos,
                  buyBeansBags: townBeans,
                })
              )
            }
            className="w-full py-2.5 rounded-xl bg-[#C85A32] hover:bg-[#A64623] disabled:bg-[#EAE0D0] disabled:text-[#6E5D4F] text-white font-semibold"
          >
            {t(cCopy.dispatchButton, {
              mode: activeMode === 'EBIKE' ? cCopy.modeEbikeLabel : cCopy.modeTruckLabel,
              mins: tripMinutes,
            })}
          </button>
        </div>
      )}

      {subTab === 'EXPEDITION' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#6E5D4F]">
            <span className="font-sans font-semibold text-[#2C241E]">{cCopy.expeditionHeader}</span>
            <span>Fuel: {simState.homestead.vehicleFuelGal.toFixed(1)}g</span>
          </div>
          <p className="text-[11px] text-[#6E5D4F] leading-snug">{cCopy.expeditionSub}</p>

          {searchedToday && simState.story.expeditionStage < 3 && (
            <div className="p-2 rounded-lg bg-[#FEF2F2] border border-[#B91C1C]/20 text-[11px] text-[#991B1B]">
              {cCopy.expeditionCooldownHint}
            </div>
          )}

          <div className="space-y-2">
            {EXPEDITIONS.map((exp) => {
              const expCopy = copy.expeditions[exp.id as keyof typeof copy.expeditions] ?? exp;
              const done = simState.story.expeditionStage >= exp.stage;
              const unlockedNext = simState.story.expeditionStage + 1 === exp.stage;
              const meetsFuel = simState.homestead.vehicleFuelGal >= exp.fuelCostGal;
              const meetsRig =
                simState.homestead.rvIntegrityPct >= exp.minIntegrityPct &&
                simState.homestead.tireConditionPct >= exp.minTirePct;
              const canLaunch = unlockedNext && !searchedToday && meetsFuel && meetsRig;

              return (
                <div key={exp.id} className="p-2.5 rounded-xl bg-[#F5EFE6] space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#2C241E] truncate">{expCopy.title}</span>
                    <span
                      className={`text-[10px] font-mono font-semibold shrink-0 ${
                        done ? 'text-[#3A7D5C]' : unlockedNext ? 'text-[#C85A32]' : 'text-[#6E5D4F]'
                      }`}
                    >
                      {done ? 'Searched' : `${exp.fuelCostGal}g · ${exp.durationMinutes}m`}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6E5D4F]">{expCopy.routeSubtitle}</p>
                  <div className="text-[10px] font-mono text-[#3A7D5C]">{expCopy.salvageSummary}</div>
                  {!done && (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[10px] text-[#6E5D4F] font-mono">
                        Req: {exp.minIntegrityPct}%+ Rig · {exp.minTirePct}%+ Tires
                      </span>
                      <button
                        type="button"
                        disabled={!canLaunch}
                        onClick={() => onAction(launchExpedition(exp.stage))}
                        className="px-2.5 py-1 rounded-md bg-[#C85A32] hover:bg-[#A64623] disabled:bg-[#EAE0D0] disabled:text-[#6E5D4F] text-white text-[11px] font-semibold whitespace-nowrap shrink-0"
                      >
                        {unlockedNext
                          ? searchedToday
                            ? 'Tomorrow'
                            : t(cCopy.launchExpedition, { fuel: exp.fuelCostGal })
                          : 'Locked'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#2C241E]/10 space-y-1.5">
            <div className="text-[11px] font-semibold text-[#2C241E] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#C85A32]" aria-hidden="true" />
              <span>{t(cCopy.cluesHeader, { count: simState.story.clues.length })}</span>
            </div>
            {simState.story.clues.length === 0 ? (
              <p className="text-[11px] text-[#6E5D4F]">{cCopy.noCluesYet}</p>
            ) : (
              simState.story.clues.map((clue) => (
                <div key={clue.id} className="p-2.5 rounded-lg bg-[#FCF9F4] border border-[#2C241E]/10 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#2C241E]">{clue.title}</span>
                    <span className="font-mono text-[10px] text-[#6E5D4F]">Day {clue.foundDay}</span>
                  </div>
                  <p className="text-[11px] text-[#2C241E]/85 leading-relaxed">{clue.detail}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

