import React from 'react';
import { Download } from 'lucide-react';
import { ModuleId } from '../math/solarEngine';

interface TopBarProps {
  activeModule: ModuleId;
  onSelectModule: (mod: ModuleId) => void;
  onJumpToSection: (sectionId: string, mod?: ModuleId) => void;
  onExportCsv: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeModule,
  onSelectModule,
  onJumpToSection,
  onExportCsv,
}) => {
  const navLinks: Array<{ label: string; sectionId: string; mod?: ModuleId }> = [
    { label: 'Live Sky', sectionId: 'live-sky' },
    { label: 'Monitoring', sectionId: 'monitoring' },
    { label: 'Workbench', sectionId: 'workbench', mod: 'geometry' },
    { label: 'Project Use', sectionId: 'purpose' },
    { label: 'Formulas', sectionId: 'math-methods' },
  ];

  return (
    <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onJumpToSection('live-sky')}
          className="text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 rounded"
        >
          SolarMonitor Lab
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-6">
          {navLinks.map((item) => {
            const isActive = item.mod ? activeModule === item.mod : false;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onJumpToSection(item.sectionId, item.mod)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 rounded ${
                  isActive
                    ? 'text-slate-950 font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[13px] h-0.5 bg-amber-600 rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Mobile section quick bar */}
      <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-2 overflow-x-auto">
        {navLinks.map((item) => {
          const isActive = item.mod ? activeModule === item.mod : false;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onJumpToSection(item.sectionId, item.mod)}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            onSelectModule('geometry');
            onJumpToSection('workbench', 'geometry');
          }}
          className="px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md whitespace-nowrap shrink-0 text-slate-600 hover:bg-slate-100"
        >
          Geometry
        </button>
      </div>
    </header>
  );
};
