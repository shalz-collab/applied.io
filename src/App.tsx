/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  DEFAULT_PARAMS,
  LOCATION_PRESETS,
  LiveTelemetryPoint,
  ModuleId,
  SolarParams,
  computeInstantSolarState,
  computeMicrogridSchedule,
  computeNumericalIntegration,
  computePerformanceAnalytics,
  fetchLiveWeatherConditions,
  findOptimalTilt,
  formatTimeHours,
  formatTimeWithSeconds,
  getCurrentDayOfYear,
  getDecimalHourFromDate,
} from './math/solarEngine';
import { TopBar } from './components/TopBar';
import { LiveSkyHero } from './components/LiveSkyHero';
import { SolarMonitoringOverview } from './components/SolarMonitoringOverview';
import { SimulationToolbar } from './components/SimulationToolbar';
import { ControlDeck } from './components/ControlDeck';
import { FullscreenTheatreModal } from './components/FullscreenTheatreModal';
import { HowToUseModal } from './components/HowToUseModal';
import { LiveTelemetryStrip } from './components/LiveTelemetryStrip';
import { RealWorldUseSection } from './components/RealWorldUseSection';
import { AppliedMathsMethodsSection } from './components/AppliedMathsMethodsSection';
import { GeometryStage } from './components/stages/GeometryStage';
import { IntegrationStage } from './components/stages/IntegrationStage';
import { AnalyticsStage } from './components/stages/AnalyticsStage';
import { MicrogridStage } from './components/stages/MicrogridStage';
import { ExercisesStage } from './components/stages/ExercisesStage';

const MODULE_TABS: Array<{ id: ModuleId; short: string; label: string }> = [
  { id: 'geometry', short: '01', label: 'Geometry' },
  { id: 'integration', short: '02', label: 'Yield Integral' },
  { id: 'analytics', short: '03', label: 'Regression' },
  { id: 'microgrid', short: '04', label: 'Microgrid' },
  { id: 'exercises', short: '05', label: 'Lab Check' },
];

export default function App() {
  const [activeModule, setActiveModule] = useState<ModuleId>('geometry');
  const [params, setParams] = useState<SolarParams>(DEFAULT_PARAMS);
  const [isRealTime, setIsRealTime] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(2);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(false);
  const [gpsStatus, setGpsStatus] = useState<'auto' | 'gps' | 'denied'>('auto');
  const [weatherSource, setWeatherSource] = useState<'open-meteo' | 'physics-fallback'>('physics-fallback');
  const [telemetryHistory, setTelemetryHistory] = useState<LiveTelemetryPoint[]>(() => {
    const now = new Date();
    const initHour = getDecimalHourFromDate(now);
    const st = computeInstantSolarState(DEFAULT_PARAMS, initHour);
    return [
      {
        timestampLabel: formatTimeWithSeconds(initHour),
        poaWm2: st.poaTotalWm2,
        acPowerKw: st.acPowerKw,
        cellTempC: st.cellTempC,
      },
    ];
  });

  const paramsRef = useRef(params);
  paramsRef.current = params;

  // Auto-fetch live sky weather conditions for the user's detected timezone location on mount
  useEffect(() => {
    let active = true;

    fetchLiveWeatherConditions(DEFAULT_PARAMS.latitude, DEFAULT_PARAMS.longitude).then((snap) => {
      if (!active || !snap) return;
      setWeatherSource(snap.source);
      setParams((prev) => ({
        ...prev,
        ambientTempC: snap.ambientTempC,
        cloudFactor: snap.cloudFactor,
      }));
    });

    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: 'geolocation' as PermissionName })
        .then((perm) => {
          if (perm.state === 'granted') {
            handleUseMyLocation();
          }
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 1 Hz Real-Time Clock Sync & Live Telemetry Waveform Sampler
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = new Date();
      let currentParams = paramsRef.current;

      if (isRealTime) {
        const liveHour = getDecimalHourFromDate(now);
        const liveDay = getCurrentDayOfYear(now);
        currentParams = {
          ...currentParams,
          timeOfDay: liveHour,
          dayOfYear: liveDay,
        };
        setParams((prev) => ({
          ...prev,
          timeOfDay: liveHour,
          dayOfYear: liveDay,
        }));
      }

      const st = computeInstantSolarState(currentParams);
      const sec = now.getSeconds() + now.getMilliseconds() / 1000;
      const microTurbulence = 1 + 0.006 * Math.sin(sec * 1.7);

      setTelemetryHistory((prev) => {
        const next: LiveTelemetryPoint = {
          timestampLabel: formatTimeWithSeconds(currentParams.timeOfDay),
          poaWm2: st.poaTotalWm2 * microTurbulence,
          acPowerKw: st.acPowerKw * microTurbulence,
          cellTempC: st.cellTempC,
        };
        const updated = [...prev, next];
        return updated.length > 36 ? updated.slice(updated.length - 36) : updated;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isRealTime]);

  // Smooth 60fps 24-hour Time-Lapse cycle animation loop
  useEffect(() => {
    if (!isPlaying || isRealTime) return;

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dtSec = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      setParams((prev) => {
        let nextTime = prev.timeOfDay + dtSec * 1.15 * playbackSpeed;
        if (nextTime > 20) {
          nextTime = 5;
        }
        return { ...prev, timeOfDay: nextTime };
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, isRealTime, playbackSpeed]);

  const updateParam = <K extends keyof SolarParams>(key: K, value: SolarParams[K]) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const handleEnableRealTime = () => {
    const now = new Date();
    setIsPlaying(false);
    setIsRealTime(true);
    setParams((prev) => ({
      ...prev,
      timeOfDay: getDecimalHourFromDate(now),
      dayOfYear: getCurrentDayOfYear(now),
    }));
  };

  const handleToggleTimeLapse = () => {
    if (isRealTime) {
      setIsRealTime(false);
      setIsPlaying(true);
      if (params.timeOfDay < 5 || params.timeOfDay > 19.5) {
        updateParam('timeOfDay', 6.5);
      }
    } else {
      setIsPlaying((p) => !p);
    }
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = LOCATION_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setGpsStatus('auto');
    setParams((prev) => ({
      ...prev,
      latitude: preset.latitude,
      longitude: preset.longitude,
      locationName: `${preset.name}, ${preset.country}`,
      ambientTempC: preset.ambientTempC,
      dayOfYear: getCurrentDayOfYear(),
    }));
    fetchLiveWeatherConditions(preset.latitude, preset.longitude).then((snap) => {
      if (!snap) {
        setWeatherSource('physics-fallback');
        return;
      }
      setWeatherSource(snap.source);
      setParams((prev) => ({
        ...prev,
        ambientTempC: snap.ambientTempC,
        cloudFactor: snap.cloudFactor,
      }));
    });
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(2));
        const lon = Number(pos.coords.longitude.toFixed(2));
        setGpsStatus('gps');
        setParams((prev) => ({
          ...prev,
          latitude: Math.max(-55, Math.min(60, lat)),
          longitude: lon,
          locationName: 'Current GPS Location',
          panelTilt: Math.max(5, Math.min(60, Math.round(Math.abs(lat)))),
        }));
        fetchLiveWeatherConditions(lat, lon).then((snap) => {
          if (!snap) return;
          setWeatherSource(snap.source);
          setParams((prev) => ({
            ...prev,
            ambientTempC: snap.ambientTempC,
            cloudFactor: snap.cloudFactor,
          }));
        });
      },
      () => {
        setGpsStatus('denied');
      }
    );
  };

  const handleReset = () => {
    const now = new Date();
    setIsPlaying(false);
    setIsRealTime(true);
    setGpsStatus('auto');
    setParams({
      ...DEFAULT_PARAMS,
      dayOfYear: getCurrentDayOfYear(now),
      timeOfDay: getDecimalHourFromDate(now),
    });
  };

  const scrollToSection = (sectionId: string, mod?: ModuleId) => {
    if (mod) {
      setActiveModule(mod);
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Derived Applied Mathematics computations
  const instant = useMemo(() => computeInstantSolarState(params), [params]);
  const integration = useMemo(() => computeNumericalIntegration(params), [params]);
  const regression = useMemo(() => computePerformanceAnalytics(params), [params]);
  const microgrid = useMemo(() => computeMicrogridSchedule(params), [params]);
  const currentMicrogridHour = microgrid.hourly[Math.min(23, Math.max(0, Math.floor(params.timeOfDay)))];
  const optimalTilt = useMemo(
    () => findOptimalTilt(params),
    [
      params.latitude,
      params.longitude,
      params.dayOfYear,
      params.panelAzimuth,
      params.arrayCapacityKw,
      params.cloudFactor,
      params.ambientTempC,
      params.tempCoeffPct,
    ]
  );

  const handleApplyOptimalTilt = () => {
    updateParam('panelTilt', optimalTilt.optimalTiltDeg);
  };

  const handleExportCsv = () => {
    const headers = [
      'Hour',
      'Solar_Altitude_deg',
      'Incidence_Angle_deg',
      'Cos_Theta_i',
      'G_POA_Wm2',
      'Cell_Temp_C',
      'AC_Power_kW',
      'Campus_Load_kW',
      'Battery_SoC_pct',
      'Grid_Import_kW',
      'Grid_Export_kW',
    ];

    const rows = microgrid.hourly.map((h) => {
      const st = computeInstantSolarState(params, h.hour + 0.5);
      return [
        formatTimeHours(h.hour),
        st.solarAltitudeDeg.toFixed(2),
        st.incidenceAngleDeg.toFixed(2),
        st.cosIncidence.toFixed(4),
        st.poaTotalWm2.toFixed(1),
        st.cellTempC.toFixed(2),
        st.acPowerKw.toFixed(3),
        h.loadKw.toFixed(3),
        h.socPct.toFixed(1),
        h.gridImportKw.toFixed(3),
        h.gridExportKw.toFixed(3),
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `solar_monitoring_day${params.dayOfYear}_lat${params.latitude.toFixed(1)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        onJumpToSection={scrollToSection}
        onExportCsv={handleExportCsv}
      />

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* 1. Live Sky Solar Observatory Hero */}
        <LiveSkyHero
          params={params}
          instant={instant}
          microgridHour={currentMicrogridHour}
          isRealTime={isRealTime}
          gpsStatus={gpsStatus}
          weatherSource={weatherSource}
          onRequestGps={handleUseMyLocation}
          onOpenFullscreen={() => setIsFullscreen(true)}
          onOpenGuide={() => setIsGuideOpen(true)}
        />

        {/* 2. Live Solar Array, Inverter, Thermal & Sustainability Monitoring Cards */}
        <SolarMonitoringOverview
          params={params}
          instant={instant}
          integration={integration}
          regression={regression}
          microgrid={microgrid}
          currentHour={currentMicrogridHour}
        />

        {/* 3. Solar Monitoring & Applied Mathematics Workbench */}
        <section id="workbench" aria-label="Solar Monitoring Workbench" className="space-y-4 scroll-mt-20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-lg font-display font-bold text-slate-950">
              Interactive Solar Analytics Workbench
            </h2>

            <div className="no-print inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
              {MODULE_TABS.map((tab) => {
                const isActive = activeModule === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveModule(tab.id)}
                    className={`px-3 py-2 min-h-[38px] text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 ${
                      isActive
                        ? 'bg-white text-slate-950 font-semibold shadow-sm'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    <span className="font-mono-num text-slate-400 mr-1.5">{tab.short}.</span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <SimulationToolbar
            params={params}
            isRealTime={isRealTime}
            isPlaying={isPlaying}
            playbackSpeed={playbackSpeed}
            onEnableRealTime={handleEnableRealTime}
            onTogglePlay={handleToggleTimeLapse}
            onChangeSpeed={(spd) => {
              setIsRealTime(false);
              setIsPlaying(true);
              setPlaybackSpeed(spd);
            }}
            onTimeChange={(t) => {
              setIsRealTime(false);
              setIsPlaying(false);
              updateParam('timeOfDay', t);
            }}
            onApplyPreset={handleApplyPreset}
            onUseMyLocation={handleUseMyLocation}
            onReset={handleReset}
            onOpenFullscreen={() => setIsFullscreen(true)}
            onOpenGuide={() => setIsGuideOpen(true)}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 min-w-0 space-y-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeModule}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                >
                  {activeModule === 'geometry' && (
                    <GeometryStage
                      params={params}
                      instant={instant}
                      microgridHour={currentMicrogridHour}
                      isRealTime={isRealTime}
                      onOpenFullscreen={() => setIsFullscreen(true)}
                    />
                  )}
                  {activeModule === 'integration' && (
                    <IntegrationStage params={params} integration={integration} />
                  )}
                  {activeModule === 'analytics' && (
                    <AnalyticsStage params={params} instant={instant} regression={regression} />
                  )}
                  {activeModule === 'microgrid' && (
                    <MicrogridStage params={params} microgrid={microgrid} />
                  )}
                  {activeModule === 'exercises' && (
                    <ExercisesStage
                      params={params}
                      instant={instant}
                      integration={integration}
                      regression={regression}
                      microgrid={microgrid}
                      optimalTilt={optimalTilt}
                    />
                  )}
                </motion.div>
              </AnimatePresence>

              <LiveTelemetryStrip
                history={telemetryHistory}
                isRealTime={isRealTime}
                weatherSource={weatherSource}
                arrayCapacityKw={params.arrayCapacityKw}
              />
            </div>

            <div className="lg:col-span-4 min-w-0">
              <ControlDeck
                activeModule={activeModule}
                params={params}
                instant={instant}
                integration={integration}
                regression={regression}
                microgrid={microgrid}
                optimalTilt={optimalTilt}
                onUpdateParam={updateParam}
                onApplyOptimalTilt={handleApplyOptimalTilt}
              />
            </div>
          </div>
        </section>

        {/* 4. What Is the Use of Doing This? */}
        <RealWorldUseSection
          integration={integration}
          regression={regression}
          microgrid={microgrid}
          optimalTiltDeg={optimalTilt.optimalTiltDeg}
        />

        {/* 5. Compact Applied Mathematics Formulas */}
        <AppliedMathsMethodsSection
          params={params}
          instant={instant}
          integration={integration}
          regression={regression}
          microgrid={microgrid}
          onSelectModuleAndScroll={(mod) => scrollToSection('workbench', mod)}
        />
      </main>

      <footer className="no-print border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>SolarMonitor Lab · Sustainable Solar Energy & Applied Mathematics Platform</span>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => scrollToSection('live-sky')} className="hover:text-slate-900">
              Live Sky
            </button>
            <button type="button" onClick={() => scrollToSection('monitoring')} className="hover:text-slate-900">
              Monitoring
            </button>
            <button type="button" onClick={() => scrollToSection('workbench')} className="hover:text-slate-900">
              Workbench
            </button>
            <button type="button" onClick={() => setIsGuideOpen(true)} className="hover:text-slate-900">
              Guide
            </button>
          </div>
        </div>
      </footer>

      <FullscreenTheatreModal
        isOpen={isFullscreen}
        params={params}
        instant={instant}
        microgridHour={currentMicrogridHour}
        isRealTime={isRealTime}
        isPlaying={isPlaying}
        playbackSpeed={playbackSpeed}
        onClose={() => setIsFullscreen(false)}
        onEnableRealTime={handleEnableRealTime}
        onTogglePlay={handleToggleTimeLapse}
        onChangeSpeed={(spd) => {
          setIsRealTime(false);
          setIsPlaying(true);
          setPlaybackSpeed(spd);
        }}
        onUpdateParam={(key, val) => {
          if (key === 'timeOfDay') {
            setIsRealTime(false);
            setIsPlaying(false);
          }
          updateParam(key, val);
        }}
      />

      <HowToUseModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        onJumpToModule={(mod) => scrollToSection('workbench', mod)}
      />
    </div>
  );
}
