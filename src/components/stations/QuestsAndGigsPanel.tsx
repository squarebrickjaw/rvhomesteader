import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  FastForward,
  MessageSquare,
  Radio,
} from 'lucide-react';
import { getCopy, t } from '../../i18n';
import { getTutorialQuests } from '../../sim/tutorialQuests';
import type { ActionResult, SimState } from '../../sim/types';
import { NeighborPortrait } from '../NeighborPortrait';

interface QuestsAndGigsPanelProps {
  simState: SimState;
  onFocusStep: (stepIndex: number) => void;
  onOpenMailbox: () => void;
  onTalkToNicki: () => void;
  onOpenPrimer?: () => void;
  onSkipPrologue: () => void;
  onAction: (res: ActionResult) => void;
  onAcceptGig: (gigId: string) => ActionResult;
}

export const QuestsAndGigsPanel: React.FC<QuestsAndGigsPanelProps> = ({
  simState,
  onFocusStep,
  onOpenMailbox,
  onTalkToNicki,
  onOpenPrimer,
  onSkipPrologue,
  onAction,
  onAcceptGig,
}) => {
  const [completedOpen, setCompletedOpen] = useState(false);
  const [gigsOpen, setGigsOpen] = useState(true);

  const copy = getCopy();
  const qCopy = copy.actionTablet;
  const pCopy = copy.prologue;

  if (simState.story.prologueActive) {
    const dayLesson =
      simState.dayTotal <= 1 ? pCopy.day1 : simState.dayTotal === 2 ? pCopy.day2 : pCopy.day3;
    const lessonDone =
      simState.dayTotal <= 1
        ? simState.story.prologueLesson1Done
        : simState.dayTotal === 2
        ? simState.story.prologueLesson2Done
        : simState.story.prologueLesson3Done;

    const chapters = [
      { day: 1, label: 'D1 · Solar & DC/AC', done: simState.story.prologueLesson1Done },
      { day: 2, label: 'D2 · Breaker Math', done: simState.story.prologueLesson2Done },
      { day: 3, label: 'D3 · >=70% Storm', done: simState.story.prologueLesson3Done },
    ];
    const completedChapters = chapters.filter((c) => c.done);

    return (
      <div className="space-y-3 text-xs">
        <div className="space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#C85A32]">
            {pCopy.badge}
          </div>
          <div className="text-[11px] text-[#6E5D4F] font-medium">{pCopy.compoundName}</div>
        </div>

        {/* Active Next Step Card AT TOP */}
        {!lessonDone ? (
          <div className="p-3 rounded-xl bg-[#FCF9F4] border-2 border-[#3A7D5C]/35 space-y-1.5 shadow-xs">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#3A7D5C]">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{pCopy.lessonHeader}</span>
              </span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#E5F0EA] text-[#276045]">
                Day {Math.min(3, simState.dayTotal)}/3
              </span>
            </div>
            <div className="font-bold text-[#2C241E]">{dayLesson.lessonTitle}</div>
            <p className="text-[11px] text-[#6E5D4F] leading-relaxed">{dayLesson.lessonBody}</p>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-[#FCF9F4] border-2 border-[#C85A32]/35 space-y-1.5 shadow-xs">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#C85A32]">
              <span>{qCopy.prologueNextStepBadge}</span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#E5F0EA] text-[#276045]">
                ✓ Day {Math.min(3, simState.dayTotal)}/3 Verified
              </span>
            </div>
            <div className="font-bold text-[#2C241E]">
              {t(qCopy.prologueRestTitle, { day: Math.min(3, simState.dayTotal) })}
            </div>
            <p className="text-[11px] text-[#6E5D4F] leading-relaxed">{qCopy.prologueRestBody}</p>
            <div className="p-2 rounded-lg bg-[#E5F0EA] text-[#2E6349] text-[11px] font-medium">
              ✓ {dayLesson.lessonDoneNote}
            </div>
          </div>
        )}

        {/* Nicki Portrait & Paused Dialogue Controls */}
        <div className="p-3 rounded-xl bg-[#F5EFE6] space-y-2.5">
          <div className="flex items-start gap-2.5">
            <NeighborPortrait neighborId="NICKI" size={44} />
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-[#2C241E]">
                {copy.neighbors.NICKI.name} ·{' '}
                <span className="font-normal text-[#6E5D4F]">{copy.neighbors.NICKI.role}</span>
              </div>
              <div className="text-[11px] font-semibold text-[#C85A32] mt-0.5">{dayLesson.title}</div>
            </div>
          </div>
          <p className="text-[11px] italic text-[#2C241E]/90 leading-relaxed">"{dayLesson.nickiQuote}"</p>

          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={onTalkToNicki}
              className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#2C241E] hover:bg-[#C85A32] text-[#FCF9F4] text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{qCopy.openLessonBtn}</span>
            </button>
            <button
              type="button"
              onClick={onSkipPrologue}
              className="py-1.5 px-2.5 rounded-lg bg-[#EAE0D0] hover:bg-[#D8CAB4] text-[#2C241E] text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
            >
              <FastForward className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>{pCopy.skipBtn}</span>
            </button>
          </div>
          {onOpenPrimer && (
            <button
              type="button"
              onClick={onOpenPrimer}
              className="w-full py-1.5 px-2.5 rounded-lg border border-[#3A7D5C]/30 bg-[#EBF7F0] hover:bg-[#D9EFE2] text-[#276045] text-[11px] font-bold flex items-center justify-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>{qCopy.openPrimerBtn}</span>
            </button>
          )}
        </div>

        {/* Completed Prologue Chapters Accordion (sits below current work) */}
        {completedChapters.length > 0 && (
          <div className="rounded-xl border border-[#2C241E]/12 bg-[#FAF5EC]">
            <button
              type="button"
              onClick={() => setCompletedOpen((v) => !v)}
              className="w-full px-3 py-2 flex items-center justify-between text-[11px] font-semibold text-[#3A7D5C]"
            >
              <span>{t(qCopy.completedGroupLabel, { count: completedChapters.length, total: 3 })}</span>
              {completedOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
            {completedOpen && (
              <div className="px-3 pb-2.5 space-y-1 border-t border-[#2C241E]/10 pt-2">
                {completedChapters.map((c) => (
                  <div key={c.day} className="text-[11px] text-[#2E6349] font-medium">
                    ✓ {c.label}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Shortwave Radio Wire Foreshadowing */}
        <div className="p-2.5 rounded-xl bg-[#FEF2F2]/80 border border-[#B91C1C]/20 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#991B1B]">
            <Radio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{pCopy.shortwaveHeader}</span>
          </div>
          <p className="text-[11px] text-[#7F1D1D] leading-snug">{dayLesson.shortwaveNote}</p>
        </div>
      </div>
    );
  }

  // DAY 4+ PRE-CONTACT GATE (Earn the Co-Op Field Guide & Gigs via Mailbox Post greeting)
  if (!simState.story.coopUnlocked) {
    return (
      <div className="space-y-3 text-xs">
        <div className="p-3.5 rounded-xl bg-[#F5EFE6] border-2 border-[#C85A32]/35 space-y-2.5">
          <div className="flex items-center gap-2 text-[#C85A32] font-bold">
            <Compass className="w-4 h-4 shrink-0" />
            <span>{qCopy.coopPreContactTitle}</span>
          </div>
          <p className="text-[11px] text-[#2C241E]/90 leading-relaxed">{qCopy.coopPreContactBody}</p>
          <button
            type="button"
            onClick={onOpenMailbox}
            className="w-full py-2 px-3 rounded-lg bg-[#C85A32] hover:bg-[#A64623] text-white font-bold text-xs shadow-xs transition-colors"
          >
            {qCopy.coopPreContactBtn}
          </button>
        </div>

        {onOpenPrimer && (
          <button
            type="button"
            onClick={onOpenPrimer}
            className="w-full py-2 px-3 rounded-xl border border-[#3A7D5C]/30 bg-[#EBF7F0] hover:bg-[#D9EFE2] text-[#276045] text-[11px] font-bold flex items-center justify-center gap-1.5"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>{qCopy.openPrimerBtn}</span>
          </button>
        )}
      </div>
    );
  }

  const questDefs = getTutorialQuests();
  const records = simState.quests.records;
  const completedCount = records.filter((r) => r.status === 'COMPLETED').length;
  const activeRecord =
    records.find((r) => r.status === 'ACTIVE') || records.find((r) => r.status === 'LOCKED');
  const activeDef = activeRecord ? questDefs.find((q) => q.id === activeRecord.id) : undefined;
  const completedPairs = questDefs
    .map((def, idx) => ({ def, rec: records[idx], idx }))
    .filter((pair) => pair.rec?.status === 'COMPLETED');
  const pendingPairs = questDefs
    .map((def, idx) => ({ def, rec: records[idx], idx }))
    .filter((pair) => pair.rec?.status !== 'COMPLETED' && pair.def.id !== activeDef?.id);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[#3A7D5C]">
          {t(qCopy.qaQuestLoopHeader, { done: completedCount, total: questDefs.length })}
        </div>
        {onOpenPrimer && (
          <button
            type="button"
            onClick={onOpenPrimer}
            className="px-2 py-0.5 rounded-md bg-[#EBF7F0] text-[#276045] hover:bg-[#D9EFE2] text-[10px] font-bold flex items-center gap-1"
          >
            <BookOpen className="w-3 h-3" />
            <span>Primer</span>
          </button>
        )}
      </div>

      {/* Next Active Step sits prominently at TOP */}
      {activeDef ? (
        <div className="p-3 rounded-xl bg-[#F5EFE6] border-2 border-[#C85A32]/30 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="px-2 py-0.5 rounded-md bg-[#C85A32] text-white text-[10px] font-bold uppercase tracking-wide">
              {qCopy.nextStepBadge}
            </span>
            <span className="text-[11px] font-mono tabular-nums text-[#6E5D4F]">
              {completedCount}/{questDefs.length} Done
            </span>
          </div>

          <div className="flex items-start gap-2.5 min-w-0">
            <NeighborPortrait neighborId={activeDef.neighborId} size={42} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#3A7D5C]">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {t(qCopy.stepMeta, {
                    step: activeDef.stepNumber,
                    neighbor: copy.neighbors[activeDef.neighborId].name,
                  })}
                </span>
              </div>
              <h3 className="text-xs font-bold text-[#2C241E] mt-0.5">{activeDef.title}</h3>
            </div>
          </div>

          <p className="text-xs text-[#2C241E]/90 leading-relaxed">{activeDef.instruction}</p>

          <div className="p-2.5 rounded-lg bg-[#FCF9F4] border border-[#3A7D5C]/25 text-[11px] text-[#2C241E]/90 leading-snug">
            <span className="font-semibold text-[#3A7D5C]">{qCopy.expectedPrefix} </span>
            <span>{activeDef.expectedBehavior}</span>
          </div>

          <div className="text-[11px] font-mono tabular-nums text-[#6E5D4F]">
            {activeRecord?.rewardClaimed
              ? qCopy.replayNote
              : t(qCopy.rewardPrefix, { summary: activeDef.rewardSummary })}
          </div>
        </div>
      ) : (
        <div className="p-3 rounded-xl bg-[#3A7D5C]/10 text-xs text-[#2C241E] space-y-1.5">
          <div className="font-semibold text-[#3A7D5C]">
            {t(qCopy.allVerifiedTitle, { total: questDefs.length })}
          </div>
          <p className="text-[11px] text-[#6E5D4F]">{qCopy.allVerifiedBody}</p>
        </div>
      )}

      {/* Remaining Upcoming Steps selector pills */}
      {pendingPairs.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {pendingPairs.map(({ def, idx }) => (
            <button
              key={def.id}
              type="button"
              onClick={() => onFocusStep(idx)}
              className="px-2 py-1 rounded-md bg-[#EAE0D0] hover:bg-[#D8CAB4] text-[10px] font-semibold text-[#2C241E]"
            >
              {def.stepNumber}. {def.shortLabel}
            </button>
          ))}
        </div>
      )}

      {/* Completed Steps Collapsible Accordion (sits BELOW active work) */}
      {completedPairs.length > 0 && (
        <div className="rounded-xl border border-[#2C241E]/12 bg-[#FAF5EC]">
          <button
            type="button"
            onClick={() => setCompletedOpen((v) => !v)}
            className="w-full px-3 py-2 flex items-center justify-between text-[11px] font-semibold text-[#3A7D5C]"
          >
            <span>{t(qCopy.completedGroupLabel, { count: completedPairs.length, total: questDefs.length })}</span>
            {completedOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
          {completedOpen && (
            <div className="px-3 pb-2.5 space-y-1 border-t border-[#2C241E]/10 pt-2">
              {completedPairs.map(({ def }) => (
                <div key={def.id} className="text-[11px] text-[#2E6349] font-medium">
                  ✓ {def.title}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Collapsible Co-Op Neighbor Gigs section */}
      <section className="pt-2 border-t border-[#2C241E]/10 space-y-2">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setGigsOpen((v) => !v)}
            className="flex items-center gap-1.5 font-display text-sm font-semibold text-[#2C241E]"
          >
            {gigsOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            <span>{t(qCopy.toggleGigsExpand, { count: simState.economy.gigs.filter((g) => !g.completed).length })}</span>
          </button>
          <button
            type="button"
            onClick={onOpenMailbox}
            className="text-[11px] font-semibold text-[#C85A32] hover:underline whitespace-nowrap"
          >
            {qCopy.openAction}
          </button>
        </div>

        {gigsOpen && (
          <div className="space-y-2">
            {simState.economy.gigs.map((gig) => {
              const neighbor = copy.neighbors[gig.neighborId];
              return (
                <div key={gig.id} className="p-2.5 rounded-xl bg-[#F5EFE6] space-y-1.5 text-xs">
                  <div className="flex items-start gap-2.5">
                    <NeighborPortrait neighborId={gig.neighborId} size={36} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold truncate">{gig.title}</span>
                        <span className="font-mono tabular-nums font-semibold text-[#3A7D5C] shrink-0">
                          +${gig.rewardUsd}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#6E5D4F]">
                        {neighbor.name} · {neighbor.role}
                      </div>
                      <p className="text-[11px] italic text-[#2C241E]/90 mt-0.5">"{gig.neighborQuote}"</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#6E5D4F]">
                    <span className="truncate">{gig.description}</span>
                    {!gig.completed ? (
                      <button
                        type="button"
                        disabled={gig.accepted && gig.requirementType !== 'INSTANT_REPAIR'}
                        onClick={() => onAction(onAcceptGig(gig.id))}
                        className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-[#3A7D5C] text-white disabled:bg-[#EAE0D0] disabled:text-[#6E5D4F] whitespace-nowrap shrink-0"
                      >
                        {gig.accepted
                          ? `${gig.progress.toFixed(1)}/${gig.target}`
                          : gig.requirementType === 'INSTANT_REPAIR'
                          ? qCopy.helpOut
                          : qCopy.accept}
                      </button>
                    ) : (
                      <span className="font-semibold text-[#3A7D5C] shrink-0">{qCopy.done}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
