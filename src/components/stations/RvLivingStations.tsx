import React, { useState } from 'react';
import { BookOpen, Moon, Music, Tv } from 'lucide-react';
import { getCopy, t } from '../../i18n';
import { CROPS } from '../../sim/data';
import type { ActionResult, CropId, SimState } from '../../sim/types';

export const GalleyKitchenView: React.FC<{
  simState: SimState;
  onAction: (res: ActionResult) => void;
  eatCropSnack: (cropId: CropId) => ActionResult;
  cookRecipe: (
    recipeId: 'GREENS_BEAN_BOWL' | 'NOPALES_CHILI_SKILLET' | 'SOLAR_SUN_TEA' | 'BEANS_AND_RICE' | 'BURRITO'
  ) => ActionResult;
}> = ({ simState, onAction, eatCropSnack, cookRecipe }) => {
  const copy = getCopy();
  const kCopy = copy.stations.kitchen;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1.5">
        {(Object.keys(CROPS) as CropId[]).map((cId) => {
          const count = simState.player.pantry.crops[cId] || 0;
          return (
            <button
              key={cId}
              type="button"
              disabled={count <= 0}
              onClick={() => onAction(eatCropSnack(cId))}
              className="p-2 rounded-lg bg-[#F5EFE6] hover:bg-[#EAE0D0] disabled:opacity-45 text-left"
            >
              <div className="font-semibold truncate">
                {copy.crops[cId].shortName} ({count})
              </div>
              <div className="text-[10px] text-[#6E5D4F]">
                +{CROPS[cId].snackKcal} kcal · +{CROPS[cId].snackMorale}% Mor
              </div>
            </button>
          );
        })}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between p-2 rounded-lg bg-[#F5EFE6] gap-2">
          <div>
            <div className="font-semibold">{kCopy.greensBowlTitle}</div>
            <div className="text-[11px] text-[#6E5D4F]">{kCopy.greensBowlDesc}</div>
          </div>
          <button
            type="button"
            disabled={simState.player.pantry.beansAndRiceServings <= 0 || simState.player.pantry.crops.DESERT_GREENS <= 0}
            onClick={() => onAction(cookRecipe('GREENS_BEAN_BOWL'))}
            className="px-3 py-1.5 font-semibold rounded-md bg-[#3A7D5C] text-white disabled:opacity-40 whitespace-nowrap"
          >
            {kCopy.cookBtn}
          </button>
        </div>

        <div className="flex items-center justify-between p-2 rounded-lg bg-[#F5EFE6] gap-2">
          <div>
            <div className="font-semibold">{kCopy.nopalesSkilletTitle}</div>
            <div className="text-[11px] text-[#6E5D4F]">{kCopy.nopalesSkilletDesc}</div>
          </div>
          <button
            type="button"
            disabled={simState.player.pantry.crops.NOPALES_CACTUS <= 0 || simState.player.pantry.crops.MOJAVE_CHILI <= 0}
            onClick={() => onAction(cookRecipe('NOPALES_CHILI_SKILLET'))}
            className="px-3 py-1.5 font-semibold rounded-md bg-[#3A7D5C] text-white disabled:opacity-40 whitespace-nowrap"
          >
            {kCopy.cookBtn}
          </button>
        </div>

        <div className="flex items-center justify-between p-2 rounded-lg bg-[#F5EFE6] gap-2">
          <div>
            <div className="font-semibold">
              {t(kCopy.beansRiceTitle, { count: simState.player.pantry.beansAndRiceServings })}
            </div>
            <div className="text-[11px] text-[#6E5D4F]">{kCopy.beansRiceDesc}</div>
          </div>
          <button
            type="button"
            disabled={simState.player.pantry.beansAndRiceServings <= 0}
            onClick={() => onAction(cookRecipe('BEANS_AND_RICE'))}
            className="px-3 py-1.5 font-semibold rounded-md bg-[#C85A32] text-white disabled:opacity-40 whitespace-nowrap"
          >
            {kCopy.cookBtn}
          </button>
        </div>

        <div className="flex items-center justify-between p-2 rounded-lg bg-[#F5EFE6] gap-2">
          <div>
            <div className="font-semibold">
              {t(kCopy.burritosTitle, { count: simState.player.pantry.burritos })}
            </div>
            <div className="text-[11px] text-[#6E5D4F]">{kCopy.burritosDesc}</div>
          </div>
          <button
            type="button"
            disabled={simState.player.pantry.burritos <= 0}
            onClick={() => onAction(cookRecipe('BURRITO'))}
            className="px-3 py-1.5 font-semibold rounded-md bg-[#EAE0D0] text-[#2C241E] disabled:opacity-40 whitespace-nowrap"
          >
            {kCopy.eatBtn}
          </button>
        </div>

        <div className="flex items-center justify-between p-2 rounded-lg bg-[#F5EFE6] gap-2">
          <div>
            <div className="font-semibold">{kCopy.sunTeaTitle}</div>
            <div className="text-[11px] text-[#6E5D4F]">{kCopy.sunTeaDesc}</div>
          </div>
          <button
            type="button"
            onClick={() => onAction(cookRecipe('SOLAR_SUN_TEA'))}
            className="px-3 py-1.5 font-semibold rounded-md bg-[#EAE0D0] text-[#2C241E] whitespace-nowrap"
          >
            {kCopy.steepBtn}
          </button>
        </div>
      </div>
    </div>
  );
};

export const BunkSleepView: React.FC<{
  simState: SimState;
  onAction: (res: ActionResult) => void;
  sleepUntilMorning: () => ActionResult;
  restHours: (hours: number) => ActionResult;
}> = ({ simState, onAction, sleepUntilMorning, restHours }) => {
  const [restSlider, setRestSlider] = useState(4);
  const sCopy = getCopy().stations.sleep;
  const canSleepNight = simState.minuteOfDay >= 17 * 60 || simState.minuteOfDay < 6 * 60;

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <button
          type="button"
          disabled={!canSleepNight}
          onClick={() => onAction(sleepUntilMorning())}
          className="w-full py-3 px-4 rounded-xl bg-[#2C241E] hover:bg-[#C85A32] disabled:bg-[#EAE0D0] disabled:text-[#6E5D4F] disabled:cursor-not-allowed text-[#FCF9F4] font-semibold flex items-center justify-center gap-2 transition-colors"
        >
          <Moon className="w-4 h-4" />
          <span>{sCopy.sleepDawnBtn}</span>
        </button>
        {!canSleepNight && (
          <p className="text-[11px] text-[#6E5D4F] text-center leading-snug">{sCopy.sleepDisabledHint}</p>
        )}
      </div>

      <div className="p-3 rounded-xl bg-[#F5EFE6] space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold">{sCopy.powerNapTitle}</span>
          <span className="font-mono tabular-nums">{restSlider}h</span>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={1}
            max={8}
            value={restSlider}
            onChange={(e) => setRestSlider(Number(e.target.value))}
            className="flex-1 accent-[#C85A32]"
            aria-label="Power nap duration in hours"
          />
          <button
            type="button"
            onClick={() => onAction(restHours(restSlider))}
            className="px-3.5 py-1.5 font-semibold rounded-lg bg-[#3A7D5C] text-white hover:bg-[#2E6349] whitespace-nowrap"
          >
            {t(sCopy.restBtn, { hours: restSlider })}
          </button>
        </div>
      </div>
    </div>
  );
};

export const LeisureNookView: React.FC<{
  simState: SimState;
  onAction: (res: ActionResult) => void;
  doLeisure: (kind: 'NOVEL' | 'GUITAR' | 'STARGAZE' | 'TV') => ActionResult;
}> = ({ simState, onAction, doLeisure }) => {
  const lCopy = getCopy().stations.leisure;

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => onAction(doLeisure('NOVEL'))}
        className="w-full p-2.5 rounded-xl bg-[#F5EFE6] hover:bg-[#EAE0D0] text-left flex items-center justify-between"
      >
        <span className="font-semibold flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 text-[#3A7D5C]" />
          <span>{lCopy.readNovel}</span>
        </span>
        <span className="text-[#6E5D4F]">{lCopy.novelMeta}</span>
      </button>

      <button
        type="button"
        disabled={!simState.player.ownedLeisure.guitar}
        onClick={() => onAction(doLeisure('GUITAR'))}
        className="w-full p-2.5 rounded-xl bg-[#F5EFE6] hover:bg-[#EAE0D0] disabled:opacity-45 text-left flex items-center justify-between"
      >
        <span className="font-semibold flex items-center gap-1.5">
          <Music className="w-3.5 h-3.5 text-[#3A7D5C]" />
          <span>{lCopy.playGuitar}</span>
        </span>
        <span className="text-[#6E5D4F]">
          {simState.player.ownedLeisure.guitar ? lCopy.guitarMeta : 'Catalog $120'}
        </span>
      </button>

      <button
        type="button"
        disabled={!simState.power.ownedAppliances.TV_MEDIA_SETUP}
        onClick={() => onAction(doLeisure('TV'))}
        className="w-full p-2.5 rounded-xl bg-[#F5EFE6] hover:bg-[#EAE0D0] disabled:opacity-45 text-left flex items-center justify-between"
      >
        <span className="font-semibold flex items-center gap-1.5">
          <Tv className="w-3.5 h-3.5 text-[#C85A32]" />
          <span>{lCopy.watchTv}</span>
        </span>
        <span className="text-[#6E5D4F]">
          {simState.power.ownedAppliances.TV_MEDIA_SETUP ? lCopy.tvMeta : 'Catalog $200'}
        </span>
      </button>
    </div>
  );
};
