import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FastForward, X } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { ActionTablet, type RightTabletTab, type StationKind } from './components/ActionTablet';
import { DaySummaryModal } from './components/DaySummaryModal';
import { DialogueModal, type DialogueSession } from './components/DialogueModal';
import { FieldTablet } from './components/FieldTablet';
import { FloodSplitModal } from './components/FloodSplitModal';
import { HomesteadCanvas, type CanvasPopupEvent, type HotspotKind } from './components/HomesteadCanvas';
import type { PortraitId } from './components/NeighborPortrait';
import { OutcomeModal } from './components/OutcomeModal';
import { QaDebugDrawer } from './components/QaDebugDrawer';
import { SetupScreen } from './components/SetupScreen';
import { TelemetryBar, type SimSpeed } from './components/TelemetryBar';
import { DRAFT_STORAGE_KEY, WriterStudioModal } from './components/WriterStudioModal';
import { loadPublishedCopyBundle, testConnection } from './firebase';
import {
  getCopy,
  setDraftCopyOverrides,
  setPublishedCopyOverrides,
  subscribeCopyUpdates,
  t,
  type CopyOverrideMap,
} from './i18n';
import { SimCore } from './sim/SimCore';
import type { LeisureKind, TimedActivityKind, TimedActivitySession } from './sim/playerSim';
import { QaLoopRecorder, type QaLoopStats } from './sim/qaRunner';
import { getTutorialQuests } from './sim/tutorialQuests';
import type {
  ActionResult,
  AvatarCustomization,
  NeighborId,
  PlotTierId,
  SeasonId,
  SimState,
  StartMode,
  WeatherType,
} from './sim/types';

const STORAGE_KEY = 'jt_homestead_save_v1';
const ACTIVE_SESSION_KEY = 'jt_homestead_active_session_v1';

function isActivePlayablePhase(phase: SimState['phase']): boolean {
  return (
    phase === 'PLAYING' ||
    phase === 'MILESTONE_14' ||
    phase === 'DAY_SUMMARY' ||
    phase === 'DAY4_FLOOD_SPLIT'
  );
}

interface ActiveScrubState {
  session: TimedActivitySession;
  actionLabel: string;
  elapsedMinutes: number;
}

declare global {
  interface Window {
    DEV_HOOKS?: {
      advanceTime: (minutes: number) => void;
      setWeather: (weatherType: WeatherType | 'HEATWAVE_110F') => void;
      mutatePower: (whDelta: number) => void;
      mutateWater: (galDelta: number) => void;
      grantCash: (amount: number) => void;
      exportState: () => string;
    };
  }
}

class HomesteadErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-[#F5EFE6] text-[#2C241E] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#FCF9F4] border border-[#B91C1C]/30 rounded-2xl p-6 space-y-3 shadow-sm">
            <h1 className="font-display text-xl font-semibold text-[#991B1B]">Homestead Interface Interrupted</h1>
            <p className="text-xs text-[#6E5D4F] leading-relaxed">{this.state.error.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ error: null })}
              className="px-4 py-2 rounded-xl bg-[#2C241E] text-[#FCF9F4] text-xs font-semibold"
            >
              Recover View
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <HomesteadErrorBoundary>
      <HomesteadAppContent />
    </HomesteadErrorBoundary>
  );
}

function HomesteadAppContent() {
  const simRef = useRef<SimCore | null>(null);
  if (!simRef.current) {
    simRef.current = new SimCore();
  }
  const simCore = simRef.current;

  const qaRecorderRef = useRef<QaLoopRecorder | null>(null);
  if (!qaRecorderRef.current) {
    qaRecorderRef.current = new QaLoopRecorder();
  }
  const qaRecorder = qaRecorderRef.current;

  const [simState, setSimState] = useState<SimState>(() => simCore.getSnapshot());
  const [loopStats, setLoopStats] = useState<QaLoopStats>(() => qaRecorder.getStats());
  const [speed, setSpeed] = useState<SimSpeed>(1);
  const lastActiveSpeedRef = useRef<SimSpeed>(1);
  const [activeScrub, setActiveScrub] = useState<ActiveScrubState | null>(null);
  const scrubRef = useRef<ActiveScrubState | null>(null);
  scrubRef.current = activeScrub;

  const [monitorOpen, setMonitorOpen] = useState(true);
  const [actionOpen, setActionOpen] = useState(true);
  const [rightTab, setRightTab] = useState<RightTabletTab>('QUESTS');
  const [activeStation, setActiveStation] = useState<{ kind: StationKind; targetId?: string } | null>(null);
  const [walkToCommand, setWalkToCommand] = useState<{
    seq: number;
    kind: HotspotKind;
    targetId?: string;
    mode?: 'primary' | 'secondary';
  } | null>(null);
  const [qaOpen, setQaOpen] = useState(false);
  const [qaPauseBypass, setQaPauseBypass] = useState(false);
  const [dialogueSession, setDialogueSession] = useState<DialogueSession | null>(null);
  const [writerOpen, setWriterOpen] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).get('writer') === '1';
    } catch {
      return false;
    }
  });
  const [cloudRevision, setCloudRevision] = useState<number | null>(null);
  const [, setCopyVersion] = useState(0);
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState<{ text: string; id: number } | null>(null);
  const [popupEvent, setPopupEvent] = useState<CanvasPopupEvent | null>(null);
  const [hasSavedRun, setHasSavedRun] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(STORAGE_KEY));
    } catch {
      return false;
    }
  });

  const lastSavedMinuteRef = useRef<number>(-999);
  const lastSavedPhaseRef = useRef<SimState['phase']>('TITLE_MENU');

  useEffect(() => {
    const unsubCopy = subscribeCopyUpdates(() => setCopyVersion((v) => v + 1));
    try {
      const rawDraft = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (rawDraft) {
        const parsed = JSON.parse(rawDraft) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          setDraftCopyOverrides(parsed as CopyOverrideMap);
        }
      }
    } catch {
      // Ignore corrupt local draft
    }

    let cancelled = false;
    void testConnection();
    loadPublishedCopyBundle()
      .then((bundle) => {
        if (cancelled || !bundle) return;
        setPublishedCopyOverrides(bundle.overrides);
        setCloudRevision(bundle.revision);
      })
      .catch(() => {
        // Fallback to bundled EN_COPY cleanly when offline or unprovisioned
      });

    return () => {
      cancelled = true;
      unsubCopy();
    };
  }, []);

  const showToast = useCallback((text: string) => {
    setToast({ text, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const prevCompletedIdsRef = useRef<Set<string>>(
    new Set(simState.quests.records.filter((r) => r.status === 'COMPLETED').map((r) => r.id))
  );
  const prevPhaseRef = useRef(simState.phase);
  useEffect(() => {
    const completedIds = simState.quests.records.filter((r) => r.status === 'COMPLETED').map((r) => r.id);
    const prevIds = prevCompletedIdsRef.current;
    const prevPhase = prevPhaseRef.current;
    prevCompletedIdsRef.current = new Set(completedIds);
    prevPhaseRef.current = simState.phase;

    if (prevPhase !== 'TITLE_MENU' && simState.phase !== 'TITLE_MENU') {
      const newlyCompletedId = completedIds.find((id) => !prevIds.has(id));
      if (newlyCompletedId) {
        const def = getTutorialQuests().find((q) => q.id === newlyCompletedId);
        const rec = simState.quests.records.find((r) => r.id === newlyCompletedId);
        if (def) {
          soundEngine.unlock();
          soundEngine.play('cash');
          const tag = rec?.rewardClaimed ? 'Verified' : `+$${def.rewardCashUsd}`;
          setPopupEvent({ id: Date.now() + Math.random(), text: `Guide ${tag}!` });
          showToast(`Field Guide Complete: ${def.title}`);
        }
      }
    }
  }, [simState.quests.records, simState.phase, showToast]);

  const persistSnapshotNow = useCallback((snap: SimState) => {
    if (isActivePlayablePhase(snap.phase)) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snap));
        localStorage.setItem(ACTIVE_SESSION_KEY, '1');
        lastSavedMinuteRef.current = snap.totalMinutes;
        lastSavedPhaseRef.current = snap.phase;
        setHasSavedRun(true);
      } catch {
        // Ignore quota errors
      }
    }
  }, []);

  // Auto-recover an active homestead run if the browser reloads unexpectedly
  useEffect(() => {
    try {
      if (localStorage.getItem(ACTIVE_SESSION_KEY) !== '1') return;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as SimState;
      if (!isActivePlayablePhase(parsed.phase)) {
        parsed.phase = 'PLAYING';
      }
      const res = simCore.deserialize(parsed);
      if (res.ok) {
        lastSavedMinuteRef.current = parsed.totalMinutes;
        lastSavedPhaseRef.current = parsed.phase;
        setToast({ text: 'Restored your homestead session after page reload.', id: Date.now() });
      }
    } catch {
      // Ignore corrupt recovery state
    }
  }, [simCore]);

  // Subscribe to SimCore updates, throttled autosave, audio ambience, and QA Loop Recorder
  useEffect(() => {
    const unsubSim = simCore.subscribe((snap) => {
      setSimState(snap);
      if (qaRecorder.isRecording()) {
        qaRecorder.inspectState(snap);
        setLoopStats(qaRecorder.getStats());
      }
      const fridgeCooling = !snap.power.bmsCutoffActive && Boolean(snap.power.activeAppliances.FRIDGE_12V_COMPRESSOR);
      soundEngine.updateAmbience(
        snap.environment.windSpeedMph,
        snap.environment.weather,
        snap.phase === 'PLAYING',
        snap.minuteOfDay,
        snap.avatar.scene,
        fridgeCooling
      );

      const phaseChanged = snap.phase !== lastSavedPhaseRef.current;
      const minsDelta = Math.abs(snap.totalMinutes - lastSavedMinuteRef.current);
      if (phaseChanged || minsDelta >= 15) {
        persistSnapshotNow(snap);
      }
    });
    const unsubQuest = simCore.registerQuestListener((evt) => {
      if (qaRecorder.isRecording()) {
        qaRecorder.recordDomainEvent(evt);
      }
    });
    const onBeforeUnload = () => {
      persistSnapshotNow(simCore.getSnapshot());
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      unsubSim();
      unsubQuest();
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [simCore, qaRecorder, persistSnapshotNow]);

  useEffect(() => {
    window.DEV_HOOKS = {
      advanceTime: (minutes: number) => simCore.tick(minutes),
      setWeather: (weatherType) => simCore.forceWeather(weatherType),
      mutatePower: (whDelta: number) => simCore.modifyStoredEnergy(whDelta),
      mutateWater: (galDelta: number) => simCore.modifyFreshWater(galDelta),
      grantCash: (amount: number) => simCore.grantCash(amount),
      exportState: () => JSON.stringify(simCore.serialize(), null, 2),
    };
    return () => {
      delete window.DEV_HOOKS;
    };
  }, [simCore]);

  // Calibrated simulation tick rate: 1x (1m/s), 5x (5m/s), 20x (20m/s)
  useEffect(() => {
    if (simState.phase !== 'PLAYING' || speed === 0 || activeScrub || writerOpen || dialogueSession) return;
    const intervalMs = speed === 1 ? 1000 : speed === 5 ? 200 : 50;
    const timer = setInterval(() => {
      simCore.tick(1);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [simCore, simState.phase, speed, activeScrub, writerOpen, dialogueSession]);

  const handleActionResult = useCallback(
    (res: ActionResult, actionLabel?: string) => {
      soundEngine.unlock();
      if (res.soundHint) soundEngine.play(res.soundHint);
      if (res.popupText) {
        setPopupEvent({ id: Date.now() + Math.random(), text: res.popupText });
      }
      if (qaRecorder.isRecording() && actionLabel) {
        qaRecorder.recordAction(actionLabel, res, simCore.getSnapshot());
        setLoopStats(qaRecorder.getStats());
      }
      if (res.message) {
        showToast(res.message);
      }
    },
    [showToast, qaRecorder, simCore]
  );

  // Smooth, cancel-safe fast-forward scrubbing for Sleep, Power Nap, and Leisure
  const finishScrub = useCallback(
    (cancelled: boolean) => {
      const cur = scrubRef.current;
      if (!cur) return;
      scrubRef.current = null;
      setActiveScrub(null);
      const res = simCore.finishTimedActivity(cur.session, cur.elapsedMinutes, cancelled);
      if (cur.session.kind === 'SLEEP_MORNING' && !cancelled && res.ok) {
        soundEngine.play('dawn');
      }
      handleActionResult(res, cur.actionLabel);
      persistSnapshotNow(simCore.getSnapshot());
    },
    [simCore, handleActionResult, persistSnapshotNow]
  );

  useEffect(() => {
    if (!activeScrub) return;
    const total = Math.max(1, activeScrub.session.totalMinutes);
    const stepPerFrame = Math.max(2, Math.ceil(total / 30)); // ~1.0-1.4s total scrub duration
    const timer = setInterval(() => {
      const cur = scrubRef.current;
      if (!cur) return;
      if (simCore.getSnapshot().phase !== 'PLAYING') {
        finishScrub(true);
        return;
      }
      const remaining = cur.session.totalMinutes - cur.elapsedMinutes;
      const delta = Math.min(remaining, stepPerFrame);
      if (delta > 0) {
        simCore.tick(delta);
      }
      const nextElapsed = cur.elapsedMinutes + delta;
      if (nextElapsed >= cur.session.totalMinutes || simCore.getSnapshot().phase !== 'PLAYING') {
        cur.elapsedMinutes = nextElapsed;
        finishScrub(simCore.getSnapshot().phase !== 'PLAYING');
      } else {
        setActiveScrub({ ...cur, elapsedMinutes: nextElapsed });
      }
    }, 36);
    return () => clearInterval(timer);
  }, [Boolean(activeScrub), simCore, finishScrub]);

  const startTimedScrub = useCallback(
    (kind: TimedActivityKind, actionLabel: string, hours = 4): ActionResult => {
      if (scrubRef.current) {
        return { ok: false, message: 'Already in the middle of an activity.', soundHint: 'warn' };
      }
      const prep = simCore.beginTimedActivity(kind, hours);
      if (!('session' in prep)) {
        return prep;
      }
      const next: ActiveScrubState = {
        session: prep.session,
        actionLabel,
        elapsedMinutes: 0,
      };
      scrubRef.current = next;
      setActiveScrub(next);
      return { ok: true, message: '', soundHint: 'click' };
    },
    [simCore]
  );

  const handleSpeedChange = useCallback((next: SimSpeed) => {
    if (next !== 0) {
      lastActiveSpeedRef.current = next;
    }
    setSpeed(next);
  }, []);

  // Keyboard shortcuts: Tab (Tablets), ` (QA Drawer), P (Pause/Play), 1/2/3 (Speed), Esc (Cancel scrub)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (inInput || e.repeat) return;

      if (e.key === 'Escape' && dialogueSession) {
        e.preventDefault();
        setDialogueSession(null);
        return;
      }

      if (e.key === 'Escape' && writerOpen) {
        e.preventDefault();
        setWriterOpen(false);
        return;
      }

      if (writerOpen || dialogueSession) return;

      if (e.key === 'Escape' && scrubRef.current) {
        e.preventDefault();
        finishScrub(true);
        return;
      }

      if (e.key === 'Tab' && simState.phase === 'PLAYING') {
        e.preventDefault();
        soundEngine.play('click');
        setMonitorOpen((prevMon) => {
          const bothClosed = !prevMon && !actionOpen;
          setActionOpen(bothClosed);
          return bothClosed;
        });
      } else if (e.key === '`') {
        e.preventDefault();
        soundEngine.play('click');
        setQaOpen((v) => !v);
      } else if (e.key.toLowerCase() === 'p' && simState.phase === 'PLAYING') {
        e.preventDefault();
        soundEngine.play('click');
        setSpeed((prev) => (prev === 0 ? lastActiveSpeedRef.current || 1 : 0));
      } else if (simState.phase === 'PLAYING' && !scrubRef.current) {
        if (e.key === '1') {
          soundEngine.play('click');
          handleSpeedChange(1);
        } else if (e.key === '2') {
          soundEngine.play('click');
          handleSpeedChange(5);
        } else if (e.key === '3') {
          soundEngine.play('click');
          handleSpeedChange(20);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [simState.phase, actionOpen, finishScrub, handleSpeedChange, writerOpen, dialogueSession]);

  const blockIfPaused = useCallback((): ActionResult | null => {
    if (speed === 0 && !qaPauseBypass) {
      return { ok: false, message: getCopy().telemetry.pausedActionBlocked, soundHint: 'warn' };
    }
    return null;
  }, [speed, qaPauseBypass]);

  const runRecordedAction = useCallback(
    (actionName: string, fn: () => ActionResult): ActionResult => {
      const blocked = blockIfPaused();
      if (blocked) {
        return blocked;
      }
      const res = fn();
      if (qaRecorder.isRecording()) {
        qaRecorder.recordAction(actionName, res, simCore.getSnapshot());
        setLoopStats(qaRecorder.getStats());
      }
      persistSnapshotNow(simCore.getSnapshot());
      return res;
    },
    [blockIfPaused, qaRecorder, simCore, persistSnapshotNow]
  );

  const openNickiDialogue = useCallback(() => {
    const snap = simCore.getSnapshot();
    const copy = getCopy();
    if (speed !== 0 || qaPauseBypass) {
      handleActionResult(simCore.talkToNicki(), 'talkToNicki');
    }
    const dayCards =
      snap.dayTotal <= 1
        ? copy.prologue.primerChapters.day1
        : snap.dayTotal === 2
        ? copy.prologue.primerChapters.day2
        : copy.prologue.primerChapters.day3;
    const chapterLabel =
      snap.dayTotal <= 1
        ? copy.prologue.day1.title
        : snap.dayTotal === 2
        ? copy.prologue.day2.title
        : copy.prologue.day3.title;
    setDialogueSession({
      speakerId: 'NICKI',
      speakerName: copy.neighbors.NICKI.name,
      speakerRole: copy.neighbors.NICKI.role,
      badge: chapterLabel,
      cards: dayCards.map((c) => ({ ...c })),
    });
  }, [simCore, speed, qaPauseBypass, handleActionResult]);

  const openPrimerModal = useCallback((initialIndex = 0) => {
    const copy = getCopy();
    setDialogueSession({
      speakerId: 'NICKI',
      speakerName: copy.neighbors.NICKI.name,
      speakerRole: copy.neighbors.NICKI.role,
      badge: copy.actionTablet.openPrimerBtn,
      cards: copy.prologue.primerReference.map((c) => ({ ...c })),
      initialIndex,
      showChapterIndex: true,
    });
  }, []);

  const openCoOpWelcomeDialogue = useCallback(() => {
    const copy = getCopy();
    setDialogueSession({
      speakerId: 'ELENA',
      speakerName: copy.prologue.coopWelcome.speakerName,
      speakerRole: copy.prologue.coopWelcome.speakerRole,
      badge: copy.prologue.coopWelcome.badge,
      cards: copy.prologue.coopWelcome.cards.map((c, idx) => ({
        ...c,
        speakerId: idx === 0 ? 'ELENA' : 'MATEO',
        speakerName: c.speakerName,
        speakerRole: c.speakerRole,
      })),
      confirmLabel: copy.prologue.coopWelcome.confirmBtn,
      onConfirm: () => {
        setDialogueSession(null);
        handleActionResult(simCore.unlockCoOpContact(), 'unlockCoOpContact');
        setActiveStation(null);
        setRightTab('QUESTS');
        setActionOpen(true);
        persistSnapshotNow(simCore.getSnapshot());
      },
    });
  }, [simCore, handleActionResult, persistSnapshotNow]);

  const openWindTurbineModal = useCallback(() => {
    if (speed !== 0 || qaPauseBypass) {
      handleActionResult(simCore.inspectWindTurbine(), 'inspectWindTurbine');
    }
    const snap = simCore.getSnapshot();
    const copy = getCopy();
    const useNicki = snap.story.prologueActive || !snap.story.coopUnlocked;
    const card = useNicki ? copy.prologue.windTurbineCardPrologue : copy.prologue.windTurbineCard;
    const speakerId: PortraitId = useNicki ? 'NICKI' : 'KOJI';
    const speakerProfile = copy.neighbors[speakerId];
    const windW = Math.round(snap.power.telemetry.windOutputWatts);
    const windMph = snap.environment.windSpeedMph.toFixed(1);
    setDialogueSession({
      speakerId,
      speakerName: speakerProfile.name,
      speakerRole: speakerProfile.role,
      badge: card.title,
      cards: [
        {
          title: card.title,
          speakerLine: card.speakerLine,
          primerTitle: card.primerTitle,
          primerEquation: t(card.primerEquation, {
            count: snap.power.windTurbines400W,
            mph: windMph,
            watts: windW,
          }),
          primerTakeaway: card.primerTakeaway,
        },
      ],
    });
  }, [speed, qaPauseBypass, handleActionResult, simCore]);

  const openNeighborDialogue = useCallback((neighborId: NeighborId, resultMsg: string) => {
    const copy = getCopy();
    const nCopy = copy.neighbors[neighborId];
    setDialogueSession({
      speakerId: neighborId,
      speakerName: nCopy.name,
      speakerRole: nCopy.role,
      badge: copy.actionTablet.coopHeading,
      cards: [
        {
          title: nCopy.role,
          speakerLine: nCopy.greeting,
          primerTitle: resultMsg,
          primerTakeaway: nCopy.perkHint,
        },
      ],
    });
  }, []);

  const handleStartNewRun = (
    plotTier: PlotTierId,
    startSeason: SeasonId,
    avatar: AvatarCustomization,
    startMode: StartMode = 'PROLOGUE'
  ) => {
    soundEngine.unlock();
    soundEngine.play('success');
    setActiveScrub(null);
    setDialogueSession(null);
    simCore.startNewRun(plotTier, startSeason, avatar, startMode);
    handleSpeedChange(1);
    setMonitorOpen(true);
    setActionOpen(true);
    setRightTab('QUESTS');
    setActiveStation(null);
    persistSnapshotNow(simCore.getSnapshot());
  };

  const handleResumeSavedRun = () => {
    soundEngine.unlock();
    const copy = getCopy();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as SimState;
      if (!isActivePlayablePhase(parsed.phase)) {
        parsed.phase = 'PLAYING';
      }
      const res = simCore.deserialize(parsed);
      if (res.ok) {
        localStorage.setItem(ACTIVE_SESSION_KEY, '1');
        lastSavedMinuteRef.current = parsed.totalMinutes;
        lastSavedPhaseRef.current = parsed.phase;
      }
      handleActionResult(res, 'resumeSavedRun');
    } catch {
      showToast(copy.app.saveError);
    }
  };

  const handleImportJson = (rawText: string) => {
    const copy = getCopy();
    try {
      const parsed = JSON.parse(rawText);
      const res = simCore.deserialize(parsed);
      if (res.ok) {
        soundEngine.unlock();
        soundEngine.play('success');
        handleSpeedChange(1);
      }
      showToast(res.message);
    } catch {
      showToast(copy.app.invalidJson);
    }
  };

  const handleHotspotInteract = useCallback(
    (kind: HotspotKind, targetId?: string, mode: 'primary' | 'secondary' = 'primary') => {
      if (scrubRef.current || dialogueSession) return;
      soundEngine.unlock();
      if (kind === 'RV_DOOR') {
        setActiveStation(null);
        setRightTab((prev) => (prev === 'STATION' ? 'QUESTS' : prev));
        handleActionResult(simCore.setAvatarScene('INSIDE_RV'), 'enterRv');
      } else if (kind === 'RV_EXIT') {
        setActiveStation(null);
        setRightTab((prev) => (prev === 'STATION' ? 'QUESTS' : prev));
        handleActionResult(simCore.setAvatarScene('OUTSIDE'), 'exitRv');
      } else if (kind === 'SOLAR') {
        const blocked = blockIfPaused();
        if (blocked) {
          handleActionResult(blocked);
          return;
        }
        handleActionResult(simCore.cleanSolarPanels(), 'cleanSolarPanels');
      } else if (kind === 'WATER') {
        const blocked = blockIfPaused();
        if (blocked) {
          handleActionResult(blocked);
          return;
        }
        handleActionResult(simCore.drinkWater(), 'drinkWater');
      } else if (kind === 'BATH') {
        const blocked = blockIfPaused();
        if (blocked) {
          handleActionResult(blocked);
          return;
        }
        handleActionResult(simCore.takeSpongeBath(), 'takeSpongeBath');
      } else if (kind === 'STARGAZE') {
        const blocked = blockIfPaused();
        if (blocked) {
          handleActionResult(blocked);
          return;
        }
        const res = startTimedScrub('LEISURE_STARGAZE', 'doLeisure:STARGAZE');
        if (!res.ok) handleActionResult(res);
      } else if (kind === 'NICKI') {
        openNickiDialogue();
      } else if (kind === 'WIND_TURBINE') {
        openWindTurbineModal();
      } else if (kind === 'GARDEN' && targetId) {
        if (mode === 'secondary') {
          soundEngine.play('click');
          setActiveStation({ kind: 'GARDEN', targetId });
          setRightTab('STATION');
          setActionOpen(true);
        } else {
          const blocked = blockIfPaused();
          if (blocked) {
            handleActionResult(blocked);
            return;
          }
          const bed = simCore.getSnapshot().homestead.gardenBeds.find((b) => b.id === targetId);
          if (bed && bed.readyHarvests > 0) {
            handleActionResult(simCore.harvestGardenBed(targetId), `harvestGardenBed:${targetId}`);
          } else {
            handleActionResult(simCore.irrigateGardenBed(targetId), `irrigateGardenBed:${targetId}`);
          }
        }
      } else if (kind === 'MAILBOX') {
        const snap = simCore.getSnapshot();
        if (!snap.story.prologueActive && !snap.story.coopUnlocked) {
          openCoOpWelcomeDialogue();
          return;
        }
        soundEngine.play('click');
        setActiveStation({ kind, targetId });
        setRightTab('STATION');
        setActionOpen(true);
      } else if (
        kind === 'POWER_PANEL' ||
        kind === 'RV_CAB' ||
        kind === 'KITCHEN' ||
        kind === 'SLEEP' ||
        kind === 'LEISURE'
      ) {
        soundEngine.play('click');
        setActiveStation({ kind, targetId });
        setRightTab('STATION');
        setActionOpen(true);
      }
    },
    [
      dialogueSession,
      blockIfPaused,
      handleActionResult,
      simCore,
      startTimedScrub,
      openNickiDialogue,
      openWindTurbineModal,
      openCoOpWelcomeDialogue,
    ]
  );

  const handleAvatarMoveSync = useCallback(
    (x: number, y: number, facing: 'up' | 'down' | 'left' | 'right', isMoving: boolean, onRoof: boolean) => {
      simCore.syncAvatarPosition(x, y, facing, isMoving, onRoof);
    },
    [simCore]
  );

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  if (simState.phase === 'TITLE_MENU') {
    return (
      <>
        <SetupScreen
          hasSavedRun={hasSavedRun}
          onStartNewRun={handleStartNewRun}
          onResumeSavedRun={handleResumeSavedRun}
          onImportJson={handleImportJson}
          onOpenWriter={() => {
            soundEngine.play('click');
            setWriterOpen(true);
          }}
        />
        <WriterStudioModal
          open={writerOpen}
          onClose={() => setWriterOpen(false)}
          cloudRevision={cloudRevision}
          onCloudRevisionChange={setCloudRevision}
          onNotify={showToast}
        />
        {toast && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 py-2 rounded-xl bg-[#2C241E] text-[#FCF9F4] text-xs shadow-lg">
            {toast.text}
          </div>
        )}
      </>
    );
  }

  const activeQuestCount =
    simState.story.prologueActive
      ? [
          simState.story.prologueLesson1Done,
          simState.story.prologueLesson2Done,
          simState.story.prologueLesson3Done,
        ].filter((done) => !done).length
      : !simState.story.coopUnlocked
      ? 1
      : (simState.quests.tutorialEnabled
          ? simState.quests.records.filter((r) => r.status !== 'COMPLETED').length
          : 0) + simState.economy.gigs.filter((g) => g.accepted && !g.completed).length;

  const scrubPct = activeScrub
    ? Math.min(100, Math.round((activeScrub.elapsedMinutes / Math.max(1, activeScrub.session.totalMinutes)) * 100))
    : 0;

  return (
    <div className="h-screen w-screen flex flex-col bg-[#F5EFE6] text-[#2C241E] overflow-hidden">
      <TelemetryBar
        simState={simState}
        speed={dialogueSession || writerOpen ? 0 : speed}
        onSpeedChange={(spd) => {
          soundEngine.unlock();
          soundEngine.play('click');
          handleSpeedChange(spd);
        }}
        monitorOpen={monitorOpen}
        onToggleMonitor={() => {
          soundEngine.play('click');
          setMonitorOpen((v) => !v);
        }}
        actionOpen={actionOpen}
        activeQuestCount={activeQuestCount}
        onToggleAction={() => {
          soundEngine.play('click');
          setActionOpen((v) => !v);
        }}
        qaOpen={qaOpen}
        onToggleQa={() => {
          soundEngine.play('click');
          setQaOpen((v) => !v);
        }}
        onOpenWriter={() => {
          soundEngine.play('click');
          setWriterOpen(true);
        }}
        muted={muted}
        onToggleMute={handleToggleMute}
        onReturnTitle={() => {
          localStorage.removeItem(ACTIVE_SESSION_KEY);
          setDialogueSession(null);
          setActiveStation(null);
          simCore.returnToTitle();
        }}
      />

      <main className="flex-1 min-h-0 flex flex-col lg:flex-row gap-2.5 p-2.5 overflow-hidden">
        {monitorOpen && (
          <div className="w-full lg:w-[270px] xl:w-[295px] shrink-0 min-h-0 h-[34vh] lg:h-full">
            <FieldTablet simState={simState} />
          </div>
        )}

        <div className="relative flex-1 min-w-0 min-h-0 flex flex-col">
          <HomesteadCanvas
            simState={simState}
            popupEvent={popupEvent}
            inputLocked={
              simState.phase !== 'PLAYING' ||
              (speed === 0 && !qaPauseBypass) ||
              Boolean(activeScrub) ||
              Boolean(dialogueSession)
            }
            activeStation={activeStation}
            walkToCommand={walkToCommand}
            onStationOutOfRange={() => {
              setActiveStation(null);
              setRightTab((prev) => (prev === 'STATION' ? 'QUESTS' : prev));
            }}
            onHotspotInteract={handleHotspotInteract}
            onAvatarMoveSync={handleAvatarMoveSync}
          />

          {activeScrub && (
            <div className="absolute top-12 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 px-4 py-2 rounded-xl bg-[#2C241E]/92 text-[#FCF9F4] text-xs shadow-lg border border-[#FCF9F4]/15">
              <FastForward className="w-4 h-4 text-[#C85A32] animate-pulse shrink-0" aria-hidden="true" />
              <div className="min-w-[140px]">
                <div className="font-semibold flex items-center justify-between gap-2">
                  <span>{activeScrub.session.label}</span>
                  <span className="font-mono tabular-nums text-[#E4D1B4]">{scrubPct}%</span>
                </div>
                <div className="h-1.5 w-full bg-[#FCF9F4]/20 rounded-full overflow-hidden mt-1">
                  <div className="h-full bg-[#C85A32] transition-all" style={{ width: `${scrubPct}%` }} />
                </div>
              </div>
              <button
                type="button"
                onClick={() => finishScrub(true)}
                className="px-2 py-1 rounded-md bg-[#FCF9F4]/15 hover:bg-[#C85A32] text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap transition-colors"
                title="Cancel activity (Esc)"
              >
                <X className="w-3 h-3" />
                <span>Stop</span>
              </button>
            </div>
          )}
        </div>

        {actionOpen && (
          <div className="w-full lg:w-[340px] xl:w-[375px] shrink-0 min-h-0 h-[40vh] lg:h-full">
            <ActionTablet
              simState={simState}
              activeTab={rightTab}
              onTabChange={(tab) => {
                soundEngine.play('click');
                setRightTab(tab);
              }}
              activeStation={activeStation}
              onSelectStation={(st) => {
                soundEngine.play('click');
                setActiveStation(st);
                if (st) {
                  setRightTab('STATION');
                }
              }}
              onWalkToStation={(kind, targetId) => {
                soundEngine.unlock();
                soundEngine.play('click');
                const scene = simCore.getSnapshot().avatar.scene;
                if ((kind === 'MAILBOX' || kind === 'WIND_TURBINE') && scene !== 'OUTSIDE') {
                  showToast(
                    kind === 'WIND_TURBINE'
                      ? 'Step outside the trailer to inspect the 400W Wind Turbine.'
                      : 'Step outside the trailer to visit the Co-Op Post.'
                  );
                  return;
                }
                setWalkToCommand({
                  seq: Date.now() + Math.random(),
                  kind,
                  targetId,
                  mode: kind === 'GARDEN' ? 'secondary' : 'primary',
                });
              }}
              onFocusStep={(idx) => {
                soundEngine.unlock();
                soundEngine.play('click');
                simCore.focusTutorialStep(idx);
              }}
              onTalkToNicki={openNickiDialogue}
              onOpenPrimer={() => openPrimerModal(0)}
              onSkipPrologue={() => {
                setActiveStation(null);
                setDialogueSession(null);
                handleActionResult(simCore.skipPrologueToSurvival(), 'skipPrologue');
                persistSnapshotNow(simCore.getSnapshot());
              }}
              onAction={(res) => handleActionResult(res)}
              actions={{
                toggleAppliance: (id) => runRecordedAction(`toggleAppliance:${id}`, () => simCore.toggleAppliance(id)),
                toggleInverter: () => runRecordedAction('toggleInverter', () => simCore.toggleInverter()),
                restHours: (h) => blockIfPaused() ?? startTimedScrub('REST_HOURS', `restHours:${h}`, h),
                sleepUntilMorning: () => blockIfPaused() ?? startTimedScrub('SLEEP_MORNING', 'sleepUntilMorning'),
                cookRecipe: (r) => runRecordedAction(`cookRecipe:${r}`, () => simCore.cookRecipe(r)),
                eatCropSnack: (c) => runRecordedAction(`eatCropSnack:${c}`, () => simCore.eatCropSnack(c)),
                doLeisure: (k: LeisureKind) => {
                  const blocked = blockIfPaused();
                  if (blocked) return blocked;
                  const map: Record<LeisureKind, TimedActivityKind> = {
                    NOVEL: 'LEISURE_NOVEL',
                    GUITAR: 'LEISURE_GUITAR',
                    STARGAZE: 'LEISURE_STARGAZE',
                    TV: 'LEISURE_TV',
                  };
                  return startTimedScrub(map[k], `doLeisure:${k}`);
                },
                plantCropInBed: (b, c) =>
                  runRecordedAction(`plantCropInBed:${b}:${c}`, () => simCore.plantCropInBed(b, c)),
                irrigateGardenBed: (id) =>
                  runRecordedAction(`irrigateGardenBed:${id}`, () => simCore.irrigateGardenBed(id)),
                harvestGardenBed: (id) =>
                  runRecordedAction(`harvestGardenBed:${id}`, () => simCore.harvestGardenBed(id)),
                purchaseItem: (id) => runRecordedAction(`purchaseItem:${id}`, () => simCore.purchaseItem(id)),
                dispatchTownRun: (opts) => runRecordedAction('dispatchTownRun', () => simCore.dispatchTownRun(opts)),
                visitNeighbor: (nId, mode) => {
                  const res = runRecordedAction(`visitNeighbor:${nId}:${mode}`, () => simCore.visitNeighbor(nId, mode));
                  if (res.ok) {
                    openNeighborDialogue(nId, res.message);
                  }
                  return res;
                },
                launchExpedition: (stage) =>
                  runRecordedAction(`launchExpedition:${stage}`, () => simCore.launchExpedition(stage)),
                acceptGig: (id) => runRecordedAction(`acceptGig:${id}`, () => simCore.acceptGig(id)),
              }}
            />
          </div>
        )}
      </main>

      {qaOpen && (
        <QaDebugDrawer
          simState={simState}
          loopStats={loopStats}
          qaPauseBypass={qaPauseBypass}
          onToggleQaPauseBypass={() => setQaPauseBypass((v) => !v)}
          onToggleLoopRecording={() => {
            if (qaRecorder.isRecording()) {
              qaRecorder.stop();
              showToast('Stopped QA Loop recording.');
            } else {
              qaRecorder.start(simCore.getSnapshot());
              showToast('Started QA Loop recording.');
            }
            setLoopStats(qaRecorder.getStats());
          }}
          onExportLoopBundle={() => qaRecorder.exportBundleJson(simCore.getSnapshot())}
          onReplayLoop={() => handleActionResult(simCore.replayTutorialLoop(), 'replayTutorialLoop')}
          onAdvanceTime={(m) => simCore.tick(m)}
          onSetWeather={(w) => simCore.forceWeather(w)}
          onMutatePower={(wh) => simCore.modifyStoredEnergy(wh)}
          onMutateWater={(gal) => simCore.modifyFreshWater(gal)}
          onGrantCash={(amt) => simCore.grantCash(amt)}
          onStressTest={() => simCore.stressTestAllLoads()}
          onExportJson={() => JSON.stringify(simCore.serialize(), null, 2)}
          onClearSave={() => {
            localStorage.removeItem(STORAGE_KEY);
            localStorage.removeItem(ACTIVE_SESSION_KEY);
            setHasSavedRun(false);
            showToast(getCopy().app.clearedSave);
          }}
          onNotify={showToast}
        />
      )}

      <DaySummaryModal
        summary={simState.lastDaySummary}
        visible={simState.phase === 'DAY_SUMMARY'}
        onStartMorning={() => {
          soundEngine.play('dawn');
          simCore.dismissDaySummary();
        }}
      />

      <FloodSplitModal
        simState={simState}
        onConfirmSplit={() => {
          setActiveStation(null);
          setDialogueSession(null);
          handleActionResult(simCore.confirmFloodSplit(), 'confirmFloodSplit');
          persistSnapshotNow(simCore.getSnapshot());
        }}
      />

      {dialogueSession && (
        <DialogueModal
          key={`${dialogueSession.badge}-${dialogueSession.speakerId}-${dialogueSession.initialIndex ?? 0}`}
          session={dialogueSession}
          onClose={() => setDialogueSession(null)}
        />
      )}

      <WriterStudioModal
        open={writerOpen}
        onClose={() => setWriterOpen(false)}
        cloudRevision={cloudRevision}
        onCloudRevisionChange={setCloudRevision}
        onNotify={showToast}
      />

      <OutcomeModal
        simState={simState}
        onContinueEndless={() => simCore.continuePastMilestone()}
        onPlayAgain={() => {
          localStorage.removeItem(ACTIVE_SESSION_KEY);
          setDialogueSession(null);
          setActiveStation(null);
          simCore.returnToTitle();
        }}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[62px] left-1/2 -translate-x-1/2 z-40 pointer-events-none px-4 py-2 rounded-xl bg-[#2C241E]/95 text-[#FCF9F4] text-xs font-medium shadow-lg border border-[#FCF9F4]/15"
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
