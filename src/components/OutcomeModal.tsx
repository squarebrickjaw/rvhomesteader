import React from 'react';
import { Award, RotateCcw, Sun } from 'lucide-react';
import { getCopy } from '../i18n';
import type { SimState } from '../sim/types';

interface OutcomeModalProps {
  simState: SimState;
  onContinueEndless: () => void;
  onPlayAgain: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  simState,
  onContinueEndless,
  onPlayAgain,
}) => {
  if (simState.phase !== 'MILESTONE_14' && simState.phase !== 'GAME_OVER') {
    return null;
  }

  const oCopy = getCopy().modals.outcome;
  const isVictory = simState.phase === 'MILESTONE_14';

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-[#2C241E]/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg bg-[#FCF9F4] border border-[#2C241E]/20 rounded-2xl p-6 space-y-5 shadow-xl text-[#2C241E]">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#3A7D5C]">
          {isVictory ? <Award className="w-5 h-5" /> : <Sun className="w-5 h-5 text-[#B91C1C]" />}
          <span className={isVictory ? 'text-[#3A7D5C]' : 'text-[#B91C1C]'}>
            {isVictory ? oCopy.victoryKicker : oCopy.gameOverKicker}
          </span>
        </div>

        <h2 className="font-display text-2xl font-semibold">
          {isVictory ? oCopy.victoryTitle : oCopy.gameOverTitle}
        </h2>

        <p className="text-sm text-[#6E5D4F] leading-relaxed">
          {isVictory ? oCopy.victoryBody : simState.gameOverReason || oCopy.gameOverFallback}
        </p>

        <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#F5EFE6] text-xs font-mono tabular-nums">
          <div>
            <div className="text-[#6E5D4F] font-sans">{oCopy.daysSurvived}</div>
            <div className="text-base font-semibold mt-0.5">{simState.dayTotal}</div>
          </div>
          <div>
            <div className="text-[#6E5D4F] font-sans">{oCopy.cashReserve}</div>
            <div className="text-base font-semibold mt-0.5">${Math.floor(simState.player.cashUsd)}</div>
          </div>
          <div>
            <div className="text-[#6E5D4F] font-sans">{oCopy.morale}</div>
            <div className="text-base font-semibold mt-0.5">{Math.round(simState.player.moralePct)}%</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onPlayAgain}
            className="px-4 py-2.5 rounded-xl border border-[#2C241E]/20 hover:bg-[#EAE0D0] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{oCopy.playAgain}</span>
          </button>

          {isVictory && (
            <button
              type="button"
              onClick={onContinueEndless}
              className="px-5 py-2.5 rounded-xl bg-[#C85A32] hover:bg-[#A64623] text-white text-xs font-semibold whitespace-nowrap"
            >
              {oCopy.continueBtn}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
