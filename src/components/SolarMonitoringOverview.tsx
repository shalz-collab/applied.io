import React from 'react';
import { Sun, Zap, Thermometer, Leaf } from 'lucide-react';
import {
  InstantSolarState,
  IntegrationResult,
  MicrogridHour,
  MicrogridSummary,
  RegressionResult,
  SolarParams,
} from '../math/solarEngine';

interface SolarMonitoringOverviewProps {
  params: SolarParams;
  instant: InstantSolarState;
  integration: IntegrationResult;
  regression: RegressionResult;
  microgrid: MicrogridSummary;
  currentHour: MicrogridHour;
}

export const SolarMonitoringOverview: React.FC<SolarMonitoringOverviewProps> = ({
  params,
  instant,
  integration,
  regression,
  microgrid,
  currentHour,
}) => {
  // Derive realistic DC electrical telemetry from DC power (nominal 400V MPPT string bus)
  const dcVoltage = instant.poaTotalWm2 > 10 ? 385 + Math.min(35, (instant.poaTotalWm2 / 1000) * 35) : 0;
  const dcCurrent = dcVoltage > 0 ? (instant.dcPowerKw * 1000) / dcVoltage : 0;
  const capacityFactorPct = params.arrayCapacityKw > 0 ? (instant.acPowerKw / params.arrayCapacityKw) * 100 : 0;

  return (
    <section
      id="monitoring"
      aria-label="Live Solar Energy Monitoring Telemetry"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      {/* 1. Irradiance & Solar Capture */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Solar Irradiance</span>
          <Sun className="w-4 h-4 text-amber-600" aria-hidden="true" />
        </div>
        <div className="font-mono-num text-2xl font-bold text-slate-950">
          {instant.poaTotalWm2.toFixed(0)} <span className="text-xs font-normal text-slate-500">W/m²</span>
        </div>
        <div className="flex justify-between text-[11px] font-mono-num text-slate-600 pt-1 border-t border-slate-100">
          <span>Beam: {instant.poaBeamWm2.toFixed(0)}</span>
          <span>cos(θᵢ): {instant.cosIncidence.toFixed(3)}</span>
        </div>
      </div>

      {/* 2. PV String & Inverter Output */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Inverter AC Output</span>
          <Zap className="w-4 h-4 text-sky-600" aria-hidden="true" />
        </div>
        <div className="font-mono-num text-2xl font-bold text-sky-700">
          {instant.acPowerKw.toFixed(2)} <span className="text-xs font-normal text-slate-500">kW ({capacityFactorPct.toFixed(0)}%)</span>
        </div>
        <div className="flex justify-between text-[11px] font-mono-num text-slate-600 pt-1 border-t border-slate-100">
          <span>{dcVoltage.toFixed(0)} V DC</span>
          <span>{dcCurrent.toFixed(1)} A</span>
          <span>η {(instant.inverterEfficiency * 100).toFixed(1)}%</span>
        </div>
      </div>

      {/* 3. Thermal & Performance Ratio */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Module Thermal & PR</span>
          <Thermometer className="w-4 h-4 text-rose-600" aria-hidden="true" />
        </div>
        <div className="font-mono-num text-2xl font-bold text-slate-950">
          {instant.cellTempC.toFixed(1)} <span className="text-xs font-normal text-slate-500">°C</span>
        </div>
        <div className="flex justify-between text-[11px] font-mono-num text-slate-600 pt-1 border-t border-slate-100">
          <span>Mean PR: {regression.meanPrPct.toFixed(1)}%</span>
          <span>R²: {regression.rSquared.toFixed(3)}</span>
        </div>
      </div>

      {/* 4. Energy Yield, Storage & CO2 */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Yield & Sustainability</span>
          <Leaf className="w-4 h-4 text-emerald-600" aria-hidden="true" />
        </div>
        <div className="font-mono-num text-2xl font-bold text-emerald-700">
          {integration.exactKwh.toFixed(1)} <span className="text-xs font-normal text-slate-500">kWh/day</span>
        </div>
        <div className="flex justify-between text-[11px] font-mono-num text-slate-600 pt-1 border-t border-slate-100">
          <span>Bat: {currentHour.socPct.toFixed(0)}%</span>
          <span>{microgrid.co2AvoidedKg.toFixed(1)} kg CO₂</span>
        </div>
      </div>
    </section>
  );
};
