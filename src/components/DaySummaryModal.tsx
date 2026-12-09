import React, { useEffect } from 'react';
import { Sun } from 'lucide-react';
import { getCopy, t } from '../i18n';
import type { DaySummarySnapshot } from '../sim/types';

interface DaySummaryModalProps {
  summary: DaySummarySnapshot | null;
  visible: boolean;
  onStartMorning: () => void;
}

export const DaySummaryModal: React.FC<DaySummaryModalProps> = ({
  summary,
  visible,
  onStartMorning,
}) => {
  useEffect(() => {
    if (!visible || !summary) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStartMorning();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible, summary, onStartMorning]);

  if (!visible || !summary) return null;

  const dCopy = getCopy().modals.daySummary;
  const netCash = summary.cashEarnedUsd - summary.cashSpentUsd;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-[#2C241E]/55 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-[#FCF9F4] border border-[#2C241E]/20 rounded-2xl p-6 space-y-5 shadow-xl text-[#2C241E]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#C85A32]">
          <Sun className="w-4 h-4" />
          <span>{t(dCopy.kicker, { season: summary.seasonName })}</span>
        </div>

        <h2 className="font-display text-2xl font-semibold">
          {t(dCopy.heading, { day: summary.dayCompleted })}
        </h2>

        <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-[#F5EFE6] text-xs font-mono tabular-nums">
          <div>
            <div className="text-[#6E5D4F] font-sans">{dCopy.generated}</div>
            <div className="text-sm font-semibold text-[#3A7D5C] mt-0.5">
              +{summary.solarGeneratedWh + summary.windGeneratedWh} Wh
            </div>
          </div>
          <div>
            <div className="text-[#6E5D4F] font-sans">{dCopy.consumed}</div>
            <div className="text-sm font-semibold text-[#2C241E] mt-0.5">-{summary.energyConsumedWh} Wh</div>
          </div>
          <div>
            <div className="text-[#6E5D4F] font-sans">{dCopy.waterUsed}</div>
            <div className="text-sm font-semibold text-[#2F7CA3] mt-0.5">{summary.waterUsedGal.toFixed(1)} gal</div>
          </div>
          <div>
            <div className="text-[#6E5D4F] font-sans">{dCopy.netCash}</div>
            <div className={`text-sm font-semibold mt-0.5 ${netCash >= 0 ? 'text-[#3A7D5C]' : 'text-[#C85A32]'}`}>
              {netCash >= 0 ? '+' : ''}${netCash}
            </div>
          </div>
        </div>

        <div className="space-y-1.5 text-xs text-[#6E5D4F]">
          {summary.highlights.map((line, i) => (
            <div key={i} className="flex items-start gap-2">
              <span className="text-[#3A7D5C] font-bold">·</span>
              <span>{line}</span>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onStartMorning}
            className="px-5 py-2.5 rounded-xl bg-[#C85A32] hover:bg-[#A64623] text-white text-xs font-semibold whitespace-nowrap"
          >
            {dCopy.startMorning}
          </button>
        </div>
      </div>
    </div>
  );
};
