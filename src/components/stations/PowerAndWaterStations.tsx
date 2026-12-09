import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { getCopy, getItemName, t } from '../../i18n';
import { CROPS, ITEMS } from '../../sim/data';
import type { ActionResult, ApplianceId, CropId, SimState } from '../../sim/types';

export const BreakerPanelView: React.FC<{
  simState: SimState;
  socPct: number;
  onAction: (res: ActionResult) => void;
  toggleInverter: () => ActionResult;
  toggleAppliance: (id: ApplianceId) => ActionResult;
  onOpenPrimer?: () => void;
}> = ({ simState, socPct, onAction, toggleInverter, toggleAppliance, onOpenPrimer }) => {
  const pCopy = getCopy().stations.power;
  const telemetry = simState.power.telemetry;
  const dcAmps = (telemetry.dcLoadWatts / 12).toFixed(1);
  const acAmps = (telemetry.acLoadWatts / 120).toFixed(1);

  return (
    <>
      {simState.story.prologueTestBenchActive && (
        <div className="p-2.5 rounded-lg bg-[#FEF3C7]/80 border border-[#D97706]/35 text-[#78350F] space-y-1">
          <div className="font-bold text-[11px]">{pCopy.testBenchBadge}</div>
          <p className="text-[11px] leading-snug">{pCopy.testBenchBody}</p>
        </div>
      )}

      {simState.power.inverterTripped && (
        <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#B91C1C]/30 text-[#991B1B] space-y-1">
          <div className="font-semibold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            <span>{pCopy.trippedTitle}</span>
          </div>
          <p>{simState.power.inverterTripReason}</p>
        </div>
      )}

      {/* Live Generation & DC/AC Amps Telemetry */}
      <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono tabular-nums">
        <div className="p-2 rounded-lg bg-[#F5EFE6]">
          <div className="text-[10px] font-sans font-semibold text-[#6E5D4F]">{pCopy.dcBusLabel}</div>
          <div className="font-bold text-[#2C241E]">
            {Math.round(telemetry.dcLoadWatts)}W · {dcAmps}A @ 12V
          </div>
          <div className="text-[10px] text-[#3A7D5C]">
            Solar +{Math.round(telemetry.solarOutputWatts)}W · Wind +{Math.round(telemetry.windOutputWatts)}W
          </div>
        </div>
        <div className="p-2 rounded-lg bg-[#F5EFE6]">
          <div className="text-[10px] font-sans font-semibold text-[#6E5D4F]">
            {t(pCopy.acBusLabel, { loss: Math.round(telemetry.inverterOverheadWatts) })}
          </div>
          <div className="font-bold text-[#C85A32]">
            {Math.round(telemetry.acLoadWatts)}W · {acAmps}A @ 120V
          </div>
          <div className="text-[10px] text-[#6E5D4F]">
            Total Draw -{Math.round(telemetry.totalDrawWatts)}W
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#F5EFE6]">
        <div>
          <div className="font-semibold">{pCopy.inverterTitle}</div>
          <div className="text-[11px] text-[#6E5D4F] font-mono tabular-nums">
            AC {Math.round(telemetry.acLoadWatts)}/{simState.power.inverterContinuousMaxW}W · SOC {socPct}%
          </div>
        </div>
        <button
          type="button"
          onClick={() => onAction(toggleInverter())}
          className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap shrink-0 ${
            simState.power.inverterTripped
              ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
              : simState.power.inverterOn
              ? 'bg-[#3A7D5C] text-white'
              : 'bg-[#EAE0D0] text-[#2C241E]'
          }`}
        >
          {simState.power.inverterTripped
            ? pCopy.resetBreaker
            : simState.power.inverterOn
            ? pCopy.inverterOn
            : pCopy.inverterOff}
        </button>
      </div>

      {onOpenPrimer && (
        <button
          type="button"
          onClick={onOpenPrimer}
          className="w-full py-1.5 px-3 rounded-lg border border-[#3A7D5C]/30 bg-[#EBF7F0] hover:bg-[#D9EFE2] text-[#276045] text-[11px] font-bold transition-colors"
        >
          {pCopy.primerLinkBtn}
        </button>
      )}

      <div className="divide-y divide-[#2C241E]/10">
        {(Object.keys(simState.power.ownedAppliances) as ApplianceId[])
          .filter((id) => simState.power.ownedAppliances[id])
          .map((id) => {
            const item = ITEMS[id];
            const active = simState.power.activeAppliances[id];
            const amps = (item.continuousWatts / (item.isDcNative ? 12 : 120)).toFixed(1);
            return (
              <div key={id} className="py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold truncate">{getItemName(id)}</div>
                  <div className="text-[11px] text-[#6E5D4F] font-mono tabular-nums">
                    {item.continuousWatts}W ({amps}A @ {item.isDcNative ? '12V DC' : '120V AC'}) · Surge {item.surgeWatts}W
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onAction(toggleAppliance(id))}
                  className={`px-3 py-1.5 rounded-md font-semibold whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#C85A32] text-white hover:bg-[#A64623]'
                      : 'bg-[#EAE0D0] text-[#2C241E] hover:bg-[#D8CAB4]'
                  }`}
                >
                  {active ? pCopy.active : pCopy.off}
                </button>
              </div>
            );
          })}
      </div>
    </>
  );
};

export const GardenBedView: React.FC<{
  simState: SimState;
  targetBedId?: string;
  onAction: (res: ActionResult) => void;
  irrigateGardenBed: (bedId: string) => ActionResult;
  harvestGardenBed: (bedId: string) => ActionResult;
  plantCropInBed: (bedId: string, cropId: CropId) => ActionResult;
}> = ({
  simState,
  targetBedId,
  onAction,
  irrigateGardenBed,
  harvestGardenBed,
  plantCropInBed,
}) => {
  const copy = getCopy();
  const gCopy = copy.stations.garden;
  const gardenBed =
    simState.homestead.gardenBeds.find((b) => b.id === targetBedId) || simState.homestead.gardenBeds[0];
  if (!gardenBed) return null;
  const gardenBedIndex = simState.homestead.gardenBeds.findIndex((b) => b.id === gardenBed.id);

  return (
    <div className="space-y-3">
      <div className="p-2.5 rounded-lg bg-[#F5EFE6] flex items-center justify-between font-mono tabular-nums">
        <span className="font-sans font-semibold">
          Bed #{gardenBedIndex + 1} · {copy.crops[gardenBed.cropId].name}
        </span>
        <span>
          {Math.round(gardenBed.moisturePct)}% H2O · {Math.round(gardenBed.growthPct)}%
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onAction(irrigateGardenBed(gardenBed.id))}
          className="flex-1 py-2 px-3 rounded-lg bg-[#2F7CA3] hover:bg-[#246282] text-white font-semibold"
        >
          {gCopy.waterBtn}
        </button>
        {gardenBed.readyHarvests > 0 && (
          <button
            type="button"
            onClick={() => onAction(harvestGardenBed(gardenBed.id))}
            className="flex-1 py-2 px-3 rounded-lg bg-[#3A7D5C] hover:bg-[#2E6349] text-white font-semibold"
          >
            {t(gCopy.harvestBtn, { count: gardenBed.readyHarvests })}
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="font-semibold text-[#6E5D4F]">{gCopy.plantHeading}</div>
        <div className="grid grid-cols-2 gap-1.5">
          {(Object.keys(CROPS) as CropId[]).map((cId) => {
            const crop = CROPS[cId];
            const cropLabel = copy.crops[cId].name;
            const selected = gardenBed.cropId === cId;
            return (
              <button
                key={cId}
                type="button"
                onClick={() => onAction(plantCropInBed(gardenBed.id, cId))}
                className={`p-2 rounded-lg border text-left ${
                  selected
                    ? 'bg-[#3A7D5C]/12 border-[#3A7D5C] text-[#2C241E]'
                    : 'bg-[#F5EFE6] border-transparent hover:bg-[#EAE0D0]'
                }`}
              >
                <div className="font-semibold truncate">{cropLabel}</div>
                <div className="text-[10px] text-[#6E5D4F] font-mono tabular-nums">
                  +{crop.snackKcal} kcal · ${crop.sellValueUsd}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
