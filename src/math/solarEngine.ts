export type ModuleId = 'geometry' | 'integration' | 'analytics' | 'microgrid' | 'exercises';

export type IntegrationMethod = 'left' | 'midpoint' | 'trapezoid' | 'simpson';

export interface SolarParams {
  latitude: number;         // degrees (-60 to 60)
  longitude: number;        // degrees (-180 to 180)
  locationName: string;     // Display label for current location
  dayOfYear: number;        // 1 to 365
  timeOfDay: number;        // decimal hours (0 to 24)
  panelTilt: number;        // degrees (0 to 75)
  panelAzimuth: number;     // degrees (-90 East, 0 South/Equator-facing, +90 West)
  arrayCapacityKw: number;  // kWp (1 to 50)
  ambientTempC: number;     // °C (5 to 45)
  tempCoeffPct: number;     // %/°C (-0.55 to -0.20, stored positive magnitude e.g. 0.40)
  cloudFactor: number;      // 0 (clear) to 0.7 (heavy intermittent clouds)
  intervalsN: number;       // 4 to 48 for numerical integration
  integrationMethod: IntegrationMethod;
  batteryCapacityKwh: number; // 5 to 100 kWh
  campusLoadPeakKw: number;   // 2 to 30 kW
}

export interface InstantSolarState {
  timeOfDay: number;
  declinationDeg: number;
  hourAngleDeg: number;
  solarAltitudeDeg: number;
  solarZenithDeg: number;
  solarAzimuthDeg: number;
  incidenceAngleDeg: number;
  cosIncidence: number;
  airMass: number;
  dniWm2: number;            // Direct Normal Irradiance
  dhiWm2: number;            // Diffuse Horizontal Irradiance
  poaBeamWm2: number;        // Beam on tilted plane
  poaDiffuseWm2: number;     // Diffuse + ground albedo on tilted plane
  poaTotalWm2: number;       // Total Plane-of-Array Irradiance G_POA
  cellTempC: number;         // NOCT thermal model
  thermalDeratingFactor: number; // eta_T / eta_ref
  inverterEfficiency: number;
  nominalPowerKw: number;    // Without incidence or thermal loss (ideal peak fraction)
  dcPowerKw: number;         // After incidence + thermal derating
  acPowerKw: number;         // Net AC output
  performanceRatioPct: number;
}

export interface IntegrationResult {
  exactKwh: number;
  approxKwh: number;
  absoluteErrorKwh: number;
  relativeErrorPct: number;
  stepSizeHours: number;
  sunriseHour: number;
  sunsetHour: number;
  samples: Array<{
    t: number;
    p: number;
  }>;
  bins: Array<{
    t0: number;
    t1: number;
    p0: number;
    p1: number;
    pMid: number;
    areaKwh: number;
  }>;
}

export interface RegressionSample {
  hour: number;
  irradianceWm2: number;
  predictedKw: number;
  observedKw: number;
  residualKw: number;
  cellTempC: number;
}

export interface RegressionResult {
  samples: RegressionSample[];
  slope: number;            // kW per (W/m^2)
  intercept: number;        // kW
  rSquared: number;
  rmseKw: number;
  meanPrPct: number;
  lossBreakdown: {
    idealYieldKwh: number;
    cosineIncidenceLossKwh: number;
    thermalLossKwh: number;
    inverterLossKwh: number;
    netAcYieldKwh: number;
  };
}

export interface MicrogridHour {
  hour: number;
  solarKw: number;
  loadKw: number;
  netKw: number;
  batteryChargeKw: number;
  batteryDischargeKw: number;
  gridImportKw: number;
  gridExportKw: number;
  socPct: number;
  batteryEnergyKwh: number;
  tariffRate: number;
}

export interface MicrogridSummary {
  hourly: MicrogridHour[];
  totalSolarKwh: number;
  totalLoadKwh: number;
  selfConsumedKwh: number;
  gridImportKwh: number;
  gridExportKwh: number;
  selfSufficiencyPct: number;
  co2AvoidedKg: number;
  baselineGridCostUsd: number;
  optimizedGridCostUsd: number;
  dailySavingsUsd: number;
}

export interface LocationPreset {
  id: string;
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  ambientTempC: number;
  dayOfYear: number;
}

export function getCurrentDayOfYear(date: Date = new Date()): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  return Math.max(1, Math.min(365, Math.floor(diff / 86400000)));
}

export function getDecimalHourFromDate(date: Date = new Date()): number {
  return (
    date.getHours() +
    date.getMinutes() / 60 +
    date.getSeconds() / 3600 +
    date.getMilliseconds() / 3600000
  );
}

export function detectApproximateLocationFromTimezone(): {
  name: string;
  latitude: number;
  longitude: number;
  ambientTempC: number;
} {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const map: Record<string, { name: string; latitude: number; longitude: number; ambientTempC: number }> = {
      'Asia/Kolkata': { name: 'India (IST)', latitude: 12.97, longitude: 77.59, ambientTempC: 28 },
      'Asia/Calcutta': { name: 'India (IST)', latitude: 12.97, longitude: 77.59, ambientTempC: 28 },
      'America/Los_Angeles': { name: 'US West (PST)', latitude: 34.05, longitude: -118.24, ambientTempC: 22 },
      'America/Phoenix': { name: 'Phoenix (MST)', latitude: 33.45, longitude: -112.07, ambientTempC: 32 },
      'America/New_York': { name: 'US East (EST)', latitude: 40.71, longitude: -74.01, ambientTempC: 16 },
      'Europe/London': { name: 'London (GMT)', latitude: 51.51, longitude: -0.13, ambientTempC: 14 },
      'Europe/Berlin': { name: 'Berlin (CET)', latitude: 52.52, longitude: 13.4, ambientTempC: 14 },
      'Asia/Tokyo': { name: 'Tokyo (JST)', latitude: 35.68, longitude: 139.65, ambientTempC: 20 },
      'Asia/Singapore': { name: 'Singapore (SGT)', latitude: 1.35, longitude: 103.82, ambientTempC: 30 },
      'Australia/Sydney': { name: 'Sydney (AEST)', latitude: -33.87, longitude: 151.21, ambientTempC: 23 },
    };
    if (map[tz]) return map[tz];
    const offsetHours = -new Date().getTimezoneOffset() / 60;
    const estLon = clamp(offsetHours * 15, -180, 180);
    return {
      name: tz ? tz.replace(/_/g, ' ') : 'Local Timezone',
      latitude: 20,
      longitude: estLon,
      ambientTempC: 24,
    };
  } catch {
    return { name: 'Bengaluru', latitude: 12.97, longitude: 77.59, ambientTempC: 28 };
  }
}

const initialDetected = detectApproximateLocationFromTimezone();

export const LOCATION_PRESETS: LocationPreset[] = [
  { id: 'bengaluru', name: 'Bengaluru', country: 'India', latitude: 12.97, longitude: 77.59, ambientTempC: 28, dayOfYear: getCurrentDayOfYear() },
  { id: 'phoenix', name: 'Phoenix', country: 'USA', latitude: 33.45, longitude: -112.07, ambientTempC: 34, dayOfYear: getCurrentDayOfYear() },
  { id: 'london', name: 'London', country: 'UK', latitude: 51.51, longitude: -0.13, ambientTempC: 16, dayOfYear: getCurrentDayOfYear() },
  { id: 'tokyo', name: 'Tokyo', country: 'Japan', latitude: 35.68, longitude: 139.65, ambientTempC: 23, dayOfYear: getCurrentDayOfYear() },
];

export const DEFAULT_PARAMS: SolarParams = {
  latitude: initialDetected.latitude,
  longitude: initialDetected.longitude,
  locationName: initialDetected.name,
  dayOfYear: getCurrentDayOfYear(),
  timeOfDay: getDecimalHourFromDate(),
  panelTilt: Math.max(5, Math.min(60, Math.round(Math.abs(initialDetected.latitude)))),
  panelAzimuth: 0,
  arrayCapacityKw: 10,
  ambientTempC: initialDetected.ambientTempC,
  tempCoeffPct: 0.4,
  cloudFactor: 0.08,
  intervalsN: 12,
  integrationMethod: 'trapezoid',
  batteryCapacityKwh: 25,
  campusLoadPeakKw: 8.5,
};

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Cooper's equation for solar declination angle delta (degrees):
 * delta = 23.45 * sin(360/365 * (n - 81))
 */
export function computeDeclinationDeg(dayOfYear: number): number {
  return 23.45 * Math.sin(((2 * Math.PI) / 365) * (dayOfYear - 81));
}

/**
 * Equation of Time (minutes) via Spencer / Cooper trigonometric series:
 * B = 360/365 * (n - 81) deg
 */
export function computeEquationOfTimeMin(dayOfYear: number): number {
  const bRad = ((2 * Math.PI) / 365) * (dayOfYear - 81);
  return 9.87 * Math.sin(2 * bRad) - 7.53 * Math.cos(bRad) - 1.5 * Math.sin(bRad);
}

/**
 * Instantaneous solar geometry, irradiance, thermal derating, and PV power output
 */
export function computeInstantSolarState(params: SolarParams, overrideTime?: number): InstantSolarState {
  const tLocal = overrideTime !== undefined ? overrideTime : params.timeOfDay;
  const latRad = params.latitude * DEG_TO_RAD;
  const declDeg = computeDeclinationDeg(params.dayOfYear);
  const declRad = declDeg * DEG_TO_RAD;

  // Equation of Time & Local Standard Time Meridian correction for True Solar Time
  const eotMin = computeEquationOfTimeMin(params.dayOfYear);
  const tzOffsetHrs = -new Date().getTimezoneOffset() / 60;
  const lstmDeg = tzOffsetHrs * 15;
  const timeCorrectionHrs = (4 * (params.longitude - lstmDeg) + eotMin) / 60;
  // Blend correction cleanly when user manually drags presets across timezones
  const sameZone = Math.abs(params.longitude - lstmDeg) < 25;
  const trueSolarTime = sameZone ? tLocal + timeCorrectionHrs : tLocal + eotMin / 60;

  // Hour angle omega = 15 * (t_solar - 12) degrees
  const hourAngleDeg = 15 * (trueSolarTime - 12);
  const omegaRad = hourAngleDeg * DEG_TO_RAD;

  // Solar altitude sin(alpha) = sin(phi)*sin(delta) + cos(phi)*cos(delta)*cos(omega)
  const sinAlpha =
    Math.sin(latRad) * Math.sin(declRad) +
    Math.cos(latRad) * Math.cos(declRad) * Math.cos(omegaRad);
  const solarAltitudeRad = Math.asin(clamp(sinAlpha, -1, 1));
  const solarAltitudeDeg = solarAltitudeRad * RAD_TO_DEG;
  const solarZenithDeg = 90 - solarAltitudeDeg;

  // Solar azimuth gamma_s (0 = South in Northern Hemisphere)
  const cosAlpha = Math.max(0.0001, Math.cos(solarAltitudeRad));
  const cosAzimuth = clamp(
    (sinAlpha * Math.sin(latRad) - Math.sin(declRad)) / (cosAlpha * Math.cos(latRad) || 0.0001),
    -1,
    1
  );
  let solarAzimuthDeg = Math.acos(cosAzimuth) * RAD_TO_DEG;
  if (hourAngleDeg < 0) {
    solarAzimuthDeg = -solarAzimuthDeg; // Morning East (-)
  }

  // Flip reference smoothly for Southern Hemisphere viewers while keeping dot product exact
  const effectiveAzimuthRad = solarAzimuthDeg * DEG_TO_RAD;
  const tiltRad = params.panelTilt * DEG_TO_RAD;
  const panelAzimuthRad = params.panelAzimuth * DEG_TO_RAD;

  // 3D Vector Dot Product: cos(theta_i) = S . N
  // S = (cos(alpha)*sin(gamma_s), cos(alpha)*cos(gamma_s), sin(alpha))
  // N = (sin(beta)*sin(gamma_p), sin(beta)*cos(gamma_p), cos(beta))
  const cosIncidenceRaw =
    Math.cos(solarAltitudeRad) * Math.sin(tiltRad) * Math.cos(effectiveAzimuthRad - panelAzimuthRad) +
    Math.sin(solarAltitudeRad) * Math.cos(tiltRad);

  const cosIncidence = solarAltitudeDeg > 0 ? clamp(cosIncidenceRaw, 0, 1) : 0;
  const incidenceAngleDeg = Math.acos(clamp(cosIncidence, 0, 1)) * RAD_TO_DEG;

  if (solarAltitudeDeg <= 0.5) {
    return {
      timeOfDay: tLocal,
      declinationDeg: declDeg,
      hourAngleDeg,
      solarAltitudeDeg: Math.max(-90, solarAltitudeDeg),
      solarZenithDeg: 90 - Math.max(-90, solarAltitudeDeg),
      solarAzimuthDeg,
      incidenceAngleDeg: 90,
      cosIncidence: 0,
      airMass: 38,
      dniWm2: 0,
      dhiWm2: 0,
      poaBeamWm2: 0,
      poaDiffuseWm2: 0,
      poaTotalWm2: 0,
      cellTempC: params.ambientTempC,
      thermalDeratingFactor: 1,
      inverterEfficiency: 0.96,
      nominalPowerKw: 0,
      dcPowerKw: 0,
      acPowerKw: 0,
      performanceRatioPct: 0,
    };
  }

  // Kasten & Young (1989) Air Mass model
  const zenithRad = solarZenithDeg * DEG_TO_RAD;
  const airMass =
    1 / (Math.cos(zenithRad) + 0.50572 * Math.pow(Math.max(0.5, 96.07995 - solarZenithDeg), -1.6364));

  // Meinel clear-sky direct normal irradiance: I_0 * 0.7^(AM^0.678)
  const solarConstant = 1367;
  const clearDni = solarConstant * Math.pow(0.7, Math.pow(airMass, 0.678));

  // Smooth deterministic Fourier cloud transience model (reproducible for calculus plots)
  const cloudWave =
    0.55 * Math.sin(1.85 * tLocal + params.dayOfYear * 0.1) +
    0.45 * Math.cos(3.4 * tLocal - 0.7);
  const cloudTransmittance = clamp(1 - params.cloudFactor * (0.65 + 0.35 * cloudWave), 0.22, 1);

  const dniWm2 = clearDni * cloudTransmittance;
  const dhiWm2 = (0.11 + 0.25 * params.cloudFactor) * clearDni * Math.sin(solarAltitudeRad);

  // Plane-of-Array (POA) irradiance: Beam + Isotropic Sky Diffuse + Ground Albedo (0.2)
  const poaBeamWm2 = dniWm2 * cosIncidence;
  const ghiWm2 = dniWm2 * Math.sin(solarAltitudeRad) + dhiWm2;
  const skyViewFactor = (1 + Math.cos(tiltRad)) / 2;
  const groundViewFactor = (1 - Math.cos(tiltRad)) / 2;
  const poaDiffuseWm2 = dhiWm2 * skyViewFactor + ghiWm2 * 0.2 * groundViewFactor;
  const poaTotalWm2 = poaBeamWm2 + poaDiffuseWm2;

  // NOCT Thermal Model (NOCT = 45°C)
  const noct = 45;
  const cellTempC = params.ambientTempC + ((noct - 20) / 800) * poaTotalWm2;
  const gammaT = params.tempCoeffPct / 100; // per °C
  const thermalDeratingFactor = clamp(1 - gammaT * (cellTempC - 25), 0.65, 1.08);

  // Inverter efficiency curve (realistic quadratic drop at very low loads)
  const loadRatio = poaTotalWm2 / 1000;
  const inverterEfficiency = loadRatio > 0.02 ? clamp(0.965 - 0.015 / Math.max(0.15, loadRatio), 0.85, 0.965) : 0;

  // Power outputs
  const nominalPowerKw = params.arrayCapacityKw * (dniWm2 + dhiWm2 > 0 ? Math.min(1.1, (dniWm2 * Math.sin(solarAltitudeRad) + dhiWm2) / 1000) : 0);
  const dcPowerKw = params.arrayCapacityKw * (poaTotalWm2 / 1000) * thermalDeratingFactor;
  const acPowerKw = dcPowerKw * inverterEfficiency;

  const idealPoaPowerKw = params.arrayCapacityKw * (poaTotalWm2 / 1000);
  const performanceRatioPct = idealPoaPowerKw > 0.05 ? (acPowerKw / idealPoaPowerKw) * 100 : 0;

  return {
    timeOfDay: tLocal,
    declinationDeg: declDeg,
    hourAngleDeg,
    solarAltitudeDeg,
    solarZenithDeg,
    solarAzimuthDeg,
    incidenceAngleDeg,
    cosIncidence,
    airMass,
    dniWm2,
    dhiWm2,
    poaBeamWm2,
    poaDiffuseWm2,
    poaTotalWm2,
    cellTempC,
    thermalDeratingFactor,
    inverterEfficiency,
    nominalPowerKw,
    dcPowerKw,
    acPowerKw,
    performanceRatioPct,
  };
}

/**
 * Find exact sunrise and sunset window for integration limits [a, b]
 */
export function findDaylightWindow(params: SolarParams): { sunriseHour: number; sunsetHour: number } {
  let sunriseHour = 6;
  let sunsetHour = 18;
  let foundSunrise = false;

  const step = 0.05;
  for (let t = 0; t <= 24; t += step) {
    const state = computeInstantSolarState(params, t);
    if (state.acPowerKw > 0.01 && !foundSunrise) {
      sunriseHour = Math.max(0, t - step);
      foundSunrise = true;
    }
    if (foundSunrise && state.acPowerKw > 0.01) {
      sunsetHour = Math.min(24, t + step);
    }
  }
  if (!foundSunrise) {
    return { sunriseHour: 6, sunsetHour: 18 };
  }
  return { sunriseHour, sunsetHour };
}

/**
 * Numerical Integration Engine: compares Left Riemann, Midpoint Riemann, Trapezoidal, and Simpson's 1/3 Rule
 */
export function computeNumericalIntegration(params: SolarParams): IntegrationResult {
  const { sunriseHour, sunsetHour } = findDaylightWindow(params);
  const a = sunriseHour;
  const b = sunsetHour;

  // High-resolution reference integral (Simpson with 400 steps)
  const fineN = 400;
  const fineH = (b - a) / fineN;
  let exactSum = 0;
  const samples: Array<{ t: number; p: number }> = [];

  for (let i = 0; i <= fineN; i++) {
    const t = a + i * fineH;
    const p = computeInstantSolarState(params, t).acPowerKw;
    if (i % 4 === 0) {
      samples.push({ t, p });
    }
    const weight = i === 0 || i === fineN ? 1 : i % 2 === 1 ? 4 : 2;
    exactSum += weight * p;
  }
  const exactKwh = (fineH / 3) * exactSum;

  // Ensure even N for Simpson's 1/3 Rule when selected
  const n = params.integrationMethod === 'simpson' && params.intervalsN % 2 !== 0
    ? params.intervalsN + 1
    : params.intervalsN;
  const h = (b - a) / n;

  const bins: IntegrationResult['bins'] = [];
  let approxKwh = 0;

  for (let i = 0; i < n; i++) {
    const t0 = a + i * h;
    const t1 = t0 + h;
    const tMid = (t0 + t1) / 2;
    const p0 = computeInstantSolarState(params, t0).acPowerKw;
    const p1 = computeInstantSolarState(params, t1).acPowerKw;
    const pMid = computeInstantSolarState(params, tMid).acPowerKw;

    let areaKwh = 0;
    if (params.integrationMethod === 'left') {
      areaKwh = p0 * h;
    } else if (params.integrationMethod === 'midpoint') {
      areaKwh = pMid * h;
    } else if (params.integrationMethod === 'trapezoid') {
      areaKwh = 0.5 * (p0 + p1) * h;
    } else {
      // Simpson's 1/3 over pair or quadratic sub-interval
      areaKwh = (h / 6) * (p0 + 4 * pMid + p1);
    }

    approxKwh += areaKwh;
    bins.push({ t0, t1, p0, p1, pMid, areaKwh });
  }

  const absoluteErrorKwh = Math.abs(approxKwh - exactKwh);
  const relativeErrorPct = exactKwh > 0.01 ? (absoluteErrorKwh / exactKwh) * 100 : 0;

  return {
    exactKwh,
    approxKwh,
    absoluteErrorKwh,
    relativeErrorPct,
    stepSizeHours: h,
    sunriseHour,
    sunsetHour,
    samples,
    bins,
  };
}

/**
 * Optimal Panel Tilt Solver: evaluates daily energy across [0, 75] degrees
 */
export function findOptimalTilt(params: SolarParams): { optimalTiltDeg: number; maxYieldKwh: number; analyticalApproxDeg: number } {
  const decl = computeDeclinationDeg(params.dayOfYear);
  const analyticalApproxDeg = clamp(Math.round(Math.abs(params.latitude - decl)), 0, 75);

  let bestTilt = params.panelTilt;
  let bestYield = -1;

  for (let tilt = 0; tilt <= 75; tilt += 2.5) {
    const testParams: SolarParams = { ...params, panelTilt: tilt, intervalsN: 24, integrationMethod: 'trapezoid' };
    const { exactKwh } = computeNumericalIntegration(testParams);
    if (exactKwh > bestYield) {
      bestYield = exactKwh;
      bestTilt = tilt;
    }
  }

  return {
    optimalTiltDeg: Math.round(bestTilt),
    maxYieldKwh: bestYield,
    analyticalApproxDeg,
  };
}

/**
 * Ordinary Least Squares (OLS) Linear Regression & Performance Loss Breakdown
 */
export function computePerformanceAnalytics(params: SolarParams): RegressionResult {
  const rawSamples: Array<{ hour: number; irradianceWm2: number; observedKw: number; cellTempC: number }> = [];

  let idealYieldKwh = 0;
  let beamAlignedYieldKwh = 0;
  let dcYieldKwh = 0;
  let netAcYieldKwh = 0;

  const dt = 0.5;
  for (let h = 5; h <= 19; h += dt) {
    const st = computeInstantSolarState(params, h);
    if (st.poaTotalWm2 > 20) {
      // Simulate realistic sensor measurement micro-noise deterministically
      const sensorNoise = Math.sin(h * 7.3 + params.dayOfYear) * 0.018 * params.arrayCapacityKw;
      const observedKw = Math.max(0, st.acPowerKw + sensorNoise);
      rawSamples.push({
        hour: h,
        irradianceWm2: st.poaTotalWm2,
        observedKw,
        cellTempC: st.cellTempC,
      });
    }

    // Waterfall integrals
    const idealAt1000 = params.arrayCapacityKw * ((st.dniWm2 + st.dhiWm2 * 0.5) / 1000);
    const poaNoThermal = params.arrayCapacityKw * (st.poaTotalWm2 / 1000);
    idealYieldKwh += Math.max(idealAt1000, poaNoThermal) * dt;
    beamAlignedYieldKwh += poaNoThermal * dt;
    dcYieldKwh += st.dcPowerKw * dt;
    netAcYieldKwh += st.acPowerKw * dt;
  }

  const n = rawSamples.length || 1;
  const meanX = rawSamples.reduce((acc, s) => acc + s.irradianceWm2, 0) / n;
  const meanY = rawSamples.reduce((acc, s) => acc + s.observedKw, 0) / n;

  let num = 0;
  let den = 0;
  for (const s of rawSamples) {
    num += (s.irradianceWm2 - meanX) * (s.observedKw - meanY);
    den += (s.irradianceWm2 - meanX) ** 2;
  }

  const slope = den > 0 ? num / den : 0;
  const intercept = meanY - slope * meanX;

  let ssRes = 0;
  let ssTot = 0;
  const samples: RegressionSample[] = rawSamples.map((s) => {
    const predictedKw = slope * s.irradianceWm2 + intercept;
    const residualKw = s.observedKw - predictedKw;
    ssRes += residualKw ** 2;
    ssTot += (s.observedKw - meanY) ** 2;
    return {
      ...s,
      predictedKw,
      residualKw,
    };
  });

  const rSquared = ssTot > 0 ? clamp(1 - ssRes / ssTot, 0, 1) : 1;
  const rmseKw = Math.sqrt(ssRes / n);

  const cosineIncidenceLossKwh = Math.max(0, idealYieldKwh - beamAlignedYieldKwh);
  const thermalLossKwh = Math.max(0, beamAlignedYieldKwh - dcYieldKwh);
  const inverterLossKwh = Math.max(0, dcYieldKwh - netAcYieldKwh);
  const meanPrPct = beamAlignedYieldKwh > 0.05 ? (netAcYieldKwh / beamAlignedYieldKwh) * 100 : 0;

  return {
    samples,
    slope,
    intercept,
    rSquared,
    rmseKw,
    meanPrPct,
    lossBreakdown: {
      idealYieldKwh,
      cosineIncidenceLossKwh,
      thermalLossKwh,
      inverterLossKwh,
      netAcYieldKwh,
    },
  };
}

/**
 * Constrained Microgrid Energy Management & Battery Dispatch Simulation (24 hours)
 */
export function computeMicrogridSchedule(params: SolarParams): MicrogridSummary {
  const cap = params.batteryCapacityKwh;
  const minSoc = 0.15 * cap;
  const maxSoc = 0.95 * cap;
  let batEnergy = 0.35 * cap; // Start morning at 35% SoC
  const etaCharge = 0.94;
  const etaDischarge = 0.94;
  const maxRateKw = cap * 0.4; // 0.4C charge/discharge limit

  const hourly: MicrogridHour[] = [];
  let totalSolarKwh = 0;
  let totalLoadKwh = 0;
  let selfConsumedKwh = 0;
  let gridImportKwh = 0;
  let gridExportKwh = 0;
  let baselineGridCostUsd = 0;
  let optimizedGridCostUsd = 0;

  for (let hour = 0; hour < 24; hour++) {
    const solarKw = computeInstantSolarState(params, hour + 0.5).acPowerKw;
    // Bi-modal campus/residential load curve (morning + evening peak)
    const morningPeak = Math.exp(-((hour - 9.5) ** 2) / 6.5) * 0.55;
    const eveningPeak = Math.exp(-((hour - 19.0) ** 2) / 7.5) * 0.85;
    const baseLoad = 0.22;
    const loadKw = params.campusLoadPeakKw * (baseLoad + morningPeak + eveningPeak);

    // Time-of-Use Tariff ($/kWh): Peak 17:00-22:00 ($0.28), Mid ($0.16), Off-peak ($0.10)
    const tariffRate = hour >= 17 && hour <= 21 ? 0.28 : hour >= 8 && hour <= 16 ? 0.16 : 0.1;
    const feedInTariff = 0.06;

    const netKw = solarKw - loadKw; // + surplus, - deficit
    let batteryChargeKw = 0;
    let batteryDischargeKw = 0;
    let gridImportKw = 0;
    let gridExportKw = 0;

    if (netKw >= 0) {
      // Excess solar: charge battery first up to maxSoc & maxRateKw
      const headroomKwh = (maxSoc - batEnergy) / etaCharge;
      batteryChargeKw = Math.min(netKw, maxRateKw, Math.max(0, headroomKwh));
      batEnergy += batteryChargeKw * etaCharge;
      gridExportKw = Math.max(0, netKw - batteryChargeKw);
      selfConsumedKwh += loadKw + batteryChargeKw * etaCharge;
    } else {
      // Deficit: discharge battery to avoid peak/grid import
      const deficitKw = -netKw;
      const availableKwh = (batEnergy - minSoc) * etaDischarge;
      batteryDischargeKw = Math.min(deficitKw, maxRateKw, Math.max(0, availableKwh));
      batEnergy -= batteryDischargeKw / etaDischarge;
      gridImportKw = Math.max(0, deficitKw - batteryDischargeKw);
      selfConsumedKwh += solarKw + batteryDischargeKw;
    }

    totalSolarKwh += solarKw;
    totalLoadKwh += loadKw;
    gridImportKwh += gridImportKw;
    gridExportKwh += gridExportKw;

    baselineGridCostUsd += loadKw * tariffRate;
    optimizedGridCostUsd += gridImportKw * tariffRate - gridExportKw * feedInTariff;

    hourly.push({
      hour,
      solarKw,
      loadKw,
      netKw,
      batteryChargeKw,
      batteryDischargeKw,
      gridImportKw,
      gridExportKw,
      socPct: (batEnergy / cap) * 100,
      batteryEnergyKwh: batEnergy,
      tariffRate,
    });
  }

  const selfSufficiencyPct = totalLoadKwh > 0 ? clamp(((totalLoadKwh - gridImportKwh) / totalLoadKwh) * 100, 0, 100) : 0;
  // Grid emission factor: 0.82 kg CO2 per kWh
  const co2AvoidedKg = totalSolarKwh * 0.82;
  const dailySavingsUsd = Math.max(0, baselineGridCostUsd - optimizedGridCostUsd);

  return {
    hourly,
    totalSolarKwh,
    totalLoadKwh,
    selfConsumedKwh,
    gridImportKwh,
    gridExportKwh,
    selfSufficiencyPct,
    co2AvoidedKg,
    baselineGridCostUsd,
    optimizedGridCostUsd,
    dailySavingsUsd,
  };
}

export function formatTimeHours(decimalHours: number): string {
  const wrapped = ((decimalHours % 24) + 24) % 24;
  const hrs = Math.floor(wrapped);
  const mins = Math.round((wrapped - hrs) * 60);
  const finalHrs = mins === 60 ? (hrs + 1) % 24 : hrs;
  const finalMins = mins === 60 ? 0 : mins;
  return `${String(finalHrs).padStart(2, '0')}:${String(finalMins).padStart(2, '0')}`;
}

export function formatTimeWithSeconds(decimalHours: number): string {
  const wrapped = ((decimalHours % 24) + 24) % 24;
  const totalSeconds = Math.floor(wrapped * 3600);
  const hrs = Math.floor(totalSeconds / 3600) % 24;
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function dayOfYearToLabel(dayOfYear: number): string {
  const date = new Date(2026, 0, 1);
  date.setDate(dayOfYear);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export interface LiveTelemetryPoint {
  timestampLabel: string;
  poaWm2: number;
  acPowerKw: number;
  cellTempC: number;
}

export interface LiveWeatherSnapshot {
  ambientTempC: number;
  cloudFactor: number;
  source: 'open-meteo' | 'physics-fallback';
}

export async function fetchLiveWeatherConditions(
  latitude: number,
  longitude: number
): Promise<LiveWeatherSnapshot | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude.toFixed(2)}&longitude=${longitude.toFixed(2)}&current=temperature_2m,cloud_cover&timezone=auto`;
    const res = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    if (data && data.current) {
      const temp = Number(data.current.temperature_2m);
      const cloudPct = Number(data.current.cloud_cover);
      if (Number.isFinite(temp) && Number.isFinite(cloudPct)) {
        return {
          ambientTempC: clamp(Math.round(temp), 5, 45),
          cloudFactor: clamp((cloudPct / 100) * 0.7, 0, 0.7),
          source: 'open-meteo',
        };
      }
    }
    return null;
  } catch {
    return null;
  }
}

