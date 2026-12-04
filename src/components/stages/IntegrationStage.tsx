import React from 'react';
import { motion } from 'motion/react';
import {
  IntegrationResult,
  SolarParams,
  computeInstantSolarState,
  formatTimeHours,
} from '../../math/solarEngine';

interface IntegrationStageProps {
  params: SolarParams;
  integration: IntegrationResult;
}

export const IntegrationStage: React.FC<IntegrationStageProps> = ({ params, integration }) => {
  const W = 680;
  const H = 345;
  const padL = 54;
  const padR = 24;
  const padT = 28;
  const padB = 44;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const tMin = Math.max(4, Math.floor(integration.sunriseHour - 0.5));
  const tMax = Math.min(21, Math.ceil(integration.sunsetHour + 0.5));
  const maxP = Math.max(
    params.arrayCapacityKw * 1.05,
    ...integration.samples.map((s) => s.p * 1.1),
    1
  );

  const mapX = (t: number) => padL + ((t - tMin) / (tMax - tMin)) * plotW;
  const mapY = (p: number) => padT + plotH - (p / maxP) * plotH;
  const baseY = mapY(0);

  const curvePath = integration.samples
    .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${mapX(s.t).toFixed(1)} ${mapY(s.p).toFixed(1)}`)
    .join(' ');

  // Cumulative Integral Area up to current Solar Time t
  const clampedTime = Math.min(tMax, Math.max(tMin, params.timeOfDay));
  const sweptSamples = integration.samples.filter((s) => s.t <= clampedTime);
  const currentPower = computeInstantSolarState(params, clampedTime).acPowerKw;
  let cumulativeKwh = 0;
  for (let i = 1; i < sweptSamples.length; i++) {
    const dt = sweptSamples[i].t - sweptSamples[i - 1].t;
    cumulativeKwh += 0.5 * (sweptSamples[i].p + sweptSamples[i - 1].p) * dt;
  }

  const sweptPath =
    sweptSamples.length > 0
      ? `${sweptSamples
          .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${mapX(s.t).toFixed(1)} ${mapY(s.p).toFixed(1)}`)
          .join(' ')} L ${mapX(clampedTime).toFixed(1)} ${mapY(currentPower).toFixed(1)} L ${mapX(clampedTime).toFixed(1)} ${baseY.toFixed(1)} L ${mapX(sweptSamples[0].t).toFixed(1)} ${baseY.toFixed(1)} Z`
      : '';

  // Numerical Derivative dP/dt tangent line at current time
  const eps = 0.15;
  const pMinus = computeInstantSolarState(params, clampedTime - eps).acPowerKw;
  const pPlus = computeInstantSolarState(params, clampedTime + eps).acPowerKw;
  const slopeDpDt = (pPlus - pMinus) / (2 * eps); // kW/hr

  const tangentHalfDt = 1.1;
  const tx1 = Math.max(tMin, clampedTime - tangentHalfDt);
  const tx2 = Math.min(tMax, clampedTime + tangentHalfDt);
  const ty1 = Math.max(0, currentPower + slopeDpDt * (tx1 - clampedTime));
  const ty2 = Math.max(0, currentPower + slopeDpDt * (tx2 - clampedTime));

  const methodNames: Record<SolarParams['integrationMethod'], string> = {
    left: 'Left Riemann Sum',
    midpoint: 'Midpoint Riemann Sum',
    trapezoid: 'Trapezoidal Rule',
    simpson: "Simpson's 1/3 Rule",
  };

  const currentMarkerX = mapX(clampedTime);
  const currentMarkerY = mapY(currentPower);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-display font-semibold text-slate-900">
            02. Integral Calculus & Live Tangent Slope Stage
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Compare {methodNames[params.integrationMethod]} (N = {integration.bins.length}) with cumulative integral ∫ P(t) dt and derivative dP/dt.
          </p>
        </div>
        <div className="font-mono-num text-xs font-semibold text-sky-700">
          |Error| = {integration.absoluteErrorKwh.toFixed(3)} kWh ({integration.relativeErrorPct.toFixed(2)}%)
        </div>
      </div>

      {/* Animated Calculus Plot */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-2">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto block"
          role="img"
          aria-label="Numerical integration shapes, cumulative integral sweep, and derivative tangent line under solar power curve"
        >
          <defs>
            <linearGradient id="cumulGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.04" />
            </linearGradient>
          </defs>

          {/* Horizontal Y-Grid */}
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const pVal = maxP * frac;
            const y = mapY(pVal);
            return (
              <g key={frac}>
                <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#64748B"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {pVal.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* Vertical Time Ticks */}
          {Array.from({ length: Math.floor(tMax - tMin) + 1 }, (_, i) => tMin + i)
            .filter((hr) => hr % 2 === 0)
            .map((hr) => {
              const x = mapX(hr);
              return (
                <g key={hr}>
                  <line x1={x} y1={padT} x2={x} y2={baseY} stroke="#E2E8F0" strokeWidth="1" />
                  <text
                    x={x}
                    y={baseY + 18}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#64748B"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {String(hr).padStart(2, '0')}:00
                  </text>
                </g>
              );
            })}

          {/* Y Axis Label */}
          <text
            x={16}
            y={padT + plotH / 2}
            textAnchor="middle"
            fontSize="11"
            fontWeight="600"
            fill="#475569"
            transform={`rotate(-90, 16, ${padT + plotH / 2})`}
          >
            AC Power P(t) [kW]
          </text>

          {/* Cumulative Area Sweep up to current Solar Time */}
          {sweptPath && <path d={sweptPath} fill="url(#cumulGrad)" />}

          {/* Numerical Integration Shapes (Riemann / Trapezoids / Simpson) */}
          {integration.bins.map((bin, idx) => {
            const x0 = mapX(bin.t0);
            const x1 = mapX(bin.t1);
            const y0 = mapY(bin.p0);
            const y1 = mapY(bin.p1);
            const yMid = mapY(bin.pMid);

            if (params.integrationMethod === 'left') {
              return (
                <motion.rect
                  key={`${idx}-${integration.bins.length}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.18, delay: Math.min(0.22, idx * 0.006) }}
                  x={x0}
                  y={y0}
                  width={Math.max(1, x1 - x0 - 1)}
                  height={Math.max(0, baseY - y0)}
                  fill="rgba(2, 132, 199, 0.16)"
                  stroke="#0284C7"
                  strokeWidth="1"
                />
              );
            }

            if (params.integrationMethod === 'midpoint') {
              return (
                <motion.rect
                  key={`${idx}-${integration.bins.length}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.18, delay: Math.min(0.22, idx * 0.006) }}
                  x={x0}
                  y={yMid}
                  width={Math.max(1, x1 - x0 - 1)}
                  height={Math.max(0, baseY - yMid)}
                  fill="rgba(5, 150, 105, 0.16)"
                  stroke="#059669"
                  strokeWidth="1"
                />
              );
            }

            if (params.integrationMethod === 'trapezoid') {
              const pts = `${x0.toFixed(1)},${baseY.toFixed(1)} ${x0.toFixed(1)},${y0.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${baseY.toFixed(1)}`;
              return (
                <motion.polygon
                  key={`${idx}-${integration.bins.length}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.18, delay: Math.min(0.22, idx * 0.006) }}
                  points={pts}
                  fill="rgba(217, 119, 6, 0.16)"
                  stroke="#D97706"
                  strokeWidth="1"
                />
              );
            }

            const xMid = (x0 + x1) / 2;
            const ctrlY = 2 * yMid - 0.5 * (y0 + y1);
            const simpsonPath = `M ${x0.toFixed(1)} ${baseY.toFixed(1)} L ${x0.toFixed(1)} ${y0.toFixed(1)} Q ${xMid.toFixed(1)} ${ctrlY.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x1.toFixed(1)} ${baseY.toFixed(1)} Z`;
            return (
              <motion.path
                key={`${idx}-${integration.bins.length}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.18, delay: Math.min(0.22, idx * 0.006) }}
                d={simpsonPath}
                fill="rgba(124, 58, 237, 0.15)"
                stroke="#6D28D9"
                strokeWidth="1"
              />
            );
          })}

          {/* Exact Continuous Curve P(t) */}
          {curvePath && (
            <path
              d={curvePath}
              fill="none"
              stroke="#0F172A"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}

          {/* Derivative Tangent Line dP/dt at Current Time */}
          {currentPower > 0.05 && (
            <line
              x1={mapX(tx1)}
              y1={mapY(ty1)}
              x2={mapX(tx2)}
              y2={mapY(ty2)}
              stroke="#059669"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          )}

          {/* Current Time Vertical Cursor & Operating Point */}
          <g>
            <line
              x1={currentMarkerX}
              y1={padT}
              x2={currentMarkerX}
              y2={baseY}
              stroke="#DC2626"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
            <circle cx={currentMarkerX} cy={currentMarkerY} r="4.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.5" />
            <text
              x={currentMarkerX}
              y={padT - 8}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill="#DC2626"
              fontFamily="IBM Plex Mono, monospace"
            >
              t={formatTimeHours(params.timeOfDay)} · dP/dt={slopeDpDt >= 0 ? '+' : ''}{slopeDpDt.toFixed(2)} kW/h
            </text>
          </g>

          {/* Cumulative Integral Readout inside chart */}
          <g transform={`translate(${padL + 10}, ${padT + 8})`}>
            <rect width="206" height="36" rx="6" fill="rgba(255,255,255,0.9)" stroke="#E2E8F0" />
            <text x="10" y="15" fontSize="10" fill="#475569">Cumulative Yield up to {formatTimeHours(clampedTime)}</text>
            <text x="10" y="29" fontSize="12" fontWeight="700" fill="#0284C7" fontFamily="IBM Plex Mono, monospace">
              ∫ P(t) dt = {cumulativeKwh.toFixed(2)} kWh
            </text>
          </g>

          {/* Axes */}
          <line x1={padL} y1={padT} x2={padL} y2={baseY} stroke="#64748B" strokeWidth="1.5" />
          <line x1={padL} y1={baseY} x2={W - padR} y2={baseY} stroke="#64748B" strokeWidth="1.5" />
        </svg>
      </div>

      {/* Convergence & Comparison Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <div className="text-[11px] font-medium text-slate-500">Exact Reference Integral</div>
          <div className="font-mono-num text-base font-semibold text-slate-950 mt-0.5">
            {integration.exactKwh.toFixed(3)} kWh
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Window: {formatTimeHours(integration.sunriseHour)} – {formatTimeHours(integration.sunsetHour)}
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <div className="text-[11px] font-medium text-slate-500">{methodNames[params.integrationMethod]}</div>
          <div className="font-mono-num text-base font-semibold text-sky-700 mt-0.5">
            {integration.approxKwh.toFixed(3)} kWh
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Step Δt = {integration.stepSizeHours.toFixed(3)} hrs · N = {integration.bins.length}
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <div className="text-[11px] font-medium text-slate-500">Numerical Convergence</div>
          <div className="font-mono-num text-base font-semibold text-emerald-700 mt-0.5">
            {(100 - Math.min(100, integration.relativeErrorPct)).toFixed(2)}% Accuracy
          </div>
          <div className="w-full h-1.5 bg-slate-200 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all duration-200"
              style={{ width: `${Math.max(2, 100 - Math.min(100, integration.relativeErrorPct * 5))}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
