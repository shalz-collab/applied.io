import React from 'react';
import { motion } from 'motion/react';
import { MicrogridSummary, SolarParams, formatTimeHours } from '../../math/solarEngine';

interface MicrogridStageProps {
  params: SolarParams;
  microgrid: MicrogridSummary;
}

export const MicrogridStage: React.FC<MicrogridStageProps> = ({ params, microgrid }) => {
  const currentHrIdx = Math.min(23, Math.max(0, Math.floor(params.timeOfDay)));
  const current = microgrid.hourly[currentHrIdx];

  // SVG 24h energy balance chart geometry
  const W = 680;
  const H = 225;
  const padL = 48;
  const padR = 20;
  const padT = 22;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxKw = Math.max(
    1,
    ...microgrid.hourly.map((h) => Math.max(h.solarKw, h.loadKw))
  ) * 1.15;

  const mapX = (hr: number) => padL + (hr / 23) * plotW;
  const mapY = (kw: number) => padT + plotH - (kw / maxKw) * plotH;
  const mapSocY = (soc: number) => padT + plotH - (soc / 100) * plotH;

  const solarPath = microgrid.hourly
    .map((h, i) => `${i === 0 ? 'M' : 'L'} ${mapX(h.hour).toFixed(1)} ${mapY(h.solarKw).toFixed(1)}`)
    .join(' ');
  const loadPath = microgrid.hourly
    .map((h, i) => `${i === 0 ? 'M' : 'L'} ${mapX(h.hour).toFixed(1)} ${mapY(h.loadKw).toFixed(1)}`)
    .join(' ');
  const socPath = microgrid.hourly
    .map((h, i) => `${i === 0 ? 'M' : 'L'} ${mapX(h.hour).toFixed(1)} ${mapSocY(h.socPct).toFixed(1)}`)
    .join(' ');

  const isCharging = current.batteryChargeKw > 0.05;
  const isDischarging = current.batteryDischargeKw > 0.05;
  const isImporting = current.gridImportKw > 0.05;
  const isExporting = current.gridExportKw > 0.05;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-display font-semibold text-slate-900">
            04. Sustainable Microgrid Dispatch & Storage ODE
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Real-time energy routing between Solar PV, Battery Bank, Campus Load, and Utility Grid at {formatTimeHours(params.timeOfDay)}.
          </p>
        </div>
        <div className="font-mono-num text-xs font-semibold text-emerald-700">
          Self-Sufficiency: {microgrid.selfSufficiencyPct.toFixed(1)}%
        </div>
      </div>

      {/* Animated Power Flow Bus Schematic */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
        <svg
          viewBox="0 0 680 210"
          className="w-full h-auto block"
          role="img"
          aria-label="Animated microgrid power flow diagram"
        >
          {/* Bus Connectors */}
          {/* Solar -> Inverter Hub */}
          <line x1="150" y1="68" x2="295" y2="105" stroke="#D97706" strokeWidth="3" strokeOpacity="0.35" />
          {/* Inverter Hub -> Campus Load */}
          <line x1="385" y1="105" x2="530" y2="68" stroke="#0284C7" strokeWidth="3" strokeOpacity="0.35" />
          {/* Inverter Hub <-> Battery */}
          <line x1="150" y1="158" x2="295" y2="115" stroke="#059669" strokeWidth="3" strokeOpacity="0.35" />
          {/* Inverter Hub <-> Grid */}
          <line x1="385" y1="115" x2="530" y2="158" stroke="#64748B" strokeWidth="3" strokeOpacity="0.35" />

          {/* Animated Power Particles */}
          {current.solarKw > 0.08 &&
            [0, 0.5].map((delay, i) => (
              <motion.circle
                key={`sol-${i}`}
                r="4.5"
                fill="#D97706"
                animate={{ cx: [150, 295], cy: [68, 105] }}
                transition={{ duration: 1.2, repeat: Infinity, delay, ease: 'linear' }}
              />
            ))}

          {current.loadKw > 0.08 &&
            [0, 0.5].map((delay, i) => (
              <motion.circle
                key={`ld-${i}`}
                r="4.5"
                fill="#0284C7"
                animate={{ cx: [385, 530], cy: [105, 68] }}
                transition={{ duration: 1.2, repeat: Infinity, delay, ease: 'linear' }}
              />
            ))}

          {(isCharging || isDischarging) &&
            [0, 0.5].map((delay, i) => (
              <motion.circle
                key={`bat-${i}`}
                r="4.5"
                fill="#059669"
                animate={
                  isCharging
                    ? { cx: [295, 150], cy: [115, 158] }
                    : { cx: [150, 295], cy: [158, 115] }
                }
                transition={{ duration: 1.2, repeat: Infinity, delay, ease: 'linear' }}
              />
            ))}

          {(isImporting || isExporting) &&
            [0, 0.5].map((delay, i) => (
              <motion.circle
                key={`grd-${i}`}
                r="4.5"
                fill={isExporting ? '#059669' : '#DC2626'}
                animate={
                  isExporting
                    ? { cx: [385, 530], cy: [115, 158] }
                    : { cx: [530, 385], cy: [158, 115] }
                }
                transition={{ duration: 1.2, repeat: Infinity, delay, ease: 'linear' }}
              />
            ))}

          {/* Node 1: Solar PV Array */}
          <g transform="translate(20, 26)">
            <rect width="136" height="68" rx="10" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="1.5" />
            <text x="12" y="23" fontSize="11" fontWeight="600" fill="#92400E">Solar PV Array</text>
            <text x="12" y="45" fontSize="16" fontWeight="700" fill="#0F172A" fontFamily="IBM Plex Mono, monospace">
              {current.solarKw.toFixed(2)} kW
            </text>
            <text x="12" y="59" fontSize="10" fill="#64748B">Generating</text>
          </g>

          {/* Center Hub: Smart Energy Router */}
          <g transform="translate(292, 76)">
            <rect width="96" height="62" rx="10" fill="#0F172A" />
            <text x="48" y="25" textAnchor="middle" fontSize="11" fontWeight="600" fill="#F8FAFC">
              Energy Bus
            </text>
            <text x="48" y="45" textAnchor="middle" fontSize="11" fill="#38BDF8" fontFamily="IBM Plex Mono, monospace">
              Net {current.netKw >= 0 ? '+' : ''}{current.netKw.toFixed(1)} kW
            </text>
          </g>

          {/* Node 2: Campus Load */}
          <g transform="translate(524, 26)">
            <rect width="136" height="68" rx="10" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.5" />
            <text x="12" y="23" fontSize="11" fontWeight="600" fill="#075985">Campus Load</text>
            <text x="12" y="45" fontSize="16" fontWeight="700" fill="#0F172A" fontFamily="IBM Plex Mono, monospace">
              {current.loadKw.toFixed(2)} kW
            </text>
            <text x="12" y="59" fontSize="10" fill="#64748B">Tariff ${current.tariffRate.toFixed(2)}/kWh</text>
          </g>

          {/* Node 3: Battery Storage with animated fill */}
          <g transform="translate(20, 122)">
            <rect width="136" height="72" rx="10" fill="#FFFFFF" stroke="#059669" strokeWidth="1.5" />
            <rect
              x="10"
              y="56"
              width="116"
              height="8"
              rx="4"
              fill="#E2E8F0"
            />
            <rect
              x="10"
              y="56"
              width={Math.max(4, (116 * current.socPct) / 100)}
              height="8"
              rx="4"
              fill="#059669"
            />
            <text x="12" y="21" fontSize="11" fontWeight="600" fill="#065F46">
              Battery ({current.socPct.toFixed(0)}% SoC)
            </text>
            <text x="12" y="42" fontSize="15" fontWeight="700" fill="#0F172A" fontFamily="IBM Plex Mono, monospace">
              {isCharging
                ? `+${current.batteryChargeKw.toFixed(2)} kW`
                : isDischarging
                ? `−${current.batteryDischargeKw.toFixed(2)} kW`
                : '0.00 kW'}
            </text>
          </g>

          {/* Node 4: Utility Grid */}
          <g transform="translate(524, 122)">
            <rect width="136" height="72" rx="10" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
            <text x="12" y="21" fontSize="11" fontWeight="600" fill="#334155">Utility Grid</text>
            <text x="12" y="42" fontSize="15" fontWeight="700" fill={isImporting ? '#DC2626' : '#059669'} fontFamily="IBM Plex Mono, monospace">
              {isImporting
                ? `Import ${current.gridImportKw.toFixed(2)}`
                : isExporting
                ? `Export ${current.gridExportKw.toFixed(2)}`
                : 'Balanced 0.0'}
            </text>
            <text x="12" y="59" fontSize="10" fill="#64748B">
              {isImporting ? 'kW drawn from grid' : isExporting ? 'kW fed to grid' : 'Zero grid draw'}
            </text>
          </g>
        </svg>
      </div>

      {/* 24-Hour Generation, Load & SoC Profile */}
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
          <span className="font-semibold text-slate-800">24-Hour Dispatch Profile & State of Charge</span>
          <div className="flex items-center gap-4 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-amber-600 inline-block" /> Solar PV (kW)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-sky-600 inline-block" /> Campus Load (kW)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-emerald-600 inline-block" /> Battery SoC (%)
            </span>
          </div>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block" role="img" aria-label="24-hour microgrid dispatch curve">
          {[0, 0.5, 1].map((f) => {
            const y = padT + plotH * (1 - f);
            return (
              <g key={f}>
                <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#64748B" fontFamily="IBM Plex Mono, monospace">
                  {(maxKw * f).toFixed(1)}
                </text>
              </g>
            );
          })}

          {[0, 4, 8, 12, 16, 20, 23].map((hr) => (
            <text
              key={hr}
              x={mapX(hr)}
              y={padT + plotH + 18}
              textAnchor="middle"
              fontSize="10"
              fill="#64748B"
              fontFamily="IBM Plex Mono, monospace"
            >
              {String(hr).padStart(2, '0')}h
            </text>
          ))}

          <path d={solarPath} fill="none" stroke="#D97706" strokeWidth="2.4" />
          <path d={loadPath} fill="none" stroke="#0284C7" strokeWidth="2" strokeDasharray="5 3" />
          <path d={socPath} fill="none" stroke="#059669" strokeWidth="2" />

          {/* Current Hour Marker */}
          <line
            x1={mapX(currentHrIdx)}
            y1={padT}
            x2={mapX(currentHrIdx)}
            y2={padT + plotH}
            stroke="#0F172A"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />

          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#64748B" strokeWidth="1.5" />
          <line x1={padL} y1={padT + plotH} x2={W - padR} y2={padT + plotH} stroke="#64748B" strokeWidth="1.5" />
        </svg>
      </div>
    </div>
  );
};
