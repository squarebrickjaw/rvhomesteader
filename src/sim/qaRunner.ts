import { SimCore } from './SimCore';
import { DEFAULT_AVATAR } from './data';
import type { ActionResult, SimDomainEvent, SimState } from './types';

/**
 * ============================================================================
 * QA LOOP RECORDER & SCRIPTED AUTO-RUNNER (ZERO-DOM)
 * ============================================================================
 * Two complementary tools for public-playtest telemetry & fast headless QA:
 *   1. `QaLoopRecorder`: Wraps live player actions & SimState snapshots to track
 *      loop duration, action sequences, quest completion timings, and invariant errors.
 *   2. `runScriptedQaScenario`: Executes isolated deterministic verification suites
 *      without mutating the player's live session.
 */

export type QaScenarioId = 'QUEST_LOOP_8' | 'SURVIVAL_3DAY' | 'EXTREME_STRESS' | 'PROLOGUE_FLOOD_SPLIT';

export interface QaInvariantViolation {
  code: string;
  detail: string;
  simDay: number;
  minuteOfDay: number;
}

export interface QaRecordedAction {
  seq: number;
  simDay: number;
  minuteOfDay: number;
  actionName: string;
  ok: boolean;
  message: string;
}

export interface QaQuestCompletionRecord {
  questId: string;
  simDay: number;
  minuteOfDay: number;
  elapsedRealMs: number;
}

export interface QaLoopStats {
  recording: boolean;
  startedAtIso: string | null;
  elapsedRealMs: number;
  actionCount: number;
  questCompletedCount: number;
  invariantErrorCount: number;
  lastError: QaInvariantViolation | null;
}

export interface QaScenarioResult {
  scenarioId: QaScenarioId;
  title: string;
  passed: boolean;
  durationMs: number;
  checks: Array<{ label: string; passed: boolean; detail: string }>;
  invariantErrors: QaInvariantViolation[];
}

function assertFinite(
  violations: QaInvariantViolation[],
  state: SimState,
  code: string,
  val: number,
  label: string
): void {
  if (!Number.isFinite(val)) {
    violations.push({
      code,
      detail: `${label} became non-finite (${String(val)})`,
      simDay: state.dayTotal,
      minuteOfDay: state.minuteOfDay,
    });
  }
}

export function validateSimInvariants(state: SimState): QaInvariantViolation[] {
  const violations: QaInvariantViolation[] = [];

  assertFinite(violations, state, 'NAN_SOC', state.power.batteryStoredWh, 'batteryStoredWh');
  assertFinite(violations, state, 'NAN_WATER', state.water.freshGal, 'freshGal');
  assertFinite(violations, state, 'NAN_CALORIES', state.player.caloriesKcal, 'caloriesKcal');
  assertFinite(violations, state, 'NAN_HYDRATION', state.player.hydrationGal, 'hydrationGal');
  assertFinite(violations, state, 'NAN_MORALE', state.player.moralePct, 'moralePct');
  assertFinite(violations, state, 'NAN_TEMP', state.environment.interiorTempF, 'interiorTempF');
  assertFinite(violations, state, 'NAN_CASH', state.player.cashUsd, 'cashUsd');

  if (state.power.batteryStoredWh < -0.01 || state.power.batteryStoredWh > state.power.batteryMaxWh + 0.01) {
    violations.push({
      code: 'BATTERY_OOB',
      detail: `batteryStoredWh ${state.power.batteryStoredWh.toFixed(1)} out of [0, ${state.power.batteryMaxWh}]`,
      simDay: state.dayTotal,
      minuteOfDay: state.minuteOfDay,
    });
  }

  if (state.water.freshGal < -0.01 || state.water.freshGal > state.water.freshCapacityGal + 0.01) {
    violations.push({
      code: 'WATER_OOB',
      detail: `freshGal ${state.water.freshGal.toFixed(2)} out of [0, ${state.water.freshCapacityGal}]`,
      simDay: state.dayTotal,
      minuteOfDay: state.minuteOfDay,
    });
  }

  if (
    state.player.hydrationGal < -0.01 ||
    state.player.hydrationGal > 2.05 ||
    state.player.moralePct < -0.01 ||
    state.player.moralePct > 100.01 ||
    state.player.hygienePct < -0.01 ||
    state.player.hygienePct > 100.01 ||
    state.player.restHours < -0.01 ||
    state.player.restHours > 16.05
  ) {
    violations.push({
      code: 'VITALS_OOB',
      detail: `Player vitals out of bounds (hyd=${state.player.hydrationGal.toFixed(2)}, mor=${state.player.moralePct.toFixed(1)})`,
      simDay: state.dayTotal,
      minuteOfDay: state.minuteOfDay,
    });
  }

  if (state.avatar.scene === 'INSIDE_RV' && state.avatar.onRoof) {
    violations.push({
      code: 'AVATAR_SCENE_MISMATCH',
      detail: 'Avatar marked onRoof while INSIDE_RV',
      simDay: state.dayTotal,
      minuteOfDay: state.minuteOfDay,
    });
  }

  return violations;
}

export class QaLoopRecorder {
  private recording = false;
  private startedAtMs = 0;
  private startedAtIso: string | null = null;
  private seq = 0;
  private actions: QaRecordedAction[] = [];
  private events: SimDomainEvent[] = [];
  private questCompletions: QaQuestCompletionRecord[] = [];
  private seenCompletedIds = new Set<string>();
  private seenViolationKeys = new Set<string>();
  private invariantErrors: QaInvariantViolation[] = [];

  public start(initialState: SimState): void {
    this.recording = true;
    this.startedAtMs = Date.now();
    this.startedAtIso = new Date(this.startedAtMs).toISOString();
    this.seq = 0;
    this.actions = [];
    this.events = [];
    this.questCompletions = [];
    this.seenCompletedIds = new Set(
      initialState.quests.records.filter((r) => r.status === 'COMPLETED').map((r) => r.id)
    );
    this.seenViolationKeys.clear();
    this.invariantErrors = [];
    this.inspectState(initialState);
  }

  public stop(): void {
    this.recording = false;
  }

  public isRecording(): boolean {
    return this.recording;
  }

  public recordAction(actionName: string, res: ActionResult, state: SimState): void {
    if (!this.recording) return;
    this.seq += 1;
    this.actions.push({
      seq: this.seq,
      simDay: state.dayTotal,
      minuteOfDay: state.minuteOfDay,
      actionName,
      ok: res.ok,
      message: res.message,
    });
    if (this.actions.length > 500) {
      this.actions.shift();
    }
    this.inspectState(state);
  }

  public recordDomainEvent(evt: SimDomainEvent): void {
    if (!this.recording) return;
    this.events.push(evt);
    if (this.events.length > 500) {
      this.events.shift();
    }
  }

  public inspectState(state: SimState): void {
    if (!this.recording) return;
    const nowMs = Date.now();

    for (const rec of state.quests.records) {
      if (rec.status === 'COMPLETED' && !this.seenCompletedIds.has(rec.id)) {
        this.seenCompletedIds.add(rec.id);
        this.questCompletions.push({
          questId: rec.id,
          simDay: state.dayTotal,
          minuteOfDay: state.minuteOfDay,
          elapsedRealMs: Math.max(0, nowMs - this.startedAtMs),
        });
      }
    }

    const violations = validateSimInvariants(state);
    for (const v of violations) {
      const key = `${v.code}:${v.simDay}:${v.minuteOfDay}`;
      if (!this.seenViolationKeys.has(key)) {
        this.seenViolationKeys.add(key);
        this.invariantErrors.push(v);
      }
    }
  }

  public getStats(): QaLoopStats {
    return {
      recording: this.recording,
      startedAtIso: this.startedAtIso,
      elapsedRealMs: this.recording && this.startedAtMs > 0 ? Math.max(0, Date.now() - this.startedAtMs) : 0,
      actionCount: this.actions.length,
      questCompletedCount: this.questCompletions.length,
      invariantErrorCount: this.invariantErrors.length,
      lastError: this.invariantErrors[this.invariantErrors.length - 1] ?? null,
    };
  }

  public exportBundleJson(finalState: SimState): string {
    return JSON.stringify(
      {
        schema: 'jt_homestead_qa_loop_v1',
        exportedAtIso: new Date().toISOString(),
        stats: this.getStats(),
        actionsRecorded: this.actions,
        domainEvents: this.events,
        questCompletions: this.questCompletions,
        invariantErrors: this.invariantErrors,
        finalTelemetrySummary: {
          dayTotal: finalState.dayTotal,
          minuteOfDay: finalState.minuteOfDay,
          phase: finalState.phase,
          cashUsd: finalState.player.cashUsd,
          batteryStoredWh: finalState.power.batteryStoredWh,
          freshGal: finalState.water.freshGal,
          moralePct: finalState.player.moralePct,
        },
      },
      null,
      2
    );
  }
}

export function runScriptedQaScenario(scenarioId: QaScenarioId): QaScenarioResult {
  const t0 = performance.now();
  const sim = new SimCore();
  sim.startNewRun('TOWN_EDGE', 'SPRING', DEFAULT_AVATAR);

  const invariantErrors: QaInvariantViolation[] = [];
  const collectInvariants = () => {
    for (const v of validateSimInvariants(sim.getSnapshot())) {
      if (!invariantErrors.some((e) => e.code === v.code && e.simDay === v.simDay && e.minuteOfDay === v.minuteOfDay)) {
        invariantErrors.push(v);
      }
    }
  };

  const checks: Array<{ label: string; passed: boolean; detail: string }> = [];

  if (scenarioId === 'QUEST_LOOP_8') {
    const r1 = sim.cleanSolarPanels();
    const r2 = sim.toggleInverter();
    const r3 = sim.drinkWater();
    const firstBed = sim.getSnapshot().homestead.gardenBeds[0];
    const r4 = sim.irrigateGardenBed(firstBed.id);
    const firstGig = sim.getSnapshot().economy.gigs[0];
    const r5 = sim.acceptGig(firstGig.id);
    const r6 = sim.dispatchTownRun({
      buyWater50Gal: true,
      dumpBlackwater: false,
      refuelFull: false,
      repairRv: false,
      sellAllCrops: false,
      buyBurritos: 1,
      buyBeansBags: 0,
    });
    const r7 = sim.cookRecipe('SOLAR_SUN_TEA');
    const r8 = sim.restHours(2);

    collectInvariants();
    const snap = sim.getSnapshot();
    const doneCount = snap.quests.records.filter((r) => r.status === 'COMPLETED').length;

    checks.push({
      label: 'All 8 action triggers succeeded',
      passed: [r1, r2, r3, r4, r5, r6, r7, r8].every((r) => r.ok),
      detail: `${[r1, r2, r3, r4, r5, r6, r7, r8].filter((r) => r.ok).length}/8 ok`,
    });
    checks.push({
      label: 'Tutorial quest checklist completed',
      passed: doneCount === 8,
      detail: `${doneCount}/8 quests completed`,
    });
    checks.push({
      label: 'Zero invariant violations',
      passed: invariantErrors.length === 0,
      detail: `${invariantErrors.length} violations`,
    });

    return {
      scenarioId,
      title: 'Full 8-Step Quest Loop',
      passed: checks.every((c) => c.passed),
      durationMs: Number((performance.now() - t0).toFixed(1)),
      checks,
      invariantErrors,
    };
  }

  if (scenarioId === 'SURVIVAL_3DAY') {
    for (let day = 0; day < 3; day++) {
      sim.tick(240); // morning to ~10:00
      sim.drinkWater();
      const bed = sim.getSnapshot().homestead.gardenBeds[0];
      if (bed.readyHarvests > 0) {
        sim.harvestGardenBed(bed.id);
      } else {
        sim.irrigateGardenBed(bed.id);
      }
      sim.cookRecipe('BEANS_AND_RICE');
      if (day === 1) {
        sim.dispatchTownRun({
          buyWater50Gal: true,
          dumpBlackwater: false,
          refuelFull: false,
          repairRv: false,
          sellAllCrops: true,
          buyBurritos: 1,
          buyBeansBags: 1,
        });
      }
      sim.tick(420); // afternoon -> past 17:00
      sim.drinkWater();
      sim.cookRecipe('BEANS_AND_RICE');
      sim.sleepUntilMorning();
      sim.dismissDaySummary();
      collectInvariants();
    }

    const snap = sim.getSnapshot();
    checks.push({
      label: 'Advanced to Day 4+',
      passed: snap.dayTotal >= 4,
      detail: `Reached Day ${snap.dayTotal}`,
    });
    checks.push({
      label: 'Homesteader alive & PLAYING',
      passed: snap.phase === 'PLAYING',
      detail: `Phase: ${snap.phase}`,
    });
    checks.push({
      label: 'Zero invariant violations',
      passed: invariantErrors.length === 0,
      detail: `${invariantErrors.length} violations`,
    });

    return {
      scenarioId,
      title: '3-Day Off-Grid Survival Loop',
      passed: checks.every((c) => c.passed),
      durationMs: Number((performance.now() - t0).toFixed(1)),
      checks,
      invariantErrors,
    };
  }

  if (scenarioId === 'PROLOGUE_FLOOD_SPLIT') {
    const pSim = new SimCore();
    pSim.startNewRun('TOWN_EDGE', 'SPRING', DEFAULT_AVATAR, 'PROLOGUE');
    const day1StartSnap = pSim.getSnapshot();
    const day1Warm = day1StartSnap.environment.interiorTempF >= 62;
    const day1Clean = pSim.cleanSolarPanels();
    const windInspect = pSim.inspectWindTurbine();
    const talkRes = pSim.talkToNicki();
    pSim.drinkWater();
    pSim.cookRecipe('BEANS_AND_RICE');
    pSim.tick(650); // Day 1 evening -> past 17:50
    pSim.drinkWater();
    pSim.cookRecipe('BEANS_AND_RICE');
    pSim.sleepUntilMorning();
    pSim.dismissDaySummary();

    // Day 2: verify 1,280Wh test bench active, eat breakfast, shed AC, drink water, sleep to Day 3
    const day2BenchSnap = pSim.getSnapshot();
    const benchActive = day2BenchSnap.story.prologueTestBenchActive && day2BenchSnap.power.batteryMaxWh === 1280;
    pSim.drinkWater();
    pSim.toggleAppliance('PORTABLE_AC_UNIT');
    pSim.cookRecipe('BEANS_AND_RICE');
    pSim.cookRecipe('SOLAR_SUN_TEA');
    pSim.tick(660); // past 17:00
    pSim.drinkWater();
    pSim.cookRecipe('BEANS_AND_RICE');
    pSim.sleepUntilMorning();
    pSim.dismissDaySummary();

    // Day 3: begins at 0% SOC with BMS cutoff + inverter OFF after overnight short; solar recharges spare bank >=70%
    const d3StartSnap = pSim.getSnapshot();
    const d3StartedEmpty =
      d3StartSnap.power.batteryStoredWh === 0 &&
      d3StartSnap.power.bmsCutoffActive &&
      !d3StartSnap.power.inverterOn;
    pSim.tick(300); // charge from 06:00 to 11:00 solar peak
    pSim.toggleInverter();
    pSim.toggleAppliance('FRIDGE_12V_COMPRESSOR');
    pSim.drinkWater();
    pSim.cookRecipe('BEANS_AND_RICE');
    pSim.tick(360); // advance to 17:00
    const d3EveningSnap = pSim.getSnapshot();
    const d3ChargedOver70 =
      d3EveningSnap.story.prologueLesson3Done &&
      d3EveningSnap.power.batteryStoredWh / Math.max(1, d3EveningSnap.power.batteryMaxWh) >= 0.7;
    pSim.drinkWater();
    pSim.cookRecipe('BEANS_AND_RICE');
    pSim.sleepUntilMorning();
    const floodSnap = pSim.getSnapshot();
    const confirmRes = pSim.confirmFloodSplit();
    const preContactSnap = pSim.getSnapshot();
    const coopRes = pSim.unlockCoOpContact();
    const exp1Res = pSim.launchExpedition(1);
    const exp2SameDayBlocked = !pSim.launchExpedition(2).ok;
    const postFloodSnap = pSim.getSnapshot();
    for (const v of validateSimInvariants(postFloodSnap)) {
      invariantErrors.push(v);
    }

    checks.push({
      label: 'Nicki compound climate, wind turbine & Day 2 1,280Wh bench verified',
      passed: day1Warm && day1Clean.ok && windInspect.ok && talkRes.ok && benchActive && d3StartedEmpty && d3ChargedOver70 && floodSnap.phase === 'DAY4_FLOOD_SPLIT',
      detail: `temp=${day1StartSnap.environment.interiorTempF}F · d3Zero=${String(d3StartedEmpty)} · d3>=70=${String(d3ChargedOver70)} · phase=${floodSnap.phase}`,
    });
    checks.push({
      label: 'Day 4 Flood Split gates Co-Op & paces expeditions (1/day)',
      passed:
        confirmRes.ok &&
        !preContactSnap.story.coopUnlocked &&
        !preContactSnap.quests.tutorialEnabled &&
        coopRes.ok &&
        exp1Res.ok &&
        exp2SameDayBlocked &&
        postFloodSnap.phase === 'PLAYING' &&
        postFloodSnap.dayTotal === 4 &&
        !postFloodSnap.story.prologueActive &&
        postFloodSnap.story.coopUnlocked &&
        postFloodSnap.quests.tutorialEnabled,
      detail: `preGate=${String(!preContactSnap.story.coopUnlocked)} · unlocked=${String(postFloodSnap.story.coopUnlocked)} · exp1=${String(exp1Res.ok)} · exp2Blocked=${String(exp2SameDayBlocked)}`,
    });
    checks.push({
      label: 'Zero invariant violations',
      passed: invariantErrors.length === 0,
      detail: `${invariantErrors.length} violations`,
    });

    return {
      scenarioId,
      title: 'Nicki Prologue & Day 4 Flood Split',
      passed: checks.every((c) => c.passed),
      durationMs: Number((performance.now() - t0).toFixed(1)),
      checks,
      invariantErrors,
    };
  }

  // EXTREME_STRESS
  sim.forceWeather('HEATWAVE_110F');
  sim.tick(180);
  const heatSnap = sim.getSnapshot();
  collectInvariants();

  sim.forceWeather('WIND_DUST');
  sim.tick(60);
  const dustSnap = sim.getSnapshot();
  collectInvariants();

  const stressRes = sim.stressTestAllLoads();
  const trippedSnap = sim.getSnapshot();
  const cookWhileTripped = sim.cookRecipe('BEANS_AND_RICE');
  const resetRes = sim.toggleInverter();
  const cleanRes = sim.cleanSolarPanels();
  collectInvariants();
  const finalSnap = sim.getSnapshot();

  checks.push({
    label: 'Heatwave drives solar thermal derating',
    passed: heatSnap.environment.ambientTempF >= 100 && heatSnap.power.telemetry.thermalDeratingPct > 0,
    detail: `${Math.round(heatSnap.environment.ambientTempF)}°F · ${heatSnap.power.telemetry.thermalDeratingPct}% derate`,
  });
  checks.push({
    label: 'Dust storm increases panel dust',
    passed: dustSnap.environment.panelDustPct >= 10,
    detail: `Dust ${Math.round(dustSnap.environment.panelDustPct)}%`,
  });
  checks.push({
    label: 'Stress test trips 2,000W inverter breaker',
    passed: stressRes.ok && trippedSnap.power.inverterTripped && !cookWhileTripped.ok,
    detail: `tripped=${String(trippedSnap.power.inverterTripped)} · cookBlocked=${String(!cookWhileTripped.ok)}`,
  });
  checks.push({
    label: 'Breaker resets & solar rinse recovers',
    passed: resetRes.ok && !finalSnap.power.inverterTripped && cleanRes.ok && finalSnap.environment.panelDustPct < 1,
    detail: `tripped=${String(finalSnap.power.inverterTripped)} · dust=${finalSnap.environment.panelDustPct.toFixed(1)}%`,
  });
  checks.push({
    label: 'Zero invariant violations',
    passed: invariantErrors.length === 0,
    detail: `${invariantErrors.length} violations`,
  });

  return {
    scenarioId,
    title: 'Extreme Heat, Dust & Overload Stress',
    passed: checks.every((c) => c.passed),
    durationMs: Number((performance.now() - t0).toFixed(1)),
    checks,
    invariantErrors,
  };
}
