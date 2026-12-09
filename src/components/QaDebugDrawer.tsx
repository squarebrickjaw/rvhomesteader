import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Copy,
  Download,
  PlayCircle,
  RotateCcw,
  Search,
  Square,
  Trash2,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  runScriptedQaScenario,
  type QaLoopStats,
  type QaScenarioId,
  type QaScenarioResult,
} from '../sim/qaRunner';
import type { ActionResult, SimState, WeatherType } from '../sim/types';

interface QaDebugDrawerProps {
  simState: SimState;
  loopStats: QaLoopStats;
  qaPauseBypass: boolean;
  onToggleQaPauseBypass: () => void;
  onToggleLoopRecording: () => void;
  onExportLoopBundle: () => string;
  onReplayLoop: () => void;
  onAdvanceTime: (minutes: number) => void;
  onSetWeather: (kind: WeatherType | 'HEATWAVE_110F') => void;
  onMutatePower: (whDelta: number) => void;
  onMutateWater: (galDelta: number) => void;
  onGrantCash: (amount: number) => void;
  onStressTest: () => ActionResult;
  onExportJson: () => string;
  onClearSave: () => void;
  onNotify: (msg: string) => void;
}

export const QaDebugDrawer: React.FC<QaDebugDrawerProps> = ({
  simState,
  loopStats,
  qaPauseBypass,
  onToggleQaPauseBypass,
  onToggleLoopRecording,
  onExportLoopBundle,
  onReplayLoop,
  onAdvanceTime,
  onSetWeather,
  onMutatePower,
  onMutateWater,
  onGrantCash,
  onStressTest,
  onExportJson,
  onClearSave,
  onNotify,
}) => {
  const [inspectOpen, setInspectOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scenarioResult, setScenarioResult] = useState<QaScenarioResult | null>(null);

  const filteredJson = useMemo(() => {
    if (!inspectOpen) return '';
    const full = JSON.stringify(simState, null, 2);
    if (!searchQuery.trim()) return full;
    const q = searchQuery.toLowerCase();
    return full
      .split('\n')
      .filter((line) => line.toLowerCase().includes(q))
      .join('\n');
  }, [inspectOpen, searchQuery, simState]);

  const handleCopyJson = async () => {
    const json = onExportJson();
    try {
      await navigator.clipboard.writeText(json);
      onNotify('Godot-compatible JSON copied to clipboard.');
    } catch {
      onNotify('Clipboard unavailable — use Download JSON instead.');
    }
  };

  const handleDownloadJson = () => {
    const json = onExportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `joshua_tree_homestead_day_${simState.dayTotal}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Downloaded Godot-ready save file.');
  };

  const handleDownloadLoopReport = () => {
    const json = onExportLoopBundle();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qa_loop_report_day_${simState.dayTotal}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Downloaded QA Loop telemetry bundle.');
  };

  const handleRunScenario = (id: QaScenarioId) => {
    const res = runScriptedQaScenario(id);
    setScenarioResult(res);
    onNotify(`${res.title}: ${res.passed ? 'PASS' : 'FAIL'} (${res.durationMs}ms)`);
  };

  return (
    <section
      aria-label="QA Debug Controls"
      className="bg-[#FCF9F4] border-t border-[#2C241E]/15 px-4 py-2.5 text-xs text-[#2C241E] space-y-2.5"
    >
      {/* Row 1: State Mutators & Export */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-semibold text-[#6E5D4F] mr-1">Time</span>
        <button
          type="button"
          onClick={() => onAdvanceTime(60)}
          className="px-2 py-1 rounded bg-[#EAE0D0] hover:bg-[#D8CAB4] font-mono font-medium whitespace-nowrap"
        >
          +1h
        </button>
        <button
          type="button"
          onClick={() => onAdvanceTime(1440)}
          className="px-2 py-1 rounded bg-[#EAE0D0] hover:bg-[#D8CAB4] font-mono font-medium whitespace-nowrap"
        >
          +1d
        </button>
        <button
          type="button"
          onClick={() => onAdvanceTime(1440 * 7)}
          className="px-2 py-1 rounded bg-[#EAE0D0] hover:bg-[#D8CAB4] font-mono font-medium whitespace-nowrap"
        >
          +7d
        </button>

        <span className="font-semibold text-[#6E5D4F] ml-2 mr-1">Weather</span>
        <button
          type="button"
          onClick={() => onSetWeather('CLEAR')}
          className="px-2 py-1 rounded bg-[#EAE0D0] hover:bg-[#D8CAB4] font-medium whitespace-nowrap"
        >
          Clear
        </button>
        <button
          type="button"
          onClick={() => onSetWeather('WIND_DUST')}
          className="px-2 py-1 rounded bg-[#EAE0D0] hover:bg-[#D8CAB4] font-medium whitespace-nowrap"
        >
          Dust
        </button>
        <button
          type="button"
          onClick={() => onSetWeather('HEATWAVE_110F')}
          className="px-2 py-1 rounded bg-[#EAE0D0] hover:bg-[#D8CAB4] font-medium whitespace-nowrap"
        >
          110°F
        </button>
        <button
          type="button"
          onClick={() => onSetWeather('MONSOON_RAIN')}
          className="px-2 py-1 rounded bg-[#EAE0D0] hover:bg-[#D8CAB4] font-medium whitespace-nowrap"
        >
          Monsoon
        </button>

        <span className="font-semibold text-[#6E5D4F] ml-2 mr-1">State</span>
        <button
          type="button"
          onClick={() => onMutatePower(simState.power.batteryMaxWh)}
          className="px-2 py-1 rounded bg-[#E5F0EA] text-[#3A7D5C] hover:bg-[#3A7D5C] hover:text-white font-medium whitespace-nowrap"
        >
          Batt 100%
        </button>
        <button
          type="button"
          onClick={() => onMutatePower(-simState.power.batteryMaxWh)}
          className="px-2 py-1 rounded bg-[#EAE0D0] hover:bg-[#D8CAB4] font-medium whitespace-nowrap"
        >
          Batt 0%
        </button>
        <button
          type="button"
          onClick={() => onMutateWater(simState.water.freshCapacityGal)}
          className="px-2 py-1 rounded bg-[#E5F0EA] text-[#3A7D5C] hover:bg-[#3A7D5C] hover:text-white font-medium whitespace-nowrap"
        >
          Water Max
        </button>
        <button
          type="button"
          onClick={() => onGrantCash(1000)}
          className="px-2 py-1 rounded bg-[#E5F0EA] text-[#3A7D5C] hover:bg-[#3A7D5C] hover:text-white font-mono font-medium whitespace-nowrap"
        >
          +$1,000
        </button>

        <button
          type="button"
          onClick={() => {
            const res = onStressTest();
            onNotify(res.message);
          }}
          className="px-2 py-1 rounded bg-[#FEF2F2] text-[#B91C1C] border border-[#B91C1C]/30 hover:bg-[#B91C1C] hover:text-white font-semibold flex items-center gap-1 whitespace-nowrap"
        >
          <Zap className="w-3 h-3" />
          <span>Trip Breaker</span>
        </button>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setInspectOpen((v) => !v)}
            className="px-2.5 py-1 rounded bg-[#2C241E] text-[#FCF9F4] font-medium whitespace-nowrap"
          >
            {inspectOpen ? 'Hide JSON' : 'Inspect JSON'}
          </button>
          <button
            type="button"
            onClick={handleCopyJson}
            className="px-2 py-1 rounded bg-[#EAE0D0] hover:bg-[#D8CAB4] font-medium flex items-center gap-1 whitespace-nowrap"
          >
            <Copy className="w-3 h-3" />
            <span>Copy</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="px-2 py-1 rounded bg-[#EAE0D0] hover:bg-[#D8CAB4] font-medium flex items-center gap-1 whitespace-nowrap"
          >
            <Download className="w-3 h-3" />
            <span>Save JSON</span>
          </button>
          <button
            type="button"
            onClick={onClearSave}
            className="p-1 rounded text-[#B91C1C] hover:bg-[#FEF2F2]"
            title="Clear localStorage save"
            aria-label="Clear localStorage save"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Row 2: Live Player Loop Recorder & Scripted Auto-Runner */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#2C241E]/10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[#6E5D4F] flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-[#3A7D5C]" />
            <span>Loop Tracker</span>
          </span>
          <button
            type="button"
            onClick={onToggleLoopRecording}
            className={`px-2.5 py-1 rounded font-semibold flex items-center gap-1 whitespace-nowrap ${
              loopStats.recording
                ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
                : 'bg-[#3A7D5C] text-white hover:bg-[#2E6349]'
            }`}
          >
            {loopStats.recording ? <Square className="w-3 h-3" /> : <PlayCircle className="w-3 h-3" />}
            <span>{loopStats.recording ? 'Stop Loop' : 'Record Loop'}</span>
          </button>
          <span className="font-mono tabular-nums text-[11px] text-[#6E5D4F]">
            {loopStats.actionCount} acts · {loopStats.questCompletedCount} quests ·{' '}
            <strong className={loopStats.invariantErrorCount > 0 ? 'text-[#B91C1C]' : 'text-[#3A7D5C]'}>
              {loopStats.invariantErrorCount === 0
                ? 'Invariants OK'
                : `${loopStats.invariantErrorCount} errors`}
            </strong>
          </span>
          <button
            type="button"
            onClick={handleDownloadLoopReport}
            className="px-2 py-1 rounded bg-[#EAE0D0] hover:bg-[#D8CAB4] font-medium flex items-center gap-1 whitespace-nowrap"
          >
            <Download className="w-3 h-3" />
            <span>Export Loop JSON</span>
          </button>
          <button
            type="button"
            onClick={onReplayLoop}
            className="px-2 py-1 rounded bg-[#EAE0D0] hover:bg-[#D8CAB4] font-medium flex items-center gap-1 whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Quests</span>
          </button>
          <label className="flex items-center gap-1.5 px-2 py-1 rounded bg-[#F5EFE6] border border-[#2C241E]/15 cursor-pointer font-medium whitespace-nowrap">
            <input
              type="checkbox"
              checked={qaPauseBypass}
              onChange={onToggleQaPauseBypass}
              className="accent-[#3A7D5C]"
            />
            <span>Act While Paused (QA)</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-[#6E5D4F] mr-1">Auto-Run Scenarios</span>
          <button
            type="button"
            onClick={() => handleRunScenario('QUEST_LOOP_8')}
            className="px-2.5 py-1 rounded bg-[#F5EFE6] border border-[#2C241E]/15 hover:bg-[#EAE0D0] font-medium whitespace-nowrap"
          >
            8-Step Quest Loop
          </button>
          <button
            type="button"
            onClick={() => handleRunScenario('SURVIVAL_3DAY')}
            className="px-2.5 py-1 rounded bg-[#F5EFE6] border border-[#2C241E]/15 hover:bg-[#EAE0D0] font-medium whitespace-nowrap"
          >
            3-Day Survival
          </button>
          <button
            type="button"
            onClick={() => handleRunScenario('EXTREME_STRESS')}
            className="px-2.5 py-1 rounded bg-[#F5EFE6] border border-[#2C241E]/15 hover:bg-[#EAE0D0] font-medium whitespace-nowrap"
          >
            Heat & Breaker Stress
          </button>
          <button
            type="button"
            onClick={() => handleRunScenario('PROLOGUE_FLOOD_SPLIT')}
            className="px-2.5 py-1 rounded bg-[#E5F0EA] border border-[#3A7D5C]/30 text-[#2E6349] hover:bg-[#3A7D5C] hover:text-white font-medium whitespace-nowrap"
          >
            Nicki 3-Day Flood
          </button>
        </div>
      </div>

      {/* Inline Scenario Verification Output */}
      {scenarioResult && (
        <div
          className={`p-2.5 rounded-lg border flex flex-wrap items-center justify-between gap-2 text-[11px] ${
            scenarioResult.passed
              ? 'bg-[#E5F0EA]/60 border-[#3A7D5C]/30 text-[#2C241E]'
              : 'bg-[#FEF2F2] border-[#B91C1C]/30 text-[#991B1B]'
          }`}
        >
          <div className="flex items-center gap-1.5 font-semibold">
            {scenarioResult.passed ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#3A7D5C]" />
            ) : (
              <XCircle className="w-3.5 h-3.5 text-[#B91C1C]" />
            )}
            <span>
              {scenarioResult.title} · {scenarioResult.passed ? 'PASS' : 'FAIL'} ({scenarioResult.durationMs}ms)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
            {scenarioResult.checks.map((chk, idx) => (
              <span key={idx} className={chk.passed ? 'text-[#2E6349]' : 'text-[#B91C1C] font-semibold'}>
                {chk.passed ? '✓' : '✗'} {chk.label} ({chk.detail})
              </span>
            ))}
          </div>
        </div>
      )}

      {inspectOpen && (
        <div className="space-y-2 pt-2 border-t border-[#2C241E]/10">
          <div className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-[#6E5D4F]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter SimCore state keys or values..."
              className="w-full max-w-sm px-2.5 py-1 rounded bg-[#F5EFE6] border border-[#2C241E]/15 font-mono text-xs"
            />
          </div>
          <pre className="max-h-56 overflow-auto p-3 rounded-lg bg-[#2C241E] text-[#F5EFE6] font-mono text-[11px] leading-relaxed">
            {filteredJson}
          </pre>
        </div>
      )}
    </section>
  );
};
