import React from 'react';
import { Compass, Sigma, ThermometerSun, BatteryCharging } from 'lucide-react';
import { IntegrationResult, MicrogridSummary, RegressionResult } from '../math/solarEngine';

interface RealWorldUseSectionProps {
  integration: IntegrationResult;
  regression: RegressionResult;
  microgrid: MicrogridSummary;
  optimalTiltDeg: number;
}

export const RealWorldUseSection: React.FC<RealWorldUseSectionProps> = ({
  integration,
  regression,
  microgrid,
  optimalTiltDeg,
}) => {
  const uses = [
    {
      icon: Compass,
      title: '1. Maximize Solar Output',
      use: `Finds optimal panel tilt (${optimalTiltDeg}°) for your location to capture maximum sunlight.`,
      accent: 'text-amber-700',
    },
    {
      icon: Sigma,
      title: '2. Forecast Daily Energy (kWh)',
      use: `Converts live kW power into exact daily yield (${integration.exactKwh.toFixed(1)} kWh) via integration.`,
      accent: 'text-sky-700',
    },
    {
      icon: ThermometerSun,
      title: '3. Detect Heat & Fault Losses',
      use: `Tracks cell heat and regression (R² = ${regression.rSquared.toFixed(3)}) to spot efficiency drops early.`,
      accent: 'text-rose-700',
    },
    {
      icon: BatteryCharging,
      title: '4. Cut Grid Bills & CO₂',
      use: `Schedules battery storage to save $${microgrid.dailySavingsUsd.toFixed(2)}/day and avoid ${microgrid.co2AvoidedKg.toFixed(1)} kg CO₂.`,
      accent: 'text-emerald-700',
    },
  ];

  return (
    <section
      id="purpose"
      aria-label="Use of This Project"
      className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <h2 className="text-lg font-display font-bold text-slate-950">
            Use of This Project
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Monitors live solar panels, forecasts daily kWh generation, detects power losses, and optimizes clean battery/grid energy.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500">
          Solar Engineers · Campuses & Homes · Applied Maths Students
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {uses.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <Icon className={`w-4 h-4 shrink-0 ${item.accent}`} aria-hidden="true" />
                <h3 className="text-xs font-display font-bold text-slate-900">
                  {item.title}
                </h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{item.use}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
};
