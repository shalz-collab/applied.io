import React from 'react';
import {
  BookOpen,
  Clock,
  LocateFixed,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  SunMedium,
} from 'lucide-react';
import {
  LOCATION_PRESETS,
  SolarParams,
  dayOfYearToLabel,
  formatTimeWithSeconds,
} from '../math/solarEngine';

interface SimulationToolbarProps {
  params: SolarParams;
  isRealTime: boolean;
  isPlaying: boolean;
  playbackSpeed: number;
  onEnableRealTime: () => void;
  onTogglePlay: () => void;
  onChangeSpeed: (speed: number) => void;
  onTimeChange: (time: number) => void;
  onApplyPreset: (presetId: string) => void;
  onUseMyLocation: () => void;
  onReset: () => void;
  onOpenFullscreen: () => void;
  onOpenGuide: () => void;
}

export const SimulationToolbar: React.FC<SimulationToolbarProps> = ({
  params,
  isRealTime,
  isPlaying,
  playbackSpeed,
  onEnableRealTime,
  onTogglePlay,
  onChangeSpeed,
  onTimeChange,
  onApplyPreset,
  onUseMyLocation,
  onReset,
  onOpenFullscreen,
  onOpenGuide,
}) => {
  return (
    <section
      aria-label="Simulation Playback Controls"
      className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3"
    >
      {/* Row 1: Real-Time Clock Mode vs 24h Time-Lapse + Scrubber */}
      <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-3">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 flex-1 min-w-0">
          {/* Live Real-Time Mode Toggle */}
          <button
            type="button"
            onClick={onEnableRealTime}
            className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
              isRealTime
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'bg-emerald-50 text-emerald-900 border border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isRealTime ? 'Live Real-Time (Active)' : 'Sync Real Time'}</span>
          </button>

          {/* 24h Time-Lapse Animation Toggle */}
          <button
            type="button"
            onClick={onTogglePlay}
            className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
              isPlaying && !isRealTime
                ? 'bg-amber-600 text-white hover:bg-amber-700'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            {isPlaying && !isRealTime ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pause Time-Lapse</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Time-Lapse 24h</span>
              </>
            )}
          </button>

          {/* Speed Segmented Selector */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0" role="group" aria-label="Time-Lapse Speed">
            {[1, 2, 4].map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => onChangeSpeed(spd)}
                className={`px-2 py-1 text-xs font-mono-num font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  playbackSpeed === spd && !isRealTime
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          {/* Time of Day Scrubber */}
          <div className="flex items-center gap-3 flex-1 min-w-[200px]">
            <label htmlFor="time-scrubber" className="text-xs font-medium text-slate-600 whitespace-nowrap shrink-0 flex items-center gap-1.5">
              <SunMedium className="w-4 h-4 text-amber-600" aria-hidden="true" />
              <span>Solar Clock</span>
            </label>
            <input
              id="time-scrubber"
              type="range"
              min={0}
              max={23.98}
              step={0.02}
              value={params.timeOfDay}
              onChange={(e) => onTimeChange(parseFloat(e.target.value))}
              className="math-slider w-full"
            />
            <span className="font-mono-num text-xs font-semibold text-slate-900 w-16 text-right shrink-0">
              {formatTimeWithSeconds(params.timeOfDay)}
            </span>
          </div>
        </div>
      </div>

      {/* Row 2: City Presets, GPS, Guide, Fullscreen & Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 mr-1 whitespace-nowrap">
            {dayOfYearToLabel(params.dayOfYear)} · Lat {params.latitude.toFixed(2)}°
          </span>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {LOCATION_PRESETS.map((preset) => {
              const active = Math.abs(params.latitude - preset.latitude) < 0.2;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyPreset(preset.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-950 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onUseMyLocation}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <LocateFixed className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
            <span>My GPS</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600"
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>How to Use</span>
          </button>

          <button
            type="button"
            onClick={onOpenFullscreen}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-semibold text-sky-900 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600"
          >
            <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Full Screen</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </section>
  );
};
