import React from 'react';
import { CloudRain, Compass, ShieldAlert, Truck } from 'lucide-react';
import { getCopy } from '../i18n';
import type { SimState } from '../sim/types';
import { NeighborPortrait } from './NeighborPortrait';

interface FloodSplitModalProps {
  simState: SimState;
  onConfirmSplit: () => void;
}

export const FloodSplitModal: React.FC<FloodSplitModalProps> = ({ simState, onConfirmSplit }) => {
  if (simState.phase !== 'DAY4_FLOOD_SPLIT') return null;

  const copy = getCopy();
  const fCopy = copy.prologue.floodModal;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="flood-split-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C241E]/75 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-xl bg-[#FCF9F4] border border-[#2C241E]/25 rounded-2xl shadow-2xl overflow-hidden text-[#2C241E]">
        {/* Dramatic Desert Flood Banner */}
        <div className="px-5 py-3.5 bg-[#2C241E] text-[#FCF9F4] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#FCD34D]">
            <CloudRain className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{fCopy.kicker}</span>
          </div>
          <span className="font-mono text-[11px] text-[#E4D1B4]">Day {simState.dayTotal} · 05:40 AM</span>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-4">
            <div className="shrink-0 flex flex-col items-center gap-1">
              <NeighborPortrait neighborId="NICKI" size={64} />
              <span className="text-[10px] font-semibold text-[#6E5D4F]">{copy.neighbors.NICKI.name}</span>
            </div>
            <div className="space-y-2">
              <h2 id="flood-split-title" className="font-display text-xl sm:text-2xl font-semibold leading-tight">
                {fCopy.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#6E5D4F] leading-relaxed">{fCopy.storyParagraph1}</p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F5EFE6] border border-[#2C241E]/15 text-xs sm:text-sm leading-relaxed text-[#2C241E]">
            {fCopy.storyParagraph2}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#B91C1C]/25 space-y-1">
              <div className="font-semibold text-[#991B1B] flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Compound Cutoff</span>
              </div>
              <p className="text-[#6E5D4F] leading-snug">{fCopy.lostGearNote}</p>
            </div>
            <div className="p-3 rounded-xl bg-[#E5F0EA] border border-[#3A7D5C]/30 space-y-1">
              <div className="font-semibold text-[#2E6349] flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Evacuation Rig</span>
              </div>
              <p className="text-[#2C241E] leading-snug">{fCopy.salvagedRigNote}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onConfirmSplit}
            className="w-full py-3 px-4 rounded-xl bg-[#C85A32] hover:bg-[#AE4B27] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
          >
            <Compass className="w-4 h-4" aria-hidden="true" />
            <span>{fCopy.departBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
