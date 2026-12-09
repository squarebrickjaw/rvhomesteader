import React, { useState } from 'react';
import {
  AlertTriangle,
  Battery,
  CheckCircle2,
  Droplets,
  ScrollText,
  Sun,
  Wind,
  Zap,
} from 'lucide-react';
import { getCopy, getItemName, t } from '../i18n';
import { ITEMS, SEASON_ORDER, SEASONS } from '../sim/data';
import type { ApplianceId, SimState } from '../sim/types';

export type MonitorView = 'LIVE' | 'LOG';

interface FieldTabletProps {
  simState: SimState;
}

export const FieldTablet: React.FC<FieldTabletProps> = ({ simState }) => {
  const [view, setView] = useState<MonitorView>('LIVE');

  const copy = getCopy();
  const mCopy = copy.monitor;

  const telemetry = simState.power.telemetry;
  const socPct = Math.round((simState.power.batteryStoredWh / Math.max(1, simState.power.batteryMaxWh)) * 100);
  const season = SEASONS[SEASON_ORDER[simState.seasonIndex % 4]];
  const nextDay = simState.environment.forecast[0];

  const totalCropCount = (Object.values(simState.player.pantry.crops) as number[]).reduce((a, b) => a + b, 0);

  const alerts: string[] = [];
  if (simState.power.inverterTripped) alerts.push(mCopy.alerts.inverterTripped);
  if (simState.power.bmsCutoffActive) alerts.push(mCopy.alerts.bmsCutoff);
  if (simState.water.freshGal < 5) alerts.push(t(mCopy.alerts.waterLow, { gal: simState.water.freshGal.toFixed(1) }));
  if (simState.environment.interiorTempF > 92)
    alerts.push(t(mCopy.alerts.cabinHeat, { temp: Math.round(simState.environment.interiorTempF) }));
  if (simState.environment.interiorTempF < 52)
    alerts.push(t(mCopy.alerts.cabinCold, { temp: Math.round(simState.environment.interiorTempF) }));
  if (simState.player.pantry.fridgeWarmMinutes >= 120) alerts.push(mCopy.alerts.fridgeWarm);
  if (simState.homestead.tireConditionPct < 25)
    alerts.push(t(mCopy.alerts.tiresWorn, { pct: Math.round(simState.homestead.tireConditionPct) }));
  if (simState.environment.panelDustPct >= 40)
    alerts.push(t(mCopy.alerts.solarDusty, { dust: Math.round(simState.environment.panelDustPct) }));
  if (simState.player.hydrationGal < 0.45) alerts.push(mCopy.alerts.dehydrated);
  if (simState.player.caloriesKcal < 600) alerts.push(mCopy.alerts.hungry);

  return (
    <aside
      aria-label="Homestead Monitor & Alerts Tablet"
      className="flex flex-col h-full bg-[#FCF9F4] border border-[#2C241E]/15 rounded-xl overflow-hidden text-[#2C241E]"
    >
      {/* Header */}
      <div className="px-2.5 py-1.5 bg-[#EAE0D0] border-b border-[#2C241E]/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <Zap className="w-3.5 h-3.5 text-[#3A7D5C]" aria-hidden="true" />
          <span>{mCopy.title}</span>
        </div>
        <div className="flex items-center bg-[#FCF9F4]/70 rounded-md p-0.5 text-[11px] font-medium">
          <button
            type="button"
            onClick={() => setView('LIVE')}
            className={`px-2 py-0.5 rounded transition-colors ${
              view === 'LIVE' ? 'bg-[#2C241E] text-[#FCF9F4]' : 'text-[#6E5D4F] hover:text-[#2C241E]'
            }`}
          >
            {mCopy.tabLive}
          </button>
          <button
            type="button"
            onClick={() => setView('LOG')}
            className={`px-2 py-0.5 rounded transition-colors flex items-center gap-1 ${
              view === 'LOG' ? 'bg-[#2C241E] text-[#FCF9F4]' : 'text-[#6E5D4F] hover:text-[#2C241E]'
            }`}
          >
            <ScrollText className="w-3 h-3" aria-hidden="true" />
            <span>{mCopy.tabLog}</span>
          </button>
        </div>
      </div>

      {view === 'LIVE' ? (
        <div className="flex-1 min-h-0 p-2.5 flex flex-col justify-between gap-1.5 overflow-y-auto">
          {alerts.length > 0 ? (
            <div className="px-2.5 py-1.5 rounded-lg bg-[#FEF2F2] border border-[#B91C1C]/30 text-[#991B1B] text-[11px] font-medium flex items-start gap-1.5 shrink-0">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="leading-snug">{alerts.join(' · ')}</span>
            </div>
          ) : (
            <div className="px-2.5 py-1 rounded-lg bg-[#3A7D5C]/10 text-[#2E6349] text-[11px] font-medium flex items-center justify-between shrink-0">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{mCopy.allNominal}</span>
              </span>
              <span className="font-mono tabular-nums text-[10px]">
                {simState.environment.weather.replace('_', ' ')}
              </span>
            </div>
          )}

          {/* Power & Loads */}
          <section className="space-y-1.5 shrink-0">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[#2C241E] flex items-center gap-1">
                <Battery className="w-3.5 h-3.5 text-[#3A7D5C]" aria-hidden="true" />
                <span>{t(mCopy.powerHeading, { packs: simState.power.batteryPacks })}</span>
              </span>
              <span className="font-mono tabular-nums text-[#6E5D4F]">
                Dust {Math.round(simState.environment.panelDustPct)}% ·{' '}
                {simState.power.inverterTripped
                  ? 'INV TRIP'
                  : simState.power.inverterOn
                  ? 'Inv ON'
                  : 'Inv OFF'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono tabular-nums">
              <div className="px-2 py-1 rounded bg-[#F5EFE6]">
                <div className="text-[10px] text-[#6E5D4F] font-sans">{mCopy.genLabel}</div>
                <div className="font-semibold text-[#3A7D5C]">+{Math.round(telemetry.totalGenerationWatts)}W</div>
                <div className="text-[9px] text-[#6E5D4F] truncate">
                  {t(mCopy.solarBreakdown, { watts: Math.round(telemetry.solarOutputWatts) })} ·{' '}
                  {t(mCopy.windBreakdown, { watts: Math.round(telemetry.windOutputWatts) })}
                </div>
              </div>
              <div className="px-2 py-1 rounded bg-[#F5EFE6]">
                <div className="text-[10px] text-[#6E5D4F] font-sans">{mCopy.drawLabel}</div>
                <div className="font-semibold text-[#C85A32]">-{Math.round(telemetry.totalDrawWatts)}W</div>
              </div>
              <div className="px-2 py-1 rounded bg-[#F5EFE6]">
                <div className="text-[10px] text-[#6E5D4F] font-sans">{mCopy.netLabel}</div>
                <div className={`font-semibold ${telemetry.netWatts >= 0 ? 'text-[#3A7D5C]' : 'text-[#B91C1C]'}`}>
                  {telemetry.netWatts >= 0 ? '+' : ''}
                  {Math.round(telemetry.netWatts)}W
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
              <div className="flex-1 h-2 bg-[#EAE0D0] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    simState.power.bmsCutoffActive ? 'bg-[#B91C1C]' : socPct < 25 ? 'bg-[#D97706]' : 'bg-[#3A7D5C]'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(2, socPct))}%` }}
                />
              </div>
              <span className="font-semibold shrink-0">
                {socPct}% ({Math.round(simState.power.batteryStoredWh)}Wh)
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1 text-[10px]">
              {(Object.keys(simState.power.ownedAppliances) as ApplianceId[])
                .filter((id) => simState.power.ownedAppliances[id])
                .map((id) => {
                  const item = ITEMS[id];
                  const active = simState.power.activeAppliances[id];
                  const blocked =
                    simState.power.bmsCutoffActive ||
                    (!item.isDcNative && (!simState.power.inverterOn || simState.power.inverterTripped));
                  const shortName = getItemName(id)
                    .replace('12V Compressor ', '')
                    .replace(' LED Lighting', ' LEDs')
                    .replace('Induction ', '')
                    .replace('600W Ceramic RV ', '')
                    .replace('Evaporative ', '')
                    .replace('32-Inch LCD ', '')
                    .replace('Deep Aquifer ', '');
                  return (
                    <div
                      key={id}
                      className={`px-1.5 py-0.5 rounded flex items-center justify-between gap-1 ${
                        active && !blocked ? 'bg-[#C85A32]/12 text-[#2C241E]' : 'bg-[#F5EFE6] text-[#6E5D4F]'
                      }`}
                    >
                      <span className="truncate">{shortName}</span>
                      <span className="font-mono tabular-nums shrink-0 font-semibold">
                        {active && !blocked ? `${item.continuousWatts}W` : active && blocked ? 'ERR' : 'OFF'}
                      </span>
                    </div>
                  );
                })}
            </div>
          </section>

          {/* Water & Garden */}
          <section className="space-y-1 pt-1.5 border-t border-[#2C241E]/10 shrink-0">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold flex items-center gap-1">
                <Droplets className="w-3.5 h-3.5 text-[#2F7CA3]" aria-hidden="true" />
                <span>{mCopy.waterGardenHeading}</span>
              </span>
              <span className="font-mono tabular-nums text-[#6E5D4F]">
                Grey {simState.water.greyGal.toFixed(1)}g ·{' '}
                {simState.water.hasCompostingToilet
                  ? `Comp D${simState.water.compostProgressDays}`
                  : `Blk ${Math.round(simState.water.blackPct)}%`}
              </span>
            </div>

            <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
              <div className="flex-1 h-2 bg-[#EAE0D0] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    simState.water.freshGal < 5 ? 'bg-[#B91C1C]' : 'bg-[#2F7CA3]'
                  }`}
                  style={{
                    width: `${Math.min(100, Math.max(2, (simState.water.freshGal / Math.max(1, simState.water.freshCapacityGal)) * 100))}%`,
                  }}
                />
              </div>
              <span className="font-semibold text-[#2F7CA3] shrink-0">
                {simState.water.freshGal.toFixed(1)}/{simState.water.freshCapacityGal}g
              </span>
            </div>

            <div className="space-y-0.5 text-[11px]">
              {simState.homestead.gardenBeds.map((bed, idx) => (
                <div key={bed.id} className="flex items-center justify-between px-1.5 py-0.5 rounded bg-[#F5EFE6]">
                  <span className="truncate font-medium">
                    Bed #{idx + 1} {copy.crops[bed.cropId || 'DESERT_GREENS'].shortName}
                  </span>
                  <span className="font-mono tabular-nums text-[10px] text-[#6E5D4F] shrink-0">
                    {Math.round(bed.moisturePct)}% H2O · {Math.round(bed.growthPct)}%
                    {bed.readyHarvests > 0 ? ` · ${bed.readyHarvests} Ripe!` : ''}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Body Vitals */}
          <section className="space-y-1.5 pt-1.5 border-t border-[#2C241E]/10 shrink-0">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold">
                {simState.avatar.customization.name} · {mCopy.vitalsSuffix}
              </span>
              <span className="font-mono tabular-nums text-[#6E5D4F]">
                In {Math.round(simState.environment.interiorTempF)}°F · Out {Math.round(simState.environment.ambientTempF)}°F
              </span>
            </div>

            <div className="grid grid-cols-2 gap-x-2.5 gap-y-1.5 text-[10px]">
              <CompactStrip
                label={mCopy.hydration}
                valueText={`${simState.player.hydrationGal.toFixed(1)}/2g`}
                pct={(simState.player.hydrationGal / 2) * 100}
                colorClass="bg-[#2F7CA3]"
              />
              <CompactStrip
                label={mCopy.calories}
                valueText={`${Math.round(simState.player.caloriesKcal)}`}
                pct={(simState.player.caloriesKcal / 3000) * 100}
                colorClass="bg-[#C85A32]"
              />
              <CompactStrip
                label={mCopy.hygiene}
                valueText={`${Math.round(simState.player.hygienePct)}%`}
                pct={simState.player.hygienePct}
                colorClass="bg-[#3A7D5C]"
              />
              <CompactStrip
                label={mCopy.rest}
                valueText={`${simState.player.restHours.toFixed(1)}h`}
                pct={(simState.player.restHours / 16) * 100}
                colorClass="bg-[#6E5D4F]"
              />
            </div>

            <CompactStrip
              label={mCopy.morale}
              valueText={`${Math.round(simState.player.moralePct)}% · Fever ${Math.round(simState.player.cabinFeverPct)}%`}
              pct={simState.player.moralePct}
              colorClass="bg-[#D97706]"
            />

            <div className="text-[10px] text-[#6E5D4F] truncate">
              <span className="font-semibold text-[#2C241E]">{mCopy.statusLabel} </span>
              {simState.player.activeConditions.length > 0
                ? simState.player.activeConditions.join(' · ')
                : mCopy.statusSteady}
            </div>
          </section>

          {/* Pantry, RV & Tomorrow */}
          <section className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-[#2C241E]/10 text-[10px] font-mono tabular-nums shrink-0">
            <div className="px-2 py-1 rounded bg-[#F5EFE6]">
              <div className="font-sans text-[#6E5D4F]">{mCopy.pantry}</div>
              <div className="font-semibold text-[#2C241E] truncate">
                {simState.player.pantry.beansAndRiceServings}B · {simState.player.pantry.burritos}M · {totalCropCount}C
              </div>
            </div>
            <div className="px-2 py-1 rounded bg-[#F5EFE6]">
              <div className="font-sans text-[#6E5D4F]">{mCopy.rvLabel}</div>
              <div className="font-semibold text-[#2C241E] truncate">
                {Math.round(simState.homestead.rvIntegrityPct)}% · {simState.homestead.vehicleFuelGal.toFixed(0)}g · T
                {Math.round(simState.homestead.tireConditionPct)}%
              </div>
            </div>
            <div className="px-2 py-1 rounded bg-[#F5EFE6]">
              <div className="font-sans text-[#6E5D4F]">{mCopy.tomorrow}</div>
              <div className="font-semibold text-[#3A7D5C] truncate flex items-center gap-1">
                {nextDay?.weather === 'WIND_DUST' ? (
                  <Wind className="w-2.5 h-2.5 text-[#C85A32] shrink-0" />
                ) : (
                  <Sun className="w-2.5 h-2.5 text-[#D97706] shrink-0" />
                )}
                <span>{nextDay ? `${nextDay.weather.replace('_', ' ')}` : season.shortName}</span>
              </div>
            </div>
          </section>
        </div>
      ) : (
        <div className="flex-1 min-h-0 p-2.5 flex flex-col gap-2.5 overflow-y-auto text-xs">
          <div className="space-y-1.5 shrink-0">
            <div className="flex items-center justify-between font-semibold text-[11px] text-[#6E5D4F]">
              <span>{mCopy.forecastTitle}</span>
              <span>{copy.seasons[SEASON_ORDER[simState.seasonIndex % 4]].name}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {simState.environment.forecast.map((f) => (
                <div key={f.dayOffset} className="p-1.5 rounded bg-[#F5EFE6] text-[10px] font-mono tabular-nums">
                  <div className="font-sans font-semibold">D{f.dayInSeason}</div>
                  <div className="text-[#6E5D4F] truncate">{f.weather.replace('_', ' ')}</div>
                  <div>
                    {f.tempMinF}°–{f.tempMaxF}°
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 min-h-0 flex flex-col space-y-1 border-t border-[#2C241E]/10 pt-2">
            <div className="text-[11px] font-semibold text-[#6E5D4F]">{mCopy.logTitle}</div>
            <div className="flex-1 overflow-y-auto space-y-1 pr-1 text-[11px]">
              {simState.eventLog.map((entry) => (
                <div key={entry.id} className="py-0.5 border-b border-[#2C241E]/5 leading-snug">
                  <span className="font-mono tabular-nums text-[10px] text-[#6E5D4F] mr-1">
                    [D{entry.dayInSeason} {entry.timeStr}]
                  </span>
                  <span
                    className={
                      entry.severity === 'alert'
                        ? 'text-[#B91C1C] font-medium'
                        : entry.severity === 'warn'
                        ? 'text-[#B45309]'
                        : entry.severity === 'good'
                        ? 'text-[#3A7D5C]'
                        : 'text-[#2C241E]'
                    }
                  >
                    {entry.message}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};

const CompactStrip: React.FC<{ label: string; valueText: string; pct: number; colorClass: string }> = ({
  label,
  valueText,
  pct,
  colorClass,
}) => (
  <div className="space-y-0.5">
    <div className="flex items-center justify-between gap-1 text-[10px]">
      <span className="font-medium text-[#2C241E] truncate">{label}</span>
      <span className="font-mono tabular-nums text-[#6E5D4F] shrink-0">{valueText}</span>
    </div>
    <div className="h-1.5 w-full bg-[#EAE0D0] rounded-full overflow-hidden">
      <div className={`h-full transition-all ${colorClass}`} style={{ width: `${Math.min(100, Math.max(2, pct))}%` }} />
    </div>
  </div>
);
