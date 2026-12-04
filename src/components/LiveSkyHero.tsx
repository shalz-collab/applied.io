import React from 'react';
import { LocateFixed, Maximize2, BookOpen } from 'lucide-react';
import {
  InstantSolarState,
  MicrogridHour,
  SolarParams,
  computeEquationOfTimeMin,
  dayOfYearToLabel,
  formatTimeWithSeconds,
} from '../math/solarEngine';
import { RealisticSolarCanvas } from './RealisticSolarCanvas';

interface LiveSkyHeroProps {
  params: SolarParams;
  instant: InstantSolarState;
  microgridHour: MicrogridHour;
  isRealTime: boolean;
  gpsStatus: 'auto' | 'gps' | 'denied';
  weatherSource: 'open-meteo' | 'physics-fallback';
  onRequestGps: () => void;
  onOpenFullscreen: () => void;
  onOpenGuide: () => void;
}

export const LiveSkyHero: React.FC<LiveSkyHeroProps> = ({
  params,
  instant,
  microgridHour,
  isRealTime,
  gpsStatus,
  weatherSource,
  onRequestGps,
  onOpenFullscreen,
  onOpenGuide,
}) => {
  const eotMin = computeEquationOfTimeMin(params.dayOfYear);

  return (
    <section
      id="live-sky"
      aria-label="Live Sky Solar Monitoring Observatory"
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs"
    >
      {/* Compact Header Row */}
      <div className="px-6 py-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 max-w-3xl">
          <p className="text-xs font-mono-num text-slate-500">
            {params.locationName} ({params.latitude.toFixed(2)}°, {params.longitude.toFixed(2)}°) ·{' '}
            {dayOfYearToLabel(params.dayOfYear)} · {formatTimeWithSeconds(params.timeOfDay)}
          </p>
          <h1 className="text-xl sm:text-3xl font-display font-bold tracking-tight text-slate-950 text-balance leading-tight">
            An Intelligent Solar Energy Monitoring and Performance Analytics Platform for Sustainable Energy Management
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRequestGps}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap"
          >
            <LocateFixed className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
            <span>{gpsStatus === 'gps' ? 'GPS Synced' : 'Sync GPS'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenFullscreen}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Maximize2 className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <span>Full Screen</span>
          </button>

          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>How to Use</span>
          </button>
        </div>
      </div>

      {/* Panoramic Live Sky Canvas */}
      <div className="relative w-full h-[350px] sm:h-[420px] bg-slate-950">
        <RealisticSolarCanvas
          params={params}
          instant={instant}
          microgridHour={microgridHour}
          showVectors
          isRealTime={isRealTime}
        />
      </div>

      {/* Concise Live Sky & Astronomy Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-slate-50/70 text-xs">
        <div className="p-3">
          <div className="text-slate-500">Sky Weather</div>
          <div className="font-mono-num font-semibold text-slate-900 mt-0.5">
            {params.ambientTempC.toFixed(0)}°C · {Math.round(params.cloudFactor * 100)}% Cloud
          </div>
        </div>
        <div className="p-3">
          <div className="text-slate-500">Eq. of Time (EoT)</div>
          <div className="font-mono-num font-semibold text-slate-900 mt-0.5">
            {eotMin >= 0 ? '+' : ''}{eotMin.toFixed(2)} min
          </div>
        </div>
        <div className="p-3">
          <div className="text-slate-500">Solar Altitude (α)</div>
          <div className="font-mono-num font-semibold text-amber-700 mt-0.5">
            {instant.solarAltitudeDeg.toFixed(2)}°
          </div>
        </div>
        <div className="p-3">
          <div className="text-slate-500">Incidence cos(θᵢ)</div>
          <div className="font-mono-num font-semibold text-sky-700 mt-0.5">
            {instant.cosIncidence.toFixed(4)}
          </div>
        </div>
        <div className="p-3 col-span-2 sm:col-span-1">
          <div className="text-slate-500">Telemetry Source</div>
          <div className="font-mono-num font-semibold text-emerald-700 mt-0.5">
            {weatherSource === 'open-meteo' ? 'Open-Meteo Live' : 'Physics Model'}
          </div>
        </div>
      </div>
    </section>
  );
};
