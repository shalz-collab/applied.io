import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, Printer, XCircle } from 'lucide-react';
import {
  InstantSolarState,
  IntegrationResult,
  MicrogridSummary,
  RegressionResult,
  SolarParams,
} from '../../math/solarEngine';

interface ExercisesStageProps {
  params: SolarParams;
  instant: InstantSolarState;
  integration: IntegrationResult;
  regression: RegressionResult;
  microgrid: MicrogridSummary;
  optimalTilt: { optimalTiltDeg: number; maxYieldKwh: number; analyticalApproxDeg: number };
}

interface QuestionItem {
  id: string;
  topic: string;
  prompt: string;
  options: string[];
  correctIdx: number;
  explanation: string;
}

const QUESTIONS: QuestionItem[] = [
  {
    id: 'q1',
    topic: 'Solar Geometry',
    prompt:
      'According to Cooper’s equation δ = 23.45°·sin(360/365·(n − 81)), what is the approximate optimal fixed tilt β* at solar noon on an equinox (n = 81) for a city at latitude φ = 30°N?',
    options: ['0° (flat horizontal)', '23.45°', '30° (equal to latitude φ)', '60°'],
    correctIdx: 2,
    explanation:
      'On an equinox (n = 81), declination δ = 0°. The optimal tilt β* ≈ |φ − δ| = |30° − 0°| = 30°, making sunbeams perpendicular to the array at solar noon (θᵢ = 0°, cos θᵢ = 1).',
  },
  {
    id: 'q2',
    topic: 'Numerical Integration',
    prompt:
      'When approximating daily solar energy E = ∫ P(t) dt over a smooth bell-shaped clear-sky curve, why does Simpson’s 1/3 Rule outperform Left Riemann Sums at the same step count N?',
    options: [
      'It ignores nighttime zero values',
      'It fits quadratic parabolas with O(Δt⁴) error instead of step rectangles with O(Δt) error',
      'It multiplies irradiance by ambient temperature',
      'It uses a smaller array capacity kWp',
    ],
    correctIdx: 1,
    explanation:
      'Left Riemann sums have first-order error O(Δt), whereas Simpson’s 1/3 rule interpolates quadratic arcs through triplets of points, achieving fourth-order accuracy O(Δt⁴).',
  },
  {
    id: 'q3',
    topic: 'Thermal Derating',
    prompt:
      'If a silicon PV module (γ_T = −0.40%/°C) heats up to T_cell = 55°C above its 25°C STC reference, what happens to its efficiency factor η(T)/η_ref?',
    options: [
      'Increases by +12%',
      'Remains 100% unchanged',
      'Drops by 12% to 88%',
      'Drops by 30% to 70%',
    ],
    correctIdx: 2,
    explanation:
      'Using ΔT = 55 − 25 = 30°C, the linear thermal derating is 1 − 0.004 × 30 = 1 − 0.12 = 0.88 (88%).',
  },
  {
    id: 'q4',
    topic: 'Sustainable Optimization',
    prompt:
      'In the microgrid ODE dE_bat/dt = η_c·P_chg − (1/η_d)·P_dis, why is solar surplus routed to the battery before exporting to the grid?',
    options: [
      'To maximize self-consumption and displace higher peak grid tariffs & CO₂ emissions',
      'Because grid feed-in increases panel temperature',
      'Because inverters cannot operate above 50% load',
      'To reduce the number of numerical integration bins N',
    ],
    correctIdx: 0,
    explanation:
      'Storing daytime solar surplus in the battery avoids importing expensive peak evening electricity ($0.28/kWh) and maximizes clean energy self-sufficiency.',
  },
];

export const ExercisesStage: React.FC<ExercisesStageProps> = ({
  params,
  instant,
  integration,
  regression,
  microgrid,
  optimalTilt,
}) => {
  const [selected, setSelected] = useState<Record<string, number>>({});

  const answeredCount = Object.keys(selected).length;
  const correctCount = QUESTIONS.filter((q) => selected[q.id] === q.correctIdx).length;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-display font-semibold text-slate-900">
            05. Student Lab Verification & Applied Maths Exercises
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Test your mathematical intuition and print a live summary report of your current simulation parameters.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono-num text-xs font-semibold text-slate-700">
            Score: {correctCount} / {QUESTIONS.length} ({answeredCount} answered)
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-2 px-3.5 py-2 min-h-[38px] text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print Lab Report</span>
          </button>
        </div>
      </div>

      {/* Live Experiment Verification Check */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
          <HelpCircle className="w-4 h-4 text-sky-700" aria-hidden="true" />
          <span>Interactive Lab Goal: Tilt Optimization Check</span>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          For your current latitude (<span className="font-mono-num font-semibold">{params.latitude.toFixed(1)}°</span>) and day of year (<span className="font-mono-num font-semibold">Day {params.dayOfYear}</span>), the numerical optimal tilt is <span className="font-mono-num font-semibold text-slate-900">{optimalTilt.optimalTiltDeg}°</span>. Your panel tilt is currently set to <span className="font-mono-num font-semibold text-slate-900">{params.panelTilt}°</span>.
        </p>
        <div className="text-xs font-medium flex items-center gap-1.5 pt-1">
          {Math.abs(params.panelTilt - optimalTilt.optimalTiltDeg) <= 3 ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              Optimal Tilt Achieved! Daily yield = {integration.exactKwh.toFixed(2)} kWh/day.
            </span>
          ) : (
            <span className="text-amber-800">
              Adjust Panel Tilt (β) within ±3° of {optimalTilt.optimalTiltDeg}° in the right-hand deck to maximize daily yield ({optimalTilt.maxYieldKwh.toFixed(2)} kWh).
            </span>
          )}
        </div>
      </div>

      {/* Interactive Concept Questions */}
      <div className="space-y-4">
        {QUESTIONS.map((q, qIdx) => {
          const userChoice = selected[q.id];
          const isAnswered = userChoice !== undefined;
          const isCorrect = userChoice === q.correctIdx;

          return (
            <div key={q.id} className="border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-800">
                  Exercise {qIdx + 1} · {q.topic}
                </span>
                {isAnswered && (
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      isCorrect ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Correct</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Review Solution</span>
                      </>
                    )}
                  </span>
                )}
              </div>

              <p className="text-sm font-medium text-slate-900 leading-snug">{q.prompt}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.options.map((opt, oIdx) => {
                  const chosen = userChoice === oIdx;
                  const rightOption = q.correctIdx === oIdx;
                  let btnStyle =
                    'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300';
                  if (isAnswered) {
                    if (rightOption) {
                      btnStyle = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold';
                    } else if (chosen) {
                      btnStyle = 'bg-rose-50 border-rose-400 text-rose-900';
                    }
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSelected((prev) => ({ ...prev, [q.id]: oIdx }))}
                      className={`text-left px-3.5 py-2.5 min-h-[42px] text-xs rounded-lg border transition-colors ${btnStyle}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-3 leading-relaxed">
                  <strong className="text-slate-900">Mathematical Proof:</strong> {q.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Printable Summary Table of Current Run */}
      <div className="border-t border-slate-200 pt-4">
        <h3 className="text-xs font-semibold text-slate-800 mb-2">
          Current Simulation Lab Summary (Ready for Report Submission)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4 font-medium">Mathematical Quantity</th>
                <th className="py-2 pr-4 font-medium">Symbol</th>
                <th className="py-2 font-medium text-right">Computed Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono-num">
              <tr>
                <td className="py-2 pr-4 font-sans text-slate-700">Solar Declination Angle</td>
                <td className="py-2 pr-4 text-slate-500">δ</td>
                <td className="py-2 text-right font-semibold text-slate-900">{instant.declinationDeg.toFixed(2)}°</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-sans text-slate-700">Instantaneous Incidence Factor</td>
                <td className="py-2 pr-4 text-slate-500">cos(θᵢ)</td>
                <td className="py-2 text-right font-semibold text-slate-900">{instant.cosIncidence.toFixed(4)}</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-sans text-slate-700">Exact Daily Yield Integral</td>
                <td className="py-2 pr-4 text-slate-500">∫ P(t) dt</td>
                <td className="py-2 text-right font-semibold text-slate-900">{integration.exactKwh.toFixed(3)} kWh</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-sans text-slate-700">OLS Regression Goodness-of-Fit</td>
                <td className="py-2 pr-4 text-slate-500">R²</td>
                <td className="py-2 text-right font-semibold text-slate-900">{regression.rSquared.toFixed(4)}</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-sans text-slate-700">Microgrid Self-Sufficiency & CO₂ Offset</td>
                <td className="py-2 pr-4 text-slate-500">η_self / ΔCO₂</td>
                <td className="py-2 text-right font-semibold text-slate-900">
                  {microgrid.selfSufficiencyPct.toFixed(1)}% · {microgrid.co2AvoidedKg.toFixed(1)} kg CO₂
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
