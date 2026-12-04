import React from 'react';
import { motion } from 'motion/react';
import { InstantSolarState, RegressionResult, SolarParams } from '../../math/solarEngine';

interface AnalyticsStageProps {
  params: SolarParams;
  instant: InstantSolarState;
  regression: RegressionResult;
}

export const AnalyticsStage: React.FC<AnalyticsStageProps> = ({
  params,
  instant,
  regression,
}) => {
  const W = 680;
  const H = 310;
  const padL = 54;
  const padR = 24;
  const padT = 24;
  const padB = 44;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxG = Math.max(1100, ...regression.samples.map((s) => s.irradianceWm2 * 1.05));
  const maxP = Math.max(params.arrayCapacityKw * 1.05, ...regression.samples.map((s) => s.observedKw * 1.1));

  const mapX = (g: number) => padL + (g / maxG) * plotW;
  const mapY = (p: number) => padT + plotH - (p / maxP) * plotH;

  const xLine1 = 0;
  const yLine1 = Math.max(0, regression.slope * xLine1 + regression.intercept);
  const xLine2 = maxG * 0.96;
  const yLine2 = Math.min(maxP, regression.slope * xLine2 + regression.intercept);

  const { lossBreakdown } = regression;
  const totalBase = Math.max(0.1, lossBreakdown.idealYieldKwh);
  const waterfallItems = [
    {
      label: 'Ideal Irradiance Potential',
      kwh: lossBreakdown.idealYieldKwh,
      pct: 100,
      color: 'bg-slate-800',
    },
    {
      label: 'Cosine Incidence Loss (θᵢ)',
      kwh: -lossBreakdown.cosineIncidenceLossKwh,
      pct: (lossBreakdown.cosineIncidenceLossKwh / totalBase) * 100,
      color: 'bg-amber-600',
    },
    {
      label: 'Thermal Derating Loss (T_cell)',
      kwh: -lossBreakdown.thermalLossKwh,
      pct: (lossBreakdown.thermalLossKwh / totalBase) * 100,
      color: 'bg-rose-600',
    },
    {
      label: 'Inverter Conversion Loss',
      kwh: -lossBreakdown.inverterLossKwh,
      pct: (lossBreakdown.inverterLossKwh / totalBase) * 100,
      color: 'bg-sky-600',
    },
    {
      label: 'Net AC Sustainable Yield',
      kwh: lossBreakdown.netAcYieldKwh,
      pct: (lossBreakdown.netAcYieldKwh / totalBase) * 100,
      color: 'bg-emerald-600',
    },
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-display font-semibold text-slate-900">
            03. Regression Modeling & Thermal Derating Analytics
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Ordinary Least Squares (OLS) fit of AC Power vs Irradiance G_POA with residual stems and thermal loss breakdown.
          </p>
        </div>
        <div className="font-mono-num text-xs font-semibold text-emerald-700">
          R² = {regression.rSquared.toFixed(4)} · PR = {regression.meanPrPct.toFixed(1)}%
        </div>
      </div>

      {/* Regression Scatter + Residual Plot */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-2">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto block"
          role="img"
          aria-label="Linear regression scatter plot of AC power versus solar irradiance"
        >
          {/* Horizontal Y Grid */}
          {[0, 0.25, 0.5, 0.75, 1].map((f) => {
            const val = maxP * f;
            const y = mapY(val);
            return (
              <g key={f}>
                <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#64748B" fontFamily="IBM Plex Mono, monospace">
                  {val.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* Vertical X Grid */}
          {[0, 250, 500, 750, 1000].map((g) => {
            const x = mapX(g);
            return (
              <g key={g}>
                <line x1={x} y1={padT} x2={x} y2={padT + plotH} stroke="#E2E8F0" strokeWidth="1" />
                <text x={x} y={padT + plotH + 18} textAnchor="middle" fontSize="10" fill="#64748B" fontFamily="IBM Plex Mono, monospace">
                  {g}
                </text>
              </g>
            );
          })}

          {/* Axis Labels */}
          <text x={padL + plotW / 2} y={H - 8} textAnchor="middle" fontSize="11" fontWeight="600" fill="#475569">
            Plane-of-Array Irradiance G_POA [W/m²]
          </text>
          <text
            x={16}
            y={padT + plotH / 2}
            textAnchor="middle"
            fontSize="11"
            fontWeight="600"
            fill="#475569"
            transform={`rotate(-90, 16, ${padT + plotH / 2})`}
          >
            Observed Power [kW]
          </text>

          {/* Regression Line */}
          <line
            x1={mapX(xLine1)}
            y1={mapY(yLine1)}
            x2={mapX(xLine2)}
            y2={mapY(yLine2)}
            stroke="#0284C7"
            strokeWidth="2.5"
          />

          {/* Residual Stems + Sample Dots */}
          {regression.samples.map((s, idx) => {
            const cx = mapX(s.irradianceWm2);
            const cyObs = mapY(s.observedKw);
            const cyPred = mapY(Math.max(0, s.predictedKw));
            const isHot = s.cellTempC > 48;
            return (
              <g key={idx}>
                <line
                  x1={cx}
                  y1={cyObs}
                  x2={cx}
                  y2={cyPred}
                  stroke="#94A3B8"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
                <motion.circle
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 0.9 }}
                  transition={{ duration: 0.25, delay: Math.min(0.25, idx * 0.01) }}
                  cx={cx}
                  cy={cyObs}
                  r={4.2}
                  fill={isHot ? '#DC2626' : '#059669'}
                  stroke="#FFFFFF"
                  strokeWidth="1.2"
                />
              </g>
            );
          })}

          {/* Live operating point ring */}
          {instant.poaTotalWm2 > 20 && (
            <motion.circle
              cx={mapX(instant.poaTotalWm2)}
              cy={mapY(instant.acPowerKw)}
              r={8}
              fill="none"
              stroke="#D97706"
              strokeWidth="2.2"
              animate={{ r: [7, 10, 7] }}
              transition={{ duration: 1.8, repeat: Infinity }}
            />
          )}

          {/* Legend */}
          <g transform={`translate(${padL + 12}, ${padT + 8})`}>
            <rect width="236" height="44" rx="6" fill="rgba(255,255,255,0.92)" stroke="#E2E8F0" />
            <circle cx="14" cy="15" r="4" fill="#059669" />
            <text x="24" y="18" fontSize="10" fill="#334155">Nominal Temp (≤48°C)</text>
            <circle cx="142" cy="15" r="4" fill="#DC2626" />
            <text x="152" y="18" fontSize="10" fill="#334155">Hot (&gt;48°C)</text>
            <line x1="10" y1="32" x2="24" y2="32" stroke="#0284C7" strokeWidth="2.5" />
            <text x="30" y="35" fontSize="10" fill="#0F172A" fontFamily="IBM Plex Mono, monospace">
              OLS Fit: y = {regression.slope.toFixed(4)}x + {regression.intercept.toFixed(2)}
            </text>
          </g>

          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#64748B" strokeWidth="1.5" />
          <line x1={padL} y1={padT + plotH} x2={W - padR} y2={padT + plotH} stroke="#64748B" strokeWidth="1.5" />
        </svg>
      </div>

      {/* Daily Energy Loss Waterfall */}
      <div className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-800">
            Daily Energy Conversion & Loss Waterfall
          </h3>
          <span className="font-mono-num text-xs text-slate-500">
            Current Thermal Factor: {(instant.thermalDeratingFactor * 100).toFixed(1)}%
          </span>
        </div>

        <div className="space-y-2">
          {waterfallItems.map((item) => (
            <div key={item.label} className="grid grid-cols-12 items-center gap-3 text-xs">
              <div className="col-span-5 sm:col-span-4 font-medium text-slate-700 truncate">
                {item.label}
              </div>
              <div className="col-span-5 sm:col-span-6 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full ${item.color} transition-all duration-300`}
                  style={{ width: `${Math.min(100, Math.max(2, item.pct))}%` }}
                />
              </div>
              <div className="col-span-2 text-right font-mono-num font-semibold text-slate-900 whitespace-nowrap">
                {item.kwh >= 0 ? '' : '−'}
                {Math.abs(item.kwh).toFixed(1)} kWh
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
