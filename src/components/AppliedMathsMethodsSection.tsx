import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  InstantSolarState,
  IntegrationResult,
  MicrogridSummary,
  ModuleId,
  RegressionResult,
  SolarParams,
  computeEquationOfTimeMin,
} from '../math/solarEngine';

interface AppliedMathsMethodsSectionProps {
  params: SolarParams;
  instant: InstantSolarState;
  integration: IntegrationResult;
  regression: RegressionResult;
  microgrid: MicrogridSummary;
  onSelectModuleAndScroll: (mod: ModuleId) => void;
}

export const AppliedMathsMethodsSection: React.FC<AppliedMathsMethodsSectionProps> = ({
  params,
  instant,
  integration,
  regression,
  microgrid,
  onSelectModuleAndScroll,
}) => {
  const eotMin = computeEquationOfTimeMin(params.dayOfYear);

  const methods: Array<{
    id: ModuleId;
    num: string;
    title: string;
    use: string;
    equations: string[];
    liveOutput: string;
  }> = [
    {
      id: 'geometry',
      num: '01',
      title: 'Solar Geometry & Vector Dot Product',
      use: 'Use: Aligns solar panels to capture maximum direct sunlight.',
      equations: [
        'δ(n) = 23.45° · sin((360/365)(n − 81))',
        'sin(α) = sin(φ)sin(δ) + cos(φ)cos(δ)cos(ω)',
        'cos(θᵢ) = S · N = cos(α)sin(β)cos(γₛ−γₚ) + sin(α)cos(β)',
      ],
      liveOutput: `δ=${instant.declinationDeg.toFixed(1)}° · EoT=${eotMin.toFixed(1)}m · cos(θᵢ)=${instant.cosIncidence.toFixed(3)}`,
    },
    {
      id: 'integration',
      num: '02',
      title: 'Numerical Integration & Derivative',
      use: 'Use: Converts instantaneous sensor kW into total daily kWh yield.',
      equations: [
        'E = ∫[t_sr → t_ss] P_AC(t) dt  [kWh]',
        "Simpson's 1/3: (Δt/3)·[P₀ + 4P₁ + 2P₂ + … + Pₙ]",
        'dP/dt ≈ [P(t+h) − P(t−h)] / (2h)',
      ],
      liveOutput: `Exact=${integration.exactKwh.toFixed(2)} kWh · Err=${integration.relativeErrorPct.toFixed(2)}%`,
    },
    {
      id: 'analytics',
      num: '03',
      title: 'Thermal Model & OLS Regression',
      use: 'Use: Monitors heat-related power drops and detects panel faults.',
      equations: [
        'T_cell = T_amb + ((NOCT − 20)/800)·G_POA',
        'η(T) = η_ref·[1 − γ_T(T_cell − 25°C)]',
        'm = Σ(Gᵢ−Ḡ)(Pᵢ−P̄) / Σ(Gᵢ−Ḡ)²,  R² = 1 − SS_res/SS_tot',
      ],
      liveOutput: `T_cell=${instant.cellTempC.toFixed(1)}°C · R²=${regression.rSquared.toFixed(4)} · PR=${regression.meanPrPct.toFixed(1)}%`,
    },
    {
      id: 'microgrid',
      num: '04',
      title: 'Storage ODE & Microgrid Optimization',
      use: 'Use: Optimizes battery charging to cut peak utility bills and CO₂.',
      equations: [
        'dE_bat/dt = η_c·P_chg(t) − (1/η_d)·P_dis(t)',
        '0.15·E_max ≤ E_bat(t) ≤ 0.95·E_max',
        'ΔCO₂ = 0.82 kg/kWh × ∫ P_solar(t) dt',
      ],
      liveOutput: `Self=${microgrid.selfSufficiencyPct.toFixed(1)}% · Saved $${microgrid.dailySavingsUsd.toFixed(2)} · ${microgrid.co2AvoidedKg.toFixed(1)} kg CO₂`,
    },
  ];

  return (
    <section
      id="math-methods"
      aria-label="Applied Mathematics Formulas"
      className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <h2 className="text-lg font-display font-bold text-slate-950">
          Applied Mathematics Formulas
        </h2>
        <span className="font-mono-num text-xs text-slate-500">
          Live Coupled Equations
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {methods.map((m) => (
          <article
            key={m.id}
            className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3 bg-slate-50/40"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-display font-bold text-slate-900">
                  <span className="font-mono-num text-amber-700 mr-1.5">{m.num}.</span>
                  {m.title}
                </h3>
                <button
                  type="button"
                  onClick={() => onSelectModuleAndScroll(m.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0"
                >
                  <span>Open</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <p className="text-xs font-medium text-slate-700">{m.use}</p>

              <div className="bg-slate-900 text-slate-100 rounded-lg p-3 font-mono-num text-[11px] space-y-1 leading-relaxed">
                {m.equations.map((eq) => (
                  <div key={eq}>{eq}</div>
                ))}
              </div>
            </div>

            <div className="font-mono-num text-[11px] font-semibold text-emerald-800">
              {m.liveOutput}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
