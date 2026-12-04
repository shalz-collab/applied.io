import React, { useEffect, useState } from 'react';
import { Clock, Eye, EyeOff, Minimize2, Pause, Play } from 'lucide-react';
import {
  InstantSolarState,
  MicrogridHour,
  SolarParams,
  dayOfYearToLabel,
  formatTimeWithSeconds,
} from '../math/solarEngine';
import { RealisticSolarCanvas } from './RealisticSolarCanvas';

interface FullscreenTheatreModalProps {
  isOpen: boolean;
  params: SolarParams;
  instant: InstantSolarState;
  microgridHour: MicrogridHour;
  isRealTime: boolean;
  isPlaying: boolean;
  playbackSpeed: number;
  onClose: () => void;
  onEnableRealTime: () => void;
  onTogglePlay: () => void;
  onChangeSpeed: (speed: number) => void;
  onUpdateParam: <K extends keyof SolarParams>(key: K, value: SolarParams[K]) => void;
}

export const FullscreenTheatreModal: React.FC<FullscreenTheatreModalProps> = ({
  isOpen,
  params,
  instant,
  microgridHour,
  isRealTime,
  isPlaying,
  playbackSpeed,
  onClose,
  onEnableRealTime,
  onTogglePlay,
  onChangeSpeed,
  onUpdateParam,
}) => {
  const [showVectors, setShowVectors] = useState(true);

  useEffect(() => {
    if (!isOpen) return;

    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch {
      // Ignore iframe permission restrictions
    }

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      window.removeEventListener('keydown', handleKey);
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      } catch {
        // Ignore
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 w-screen h-screen bg-slate-950 flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Full-Screen Realistic Solar Simulation"
    >
      {/* Fullscreen Animated Canvas */}
      <div className="relative flex-1 w-full h-full">
        <RealisticSolarCanvas
          params={params}
          instant={instant}
          microgridHour={microgridHour}
          showVectors={showVectors}
          fullscreen
          isRealTime={isRealTime}
        />

        {/* Top-Right Live Telemetry & Exit Controls */}
        <div className="absolute top-4 right-4 flex flex-wrap items-center justify-end gap-3">
          <div className="hidden sm:flex items-center gap-4 bg-slate-950/75 backdrop-blur-md text-slate-100 border border-white/15 rounded-xl px-4 py-2.5 text-xs font-mono-num">
            <div>
              <span className="text-slate-400 mr-1.5">Altitude α</span>
              <span className="font-semibold text-amber-300">{instant.solarAltitudeDeg.toFixed(1)}°</span>
            </div>
            <div>
              <span className="text-slate-400 mr-1.5">G_POA</span>
              <span className="font-semibold text-sky-300">{instant.poaTotalWm2.toFixed(0)} W/m²</span>
            </div>
            <div>
              <span className="text-slate-400 mr-1.5">Output</span>
              <span className="font-semibold text-emerald-300">{instant.acPowerKw.toFixed(2)} kW</span>
            </div>
            <div>
              <span className="text-slate-400 mr-1.5">Cell Temp</span>
              <span className="font-semibold text-white">{instant.cellTempC.toFixed(1)} °C</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowVectors((v) => !v)}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-slate-100 bg-slate-950/75 backdrop-blur-md border border-white/15 rounded-xl hover:bg-slate-900 transition-colors whitespace-nowrap"
          >
            {showVectors ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showVectors ? 'Hide Vectors' : 'Show Vectors'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-semibold text-slate-950 bg-white rounded-xl hover:bg-slate-100 shadow-sm transition-colors whitespace-nowrap"
          >
            <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exit Fullscreen</span>
          </button>
        </div>

        {/* Bottom Interactive Control Dock */}
        <div className="absolute bottom-4 inset-x-4 max-w-6xl mx-auto bg-slate-950/80 backdrop-blur-md border border-white/15 rounded-2xl p-4 text-slate-100 flex flex-col lg:flex-row lg:items-center gap-4">
          {/* Real-Time / Play / Speed */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onEnableRealTime}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                isRealTime
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-white/10 text-slate-100 hover:bg-white/20'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{isRealTime ? 'Real-Time Active' : 'Real Time'}</span>
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                isPlaying && !isRealTime
                  ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
              }`}
            >
              {isPlaying && !isRealTime ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying && !isRealTime ? 'Pause' : 'Time-Lapse'}</span>
            </button>

            <div className="flex items-center gap-1 p-1 bg-white/10 rounded-lg">
              {[1, 2, 4].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onChangeSpeed(spd)}
                  className={`px-2 py-1 text-xs font-mono-num font-medium rounded-md transition-colors ${
                    playbackSpeed === spd && !isRealTime ? 'bg-white text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Sliders inside Fullscreen */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <label htmlFor="fs-time" className="text-slate-300">
                  Clock ({dayOfYearToLabel(params.dayOfYear)})
                </label>
                <span className="font-mono-num font-semibold text-amber-300">
                  {formatTimeWithSeconds(params.timeOfDay)}
                </span>
              </div>
              <input
                id="fs-time"
                type="range"
                min={0}
                max={23.98}
                step={0.02}
                value={params.timeOfDay}
                onChange={(e) => onUpdateParam('timeOfDay', parseFloat(e.target.value))}
                className="math-slider w-full"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <label htmlFor="fs-tilt" className="text-slate-300">Panel Tilt (β)</label>
                <span className="font-mono-num font-semibold text-sky-300">{params.panelTilt}°</span>
              </div>
              <input
                id="fs-tilt"
                type="range"
                min={0}
                max={75}
                step={1}
                value={params.panelTilt}
                onChange={(e) => onUpdateParam('panelTilt', parseFloat(e.target.value))}
                className="math-slider w-full"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <label htmlFor="fs-cloud" className="text-slate-300">Cloud Cover</label>
                <span className="font-mono-num font-semibold text-white">
                  {Math.round(params.cloudFactor * 100)}%
                </span>
              </div>
              <input
                id="fs-cloud"
                type="range"
                min={0}
                max={0.7}
                step={0.05}
                value={params.cloudFactor}
                onChange={(e) => onUpdateParam('cloudFactor', parseFloat(e.target.value))}
                className="math-slider w-full"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
