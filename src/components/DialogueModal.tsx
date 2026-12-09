import React, { useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, PauseCircle, Sparkles, X } from 'lucide-react';
import { NeighborPortrait, type PortraitId } from './NeighborPortrait';

export interface DialogueCard {
  title: string;
  speakerLine: string;
  speakerId?: PortraitId;
  speakerName?: string;
  speakerRole?: string;
  primerTitle?: string;
  primerEquation?: string;
  primerTakeaway?: string;
}

export interface DialogueSession {
  speakerId: PortraitId;
  speakerName: string;
  speakerRole: string;
  badge: string;
  cards: DialogueCard[];
  initialIndex?: number;
  confirmLabel?: string;
  onConfirm?: () => void;
  showChapterIndex?: boolean;
}

interface DialogueModalProps {
  session: DialogueSession;
  onClose: () => void;
}

export const DialogueModal: React.FC<DialogueModalProps> = ({ session, onClose }) => {
  const [index, setIndex] = useState(
    Math.min(Math.max(0, session.initialIndex ?? 0), Math.max(0, session.cards.length - 1))
  );
  const cards = session.cards;
  const card = cards[index] ?? cards[0];
  const isLast = index >= cards.length - 1;
  const activeSpeakerId = card?.speakerId ?? session.speakerId;
  const activeSpeakerName = card?.speakerName ?? session.speakerName;
  const activeSpeakerRole = card?.speakerRole ?? session.speakerRole;

  const handleFinish = () => {
    if (session.onConfirm) {
      session.onConfirm();
    } else {
      onClose();
    }
  };

  if (!card) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#2C241E]/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={activeSpeakerName}
    >
      <div className="w-full max-w-2xl rounded-2xl border-2 border-[#2C241E]/25 bg-[#FFFDF9] shadow-2xl overflow-hidden text-[#2C241E]">
        {/* Header bar with pause indicator */}
        <div className="px-5 py-3 bg-[#F6EFE6] border-b border-[#2C241E]/15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#B45309]">
            <PauseCircle className="w-4 h-4 shrink-0" />
            <span>{session.badge}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#E8DFD1] text-[#6E6054]">
              Clock Paused · Page {index + 1} / {cards.length}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialogue"
              className="p-1 rounded-lg hover:bg-[#E8DFD1] text-[#6E6054] transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Optional quick chapter pills for Primer Reference */}
        {session.showChapterIndex && cards.length > 1 && (
          <div className="px-5 py-2 bg-[#FAF5EC] border-b border-[#2C241E]/10 flex flex-wrap gap-1.5">
            {cards.map((c, idx) => (
              <button
                key={c.title}
                type="button"
                onClick={() => setIndex(idx)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                  idx === index
                    ? 'bg-[#2C241E] text-[#FAF5EC]'
                    : 'bg-[#FFFDF9] text-[#6E6054] border border-[#2C241E]/15 hover:bg-[#E8DFD1]'
                }`}
              >
                {idx + 1}. {c.title.replace(/^Lesson \d+ · |^Page \d+ · /, '')}
              </button>
            ))}
          </div>
        )}

        {/* Portrait + Speech Body */}
        <div className="p-5 flex flex-col sm:flex-row gap-5 items-start">
          <div className="flex sm:flex-col items-center sm:items-start gap-3 sm:w-36 shrink-0">
            <NeighborPortrait neighborId={activeSpeakerId} size={112} />
            <div>
              <div className="text-sm font-black text-[#2C241E] leading-tight">{activeSpeakerName}</div>
              <div className="text-[11px] font-semibold text-[#6E6054] leading-snug mt-0.5">
                {activeSpeakerRole}
              </div>
            </div>
          </div>

          <div className="flex-1 min-w-0 space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wide text-[#3A7D5C]">
              {card.title}
            </div>
            <blockquote className="text-sm sm:text-[15px] leading-relaxed font-medium text-[#2C241E] bg-[#FAF5EC] border border-[#2C241E]/12 rounded-xl p-3.5">
              “{card.speakerLine}”
            </blockquote>

            {/* 6th-Grade Science Primer Callout */}
            {card.primerTitle && (
              <div className="rounded-xl border border-[#3A7D5C]/30 bg-[#EBF7F0] p-3.5 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#276045]">
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>{card.primerTitle}</span>
                </div>
                {card.primerEquation && (
                  <div className="font-mono text-xs font-extrabold text-[#1E3A2F] bg-[#FFFDF9]/90 border border-[#3A7D5C]/25 rounded-lg px-2.5 py-1.5 inline-block">
                    {card.primerEquation}
                  </div>
                )}
                {card.primerTakeaway && (
                  <p className="text-xs leading-relaxed text-[#2C241E]/90 font-medium">
                    {card.primerTakeaway}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer navigation */}
        <div className="px-5 py-3.5 bg-[#FAF5EC] border-t border-[#2C241E]/15 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {index > 0 && (
              <button
                type="button"
                onClick={() => setIndex((i) => Math.max(0, i - 1))}
                className="px-3 py-2 rounded-xl text-xs font-bold border border-[#2C241E]/20 bg-[#FFFDF9] hover:bg-[#E8DFD1] flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Back
              </button>
            )}
            {!isLast && !session.onConfirm && (
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-[#6E6054] hover:text-[#2C241E]"
              >
                Resume Clock
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!isLast ? (
              <button
                type="button"
                onClick={() => setIndex((i) => Math.min(cards.length - 1, i + 1))}
                className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[#2C241E] text-[#FAF5EC] hover:bg-[#3F352E] flex items-center gap-1.5 shadow-sm"
              >
                Next Page
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[#3A7D5C] text-[#FFFDF9] hover:bg-[#2F684C] flex items-center gap-1.5 shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {session.confirmLabel ?? 'Continue & Resume Clock'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
