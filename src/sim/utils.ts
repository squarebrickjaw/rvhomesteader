import { SEASON_ORDER, SEASONS, type SeasonConfig } from './data';
import type { LogEntry, SimDomainEventType, SimState } from './types';

/**
 * Shared simulation math and accumulator contracts.
 * Kept zero-DOM so SimCore can port directly to Godot 4.x.
 */

export interface DailyAccumulators {
  solarWh: number;
  windWh: number;
  consumedWh: number;
  waterUsedGal: number;
  cashEarned: number;
  cashSpent: number;
  harvestedCount: number;
}

export interface SimContext {
  state: SimState;
  daily: DailyAccumulators;
  addLog: (message: string, severity?: LogEntry['severity']) => void;
  emitDomainEvent: (
    type: SimDomainEventType,
    payload?: Record<string, string | number | boolean>
  ) => void;
  stepOneMinute: () => void;
  tickMinutes: (minutes: number) => void;
  recompute: () => void;
}

export function createEmptyDailyAccumulators(): DailyAccumulators {
  return {
    solarWh: 0,
    windWh: 0,
    consumedWh: 0,
    waterUsedGal: 0,
    cashEarned: 0,
    cashSpent: 0,
    harvestedCount: 0,
  };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function deterministicHash(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function formatClock(minuteOfDay: number): string {
  const m = Math.floor(minuteOfDay) % 1440;
  const hh = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function getSeasonConfig(seasonIndex: number): SeasonConfig {
  return SEASONS[SEASON_ORDER[seasonIndex % 4]];
}

export function isHeatStressed(state: SimState): boolean {
  return state.environment.interiorTempF > 92;
}
