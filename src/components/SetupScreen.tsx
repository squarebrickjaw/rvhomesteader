import React, { useState } from 'react';
import { Compass, Feather, Sun, Upload, X } from 'lucide-react';
import { getCopy, t } from '../i18n';
import { AVATAR_PRESETS, DEFAULT_AVATAR, PLOT_TIERS, SEASON_ORDER, SEASONS } from '../sim/data';
import type { AvatarCustomization, HatStyle, PlotTierId, SeasonId, StartMode } from '../sim/types';

interface SetupScreenProps {
  hasSavedRun: boolean;
  onStartNewRun: (plotTier: PlotTierId, startSeason: SeasonId, avatar: AvatarCustomization, startMode: StartMode) => void;
  onResumeSavedRun: () => void;
  onImportJson: (raw: string) => void;
  onOpenWriter: () => void;
}

export const SetupScreen: React.FC<SetupScreenProps> = ({
  hasSavedRun,
  onStartNewRun,
  onResumeSavedRun,
  onImportJson,
  onOpenWriter,
}) => {
  const [selectedTier, setSelectedTier] = useState<PlotTierId>('TOWN_EDGE');
  const [selectedSeason, setSelectedSeason] = useState<SeasonId>('SPRING');
  const [selectedMode, setSelectedMode] = useState<StartMode>('PROLOGUE');
  const [avatar, setAvatar] = useState<AvatarCustomization>({ ...DEFAULT_AVATAR });
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');

  const copy = getCopy();
  const sCopy = copy.setup;

  const hatOptions: Array<{ id: HatStyle; label: string }> = [
    { id: 'SUN_HAT', label: sCopy.hats.SUN_HAT },
    { id: 'BEANIE', label: sCopy.hats.BEANIE },
    { id: 'BANDANA', label: sCopy.hats.BANDANA },
    { id: 'NONE', label: sCopy.hats.NONE },
  ];

  return (
    <div className="min-h-screen lg:h-screen bg-[#F5EFE6] text-[#2C241E] flex items-center justify-center p-3 sm:p-5 overflow-y-auto lg:overflow-hidden">
      <div className="w-full max-w-6xl bg-[#FCF9F4] border border-[#2C241E]/15 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col gap-4 max-h-full">
        {/* Compact Masthead */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-2 pb-3 border-b border-[#2C241E]/10 shrink-0">
          <div className="space-y-1">
            <div className="text-xs font-medium text-[#3A7D5C] flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{copy.app.tagline}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#2C241E]">
              {copy.app.brandTitle}
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[#6E5D4F] max-w-md leading-snug">
            {copy.app.subtitle}
          </p>
        </header>

        {/* Zero-Scroll Two-Column Desktop Setup Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left Column: Avatar Customization + Controls Summary */}
          <section className="lg:col-span-5 flex flex-col justify-between gap-3 bg-[#F5EFE6] border border-[#2C241E]/10 rounded-xl p-4">
            <div className="space-y-3">
              <h2 className="font-display text-base font-semibold">{sCopy.sectionAvatar}</h2>

              <div className="flex items-center gap-4">
                {/* Live Avatar Preview */}
                <div className="w-20 h-20 rounded-xl bg-[#E4D1B4] border border-[#2C241E]/15 flex items-center justify-center shrink-0">
                  <svg width="62" height="62" viewBox="-20 -26 40 46" aria-hidden="true">
                    <ellipse cx="0" cy="14" rx="11" ry="4.5" fill="rgba(44,36,30,0.22)" />
                    <rect x="-9" y="-3" width="18" height="14" rx="5" fill={avatar.jacketColor} stroke="#2C241E" strokeWidth="1.4" />
                    <circle cx="0" cy="-10" r="8.5" fill={avatar.skinTone} stroke="#2C241E" strokeWidth="1.4" />
                    {avatar.hatStyle === 'SUN_HAT' && (
                      <>
                        <ellipse cx="0" cy="-14" rx="14" ry="6" fill="#D9B67C" stroke="#2C241E" strokeWidth="1.3" />
                        <path d="M-7.5 -15 A7.5 7.5 0 0 1 7.5 -15 Z" fill="#C49A5B" />
                      </>
                    )}
                    {avatar.hatStyle === 'BEANIE' && (
                      <path d="M-8.5 -12 A8.5 8.5 0 0 1 8.5 -12 Z" fill="#C85A32" stroke="#2C241E" strokeWidth="1.3" />
                    )}
                    {avatar.hatStyle === 'BANDANA' && (
                      <>
                        <path d="M-8.2 -11 A8.2 8.2 0 0 1 8.2 -11 Z" fill={avatar.hairColor} />
                        <rect x="-8.5" y="-13" width="17" height="4" fill="#3A7D5C" />
                      </>
                    )}
                    {avatar.hatStyle === 'NONE' && (
                      <path d="M-8.4 -11 A8.4 8.4 0 0 1 8.4 -11 Z" fill={avatar.hairColor} />
                    )}
                    <circle cx="-2.6" cy="-9" r="1.3" fill="#2C241E" />
                    <circle cx="2.6" cy="-9" r="1.3" fill="#2C241E" />
                  </svg>
                </div>

                <div className="flex-1 space-y-2 text-xs">
                  <div>
                    <label className="font-semibold text-[#2C241E] block mb-1" htmlFor="avatar-name">
                      {sCopy.nameLabel}
                    </label>
                    <input
                      id="avatar-name"
                      type="text"
                      maxLength={14}
                      value={avatar.name}
                      onChange={(e) => setAvatar({ ...avatar, name: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#FCF9F4] border border-[#2C241E]/20 font-medium"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                <span className="font-semibold text-[#2C241E] block">{sCopy.hatLabel}</span>
                <div className="grid grid-cols-4 gap-1.5">
                  {hatOptions.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setAvatar({ ...avatar, hatStyle: h.id })}
                      className={`px-2 py-1.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                        avatar.hatStyle === h.id
                          ? 'bg-[#C85A32] text-white'
                          : 'bg-[#FCF9F4] text-[#2C241E] border border-[#2C241E]/15 hover:bg-[#EAE0D0]'
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color Swatches Row: Skin, Hair, Jacket */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
                <div className="space-y-1.5">
                  <span className="font-semibold text-[#2C241E] block">{sCopy.skinLabel}</span>
                  <div className="flex items-center gap-1.5">
                    {AVATAR_PRESETS.skinTones.map((tone) => (
                      <button
                        key={tone}
                        type="button"
                        onClick={() => setAvatar({ ...avatar, skinTone: tone })}
                        aria-label={`${sCopy.skinLabel} ${tone}`}
                        className={`w-5 h-5 rounded-full border-2 transition-transform ${
                          avatar.skinTone === tone ? 'border-[#C85A32] scale-110' : 'border-[#2C241E]/20'
                        }`}
                        style={{ backgroundColor: tone }}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="font-semibold text-[#2C241E] block">{sCopy.hairLabel}</span>
                  <div className="flex items-center gap-1.5">
                    {AVATAR_PRESETS.hairColors.map((hc) => (
                      <button
                        key={hc}
                        type="button"
                        onClick={() => setAvatar({ ...avatar, hairColor: hc })}
                        aria-label={`${sCopy.hairLabel} ${hc}`}
                        className={`w-5 h-5 rounded-full border-2 transition-transform ${
                          avatar.hairColor === hc ? 'border-[#C85A32] scale-110' : 'border-[#2C241E]/20'
                        }`}
                        style={{ backgroundColor: hc }}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="font-semibold text-[#2C241E] block">{sCopy.jacketLabel}</span>
                  <div className="flex items-center gap-1.5">
                    {AVATAR_PRESETS.jacketColors.map((jc) => (
                      <button
                        key={jc}
                        type="button"
                        onClick={() => setAvatar({ ...avatar, jacketColor: jc })}
                        aria-label={`${sCopy.jacketLabel} ${jc}`}
                        className={`w-5 h-5 rounded-full border-2 transition-transform ${
                          avatar.jacketColor === jc ? 'border-[#2C241E] scale-110' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: jc }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2.5 border-t border-[#2C241E]/10 text-[11px] text-[#6E5D4F] font-medium">
              {sCopy.controlsSummary}
            </div>
          </section>

          {/* Right Column: Parcel Tier, Starting Season, Launch Actions */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            <section className="space-y-2">
              <h2 className="font-display text-base font-semibold">{sCopy.sectionParcel}</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {(['TOWN_EDGE', 'DEEP_MOJAVE'] as PlotTierId[]).map((tierId) => {
                  const tier = PLOT_TIERS[tierId];
                  const tCopy = copy.plotTiers[tierId];
                  const active = selectedTier === tierId;
                  return (
                    <button
                      key={tierId}
                      type="button"
                      onClick={() => setSelectedTier(tierId)}
                      className={`text-left p-3.5 rounded-xl border transition-colors ${
                        active
                          ? 'bg-[#F5EFE6] border-[#C85A32] ring-1 ring-[#C85A32]'
                          : 'bg-[#FCF9F4] border-[#2C241E]/15 hover:bg-[#F5EFE6]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-xs sm:text-sm text-[#2C241E]">{tCopy.name}</span>
                        <span className="font-mono tabular-nums text-[11px] font-semibold text-[#C85A32] shrink-0">
                          {tier.dailyLeaseUsd > 0 ? t(sCopy.leaseTag, { usd: tier.dailyLeaseUsd }) : sCopy.noLeaseTag}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#6E5D4F] mt-1 leading-snug">{tCopy.description}</p>
                      <div className="mt-2 text-[10px] font-mono tabular-nums text-[#2C241E]/80">
                        {t(sCopy.townRunPreview, {
                          fuel: tier.townTripFuelGal,
                          wear: tier.townTripWearPct,
                          mins: tier.townTripMinutes,
                        })}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold">{sCopy.sectionSeason}</h2>
                <span className="text-[11px] font-semibold text-[#6E5D4F]">{sCopy.startModeLabel}</span>
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                {(['PROLOGUE', 'COOP_SURVIVAL'] as StartMode[]).map((mode) => {
                  const active = selectedMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setSelectedMode(mode)}
                      className={`text-left p-2.5 rounded-xl border transition-colors ${
                        active
                          ? 'bg-[#F5EFE6] border-[#3A7D5C] ring-1 ring-[#3A7D5C]'
                          : 'bg-[#FCF9F4] border-[#2C241E]/15 hover:bg-[#F5EFE6]/60'
                      }`}
                    >
                      <div className="font-semibold text-xs text-[#2C241E]">
                        {mode === 'PROLOGUE' ? sCopy.modePrologueTitle : sCopy.modeSurvivalTitle}
                      </div>
                      <div className="text-[10px] text-[#6E5D4F] mt-0.5 leading-snug">
                        {mode === 'PROLOGUE' ? sCopy.modePrologueDesc : sCopy.modeSurvivalDesc}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {SEASON_ORDER.map((sId) => {
                  const s = SEASONS[sId];
                  const seasonLabel = copy.seasons[sId].shortName;
                  const active = selectedSeason === sId;
                  return (
                    <button
                      key={sId}
                      type="button"
                      onClick={() => setSelectedSeason(sId)}
                      className={`text-left p-2 rounded-xl border transition-colors ${
                        active
                          ? 'bg-[#F5EFE6] border-[#C85A32] ring-1 ring-[#C85A32]'
                          : 'bg-[#FCF9F4] border-[#2C241E]/15 hover:bg-[#F5EFE6]/60'
                      }`}
                    >
                      <div className="font-semibold text-xs text-[#2C241E]">{seasonLabel}</div>
                      <div className="text-[10px] font-mono tabular-nums text-[#6E5D4F] mt-0.5">
                        {s.tempCurveFahrenheit.min}°–{s.tempCurveFahrenheit.max}°F
                      </div>
                      <div className="text-[10px] font-mono tabular-nums text-[#3A7D5C]">
                        {t(sCopy.peakInsolation, { watts: s.peakInsolationWpm2 })}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Launch Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#2C241E]/10">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onStartNewRun(selectedTier, selectedSeason, avatar, selectedMode)}
                  className="px-4 py-2 rounded-xl bg-[#C85A32] hover:bg-[#A64623] text-white font-semibold text-sm flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Compass className="w-4 h-4" aria-hidden="true" />
                  <span>{sCopy.startButton}</span>
                </button>

                {hasSavedRun && (
                  <button
                    type="button"
                    onClick={onResumeSavedRun}
                    className="px-3.5 py-2 rounded-xl bg-[#3A7D5C] hover:bg-[#2E6349] text-white font-semibold text-sm transition-colors whitespace-nowrap"
                  >
                    {sCopy.resumeButton}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowImport(true)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#6E5D4F] hover:text-[#2C241E] hover:bg-[#EAE0D0] flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{sCopy.importToggle}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenWriter}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#6E5D4F] hover:text-[#2C241E] hover:bg-[#EAE0D0] flex items-center gap-1 whitespace-nowrap"
                >
                  <Feather className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{sCopy.writerPortalLink}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Compact JSON Import Dialog (keeps desktop SetupScreen strictly zero-scroll) */}
      {showImport && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#2C241E]/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg bg-[#FCF9F4] border border-[#2C241E]/20 rounded-2xl p-5 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold">{sCopy.importToggle}</h3>
              <button
                type="button"
                onClick={() => setShowImport(false)}
                className="p-1 rounded-md text-[#6E5D4F] hover:text-[#2C241E] hover:bg-[#EAE0D0]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={sCopy.importPlaceholder}
              className="w-full h-32 p-3 rounded-lg bg-[#F5EFE6] border border-[#2C241E]/20 font-mono text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  onImportJson(importText);
                  setShowImport(false);
                }}
                className="px-4 py-2 rounded-lg bg-[#2C241E] hover:bg-[#C85A32] text-[#FCF9F4] text-xs font-semibold"
              >
                {sCopy.importLoadButton}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
