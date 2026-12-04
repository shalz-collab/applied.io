import React from 'react';
import { Sparkles } from 'lucide-react';
import {
  InstantSolarState,
  IntegrationMethod,
  IntegrationResult,
  MicrogridSummary,
  ModuleId,
  RegressionResult,
  SolarParams,
  dayOfYearToLabel,
} from '../math/solarEngine';

interface ControlDeckProps {
  activeModule: ModuleId;
  params: SolarParams;
  instant: InstantSolarState;
  integration: IntegrationResult;
  regression: RegressionResult;
  microgrid: MicrogridSummary;
  optimalTilt: { optimalTiltDeg: number; maxYieldKwh: number; analyticalApproxDeg: number };
  onUpdateParam: <K extends keyof SolarParams>(key: K, value: SolarParams[K]) => void;
  onApplyOptimalTilt: () => void;
}

interface SliderRowProps {
  id: string;
  label: string;
  valueDisplay: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (val: number) => void;
  hint?: string;
}

const SliderRow: React.FC<SliderRowProps> = ({
  id,
  label,
  valueDisplay,
  min,
  max,
  step,
  value,
  onChange,
  hint,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between gap-2">
      <label htmlFor={id} className="text-xs font-medium text-slate-700">
        {label}
      </label>
      <span className="font-mono-num text-xs font-semibold text-slate-950">
        {valueDisplay}
      </span>
    </div>
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="math-slider w-full"
    />
    {hint && <p className="text-[11px] text-slate-500 leading-snug">{hint}</p>}
  </div>
);

export const ControlDeck: React.FC<ControlDeckProps> = ({
  activeModule,
  params,
  instant,
  integration,
  regression,
  microgrid,
  optimalTilt,
  onUpdateParam,
  onApplyOptimalTilt,
}) => {
  return (
    <aside className="space-y-4">
      {/* Parameter Controls Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="text-sm font-display font-semibold text-slate-900">
            Model Parameters
          </h2>
          <span className="text-xs text-slate-500 font-mono-num">
            {params.arrayCapacityKw} kWp Array
          </span>
        </div>

        {/* Module-relevant controls */}
        {activeModule === 'geometry' && (
          <div className="space-y-4">
            <SliderRow
              id="ctrl-tilt"
              label="Panel Tilt Angle (β)"
              valueDisplay={`${params.panelTilt.toFixed(0)}°`}
              min={0}
              max={75}
              step={1}
              value={params.panelTilt}
              onChange={(v) => onUpdateParam('panelTilt', v)}
              hint={`Optimal daily tilt: ${optimalTilt.optimalTiltDeg}° (analytical ≈ |φ − δ| = ${optimalTilt.analyticalApproxDeg}°)`}
            />

            <button
              type="button"
              onClick={onApplyOptimalTilt}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[40px] text-xs font-semibold text-sky-900 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <Sparkles className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
              <span>Set Optimal Tilt ({optimalTilt.optimalTiltDeg}°)</span>
            </button>

            <SliderRow
              id="ctrl-lat"
              label="Site Latitude (φ)"
              valueDisplay={`${params.latitude.toFixed(1)}°`}
              min={-55}
              max={60}
              step={0.5}
              value={params.latitude}
              onChange={(v) => onUpdateParam('latitude', v)}
            />

            <SliderRow
              id="ctrl-day"
              label="Day of Year (n)"
              valueDisplay={`Day ${params.dayOfYear} (${dayOfYearToLabel(params.dayOfYear)})`}
              min={1}
              max={365}
              step={1}
              value={params.dayOfYear}
              onChange={(v) => onUpdateParam('dayOfYear', v)}
            />

            <div className="grid grid-cols-3 gap-1.5 pt-1">
              {[
                { label: 'Equinox', day: 80 },
                { label: 'Jun Solstice', day: 172 },
                { label: 'Dec Solstice', day: 355 },
              ].map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => onUpdateParam('dayOfYear', s.day)}
                  className={`px-2 py-1.5 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap ${
                    Math.abs(params.dayOfYear - s.day) <= 2
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <SliderRow
              id="ctrl-azimuth"
              label="Panel Azimuth (γₚ)"
              valueDisplay={`${params.panelAzimuth > 0 ? '+' : ''}${params.panelAzimuth}°`}
              min={-90}
              max={90}
              step={5}
              value={params.panelAzimuth}
              onChange={(v) => onUpdateParam('panelAzimuth', v)}
              hint="0° faces South · −90° East · +90° West"
            />
          </div>
        )}

        {activeModule === 'integration' && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-700">
                Numerical Quadrature Rule
              </span>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: 'left', label: 'Left Riemann' },
                    { id: 'midpoint', label: 'Midpoint' },
                    { id: 'trapezoid', label: 'Trapezoidal' },
                    { id: 'simpson', label: "Simpson's 1/3" },
                  ] as Array<{ id: IntegrationMethod; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onUpdateParam('integrationMethod', m.id)}
                    className={`px-2.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      params.integrationMethod === m.id
                        ? 'bg-white text-slate-950 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <SliderRow
              id="ctrl-intervals"
              label="Sub-intervals (N)"
              valueDisplay={`${params.intervalsN} bins (Δt = ${integration.stepSizeHours.toFixed(2)} h)`}
              min={4}
              max={48}
              step={2}
              value={params.intervalsN}
              onChange={(v) => onUpdateParam('intervalsN', v)}
              hint="Increase N to observe error convergence toward 0%"
            />

            <SliderRow
              id="ctrl-cloud"
              label="Cloud Transience Perturbation"
              valueDisplay={`${Math.round(params.cloudFactor * 100)}%`}
              min={0}
              max={0.7}
              step={0.05}
              value={params.cloudFactor}
              onChange={(v) => onUpdateParam('cloudFactor', v)}
              hint="Adds Fourier harmonic cloud waves to test non-smooth curves"
            />

            <SliderRow
              id="ctrl-cap-int"
              label="Installed Array Capacity"
              valueDisplay={`${params.arrayCapacityKw} kWp`}
              min={2}
              max={40}
              step={1}
              value={params.arrayCapacityKw}
              onChange={(v) => onUpdateParam('arrayCapacityKw', v)}
            />
          </div>
        )}

        {activeModule === 'analytics' && (
          <div className="space-y-4">
            <SliderRow
              id="ctrl-ambient"
              label="Ambient Air Temperature (T_amb)"
              valueDisplay={`${params.ambientTempC.toFixed(0)} °C`}
              min={5}
              max={45}
              step={1}
              value={params.ambientTempC}
              onChange={(v) => onUpdateParam('ambientTempC', v)}
              hint={`Current cell temp T_cell = ${instant.cellTempC.toFixed(1)} °C`}
            />

            <SliderRow
              id="ctrl-gamma"
              label="Thermal Derating Coeff (γ_T)"
              valueDisplay={`−${params.tempCoeffPct.toFixed(2)} %/°C`}
              min={0.2}
              max={0.55}
              step={0.01}
              value={params.tempCoeffPct}
              onChange={(v) => onUpdateParam('tempCoeffPct', v)}
              hint="Typical Silicon: −0.40 %/°C · Thin-film: −0.25 %/°C"
            />

            <SliderRow
              id="ctrl-cap-an"
              label="Installed Array Capacity"
              valueDisplay={`${params.arrayCapacityKw} kWp`}
              min={2}
              max={40}
              step={1}
              value={params.arrayCapacityKw}
              onChange={(v) => onUpdateParam('arrayCapacityKw', v)}
            />

            <SliderRow
              id="ctrl-cloud-an"
              label="Atmospheric Cloud Factor"
              valueDisplay={`${Math.round(params.cloudFactor * 100)}%`}
              min={0}
              max={0.7}
              step={0.05}
              value={params.cloudFactor}
              onChange={(v) => onUpdateParam('cloudFactor', v)}
            />
          </div>
        )}

        {(activeModule === 'microgrid' || activeModule === 'exercises') && (
          <div className="space-y-4">
            <SliderRow
              id="ctrl-bat"
              label="Battery Storage Capacity (E_max)"
              valueDisplay={`${params.batteryCapacityKwh.toFixed(0)} kWh`}
              min={5}
              max={80}
              step={5}
              value={params.batteryCapacityKwh}
              onChange={(v) => onUpdateParam('batteryCapacityKwh', v)}
              hint="Usable SoC constrained between 15% and 95%"
            />

            <SliderRow
              id="ctrl-load"
              label="Campus Peak Demand"
              valueDisplay={`${params.campusLoadPeakKw.toFixed(1)} kW`}
              min={2}
              max={25}
              step={0.5}
              value={params.campusLoadPeakKw}
              onChange={(v) => onUpdateParam('campusLoadPeakKw', v)}
            />

            <SliderRow
              id="ctrl-cap-mg"
              label="Solar Array Capacity"
              valueDisplay={`${params.arrayCapacityKw} kWp`}
              min={2}
              max={40}
              step={1}
              value={params.arrayCapacityKw}
              onChange={(v) => onUpdateParam('arrayCapacityKw', v)}
            />

            <SliderRow
              id="ctrl-tilt-mg"
              label="Panel Tilt Angle (β)"
              valueDisplay={`${params.panelTilt.toFixed(0)}°`}
              min={0}
              max={75}
              step={1}
              value={params.panelTilt}
              onChange={(v) => onUpdateParam('panelTilt', v)}
            />
          </div>
        )}
      </div>

      {/* Live Substituted Formula Card */}
      <div className="bg-slate-900 text-slate-100 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold tracking-wide text-amber-400">
            Live Mathematical Substitution
          </h3>
          <span className="font-mono-num text-[11px] text-slate-400">
            Real-time
          </span>
        </div>

        {activeModule === 'geometry' && (
          <div className="space-y-2.5 font-mono-num text-xs leading-relaxed">
            <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700/60">
              <div className="text-slate-400 text-[11px]">1. Solar Declination (Cooper)</div>
              <div className="text-slate-100 mt-0.5">
                δ = 23.45°·sin(360/365·({params.dayOfYear} − 81))
              </div>
              <div className="text-amber-300 font-semibold mt-0.5">
                δ = {instant.declinationDeg.toFixed(2)}°
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700/60">
              <div className="text-slate-400 text-[11px]">2. Vector Dot Product (S · N)</div>
              <div className="text-slate-100 mt-0.5">
                cos(θᵢ) = cos({instant.solarAltitudeDeg.toFixed(1)}°)sin({params.panelTilt}°)cos(Δγ) + sin({instant.solarAltitudeDeg.toFixed(1)}°)cos({params.panelTilt}°)
              </div>
              <div className="text-sky-300 font-semibold mt-0.5">
                θᵢ = {instant.incidenceAngleDeg.toFixed(1)}° → cos(θᵢ) = {instant.cosIncidence.toFixed(3)}
              </div>
            </div>
          </div>
        )}

        {activeModule === 'integration' && (
          <div className="space-y-2.5 font-mono-num text-xs leading-relaxed">
            <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700/60">
              <div className="text-slate-400 text-[11px]">1. Definite Integral Window</div>
              <div className="text-slate-100 mt-0.5">
                E = ∫[{integration.sunriseHour.toFixed(1)}h → {integration.sunsetHour.toFixed(1)}h] P_AC(t) dt
              </div>
              <div className="text-sky-300 font-semibold mt-0.5">
                E_exact = {integration.exactKwh.toFixed(3)} kWh
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700/60">
              <div className="text-slate-400 text-[11px]">2. Numerical Approximation (N = {params.intervalsN})</div>
              <div className="text-slate-100 mt-0.5">
                Δt = ({integration.sunsetHour.toFixed(1)} − {integration.sunriseHour.toFixed(1)}) / {params.intervalsN} = {integration.stepSizeHours.toFixed(3)} h
              </div>
              <div className="text-emerald-300 font-semibold mt-0.5">
                E_approx = {integration.approxKwh.toFixed(3)} kWh (|Err| = {integration.relativeErrorPct.toFixed(3)}%)
              </div>
            </div>
          </div>
        )}

        {activeModule === 'analytics' && (
          <div className="space-y-2.5 font-mono-num text-xs leading-relaxed">
            <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700/60">
              <div className="text-slate-400 text-[11px]">1. NOCT Thermal Derating</div>
              <div className="text-slate-100 mt-0.5">
                T_cell = {params.ambientTempC}° + (25/800)·{instant.poaTotalWm2.toFixed(0)} = {instant.cellTempC.toFixed(1)} °C
              </div>
              <div className="text-amber-300 font-semibold mt-0.5">
                η/η_ref = 1 − { (params.tempCoeffPct/100).toFixed(4) }·({instant.cellTempC.toFixed(1)}−25) = {(instant.thermalDeratingFactor * 100).toFixed(1)}%
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700/60">
              <div className="text-slate-400 text-[11px]">2. Least-Squares Linear Fit</div>
              <div className="text-slate-100 mt-0.5">
                P̂ = {regression.slope.toFixed(5)}·G + ({regression.intercept.toFixed(3)})
              </div>
              <div className="text-emerald-300 font-semibold mt-0.5">
                R² = {regression.rSquared.toFixed(4)} · RMSE = {regression.rmseKw.toFixed(3)} kW
              </div>
            </div>
          </div>
        )}

        {(activeModule === 'microgrid' || activeModule === 'exercises') && (
          <div className="space-y-2.5 font-mono-num text-xs leading-relaxed">
            <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700/60">
              <div className="text-slate-400 text-[11px]">1. Battery Energy ODE</div>
              <div className="text-slate-100 mt-0.5">
                dE_bat/dt = 0.94·P_chg − (1/0.94)·P_dis
              </div>
              <div className="text-emerald-300 font-semibold mt-0.5">
                Self-Sufficiency = {microgrid.selfSufficiencyPct.toFixed(1)}%
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700/60">
              <div className="text-slate-400 text-[11px]">2. Carbon & Tariff Objective</div>
              <div className="text-slate-100 mt-0.5">
                ΔCO₂ = 0.82 × {microgrid.totalSolarKwh.toFixed(1)} kWh
              </div>
              <div className="text-amber-300 font-semibold mt-0.5">
                {microgrid.co2AvoidedKg.toFixed(1)} kg CO₂ avoided · ${microgrid.dailySavingsUsd.toFixed(2)} saved
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
