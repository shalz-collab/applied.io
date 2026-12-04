import React from 'react';
import { X, Play, Sliders, Compass, Download } from 'lucide-react';
import { ModuleId } from '../math/solarEngine';

interface HowToUseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJumpToModule: (mod: ModuleId) => void;
}

export const HowToUseModal: React.FC<HowToUseModalProps> = ({
  isOpen,
  onClose,
  onJumpToModule,
}) => {
  if (!isOpen) return null;

  const steps = [
    {
      num: '1',
      title: 'Live Sky & GPS',
      icon: Play,
      body: 'Runs in real time at your local clock. Click Sync GPS or Full Screen.',
    },
    {
      num: '2',
      title: 'Adjust Sliders',
      icon: Sliders,
      body: 'Change Tilt β, Bins N, Cloud %, or Temp in the right deck.',
    },
    {
      num: '3',
      title: 'Switch Modules',
      icon: Compass,
      body: 'Explore Geometry, Integral, Regression, and Microgrid views.',
    },
    {
      num: '4',
      title: 'Export Report',
      icon: Download,
      body: 'Use Lab Exercises to test yourself and Export CSV for data.',
    },
  ];

  const modules: Array<{ id: ModuleId; title: string; formula: string }> = [
    { id: 'geometry', title: '01. Solar Geometry', formula: 'cos(θᵢ) = S · N' },
    { id: 'integration', title: '02. Integral Calculus', formula: 'E = ∫ P_AC(t) dt' },
    { id: 'analytics', title: '03. Regression & Thermal', formula: 'P̂ = m·G + c' },
    { id: 'microgrid', title: '04. Microgrid Dispatch', formula: 'dE_bat/dt = η_c P_c − P_d/η_d' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="How to Use SolarMonitor Lab"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full shadow-xl overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4 flex items-center justify-between gap-4">
          <h2 className="text-base font-display font-bold text-slate-950">
            Quick Guide
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {steps.map((s) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.num}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <Icon className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
                    <span>{s.num}. {s.title}</span>
                  </div>
                  <p className="text-xs text-slate-600">{s.body}</p>
                </div>
              );
            })}
          </div>

          <div className="space-y-2">
            {modules.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onJumpToModule(m.id);
                  onClose();
                }}
                className="w-full text-left bg-white border border-slate-200 hover:border-sky-400 rounded-lg px-3.5 py-2.5 transition-colors flex items-center justify-between gap-3"
              >
                <span className="text-xs font-semibold text-slate-900">{m.title}</span>
                <span className="font-mono-num text-xs text-sky-800">{m.formula}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
