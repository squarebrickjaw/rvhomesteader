import { getCopy, t } from '../i18n';
import { BALANCE, DEFAULT_AVATAR, ITEMS, PLOT_TIERS, SEASONS } from './data';
import {
  acceptGigAction,
  dispatchTownRunAction,
  generateGigsForDay,
  launchExpeditionAction,
  purchaseItemAction,
  type TownRunOptions,
  updateCoOpProgressPerMinute,
  visitNeighborAction,
} from './economySim';
import {
  applyWeatherTransition,
  buildForecast,
  recomputeEnvironmentConditions,
  updateWeatherPerMinute,
} from './environmentSim';
import {
  checkGameOverConditions,
  cookRecipeAction,
  doLeisureAction,
  drinkWaterAction,
  eatCropSnackAction,
  finalizeTimedActivity,
  type LeisureKind,
  prepareTimedActivity,
  type RecipeId,
  restHoursAction,
  sleepUntilMorningAction,
  takeSpongeBathAction,
  type TimedActivityKind,
  type TimedActivitySession,
  updatePlayerPerMinute,
} from './playerSim';
import {
  cleanSolarPanelsAction,
  recomputePowerTelemetry,
  toggleApplianceAction,
  toggleInverterAction,
  tripInverter,
  updatePowerPerMinute,
} from './powerSim';
import { createDefaultState, applyFloodSplitReset, normalizeImportedState } from './stateFactory';
import { createInitialTutorialRecords, getTutorialQuests } from './tutorialQuests';
import type {
  ActionResult,
  ApplianceId,
  AvatarCustomization,
  CropId,
  LogEntry,
  NeighborId,
  PlotTierId,
  SeasonId,
  SimDomainEvent,
  SimDomainEventType,
  SimState,
  StartMode,
  WeatherType,
} from './types';
import {
  clamp,
  createEmptyDailyAccumulators,
  type DailyAccumulators,
  formatClock,
  getSeasonConfig,
  type SimContext,
} from './utils';
import {
  harvestGardenBedAction,
  irrigateGardenBedAction,
  plantCropInBedAction,
  updateWaterAndGardenPerMinute,
} from './waterGardenSim';

/**
 * ============================================================================
 * SIMCORE FACADE (ZERO-DOM DETERMINISTIC SIMULATION ENGINE)
 * ============================================================================
 * Public API and state owner for Joshua Tree RV Homestead.
 * Delegates math & actions to domain modules:
 *   - environmentSim.ts (weather, insolation, wind, thermal curve, forecast)
 *   - powerSim.ts       (PV/wind yield, inverter AC/DC buses, BMS cutoff)
 *   - waterGardenSim.ts (tanks, bio-filter, catchment, wicking garden beds)
 *   - playerSim.ts      (hydration, calories, hygiene, rest, cooking, leisure)
 *   - economySim.ts     (Co-Op gigs, catalog upgrades, RV town runs)
 */
export class SimCore {
  private state: SimState;
  private listeners: Array<(snapshot: SimState) => void> = [];
  private domainEventListeners: Array<(evt: SimDomainEvent, state: SimState) => void> = [];
  private logCounter = 0;
  private daily: DailyAccumulators = createEmptyDailyAccumulators();

  constructor(initial?: SimState) {
    this.state = initial
      ? JSON.parse(JSON.stringify(initial))
      : createDefaultState('TOWN_EDGE', 'SPRING', DEFAULT_AVATAR);
    this.recomputeEnvironmentAndTelemetry();
  }

  private get ctx(): SimContext {
    return {
      state: this.state,
      daily: this.daily,
      addLog: (msg, sev) => this.addLog(msg, sev),
      emitDomainEvent: (type, payload) => this.emitDomainEvent(type, payload),
      stepOneMinute: () => this.stepOneMinute(),
      tickMinutes: (m) => this.tick(m),
      recompute: () => this.recomputeEnvironmentAndTelemetry(),
    };
  }

  public subscribe(listener: (snapshot: SimState) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  /** Structural hook for attaching custom quest packs or telemetry listeners. */
  public registerQuestListener(listener: (evt: SimDomainEvent, state: SimState) => void): () => void {
    this.domainEventListeners.push(listener);
    return () => {
      this.domainEventListeners = this.domainEventListeners.filter((l) => l !== listener);
    };
  }

  private updatePrologueMilestones(eventType?: SimDomainEventType): void {
    if (!this.state.story.prologueActive) return;
    const copy = getCopy();
    const soc = this.state.power.batteryStoredWh / Math.max(1, this.state.power.batteryMaxWh);
    if (
      !this.state.story.prologueLesson1Done &&
      (eventType === 'PANEL_CLEANED' ||
        eventType === 'APPLIANCE_TOGGLED' ||
        eventType === 'INVERTER_TOGGLED' ||
        eventType === 'INVERTER_RESET' ||
        eventType === 'WIND_INSPECTED')
    ) {
      this.state.story.prologueLesson1Done = true;
      this.addLog(t(copy.prologue.lessonCompletedLog, { lesson: copy.prologue.day1.lessonTitle }), 'good');
    }
    if (
      !this.state.story.prologueLesson2Done &&
      this.state.dayTotal >= 2 &&
      (eventType === 'MEAL_COOKED' ||
        (eventType === 'APPLIANCE_TOGGLED' && soc >= 0.45 && !this.state.power.activeAppliances.PORTABLE_AC_UNIT))
    ) {
      this.state.story.prologueLesson2Done = true;
      this.addLog(t(copy.prologue.lessonCompletedLog, { lesson: copy.prologue.day2.lessonTitle }), 'good');
    }
    if (
      !this.state.story.prologueLesson3Done &&
      this.state.dayTotal >= 3 &&
      this.state.minuteOfDay >= 14 * 60 &&
      soc >= 0.7
    ) {
      this.state.story.prologueLesson3Done = true;
      this.addLog(t(copy.prologue.lessonCompletedLog, { lesson: copy.prologue.day3.lessonTitle }), 'good');
    }
  }

  private emitDomainEvent(type: SimDomainEventType, payload?: Record<string, string | number | boolean>): void {
    const evt: SimDomainEvent = {
      type,
      totalMinutes: this.state.totalMinutes,
      payload,
    };
    this.state.quests.recentEvents.unshift(evt);
    if (this.state.quests.recentEvents.length > 30) {
      this.state.quests.recentEvents.length = 30;
    }
    this.updatePrologueMilestones(type);
    for (const listener of this.domainEventListeners) {
      listener(evt, this.state);
    }
    this.advanceTutorialQuests(type);
  }

  private advanceTutorialQuests(eventType: SimDomainEventType): void {
    if (!this.state.quests.tutorialEnabled) return;
    const copy = getCopy();
    const defs = getTutorialQuests();

    let matchedAny = false;
    for (const record of this.state.quests.records) {
      if (record.status === 'COMPLETED') continue;
      const def = defs.find((q) => q.id === record.id);
      if (!def || !def.triggerEvents.includes(eventType)) continue;

      record.progress = record.target;
      record.status = 'COMPLETED';
      matchedAny = true;

      if (!record.rewardClaimed) {
        record.rewardClaimed = true;
        this.state.player.cashUsd += def.rewardCashUsd;
        this.state.economy.totalEarnedUsd += def.rewardCashUsd;
        this.daily.cashEarned += def.rewardCashUsd;
        this.addLog(t(copy.sim.questCompleteLog, { title: def.title, reward: def.rewardSummary }), 'good');
      } else {
        this.addLog(t(copy.sim.questReplayLog, { title: def.title }), 'good');
      }
    }

    if (!matchedAny) return;
    const hasActive = this.state.quests.records.some((r) => r.status === 'ACTIVE');
    if (!hasActive) {
      const nextUnfinished = this.state.quests.records.find((r) => r.status === 'LOCKED');
      if (nextUnfinished) {
        nextUnfinished.status = 'ACTIVE';
        const nextDef = defs.find((q) => q.id === nextUnfinished.id);
        if (nextDef) {
          this.addLog(t(copy.sim.questStartedLog, { title: nextDef.title }), 'info');
        }
      } else {
        this.addLog(copy.sim.allQuestsDoneLog, 'good');
      }
    }
  }

  public focusTutorialStep(stepIndex: number): void {
    const target = this.state.quests.records[stepIndex];
    if (!target) return;
    this.state.quests.tutorialEnabled = true;
    for (const r of this.state.quests.records) {
      if (r.status === 'ACTIVE') r.status = 'LOCKED';
    }
    if (target.status !== 'COMPLETED') {
      target.status = 'ACTIVE';
    }
    this.emitUpdate();
  }

  public replayTutorialLoop(): ActionResult {
    const claimed = new Set(this.state.quests.records.filter((r) => r.rewardClaimed).map((r) => r.id));
    this.state.quests.records = createInitialTutorialRecords(claimed);
    this.state.quests.tutorialEnabled = true;
    if (this.state.environment.panelDustPct < 10) {
      this.state.environment.panelDustPct = 15;
      this.recomputeEnvironmentAndTelemetry();
    }
    this.addLog('Reset Homestead Quest Loop for multi-combination QA testing.', 'info');
    this.emitUpdate();
    return { ok: true, message: getCopy().sim.questLoopResetMsg, soundHint: 'click', popupText: 'Loop Reset' };
  }

  /** Structural hook allowing players/scenarios to hide the tutorial overlay cleanly. */
  public skipTutorial(): void {
    this.state.quests.tutorialEnabled = false;
    this.addLog('Tutorial guide hidden (reopen anytime via Quests).', 'info');
    this.emitUpdate();
  }

  public emitUpdate(): void {
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snap);
    }
  }

  public getSnapshot(): SimState {
    return JSON.parse(JSON.stringify(this.state));
  }

  public serialize(): SimState {
    return this.getSnapshot();
  }

  public deserialize(raw: unknown): ActionResult {
    if (!raw || typeof raw !== 'object') {
      return { ok: false, message: 'Invalid simulation state payload.', soundHint: 'warn' };
    }
    const candidate = raw as SimState;
    if (!candidate.environment || !candidate.power || !candidate.water || !candidate.player) {
      return { ok: false, message: 'State JSON missing required SimCore branches.', soundHint: 'warn' };
    }
    this.state = normalizeImportedState(candidate);
    this.recomputeEnvironmentAndTelemetry();
    this.emitUpdate();
    return { ok: true, message: 'Homestead save state imported.', soundHint: 'success' };
  }

  public startNewRun(
    plotTier: PlotTierId,
    startSeason: SeasonId,
    customization: AvatarCustomization = DEFAULT_AVATAR,
    startMode: StartMode = 'COOP_SURVIVAL'
  ): void {
    this.daily = createEmptyDailyAccumulators();
    this.state = createDefaultState(plotTier, startSeason, customization, startMode);
    this.state.phase = 'PLAYING';
    const copy = getCopy();
    if (startMode === 'PROLOGUE') {
      this.addLog(
        t(copy.sim.arrivedPrologueLog, {
          name: customization.name || 'Journalist',
          season: copy.seasons[startSeason].shortName,
        }),
        'good'
      );
      this.addLog(t(copy.prologue.chapterStartedLog, { title: copy.prologue.day1.title }), 'info');
      this.addLog(copy.prologue.day1.shortwaveNote, 'warn');
    } else {
      this.addLog(
        t(copy.sim.arrivedLog, {
          name: customization.name || 'Homesteader',
          tier: copy.plotTiers[plotTier].name,
          season: copy.seasons[startSeason].shortName,
        }),
        'good'
      );
      const firstDef = getTutorialQuests()[0];
      if (firstDef) {
        this.addLog(t(copy.sim.questStartedLog, { title: firstDef.title }), 'info');
      }
    }
    this.recomputeEnvironmentAndTelemetry();
    this.emitUpdate();
  }

  public talkToNicki(): ActionResult {
    if (!this.state.story.prologueActive) {
      return { ok: false, message: 'Nicki is missing out in the desert arroyo.', soundHint: 'warn' };
    }
    const copy = getCopy();
    const pCopy = copy.prologue;
    const extras = pCopy.nickiExtraQuotes;
    const dayQuote =
      this.state.dayTotal <= 1
        ? pCopy.day1.nickiQuote
        : this.state.dayTotal === 2
        ? pCopy.day2.nickiQuote
        : pCopy.day3.nickiQuote;
    const idx = this.state.story.nickiQuoteIndex;
    const quote = idx === 0 ? `Nicki: "${dayQuote}"` : extras[(idx - 1) % extras.length];
    this.state.story.nickiQuoteIndex = (idx + 1) % (extras.length + 1);
    this.state.player.moralePct = clamp(this.state.player.moralePct + 2, 0, 100);
    this.state.player.cabinFeverPct = clamp(this.state.player.cabinFeverPct - 5, 0, 100);
    this.addLog(quote, 'good');
    this.emitDomainEvent('NICKI_SPOKEN', { quoteIndex: idx });
    this.recomputeEnvironmentAndTelemetry();
    this.emitUpdate();
    return { ok: true, message: quote, soundHint: 'success', popupText: copy.neighbors.NICKI.name };
  }

  public confirmFloodSplit(): ActionResult {
    if (this.state.phase !== 'DAY4_FLOOD_SPLIT' && !this.state.story.prologueActive) {
      return { ok: false, message: 'Already settled on Joshua Tree Co-Op parcel.', soundHint: 'click' };
    }
    const copy = getCopy();
    applyFloodSplitReset(this.state);
    this.daily = createEmptyDailyAccumulators();
    this.addLog(
      t(copy.sim.arrivedLog, {
        name: this.state.avatar.customization.name,
        tier: copy.plotTiers[this.state.plotTier].name,
        season: copy.seasons[getSeasonConfig(this.state.seasonIndex).id].shortName,
      }),
      'warn'
    );
    this.recomputeEnvironmentAndTelemetry();
    this.emitUpdate();
    return {
      ok: true,
      message: 'Escaped the flood! Welcome to the Joshua Tree Co-Op with Nicki’s 1998 project trailer.',
      soundHint: 'engine',
      popupText: 'Day 4 · Co-Op Parcel',
    };
  }

  public skipPrologueToSurvival(): ActionResult {
    if (!this.state.story.prologueActive) {
      return { ok: false, message: 'Already in Joshua Tree Co-Op survival.', soundHint: 'click' };
    }
    const copy = getCopy();
    applyFloodSplitReset(this.state);
    this.daily = createEmptyDailyAccumulators();
    this.addLog('Fast-forwarded past 3-day compound prologue to Day 4 Joshua Tree Co-Op arrival.', 'info');
    this.addLog(
      t(copy.sim.arrivedLog, {
        name: this.state.avatar.customization.name,
        tier: copy.plotTiers[this.state.plotTier].name,
        season: copy.seasons[getSeasonConfig(this.state.seasonIndex).id].shortName,
      }),
      'good'
    );
    this.recomputeEnvironmentAndTelemetry();
    this.emitUpdate();
    return { ok: true, message: 'Arrived at Day 4 Joshua Tree Co-Op gate!', soundHint: 'click', popupText: 'Day 4 · Co-Op Gate' };
  }

  public unlockCoOpContact(): ActionResult {
    const copy = getCopy();
    if (this.state.story.prologueActive) {
      return { ok: false, message: copy.stations.rvCab.prologueCabLocked, soundHint: 'warn' };
    }
    if (this.state.story.coopUnlocked) {
      return { ok: true, message: 'Joshua Tree Co-Op Field Guide & Catalog are already active.', soundHint: 'click' };
    }
    this.state.story.coopUnlocked = true;
    this.state.quests.tutorialEnabled = true;
    this.state.player.moralePct = clamp(this.state.player.moralePct + 8, 0, 100);
    this.addLog(copy.sim.coopContactUnlockedLog, 'good');
    const firstDef = getTutorialQuests()[0];
    if (firstDef) {
      this.addLog(t(copy.sim.questStartedLog, { title: firstDef.title }), 'info');
    }
    this.emitDomainEvent('COOP_CONTACT', { dayTotal: this.state.dayTotal });
    this.recomputeEnvironmentAndTelemetry();
    this.emitUpdate();
    return {
      ok: true,
      message: copy.sim.coopContactUnlockedLog,
      soundHint: 'success',
      popupText: 'Co-Op & Guide Unlocked!',
    };
  }

  public inspectWindTurbine(): ActionResult {
    const copy = getCopy();
    if (this.state.power.windTurbines400W <= 0) {
      return { ok: false, message: 'No wind turbine installed on this parcel.', soundHint: 'warn' };
    }
    this.recomputeEnvironmentAndTelemetry();
    const windW = Math.round(this.state.power.telemetry.windOutputWatts);
    const windMph = this.state.environment.windSpeedMph.toFixed(1);
    const msg = t(copy.sim.windInspectedMsg, {
      watts: windW,
      mph: windMph,
      count: this.state.power.windTurbines400W,
    });
    this.addLog(msg, 'info');
    this.emitDomainEvent('WIND_INSPECTED', { windW, windMph: Number(windMph) });
    this.emitUpdate();
    return { ok: true, message: msg, soundHint: 'click', popupText: `Wind +${windW}W` };
  }

  public syncAvatarPosition(
    x: number,
    y: number,
    facing: 'up' | 'down' | 'left' | 'right',
    isMoving: boolean,
    onRoof = false
  ): void {
    this.state.avatar.x = Number(x.toFixed(1));
    this.state.avatar.y = Number(y.toFixed(1));
    this.state.avatar.facing = facing;
    this.state.avatar.isMoving = isMoving;
    this.state.avatar.onRoof = onRoof;
    if (isMoving) {
      this.state.avatar.activity = 'WALK';
    } else if (this.state.avatar.activity === 'WALK') {
      this.state.avatar.activity = 'IDLE';
    }
  }

  public setAvatarScene(scene: 'OUTSIDE' | 'INSIDE_RV'): ActionResult {
    this.state.avatar.scene = scene;
    this.state.avatar.onRoof = false;
    this.state.avatar.isMoving = false;
    const copy = getCopy();
    if (scene === 'INSIDE_RV') {
      this.state.avatar.x = 155;
      this.state.avatar.y = 472;
      this.state.avatar.facing = 'right';
      this.emitUpdate();
      return { ok: true, message: copy.sim.enteredRvMsg, soundHint: 'click', popupText: 'Inside RV' };
    }
    this.state.avatar.x = 675;
    this.state.avatar.y = 485;
    this.state.avatar.facing = 'down';
    this.emitUpdate();
    return { ok: true, message: copy.sim.exitedRvMsg, soundHint: 'click', popupText: 'Outside' };
  }

  public dismissDaySummary(): void {
    if (this.state.phase === 'DAY_SUMMARY') {
      this.state.phase = 'PLAYING';
      this.state.avatar.activity = 'IDLE';
      this.emitUpdate();
    }
  }

  public continuePastMilestone(): void {
    if (this.state.phase === 'MILESTONE_14') {
      this.state.phase = 'PLAYING';
      this.addLog(getCopy().sim.continueMilestoneLog, 'good');
      this.emitUpdate();
    }
  }

  public returnToTitle(): void {
    this.state.phase = 'TITLE_MENU';
    this.emitUpdate();
  }

  private addLog(message: string, severity: LogEntry['severity'] = 'info'): void {
    this.logCounter += 1;
    const season = getSeasonConfig(this.state.seasonIndex);
    const entry: LogEntry = {
      id: `log-${this.state.totalMinutes}-${this.logCounter}`,
      dayTotal: this.state.dayTotal,
      seasonId: season.id,
      dayInSeason: this.state.dayInSeason,
      timeStr: formatClock(this.state.minuteOfDay),
      message,
      severity,
    };
    this.state.eventLog.unshift(entry);
    if (this.state.eventLog.length > 80) {
      this.state.eventLog.length = 80;
    }
  }

  // ============================================================================
  // DETERMINISTIC TICK LOOP
  // ============================================================================

  public tick(minutes = 1): void {
    const steps = Math.max(0, Math.floor(minutes));
    if (steps === 0) return;

    for (let i = 0; i < steps; i++) {
      if (this.state.phase !== 'PLAYING') break;
      this.stepOneMinute();
    }
    this.recomputeEnvironmentAndTelemetry();
    this.emitUpdate();
  }

  private stepOneMinute(): void {
    const prevDayTotal = this.state.dayTotal;
    this.state.totalMinutes += 1;
    this.state.minuteOfDay += 1;

    if (this.state.minuteOfDay >= 1440) {
      this.state.minuteOfDay = 0;
      this.onNewDay();
    }

    const ctx = this.ctx;
    updateWeatherPerMinute(ctx);
    this.recomputeEnvironmentAndTelemetry();
    updatePowerPerMinute(ctx);
    updateWaterAndGardenPerMinute(ctx);
    updatePlayerPerMinute(ctx);
    updateCoOpProgressPerMinute(ctx);
    this.updatePrologueMilestones();

    // Day 3 06:00 AM: overnight wind-short swaps onto Nicki's uncharged 0% backup bank (must charge >=70% before storm)
    if (this.state.story.prologueActive && this.state.dayTotal === 3 && this.state.minuteOfDay === 360) {
      this.state.story.prologueTestBenchActive = false;
      this.state.power.groundPanels400W = 3;
      this.state.power.rooftopPanels200W = 3;
      this.state.power.batteryPacks = 4;
      this.state.power.batteryMaxWh = ITEMS.BATT_LIFEPO4_1280WH.nominalCapacityWh * 4;
      this.state.power.batteryStoredWh = 0;
      this.state.power.bmsCutoffActive = true;
      this.state.power.inverterOn = false;
      for (const appId of Object.keys(this.state.power.activeAppliances) as ApplianceId[]) {
        this.state.power.activeAppliances[appId] = false;
      }
      this.recomputeEnvironmentAndTelemetry();
      this.addLog(getCopy().prologue.day3.outageLog, 'alert');
    }

    // Day 3 afternoon storm buildup during prologue
    if (this.state.story.prologueActive && this.state.dayTotal === 3 && this.state.minuteOfDay === 15 * 60) {
      applyWeatherTransition(ctx, 'MONSOON_RAIN');
      this.addLog(getCopy().prologue.day3.shortwaveNote, 'alert');
    }

    // Day 4 05:40 AM Arroyo Flash Flood triggers split into Co-Op Survival
    if (this.state.story.prologueActive && this.state.dayTotal >= 4 && this.state.minuteOfDay >= 340) {
      this.state.phase = 'DAY4_FLOOD_SPLIT';
      this.addLog(getCopy().prologue.floodModal.title, 'alert');
      return;
    }

    if (this.state.dayTotal !== prevDayTotal && this.state.dayTotal >= 15 && !this.state.milestone14Shown) {
      this.state.milestone14Shown = true;
      this.state.phase = 'MILESTONE_14';
      this.addLog(getCopy().sim.milestone14Log, 'good');
    }

    checkGameOverConditions(ctx);
  }

  private onNewDay(): void {
    const prevDay = this.state.dayTotal;
    this.state.dayInSeason += 1;
    this.state.dayTotal += 1;

    if (this.state.story.prologueActive) {
      const copy = getCopy();
      const soc = this.state.power.batteryStoredWh / Math.max(1, this.state.power.batteryMaxWh);
      if (prevDay === 2 && soc >= 0.45 && !this.state.story.prologueLesson2Done) {
        this.state.story.prologueLesson2Done = true;
        this.addLog(t(copy.prologue.lessonCompletedLog, { lesson: copy.prologue.day2.lessonTitle }), 'good');
      }
      if (this.state.dayTotal === 2) {
        // Isolate 1x 1,280Wh LiFePO4 pack & roof array so Day 2 feels Amps vs Watts & breaker limits
        this.state.story.prologueTestBenchActive = true;
        this.state.power.groundPanels400W = 0;
        this.state.power.rooftopPanels200W = 3;
        this.state.power.batteryPacks = 1;
        this.state.power.batteryMaxWh = ITEMS.BATT_LIFEPO4_1280WH.nominalCapacityWh;
        this.state.power.batteryStoredWh = 960;
        this.state.power.activeAppliances.CERAMIC_SPACE_HEATER = false;
        this.addLog(t(copy.prologue.chapterStartedLog, { title: copy.prologue.day2.title }), 'info');
        this.addLog(copy.prologue.day2.shortwaveNote, 'warn');
      } else if (this.state.dayTotal === 3) {
        // Reconnect Nicki's 4-bay rack ahead of dawn; fresh uncharged spare pack swaps online at 06:00 AM
        this.state.story.prologueTestBenchActive = false;
        this.state.power.groundPanels400W = 3;
        this.state.power.rooftopPanels200W = 3;
        this.state.power.batteryPacks = 4;
        this.state.power.batteryMaxWh = ITEMS.BATT_LIFEPO4_1280WH.nominalCapacityWh * 4;
        this.state.power.batteryStoredWh = Math.min(this.state.power.batteryStoredWh, 1280);
        this.state.power.bmsCutoffActive = false;
        this.addLog(t(copy.prologue.chapterStartedLog, { title: copy.prologue.day3.title }), 'info');
        this.addLog(copy.prologue.day3.shortwaveNote, 'warn');
      }
    }

    if (this.state.dayInSeason > BALANCE.time.daysPerSeason) {
      this.state.dayInSeason = 1;
      this.state.seasonIndex = (this.state.seasonIndex + 1) % BALANCE.time.seasonsPerYear;
      const newSeason = getSeasonConfig(this.state.seasonIndex);
      this.addLog(`Season shifted to ${SEASONS[newSeason.id].name}.`, 'info');
    }

    const tier = PLOT_TIERS[this.state.plotTier];
    if (!this.state.story.prologueActive && tier.dailyLeaseUsd > 0) {
      this.state.player.cashUsd -= tier.dailyLeaseUsd;
      this.state.economy.totalSpentUsd += tier.dailyLeaseUsd;
      this.daily.cashSpent += tier.dailyLeaseUsd;
      this.addLog(`Paid $${tier.dailyLeaseUsd} daily parcel lease (${tier.name}).`, 'info');
      if (this.state.player.cashUsd < 0) {
        this.state.player.moralePct = clamp(this.state.player.moralePct - 6, 0, 100);
        this.addLog('Parcel lease overdrawn! Morale drops from financial stress.', 'warn');
      }
    }

    this.state.homestead.rvIntegrityPct = clamp(
      this.state.homestead.rvIntegrityPct - BALANCE.homestead.rvIntegrityDegradePerDay,
      0,
      100
    );

    if (this.state.water.hasCompostingToilet) {
      this.state.water.compostProgressDays += 1;
      if (this.state.water.compostProgressDays >= ITEMS.COMPOSTING_TOILET.cycleDays) {
        this.state.water.compostProgressDays = 0;
        for (const bed of this.state.homestead.gardenBeds) {
          bed.growthPct = clamp(bed.growthPct + 45, 0, 100);
        }
        this.addLog('Composting toilet yielded rich desert humus (+45% garden growth)!', 'good');
      }
    }

    const tomorrow = this.state.environment.forecast[0];
    if (tomorrow) {
      applyWeatherTransition(this.ctx, tomorrow.weather);
    }
    this.state.environment.forecast = buildForecast(
      this.state.seasonIndex,
      this.state.dayInSeason,
      this.state.dayTotal
    );

    if (this.state.dayTotal - this.state.economy.lastGigRotationDay >= 3) {
      this.state.economy.lastGigRotationDay = this.state.dayTotal;
      const keptAccepted = this.state.economy.gigs.filter(
        (g) => g.accepted && !g.completed && g.expiresDay >= this.state.dayTotal
      );
      const fresh = generateGigsForDay(this.state.dayTotal);
      const merged = [...keptAccepted];
      for (const g of fresh) {
        if (merged.length < 3 && !merged.some((k) => k.title === g.title)) {
          merged.push(g);
        }
      }
      this.state.economy.gigs = merged;
      this.addLog('Joshua Tree Co-Op posted new rotating neighbor requests.', 'info');
    }
  }

  private recomputeEnvironmentAndTelemetry(): void {
    const { etaThermal, heaterDutyCycle } = recomputeEnvironmentConditions(this.state);
    recomputePowerTelemetry(this.state, etaThermal, heaterDutyCycle);
  }

  // ============================================================================
  // PUBLIC PLAYER & HOMESTEAD ACTIONS
  // ============================================================================

  public sleepUntilMorning(): ActionResult {
    const res = sleepUntilMorningAction(this.ctx, () => {
      this.daily = createEmptyDailyAccumulators();
    });
    this.emitUpdate();
    return res;
  }

  public toggleAppliance(id: ApplianceId): ActionResult {
    const res = toggleApplianceAction(this.ctx, id);
    this.emitUpdate();
    return res;
  }

  public toggleInverter(): ActionResult {
    const res = toggleInverterAction(this.ctx);
    this.emitUpdate();
    return res;
  }

  public cleanSolarPanels(): ActionResult {
    const res = cleanSolarPanelsAction(this.ctx);
    this.emitUpdate();
    return res;
  }

  public drinkWater(): ActionResult {
    const res = drinkWaterAction(this.ctx);
    this.emitUpdate();
    return res;
  }

  public takeSpongeBath(): ActionResult {
    const res = takeSpongeBathAction(this.ctx);
    this.emitUpdate();
    return res;
  }

  public restHours(hours: number): ActionResult {
    const res = restHoursAction(this.ctx, hours);
    this.emitUpdate();
    return res;
  }

  public cookRecipe(recipeId: RecipeId): ActionResult {
    const res = cookRecipeAction(this.ctx, recipeId);
    this.emitUpdate();
    return res;
  }

  public eatCropSnack(cropId: CropId): ActionResult {
    const res = eatCropSnackAction(this.ctx, cropId);
    this.emitUpdate();
    return res;
  }

  public doLeisure(kind: LeisureKind): ActionResult {
    const res = doLeisureAction(this.ctx, kind);
    this.emitUpdate();
    return res;
  }

  public beginTimedActivity(
    kind: TimedActivityKind,
    hours = 4
  ): { ok: true; session: TimedActivitySession } | ActionResult {
    const res = prepareTimedActivity(this.ctx, kind, hours);
    this.emitUpdate();
    return res;
  }

  public finishTimedActivity(
    session: TimedActivitySession,
    elapsedMinutes: number,
    cancelled: boolean
  ): ActionResult {
    const res = finalizeTimedActivity(this.ctx, session, elapsedMinutes, cancelled, () => {
      this.daily = createEmptyDailyAccumulators();
    });
    this.emitUpdate();
    return res;
  }

  public plantCropInBed(bedId: string, cropId: CropId): ActionResult {
    const res = plantCropInBedAction(this.ctx, bedId, cropId);
    this.emitUpdate();
    return res;
  }

  public irrigateGardenBed(bedId: string): ActionResult {
    const res = irrigateGardenBedAction(this.ctx, bedId);
    this.emitUpdate();
    return res;
  }

  public harvestGardenBed(bedId: string): ActionResult {
    const res = harvestGardenBedAction(this.ctx, bedId);
    this.emitUpdate();
    return res;
  }

  public purchaseItem(itemId: keyof typeof ITEMS): ActionResult {
    const res = purchaseItemAction(this.ctx, itemId);
    this.emitUpdate();
    return res;
  }

  public dispatchTownRun(options: TownRunOptions): ActionResult {
    const res = dispatchTownRunAction(this.ctx, options);
    this.emitUpdate();
    return res;
  }

  public visitNeighbor(neighborId: NeighborId, mode: 'WALK' | 'EBIKE'): ActionResult {
    const res = visitNeighborAction(this.ctx, neighborId, mode);
    this.emitUpdate();
    return res;
  }

  public launchExpedition(stage: 1 | 2 | 3): ActionResult {
    const res = launchExpeditionAction(this.ctx, stage);
    this.emitUpdate();
    return res;
  }

  public acceptGig(gigId: string): ActionResult {
    const res = acceptGigAction(this.ctx, gigId);
    this.emitUpdate();
    return res;
  }

  // ============================================================================
  // QA / DEVELOPER HOOKS (Zero-DOM)
  // ============================================================================

  public forceWeather(kind: WeatherType | 'HEATWAVE_110F'): void {
    if (kind === 'HEATWAVE_110F') {
      this.state.environment.weather = 'CLEAR';
      this.state.environment.forcedHeatwaveMinutes = 360;
      this.addLog('[QA] Injected 110°F+ Heatwave (6h).', 'warn');
    } else {
      this.state.environment.forcedHeatwaveMinutes = 0;
      applyWeatherTransition(this.ctx, kind);
      this.addLog(`[QA] Forced weather state: ${kind}.`, 'info');
    }
    this.recomputeEnvironmentAndTelemetry();
    this.emitUpdate();
  }

  public modifyStoredEnergy(whDelta: number): void {
    const wasCutoff = this.state.power.bmsCutoffActive;
    this.state.power.batteryStoredWh = clamp(
      this.state.power.batteryStoredWh + whDelta,
      0,
      this.state.power.batteryMaxWh
    );
    this.state.power.bmsCutoffActive = this.state.power.batteryStoredWh <= this.state.power.batteryMaxWh * 0.1;
    if (!wasCutoff && this.state.power.bmsCutoffActive) {
      this.state.power.inverterOn = false;
      for (const appId of Object.keys(this.state.power.activeAppliances) as ApplianceId[]) {
        this.state.power.activeAppliances[appId] = false;
      }
    }
    this.recomputeEnvironmentAndTelemetry();
    this.emitUpdate();
  }

  public modifyFreshWater(galDelta: number): void {
    this.state.water.freshGal = clamp(this.state.water.freshGal + galDelta, 0, this.state.water.freshCapacityGal);
    this.recomputeEnvironmentAndTelemetry();
    this.emitUpdate();
  }

  public grantCash(amount: number): void {
    this.state.player.cashUsd += amount;
    this.addLog(`[QA] Liquidity adjustment: ${amount >= 0 ? '+' : ''}$${amount}.`, 'info');
    this.emitUpdate();
  }

  public stressTestAllLoads(): ActionResult {
    const ids: ApplianceId[] = [
      'FRIDGE_12V_COMPRESSOR',
      'LED_LIGHT_CIRCUIT',
      'STARLINK_TERMINAL',
      'EVAP_SWAMP_COOLER',
      'PORTABLE_AC_UNIT',
      'TV_MEDIA_SETUP',
      'INDUCTION_HOTPLATE',
    ];
    for (const id of ids) {
      this.state.power.ownedAppliances[id] = true;
      this.state.power.activeAppliances[id] = true;
    }
    this.state.power.inverterOn = true;
    this.state.power.bmsCutoffActive = false;
    this.recomputeEnvironmentAndTelemetry();
    tripInverter(
      this.ctx,
      `[QA Stress Test] Simultaneous AC loads (${Math.round(this.state.power.telemetry.acLoadWatts)}W continuous / >4,000W surge) tripped 2,000W breaker.`
    );
    this.emitUpdate();
    return { ok: true, message: 'Stress test executed: Inverter tripped!', soundHint: 'trip', popupText: 'BREAKER TRIP!' };
  }
}
