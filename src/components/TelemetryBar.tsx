import React from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Droplets,
  Feather,
  ListChecks,
  Pause,
  Play,
  SlidersHorizontal,
  Smile,
  Tablet,
  Terminal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getCopy } from '../i18n';
import { SEASON_ORDER } from '../sim/data';
import type { SimState } from '../sim/types';

export type SimSpeed = 0 | 1 | 5 | 20;

interface TelemetryBarProps {
  simState: SimState;
  speed: SimSpeed;
  onSpeedChange: (speed: SimSpeed) => void;
  monitorOpen: boolean;
  onToggleMonitor: () => void;
  actionOpen: boolean;
  activeQuestCount: number;
  onToggleAction: () => void;
  qaOpen: boolean;
  onToggleQa: () => void;
  onOpenWriter: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onReturnTitle: () => void;
}

export const TelemetryBar: React.FC<TelemetryBarProps> = ({
  simState,
  speed,
  onSpeedChange,
  monitorOpen,
  onToggleMonitor,
  actionOpen,
  activeQuestCount,
  onToggleAction,
  qaOpen,
  onToggleQa,
  onOpenWriter,
  muted,
  onToggleMute,
  onReturnTitle,
}) => {
  const copy = getCopy();
  const tCopy = copy.telemetry;
  const seasonShort = copy.seasons[SEASON_ORDER[simState.seasonIndex % 4]].shortName;
  const hh = String(Math.floor(simState.minuteOfDay / 60)).padStart(2, '0');
  const mm = String(simState.minuteOfDay % 60).padStart(2, '0');
  const socPct = Math.round((simState.power.batteryStoredWh / Math.max(1, simState.power.batteryMaxWh)) * 100);

  const alarms: string[] = [];
  if (simState.power.inverterTripped) alarms.push(tCopy.alarms.inverterTripped);
  if (simState.power.bmsCutoffActive) alarms.push(tCopy.alarms.bmsCutoff);
  if (simState.water.freshGal < 5) alarms.push(tCopy.alarms.waterLow);
  if (simState.environment.interiorTempF > 92) alarms.push(tCopy.alarms.heatStress);
  if (simState.environment.interiorTempF < 52) alarms.push(tCopy.alarms.cabinCold);
  if (simState.player.pantry.fridgeWarmMinutes >= 120) alarms.push(tCopy.alarms.fridgeWarm);
  if (simState.homestead.tireConditionPct < 25) alarms.push(tCopy.alarms.tiresWorn);

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2 bg-[#FCF9F4] border-b border-[#2C241E]/15 text-[#2C241E]">
      {/* Left: Brand & Return */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onReturnTitle}
          className="font-display text-base xl:text-lg font-semibold tracking-tight text-[#2C241E] hover:text-[#C85A32] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#C85A32] rounded"
          title="Return to Setup Screen"
        >
          {copy.app.brandShort}
        </button>
        <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#6E5D4F] font-mono tabular-nums whitespace-nowrap">
          {simState.story.prologueActive && (
            <span className="px-1.5 py-0.5 rounded bg-[#C85A32]/15 text-[#C85A32] font-sans font-semibold text-[11px]">
              Prologue D{simState.dayTotal}/3
            </span>
          )}
          <span>
            D{simState.dayInSeason} {seasonShort} ({simState.dayTotal}/112)
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-[#2C241E]">
            {hh}:{mm}
          </span>
          <span aria-hidden="true">·</span>
          <span>{Math.round(simState.environment.ambientTempF)}°F</span>
        </div>
      </div>

      {/* Center: Core Vitals Telemetry */}
      <div className="flex flex-wrap items-center gap-3 xl:gap-4 text-xs font-mono tabular-nums">
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="text-[#6E5D4F]">{tCopy.cash}</span>
          <span className={`font-semibold ${simState.player.cashUsd < 50 ? 'text-[#B91C1C]' : 'text-[#2C241E]'}`}>
            ${Math.floor(simState.player.cashUsd)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <BatteryCharging className="w-3.5 h-3.5 text-[#3A7D5C]" aria-hidden="true" />
          <span className={`font-semibold ${socPct <= 15 ? 'text-[#B91C1C]' : 'text-[#2C241E]'}`}>
            {socPct}% ({Math.round(simState.power.batteryStoredWh)}Wh)
          </span>
        </div>

        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <Droplets className="w-3.5 h-3.5 text-[#2F7CA3]" aria-hidden="true" />
          <span className={`font-semibold ${simState.water.freshGal < 5 ? 'text-[#B91C1C]' : 'text-[#2C241E]'}`}>
            {simState.water.freshGal.toFixed(1)}/{simState.water.freshCapacityGal}g
          </span>
        </div>

        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <Smile className="w-3.5 h-3.5 text-[#C85A32]" aria-hidden="true" />
          <span className="font-semibold">{Math.round(simState.player.moralePct)}%</span>
        </div>

        {alarms.length > 0 && (
          <div className="flex items-center gap-1 text-[#B91C1C] font-sans font-semibold whitespace-nowrap">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{alarms.join(' · ')}</span>
          </div>
        )}
      </div>

      {/* Right: Speed, Audio, Dual Tablet & QA Toggles */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="flex items-center bg-[#EAE0D0] rounded-lg p-0.5" role="group" aria-label="Simulation speed">
          {([0, 1, 5, 20] as SimSpeed[]).map((spd) => {
            const active = speed === spd;
            const hotkey = spd === 0 ? 'P' : spd === 1 ? '1' : spd === 5 ? '2' : '3';
            return (
              <button
                key={spd}
                type="button"
                onClick={() => onSpeedChange(spd)}
                title={spd === 0 ? `${tCopy.pause} (${hotkey})` : `${spd} sim-min/sec (${hotkey})`}
                className={`px-2 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                  active ? 'bg-[#C85A32] text-white' : 'text-[#2C241E] hover:bg-[#FCF9F4]/60'
                }`}
              >
                {spd === 0 ? (
                  <Pause className="w-3 h-3" aria-hidden="true" />
                ) : spd === 1 ? (
                  <Play className="w-3 h-3" aria-hidden="true" />
                ) : null}
                <span>{spd === 0 ? tCopy.pause : `${spd}x`}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          title={muted ? 'Unmute audio' : 'Mute audio'}
          className="p-1.5 rounded-lg border border-[#2C241E]/15 bg-[#FCF9F4] hover:bg-[#EAE0D0] text-[#2C241E] transition-colors shrink-0"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onToggleMonitor}
          className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
            monitorOpen
              ? 'bg-[#2C241E] text-[#FCF9F4] border-[#2C241E]'
              : 'bg-[#FCF9F4] text-[#2C241E] border-[#2C241E]/20 hover:bg-[#EAE0D0]'
          }`}
          title="Toggle Left Monitor Tablet"
        >
          <Tablet className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{tCopy.monitorToggle}</span>
        </button>

        <button
          type="button"
          onClick={onToggleAction}
          className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
            actionOpen
              ? 'bg-[#3A7D5C] text-[#FCF9F4] border-[#3A7D5C]'
              : 'bg-[#FCF9F4] text-[#2C241E] border-[#2C241E]/20 hover:bg-[#EAE0D0]'
          }`}
          title="Toggle Right Quests & Action Tablet"
        >
          <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {tCopy.actionToggle}
            {activeQuestCount > 0 ? ` (${activeQuestCount})` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenWriter}
          className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#2C241E]/15 bg-[#FCF9F4] text-[#6E5D4F] hover:text-[#2C241E] hover:bg-[#EAE0D0] transition-colors whitespace-nowrap shrink-0 flex items-center gap-1"
          title="Open Live Writer Studio"
        >
          <Feather className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{tCopy.writerToggle}</span>
        </button>

        <button
          type="button"
          onClick={onToggleQa}
          className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
            qaOpen
              ? 'bg-[#C85A32] text-white border-[#C85A32]'
              : 'bg-[#FCF9F4] text-[#6E5D4F] border-[#2C241E]/15 hover:text-[#2C241E] hover:bg-[#EAE0D0]'
          }`}
          title="Toggle QA Debug Drawer (`)"
        >
          {qaOpen ? (
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{tCopy.qaToggle}</span>
        </button>
      </div>
    </header>
  );
};
