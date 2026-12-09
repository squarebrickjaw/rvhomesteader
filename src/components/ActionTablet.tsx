import React, { useEffect } from 'react';
import {
  BatteryCharging,
  BookOpen,
  Compass,
  CookingPot,
  ListChecks,
  Moon,
  ShoppingBag,
  Sprout,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import { getCopy } from '../i18n';
import type { ITEMS } from '../sim/data';
import type { ActionResult, ApplianceId, CropId, NeighborId, SimState } from '../sim/types';
import { BreakerPanelView, GardenBedView } from './stations/PowerAndWaterStations';
import { QuestsAndGigsPanel } from './stations/QuestsAndGigsPanel';
import { BunkSleepView, GalleyKitchenView, LeisureNookView } from './stations/RvLivingStations';
import { MailboxCatalogView, RvCabRunView } from './stations/TownAndCoopStations';

export type StationKind =
  | 'POWER_PANEL'
  | 'MAILBOX'
  | 'RV_CAB'
  | 'KITCHEN'
  | 'SLEEP'
  | 'LEISURE'
  | 'GARDEN';

export type RightTabletTab = 'QUESTS' | 'STATION';

interface ActionTabletProps {
  simState: SimState;
  activeTab: RightTabletTab;
  onTabChange: (tab: RightTabletTab) => void;
  activeStation: { kind: StationKind; targetId?: string } | null;
  onSelectStation: (station: { kind: StationKind; targetId?: string } | null) => void;
  onWalkToStation: (kind: StationKind | 'WIND_TURBINE', targetId?: string) => void;
  onFocusStep: (stepIndex: number) => void;
  onTalkToNicki: () => void;
  onOpenPrimer?: () => void;
  onSkipPrologue: () => void;
  onAction: (res: ActionResult) => void;
  actions: {
    toggleAppliance: (id: ApplianceId) => ActionResult;
    toggleInverter: () => ActionResult;
    restHours: (hours: number) => ActionResult;
    sleepUntilMorning: () => ActionResult;
    cookRecipe: (
      recipeId: 'GREENS_BEAN_BOWL' | 'NOPALES_CHILI_SKILLET' | 'SOLAR_SUN_TEA' | 'BEANS_AND_RICE' | 'BURRITO'
    ) => ActionResult;
    eatCropSnack: (cropId: CropId) => ActionResult;
    doLeisure: (kind: 'NOVEL' | 'GUITAR' | 'STARGAZE' | 'TV') => ActionResult;
    plantCropInBed: (bedId: string, cropId: CropId) => ActionResult;
    irrigateGardenBed: (bedId: string) => ActionResult;
    harvestGardenBed: (bedId: string) => ActionResult;
    purchaseItem: (itemId: keyof typeof ITEMS) => ActionResult;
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
    acceptGig: (gigId: string) => ActionResult;
  };
}

export const ActionTablet: React.FC<ActionTabletProps> = ({
  simState,
  activeTab,
  onTabChange,
  activeStation,
  onSelectStation,
  onWalkToStation,
  onFocusStep,
  onTalkToNicki,
  onOpenPrimer,
  onSkipPrologue,
  onAction,
  actions,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeTab === 'STATION') {
        onSelectStation(null);
        onTabChange('QUESTS');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTab, onSelectStation, onTabChange]);

  const copy = getCopy();
  const aCopy = copy.actionTablet;

  const isPrologue = simState.story.prologueActive;
  const activeGigs = simState.economy.gigs.filter((g) => g.accepted && !g.completed);
  const prologueRemaining =
    Number(!simState.story.prologueLesson1Done) +
    Number(!simState.story.prologueLesson2Done) +
    Number(!simState.story.prologueLesson3Done);
  const remainingQuestCount = isPrologue
    ? prologueRemaining
    : !simState.story.coopUnlocked
    ? 1
    : (simState.quests.tutorialEnabled
        ? simState.quests.records.filter((r) => r.status !== 'COMPLETED').length
        : 0) + activeGigs.length;
  const socPct = Math.round((simState.power.batteryStoredWh / Math.max(1, simState.power.batteryMaxWh)) * 100);
  const stationLabels = aCopy.stationLabels;

  return (
    <aside
      aria-label="Quests, Dialogue & World Station Tablet"
      className="flex flex-col h-full bg-[#FCF9F4] border border-[#2C241E]/15 rounded-xl overflow-hidden text-[#2C241E]"
    >
      {/* Top Tabs */}
      <nav
        className="grid grid-cols-2 gap-1 p-1.5 bg-[#EAE0D0] border-b border-[#2C241E]/10 shrink-0"
        aria-label="Action tablet sections"
      >
        <button
          type="button"
          onClick={() => onTabChange('QUESTS')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'QUESTS'
              ? 'bg-[#FCF9F4] text-[#3A7D5C] shadow-xs'
              : 'text-[#6E5D4F] hover:text-[#2C241E] hover:bg-[#FCF9F4]/50'
          }`}
        >
          <ListChecks className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {isPrologue ? aCopy.tabPrologue : aCopy.tabQuests}
            {remainingQuestCount > 0 ? ` (${remainingQuestCount})` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('STATION')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'STATION'
              ? 'bg-[#FCF9F4] text-[#C85A32] shadow-xs'
              : 'text-[#6E5D4F] hover:text-[#2C241E] hover:bg-[#FCF9F4]/50'
          }`}
        >
          <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {activeStation ? stationLabels[activeStation.kind] : aCopy.tabStationFallback}
          </span>
        </button>
      </nav>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3.5 text-sm">
        {activeTab === 'QUESTS' && (
          <QuestsAndGigsPanel
            simState={simState}
            onFocusStep={onFocusStep}
            onOpenMailbox={() => onWalkToStation('MAILBOX')}
            onTalkToNicki={onTalkToNicki}
            onOpenPrimer={onOpenPrimer}
            onSkipPrologue={onSkipPrologue}
            onAction={onAction}
            onAcceptGig={actions.acceptGig}
          />
        )}

        {activeTab === 'STATION' && !activeStation && (
          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl bg-[#F5EFE6] space-y-1">
              <div className="font-semibold text-[#2C241E]">{aCopy.noStationTitle}</div>
              <p className="text-[#6E5D4F] leading-relaxed">{aCopy.noStationBody}</p>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#6E5D4F]">{aCopy.stationDirectory}</div>
              {(
                simState.avatar.scene === 'OUTSIDE'
                  ? [
                      ...(!isPrologue
                        ? [['MAILBOX', aCopy.directoryOutside.MAILBOX_NAME, aCopy.directoryOutside.MAILBOX_DESC]]
                        : []),
                      ['RV_CAB', aCopy.directoryOutside.RV_CAB_NAME, aCopy.directoryOutside.RV_CAB_DESC],
                      ['POWER_PANEL', aCopy.directoryOutside.POWER_PANEL_NAME, aCopy.directoryOutside.POWER_PANEL_DESC],
                      ...(simState.power.windTurbines400W > 0
                        ? [['WIND_TURBINE', aCopy.directoryOutside.WIND_TURBINE_NAME, aCopy.directoryOutside.WIND_TURBINE_DESC]]
                        : []),
                      ['GARDEN', aCopy.directoryOutside.GARDEN_NAME, aCopy.directoryOutside.GARDEN_DESC],
                    ]
                  : [
                      ['POWER_PANEL', aCopy.directoryInside.POWER_PANEL_NAME, aCopy.directoryInside.POWER_PANEL_DESC],
                      ['SLEEP', aCopy.directoryInside.SLEEP_NAME, aCopy.directoryInside.SLEEP_DESC],
                      ['KITCHEN', aCopy.directoryInside.KITCHEN_NAME, aCopy.directoryInside.KITCHEN_DESC],
                      ['LEISURE', aCopy.directoryInside.LEISURE_NAME, aCopy.directoryInside.LEISURE_DESC],
                    ]
              ).map(([kind, name, desc]) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() =>
                    onWalkToStation(
                      kind as StationKind | 'WIND_TURBINE',
                      kind === 'GARDEN' ? simState.homestead.gardenBeds[0]?.id : undefined
                    )
                  }
                  className="w-full p-2.5 rounded-lg bg-[#F5EFE6] hover:bg-[#EAE0D0] text-left flex items-center justify-between gap-2 transition-colors"
                >
                  <div>
                    <div className="font-semibold text-[#2C241E]">{name}</div>
                    <div className="text-[11px] text-[#6E5D4F]">{desc}</div>
                  </div>
                  <span className="text-[11px] font-semibold text-[#C85A32] shrink-0">{aCopy.openAction}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'STATION' && activeStation && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#2C241E]/10">
              <span className="font-display text-base font-semibold flex items-center gap-1.5">
                {activeStation.kind === 'POWER_PANEL' && <Zap className="w-4 h-4 text-[#C85A32]" />}
                {activeStation.kind === 'MAILBOX' && <ShoppingBag className="w-4 h-4 text-[#3A7D5C]" />}
                {activeStation.kind === 'RV_CAB' && <Truck className="w-4 h-4 text-[#C85A32]" />}
                {activeStation.kind === 'KITCHEN' && <CookingPot className="w-4 h-4 text-[#C85A32]" />}
                {activeStation.kind === 'SLEEP' && <Moon className="w-4 h-4 text-[#3A7D5C]" />}
                {activeStation.kind === 'LEISURE' && <BookOpen className="w-4 h-4 text-[#3A7D5C]" />}
                {activeStation.kind === 'GARDEN' && <Sprout className="w-4 h-4 text-[#3A7D5C]" />}
                <span>{stationLabels[activeStation.kind]}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  onSelectStation(null);
                  onTabChange('QUESTS');
                }}
                title="Close Station & Back to Quests (Esc)"
                className="p-1 rounded-md text-[#6E5D4F] hover:text-[#2C241E] hover:bg-[#EAE0D0]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeStation.kind === 'POWER_PANEL' && (
              <BreakerPanelView
                simState={simState}
                socPct={socPct}
                onAction={onAction}
                toggleInverter={actions.toggleInverter}
                toggleAppliance={actions.toggleAppliance}
                onOpenPrimer={onOpenPrimer}
              />
            )}

            {activeStation.kind === 'MAILBOX' && (
              <MailboxCatalogView
                simState={simState}
                onAction={onAction}
                acceptGig={actions.acceptGig}
                purchaseItem={actions.purchaseItem}
              />
            )}

            {activeStation.kind === 'RV_CAB' && (
              <RvCabRunView
                simState={simState}
                onAction={onAction}
                dispatchTownRun={actions.dispatchTownRun}
                visitNeighbor={actions.visitNeighbor}
                launchExpedition={actions.launchExpedition}
              />
            )}

            {activeStation.kind === 'KITCHEN' && (
              <GalleyKitchenView
                simState={simState}
                onAction={onAction}
                eatCropSnack={actions.eatCropSnack}
                cookRecipe={actions.cookRecipe}
              />
            )}

            {activeStation.kind === 'SLEEP' && (
              <BunkSleepView
                simState={simState}
                onAction={onAction}
                sleepUntilMorning={actions.sleepUntilMorning}
                restHours={actions.restHours}
              />
            )}

            {activeStation.kind === 'LEISURE' && (
              <LeisureNookView simState={simState} onAction={onAction} doLeisure={actions.doLeisure} />
            )}

            {activeStation.kind === 'GARDEN' && (
              <GardenBedView
                simState={simState}
                targetBedId={activeStation.targetId}
                onAction={onAction}
                irrigateGardenBed={actions.irrigateGardenBed}
                harvestGardenBed={actions.harvestGardenBed}
                plantCropInBed={actions.plantCropInBed}
              />
            )}
          </div>
        )}
      </div>

      {/* Footer Balance & Mode Readout */}
      <div className="px-3 py-1.5 bg-[#F5EFE6] border-t border-[#2C241E]/10 flex items-center justify-between text-[11px] font-mono tabular-nums text-[#6E5D4F] shrink-0">
        <span>
          {copy.telemetry.cash} ${Math.floor(simState.player.cashUsd)}
        </span>
        <span className="flex items-center gap-1">
          <BatteryCharging className="w-3 h-3 text-[#3A7D5C]" aria-hidden="true" />
          <span>{socPct}% SOC</span>
        </span>
      </div>
    </aside>
  );
};
