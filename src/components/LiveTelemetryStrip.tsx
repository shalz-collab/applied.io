import React from 'react';
import { Activity } from 'lucide-react';
import { LiveTelemetryPoint } from '../math/solarEngine';

interface LiveTelemetryStripProps {
  history: LiveTelemetryPoint[];
  isRealTime: boolean;
  weatherSource: 'open-meteo' | 'physics-fallback';
  arrayCapacityKw: number;
}

export const LiveTelemetryStrip: React.FC<LiveTelemetryStripProps> = ({
  history,
  isRealTime,
  weatherSource,
  arrayCapacityKw,
}) => {
  const latest = history[history.length - 1];
  const W = 680;
  const H = 96;
  const padL = 38;
  const padR = 12;
  const padT = 12;
  const padB = 20;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxKw = Math.max(1, arrayCapacityKw * 1.05, ...history.map((h) => h.acPowerKw * 1.15));
  const mapX = (idx: number) =>
    padL + (history.length > 1 ? (idx / (history.length - 1)) * plotW : plotW);
  const mapY = (kw: number) => padT + plotH - (kw / maxKw) * plotH;

  const linePath = history
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${mapX(idx).toFixed(1)} ${mapY(pt.acPowerKw).toFixed(1)}`)
    .join(' ');

  const areaPath =
    history.length > 1
      ? `${linePath} L ${mapX(history.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${mapX(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  return (
    <section
      aria-label="Real-Time Sensor Telemetry Stream"
      className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          <h3 className="text-xs font-display font-semibold text-slate-900">
            Real-Time 1 Hz Telemetry Waveform
          </h3>
          <span className="text-[11px] text-slate-500">
            · {isRealTime ? 'Synced to Live Clock' : 'Simulation Clock'} ·{' '}
            {weatherSource === 'open-meteo' ? 'Live Weather Feed' : 'Physics Clear-Sky Model'}
          </span>
        </div>

        {latest && (
          <div className="font-mono-num text-xs text-slate-700 flex items-center gap-3">
            <span>{latest.timestampLabel}</span>
            <span className="font-semibold text-amber-700">{latest.poaWm2.toFixed(1)} W/m²</span>
            <span className="font-semibold text-emerald-700">{latest.acPowerKw.toFixed(3)} kW</span>
            <span className="text-slate-600">{latest.cellTempC.toFixed(1)} °C</span>
          </div>
        )}
      </div>

      <div className="rounded-lg border border-slate-100 bg-slate-50/60 px-2 py-1">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-24 block" role="img" aria-label="Real-time solar power waveform">
          <defs>
            <linearGradient id="rtFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#059669" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#059669" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {[0, 0.5, 1].map((f) => {
            const y = padT + plotH * (1 - f);
            return (
              <g key={f}>
                <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                <text
                  x={padL - 6}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="9"
                  fill="#64748B"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {(maxKw * f).toFixed(1)}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#rtFill)" />}
          {linePath && <path d={linePath} fill="none" stroke="#059669" strokeWidth="2" />}

          {latest && history.length > 0 && (
            <circle
              cx={mapX(history.length - 1)}
              cy={mapY(latest.acPowerKw)}
              r="3.5"
              fill="#059669"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
          )}

          {history.length > 1 && (
            <>
              <text
                x={padL}
                y={H - 5}
                fontSize="9"
                fill="#64748B"
                fontFamily="IBM Plex Mono, monospace"
              >
                {history[0].timestampLabel}
              </text>
              <text
                x={W - padR}
                y={H - 5}
                textAnchor="end"
                fontSize="9"
                fill="#64748B"
                fontFamily="IBM Plex Mono, monospace"
              >
                {latest.timestampLabel}
              </text>
            </>
          )}
        </svg>
      </div>
    </section>
  );
};
