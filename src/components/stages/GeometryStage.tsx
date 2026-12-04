import React from 'react';
import { Maximize2 } from 'lucide-react';
import {
  InstantSolarState,
  MicrogridHour,
  SolarParams,
} from '../../math/solarEngine';
import { RealisticSolarCanvas } from '../RealisticSolarCanvas';

interface GeometryStageProps {
  params: SolarParams;
  instant: InstantSolarState;
  microgridHour: MicrogridHour;
  isRealTime: boolean;
  onOpenFullscreen: () => void;
}

export const GeometryStage: React.FC<GeometryStageProps> = ({
  params,
  instant,
  microgridHour,
  isRealTime,
  onOpenFullscreen,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-display font-semibold text-slate-900">
            01. Solar Geometry & Realistic Atmospheric Stage
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Real-time sky scattering, drifting clouds, cast ground shadows, and dot-product incidence vectors (S · N).
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenFullscreen}
          className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[38px] text-xs font-semibold text-slate-900 bg-amber-100 border border-amber-300 rounded-lg hover:bg-amber-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600"
        >
          <Maximize2 className="w-3.5 h-3.5 text-amber-800" aria-hidden="true" />
          <span>Full-Screen Animation</span>
        </button>
      </div>

      {/* Realistic Animated Canvas Stage */}
      <div className="relative w-full h-[360px] sm:h-[400px] rounded-xl overflow-hidden border border-slate-200 bg-slate-950">
        <RealisticSolarCanvas
          params={params}
          instant={instant}
          microgridHour={microgridHour}
          showVectors
          isRealTime={isRealTime}
        />
      </div>

      {/* Sub-metrics breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <div className="text-[11px] font-medium text-slate-500">Solar Declination (δ)</div>
          <div className="font-mono-num text-sm font-semibold text-slate-900 mt-0.5">
            {instant.declinationDeg.toFixed(2)}°
          </div>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <div className="text-[11px] font-medium text-slate-500">Hour Angle (ω)</div>
          <div className="font-mono-num text-sm font-semibold text-slate-900 mt-0.5">
            {instant.hourAngleDeg.toFixed(1)}°
          </div>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <div className="text-[11px] font-medium text-slate-500">Air Mass (AM)</div>
          <div className="font-mono-num text-sm font-semibold text-slate-900 mt-0.5">
            {instant.solarAltitudeDeg > 1 ? instant.airMass.toFixed(2) : '—'}
          </div>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
          <div className="text-[11px] font-medium text-slate-500">Beam on Tilt (G_b)</div>
          <div className="font-mono-num text-sm font-semibold text-amber-700 mt-0.5">
            {instant.poaBeamWm2.toFixed(0)} W/m²
          </div>
        </div>
      </div>
    </div>
  );
};
