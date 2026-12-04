import React, { useEffect, useRef } from 'react';
import {
  InstantSolarState,
  MicrogridHour,
  SolarParams,
  computeInstantSolarState,
  formatTimeWithSeconds,
} from '../math/solarEngine';

interface RealisticSolarCanvasProps {
  params: SolarParams;
  instant: InstantSolarState;
  microgridHour?: MicrogridHour;
  showVectors?: boolean;
  fullscreen?: boolean;
  isRealTime?: boolean;
}

interface CloudPuff {
  xFrac: number;
  yFrac: number;
  scale: number;
  speed: number;
}

interface Star {
  xFrac: number;
  yFrac: number;
  size: number;
  twinklePhase: number;
}

const CLOUDS: CloudPuff[] = [
  { xFrac: 0.12, yFrac: 0.21, scale: 1.15, speed: 0.007 },
  { xFrac: 0.39, yFrac: 0.14, scale: 0.92, speed: 0.005 },
  { xFrac: 0.68, yFrac: 0.24, scale: 1.3, speed: 0.009 },
  { xFrac: 0.89, yFrac: 0.17, scale: 0.88, speed: 0.0065 },
];

const STARS: Star[] = Array.from({ length: 75 }, (_, i) => ({
  xFrac: ((i * 73 + 17) % 100) / 100,
  yFrac: ((i * 41 + 9) % 60) / 100,
  size: (i % 3) * 0.55 + 0.7,
  twinklePhase: i * 0.9,
}));

function lerpColor(a: [number, number, number], b: [number, number, number], t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const r = Math.round(a[0] + (b[0] - a[0]) * clamped);
  const g = Math.round(a[1] + (b[1] - a[1]) * clamped);
  const bl = Math.round(a[2] + (b[2] - a[2]) * clamped);
  return `rgb(${r}, ${g}, ${bl})`;
}

export const RealisticSolarCanvas: React.FC<RealisticSolarCanvasProps> = ({
  params,
  instant,
  microgridHour,
  showVectors = true,
  fullscreen = false,
  isRealTime = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ params, instant, microgridHour, showVectors, fullscreen, isRealTime });
  stateRef.current = { params, instant, microgridHour, showVectors, fullscreen, isRealTime };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(320, rect.width);
      height = Math.max(240, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) {
      ro.observe(canvas.parentElement);
    }

    const draw = (nowMs: number) => {
      const timeSec = nowMs / 1000;
      const {
        params: p,
        instant: inst,
        microgridHour: mg,
        showVectors: vecs,
        fullscreen: isFull,
        isRealTime: liveMode,
      } = stateRef.current;

      ctx.clearRect(0, 0, width, height);

      const horizonY = height * 0.71;
      const alt = inst.solarAltitudeDeg;

      // 1. Multi-stop Atmospheric Sky Gradient (Night -> Golden/Rose Dawn -> Deep Azure Midday)
      const nightTop: [number, number, number] = [6, 11, 26];
      const nightBot: [number, number, number] = [18, 28, 54];
      const dawnTop: [number, number, number] = [32, 56, 108];
      const dawnMid: [number, number, number] = [125, 114, 152];
      const dawnBot: [number, number, number] = [245, 158, 92];
      const dayTop: [number, number, number] = [18, 86, 172];
      const dayMid: [number, number, number] = [94, 168, 232];
      const dayBot: [number, number, number] = [204, 234, 252];

      let skyTopColor: string;
      let skyMidColor: string;
      let skyBotColor: string;
      let starAlpha = 0;
      let sunWarmth = 0;

      if (alt <= -6) {
        skyTopColor = lerpColor(nightTop, nightTop, 0);
        skyMidColor = lerpColor(nightTop, nightBot, 0.5);
        skyBotColor = lerpColor(nightBot, nightBot, 0);
        starAlpha = 1;
      } else if (alt < 5) {
        const f = (alt + 6) / 11;
        skyTopColor = lerpColor(nightTop, dawnTop, f);
        skyMidColor = lerpColor(nightBot, dawnMid, f);
        skyBotColor = lerpColor(nightBot, dawnBot, f);
        starAlpha = Math.max(0, 1 - f * 1.45);
        sunWarmth = f;
      } else if (alt < 25) {
        const f = (alt - 5) / 20;
        skyTopColor = lerpColor(dawnTop, dayTop, f);
        skyMidColor = lerpColor(dawnMid, dayMid, f);
        skyBotColor = lerpColor(dawnBot, dayBot, f);
        sunWarmth = 1 - f * 0.75;
      } else {
        const f = Math.min(1, (alt - 25) / 45);
        skyTopColor = lerpColor(dayTop, [14, 74, 156], f);
        skyMidColor = lerpColor(dayMid, [86, 164, 234], f);
        skyBotColor = lerpColor(dayBot, [218, 240, 254], f);
        sunWarmth = 0.2;
      }

      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, skyTopColor);
      skyGrad.addColorStop(0.58, skyMidColor);
      skyGrad.addColorStop(1, skyBotColor);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, horizonY);

      // 2. Twinkling Stars & Crescent Moon at Night / Twilight
      if (starAlpha > 0.02) {
        for (const star of STARS) {
          const twinkle = 0.5 + 0.5 * Math.sin(timeSec * 2.2 + star.twinklePhase);
          ctx.fillStyle = `rgba(248, 250, 252, ${(starAlpha * twinkle * 0.88).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(star.xFrac * width, star.yFrac * horizonY, star.size, 0, Math.PI * 2);
          ctx.fill();
        }

        // Realistic Moon Glow & Crescent at Night
        if (alt < 0) {
          const moonX = width * 0.78;
          const moonY = horizonY * 0.28;
          const moonGlow = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 54);
          moonGlow.addColorStop(0, `rgba(226, 232, 240, ${(0.35 * starAlpha).toFixed(2)})`);
          moonGlow.addColorStop(1, 'rgba(226, 232, 240, 0)');
          ctx.fillStyle = moonGlow;
          ctx.beginPath();
          ctx.arc(moonX, moonY, 54, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(241, 245, 249, ${starAlpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(moonX, moonY, isFull ? 16 : 12, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = skyTopColor;
          ctx.beginPath();
          ctx.arc(moonX + 6, moonY - 3, isFull ? 14 : 10, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Layered Distant Mountain Ridges with Atmospheric Perspective Haze
      const drawRidge = (pts: number[][], color: string, alpha: number) => {
        ctx.save();
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        for (const [rx, ry] of pts) {
          ctx.lineTo(rx * width, horizonY * ry);
        }
        ctx.lineTo(width, horizonY);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      drawRidge(
        [[0, 0.92], [0.15, 0.78], [0.31, 0.88], [0.49, 0.75], [0.67, 0.87], [0.84, 0.79], [1, 0.86]],
        alt > 5 ? '#94A3B8' : '#1E293B',
        0.35
      );
      drawRidge(
        [[0, 0.96], [0.11, 0.88], [0.27, 0.94], [0.43, 0.85], [0.59, 0.93], [0.76, 0.86], [0.92, 0.92], [1, 0.90]],
        alt > 5 ? '#64748B' : '#0F172A',
        0.48
      );

      // 4. Solar Arc Trajectory & Hourly Solar Markers
      const azNorm = Math.max(-105, Math.min(105, inst.solarAzimuthDeg)) / 105;
      const sunX = width * 0.5 + azNorm * width * 0.39;
      const sunY = horizonY - Math.max(-18, alt) * (horizonY * 0.0102);

      const arcCoords: Array<{ x: number; y: number; hr: number }> = [];
      for (let hr = 5.5; hr <= 18.5; hr += 0.5) {
        const s = computeInstantSolarState(p, hr);
        if (s.solarAltitudeDeg > -1) {
          const azN = Math.max(-105, Math.min(105, s.solarAzimuthDeg)) / 105;
          arcCoords.push({
            x: width * 0.5 + azN * width * 0.39,
            y: horizonY - s.solarAltitudeDeg * (horizonY * 0.0102),
            hr,
          });
        }
      }

      if (arcCoords.length > 1) {
        ctx.save();
        ctx.strokeStyle = alt > 0 ? 'rgba(255, 251, 235, 0.52)' : 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        arcCoords.forEach((pt, i) => {
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();

        // Hour nodes along solar arc
        ctx.setLineDash([]);
        arcCoords.forEach((pt) => {
          if (Math.abs(pt.hr - Math.round(pt.hr)) < 0.05 && Math.round(pt.hr) % 2 === 0) {
            ctx.fillStyle = alt > 0 ? 'rgba(255, 251, 235, 0.78)' : 'rgba(148, 163, 184, 0.4)';
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 2.5, 0, Math.PI * 2);
            ctx.fill();
            if (isFull) {
              ctx.font = '500 10px "IBM Plex Mono", monospace';
              ctx.fillText(`${Math.round(pt.hr)}h`, pt.x - 9, pt.y - 8);
            }
          }
        });
        ctx.restore();
      }

      // 5. Volumetric Sun Corona, Crepuscular Light Shafts & Solar Disk
      const panelPivotX = width * 0.5;
      const panelPivotY = horizonY + height * 0.035;

      if (alt > -3) {
        const sunVisibility = Math.max(0.18, 1 - p.cloudFactor * 0.65);
        const haloRadius = (isFull ? 135 : 86) * (1 + sunWarmth * 0.25);

        const corona = ctx.createRadialGradient(sunX, sunY, 5, sunX, sunY, haloRadius);
        corona.addColorStop(0, `rgba(255, 253, 240, ${(0.98 * sunVisibility).toFixed(2)})`);
        corona.addColorStop(0.22, `rgba(253, 224, 71, ${(0.58 * sunVisibility).toFixed(2)})`);
        corona.addColorStop(0.6, `rgba(245, 158, 11, ${(0.2 * sunVisibility).toFixed(2)})`);
        corona.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(sunX, sunY, haloRadius, 0, Math.PI * 2);
        ctx.fill();

        // Crepuscular Sunbeams fanning softly toward horizon
        if (alt > 1 && p.cloudFactor > 0.05) {
          ctx.save();
          for (let b = -2; b <= 2; b++) {
            const beamGrad = ctx.createLinearGradient(sunX, sunY, sunX + b * 110, horizonY);
            beamGrad.addColorStop(0, `rgba(254, 240, 138, ${(0.09 * sunVisibility).toFixed(3)})`);
            beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
            ctx.fillStyle = beamGrad;
            ctx.beginPath();
            ctx.moveTo(sunX, sunY);
            ctx.lineTo(sunX + b * 95 - 24, horizonY);
            ctx.lineTo(sunX + b * 95 + 24, horizonY);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        // Rotating diffraction rays
        ctx.save();
        ctx.translate(sunX, sunY);
        ctx.rotate(timeSec * 0.12);
        ctx.strokeStyle = `rgba(254, 240, 138, ${(0.38 * sunVisibility).toFixed(2)})`;
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 12; i++) {
          const ang = (i * Math.PI) / 6;
          const rIn = isFull ? 20 : 14;
          const rOut = (isFull ? 38 : 26) + (i % 2 === 0 ? 9 : 0);
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * rIn, Math.sin(ang) * rIn);
          ctx.lineTo(Math.cos(ang) * rOut, Math.sin(ang) * rOut);
          ctx.stroke();
        }
        ctx.restore();

        // Core Solar Disk
        ctx.fillStyle = '#FFFBEB';
        ctx.beginPath();
        ctx.arc(sunX, sunY, isFull ? 17 : 12.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Volumetric Shaded Clouds
      if (p.cloudFactor > 0.01) {
        const cloudOpacity = Math.min(0.92, 0.18 + p.cloudFactor * 0.92);
        for (const cloud of CLOUDS) {
          const xLoop = ((cloud.xFrac + timeSec * cloud.speed) % 1.26) - 0.13;
          const cx = xLoop * width;
          const cy = cloud.yFrac * horizonY;
          const s = cloud.scale * (isFull ? 1.3 : 0.9);

          ctx.save();
          // Soft cloud underside shadow
          ctx.fillStyle =
            alt > 6
              ? `rgba(148, 163, 184, ${(cloudOpacity * 0.35).toFixed(2)})`
              : `rgba(30, 41, 59, ${(cloudOpacity * 0.5).toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(cx + 22 * s, cy + 12 * s, 44 * s, 14 * s, 0, 0, Math.PI * 2);
          ctx.fill();

          // Sunlit cloud top puffs
          ctx.fillStyle =
            alt > 6
              ? `rgba(255, 255, 255, ${cloudOpacity.toFixed(2)})`
              : `rgba(148, 163, 184, ${(cloudOpacity * 0.5).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(cx, cy, 22 * s, 0, Math.PI * 2);
          ctx.arc(cx + 22 * s, cy - 9 * s, 27 * s, 0, Math.PI * 2);
          ctx.arc(cx + 48 * s, cy - 2 * s, 21 * s, 0, Math.PI * 2);
          ctx.arc(cx + 25 * s, cy + 5 * s, 22 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 7. Horizon Atmospheric Mist & Ground Plane with Perspective Grid
      const mistGrad = ctx.createLinearGradient(0, horizonY - 22, 0, horizonY + 8);
      mistGrad.addColorStop(0, 'rgba(255,255,255,0)');
      mistGrad.addColorStop(1, alt > 4 ? 'rgba(226, 232, 240, 0.5)' : 'rgba(15, 23, 42, 0.45)');
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, horizonY - 22, width, 30);

      const groundGrad = ctx.createLinearGradient(0, horizonY, 0, height);
      if (alt > 4) {
        groundGrad.addColorStop(0, '#CBD5E1');
        groundGrad.addColorStop(0.28, '#E2E8F0');
        groundGrad.addColorStop(1, '#CBD5E1');
      } else {
        groundGrad.addColorStop(0, '#1E293B');
        groundGrad.addColorStop(1, '#0F172A');
      }
      ctx.fillStyle = groundGrad;
      ctx.fillRect(0, horizonY, width, height - horizonY);

      // Subtle perspective survey lines on ground
      ctx.save();
      ctx.strokeStyle = alt > 4 ? 'rgba(148, 163, 184, 0.25)' : 'rgba(51, 65, 85, 0.35)';
      ctx.lineWidth = 1;
      for (let g = -4; g <= 4; g++) {
        ctx.beginPath();
        ctx.moveTo(width * 0.5 + g * (width * 0.08), horizonY);
        ctx.lineTo(width * 0.5 + g * (width * 0.22), height);
        ctx.stroke();
      }
      ctx.restore();

      ctx.strokeStyle = alt > 4 ? '#94A3B8' : '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(width, horizonY);
      ctx.stroke();

      // 8. Secondary Background Solar Array Row (Depth Parallax)
      const arrayWidth = isFull ? Math.min(280, width * 0.26) : Math.min(188, width * 0.31);
      const baseGroundY = horizonY + height * 0.145;
      const visualTiltRad = ((p.panelTilt * (p.panelAzimuth >= 0 ? 1 : -1)) * Math.PI) / 180;

      // Secondary row slightly behind left & right
      for (const offsetX of [-width * 0.19, width * 0.19]) {
        const rx = panelPivotX + offsetX;
        const ry = horizonY + height * 0.025;
        const rW = arrayWidth * 0.56;
        ctx.save();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(rx, horizonY + height * 0.07);
        ctx.lineTo(rx, ry);
        ctx.stroke();

        ctx.translate(rx, ry);
        ctx.rotate(visualTiltRad);
        ctx.fillStyle = '#0F172A';
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 1.2;
        ctx.fillRect(-rW / 2, -4, rW, 8);
        ctx.strokeRect(-rW / 2, -4, rW, 8);
        ctx.restore();
      }

      // 9. Realistic Cast Ground Shadow (driven mathematically by tan(alpha) & azimuth)
      if (alt > 1.5) {
        const shadowDirX =
          -Math.sign(inst.solarAzimuthDeg || 0.01) *
          Math.min(2.4, 1 / Math.tan((Math.max(8, alt) * Math.PI) / 180));
        const shadowLenX = shadowDirX * 56;
        const shadowAlpha = Math.min(0.36, 0.12 + inst.cosIncidence * 0.22) * (1 - p.cloudFactor * 0.6);

        ctx.fillStyle = `rgba(15, 23, 42, ${shadowAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(
          panelPivotX + shadowLenX * 0.45,
          baseGroundY + 5,
          arrayWidth * 0.56 + Math.abs(shadowLenX) * 0.28,
          13,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      // 10. Campus Microgrid Building, Battery Substation & Spinning Weather Anemometer
      const bldgColor = alt > 4 ? '#475569' : '#0F172A';
      const bldgX = width * 0.82;
      const bldgW = isFull ? 114 : 78;
      const bldgH = isFull ? 68 : 48;
      const bldgY = horizonY + height * 0.08 - bldgH;

      ctx.fillStyle = bldgColor;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.2;
      ctx.fillRect(bldgX, bldgY, bldgW, bldgH);
      ctx.strokeRect(bldgX, bldgY, bldgW, bldgH);

      const lightsOn = alt < 10 || (mg && mg.loadKw > 4);
      const cols = 4;
      const rows = 3;
      const winW = (bldgW - 20) / cols;
      const winH = (bldgH - 18) / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = lightsOn ? '#FDE047' : 'rgba(186, 230, 253, 0.55)';
          ctx.fillRect(bldgX + 8 + c * (winW + 2), bldgY + 8 + r * (winH + 2), winW - 3, winH - 3);
        }
      }

      // Spinning Weather Anemometer Mast near campus
      const mastX = width * 0.76;
      const mastTopY = horizonY - 26;
      ctx.strokeStyle = alt > 4 ? '#475569' : '#64748B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mastX, horizonY + height * 0.08);
      ctx.lineTo(mastX, mastTopY);
      ctx.stroke();

      const anemSpin = timeSec * 3.8;
      for (let k = 0; k < 3; k++) {
        const a = anemSpin + (k * Math.PI * 2) / 3;
        const armX = mastX + Math.cos(a) * 9;
        ctx.beginPath();
        ctx.moveTo(mastX, mastTopY);
        ctx.lineTo(armX, mastTopY);
        ctx.stroke();
        ctx.fillStyle = '#0284C7';
        ctx.beginPath();
        ctx.arc(armX, mastTopY, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Battery Storage Bank (Left side)
      const batX = width * 0.09;
      const batW = isFull ? 84 : 58;
      const batH = isFull ? 46 : 34;
      const batY = horizonY + height * 0.1 - batH;
      ctx.fillStyle = alt > 4 ? '#F8FAFC' : '#1E293B';
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 1.8;
      ctx.fillRect(batX, batY, batW, batH);
      ctx.strokeRect(batX, batY, batW, batH);

      const socFrac = mg ? mg.socPct / 100 : 0.62;
      ctx.fillStyle = '#10B981';
      ctx.fillRect(batX + 5, batY + batH - 12, (batW - 10) * socFrac, 7);
      ctx.fillStyle = alt > 4 ? '#0F172A' : '#E2E8F0';
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.fillText(`BAT ${Math.round(socFrac * 100)}%`, batX + 6, batY + 15);

      // Animated Underground Energy Conduit Pulses
      ctx.strokeStyle = inst.acPowerKw > 0.1 ? 'rgba(245, 158, 11, 0.55)' : 'rgba(100, 116, 139, 0.35)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(panelPivotX, baseGroundY);
      ctx.lineTo(bldgX + bldgW * 0.4, baseGroundY);
      ctx.lineTo(bldgX + bldgW * 0.4, bldgY + bldgH);
      ctx.moveTo(panelPivotX, baseGroundY);
      ctx.lineTo(batX + batW * 0.5, baseGroundY);
      ctx.lineTo(batX + batW * 0.5, batY + batH);
      ctx.stroke();

      if (inst.acPowerKw > 0.12) {
        const pulseT = (timeSec * 0.85) % 1;
        const pxRight = panelPivotX + (bldgX + bldgW * 0.4 - panelPivotX) * pulseT;
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(pxRight, baseGroundY, 4, 0, Math.PI * 2);
        ctx.fill();

        const pxLeft = panelPivotX + (batX + batW * 0.5 - panelPivotX) * pulseT;
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(pxLeft, baseGroundY, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // 11. Animated Photon Beams + Ground Albedo Reflection Ray
      if (alt > 0.5) {
        const beamOpacity = (0.16 + 0.55 * inst.cosIncidence) * (1 - p.cloudFactor * 0.5);
        ctx.save();
        ctx.strokeStyle = `rgba(251, 191, 36, ${beamOpacity.toFixed(2)})`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 6]);
        for (const offset of [-0.28, 0, 0.28]) {
          const targetX = panelPivotX + offset * arrayWidth;
          ctx.beginPath();
          ctx.moveTo(sunX, sunY);
          ctx.lineTo(targetX, panelPivotY);
          ctx.stroke();

          const tPhase = (timeSec * 0.65 + (offset + 0.3)) % 1;
          const phX = sunX + (targetX - sunX) * tPhase;
          const phY = sunY + (panelPivotY - sunY) * tPhase;
          ctx.fillStyle = `rgba(254, 243, 199, ${(0.95 * (1 - tPhase * 0.35)).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(phX, phY, isFull ? 4 : 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 12. Primary Tilted Solar Array with Hydraulic Tilt Actuator & Silicon Cell Grid
      // Pedestal Mast
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(panelPivotX, baseGroundY);
      ctx.lineTo(panelPivotX, panelPivotY);
      ctx.stroke();

      // Hydraulic Tilt Actuator Arm connecting pedestal to tilted underside
      const halfW = arrayWidth / 2;
      const attachX = panelPivotX + Math.cos(visualTiltRad) * (halfW * 0.42);
      const attachY = panelPivotY + Math.sin(visualTiltRad) * (halfW * 0.42);
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(panelPivotX, baseGroundY - 12);
      ctx.lineTo(attachX, attachY);
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.fillRect(panelPivotX - 30, baseGroundY - 5, 60, 8);

      // Array Body
      ctx.save();
      ctx.translate(panelPivotX, panelPivotY);
      ctx.rotate(visualTiltRad);

      const panelThickness = isFull ? 19 : 14;
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-halfW, -panelThickness / 2, arrayWidth, panelThickness, 4);
      ctx.fill();
      ctx.stroke();

      const glintBrightness = alt > 0 ? 0.25 + 0.75 * inst.cosIncidence : 0.06;
      const cellGrad = ctx.createLinearGradient(-halfW, 0, halfW, 0);
      cellGrad.addColorStop(0, '#0C4A6E');
      cellGrad.addColorStop(0.5, `rgba(14, 165, 233, ${glintBrightness.toFixed(2)})`);
      cellGrad.addColorStop(1, '#075985');

      ctx.fillStyle = cellGrad;
      ctx.fillRect(-halfW + 4, -panelThickness / 2 + 2, arrayWidth - 8, panelThickness * 0.48);

      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 8; i++) {
        const cx = -halfW + (arrayWidth / 8) * i;
        ctx.beginPath();
        ctx.moveTo(cx, -panelThickness / 2 + 2);
        ctx.lineTo(cx, 0);
        ctx.stroke();
      }

      if (inst.acPowerKw > 0.2) {
        const sweep = ((timeSec * 0.55) % 1.4) - 0.2;
        const sx = -halfW + sweep * arrayWidth;
        if (sx > -halfW && sx < halfW - 14) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
          ctx.fillRect(sx, -panelThickness / 2 + 2, 14, panelThickness * 0.45);
        }
      }

      // Pyranometer irradiance dome mounted on panel edge
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(halfW - 10, -panelThickness / 2, 4, Math.PI, 0);
      ctx.fill();

      // Pivot Pin
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();

      // 13. Realistic Animated Mathematical Protractor & Orthogonal Vector Projection Proof
      if (vecs) {
        const vecLen = isFull ? 124 : 88;
        const nx = Math.sin(visualTiltRad);
        const ny = -Math.cos(visualTiltRad);
        const nTipX = panelPivotX + nx * vecLen;
        const nTipY = panelPivotY + ny * vecLen;

        // Horizontal reference dashed axis & Protractor Semicircle
        ctx.save();
        ctx.strokeStyle = alt > 4 ? 'rgba(15, 23, 42, 0.22)' : 'rgba(248, 250, 252, 0.22)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(panelPivotX, panelPivotY, vecLen * 0.72, Math.PI, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(panelPivotX - vecLen * 0.8, panelPivotY);
        ctx.lineTo(panelPivotX + vecLen * 0.8, panelPivotY);
        ctx.stroke();

        // Protractor degree tick marks every 15 degrees
        ctx.setLineDash([]);
        for (let deg = 0; deg <= 180; deg += 15) {
          const rad = (deg * Math.PI) / 180;
          const r1 = vecLen * 0.68;
          const r2 = vecLen * 0.74;
          ctx.beginPath();
          ctx.moveTo(panelPivotX - Math.cos(rad) * r1, panelPivotY - Math.sin(rad) * r1);
          ctx.lineTo(panelPivotX - Math.cos(rad) * r2, panelPivotY - Math.sin(rad) * r2);
          ctx.stroke();
        }
        ctx.restore();

        // Normal Vector N
        ctx.strokeStyle = '#0284C7';
        ctx.fillStyle = '#0284C7';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(panelPivotX, panelPivotY);
        ctx.lineTo(nTipX, nTipY);
        ctx.stroke();

        const nAng = Math.atan2(ny, nx);
        ctx.beginPath();
        ctx.moveTo(nTipX, nTipY);
        ctx.lineTo(nTipX - 10 * Math.cos(nAng - 0.4), nTipY - 10 * Math.sin(nAng - 0.4));
        ctx.lineTo(nTipX - 10 * Math.cos(nAng + 0.4), nTipY - 10 * Math.sin(nAng + 0.4));
        ctx.closePath();
        ctx.fill();

        ctx.font = '700 12px "IBM Plex Mono", monospace';
        ctx.fillText('N (Normal)', nTipX + 8, nTipY - 4);

        if (alt > 0.5) {
          const dxS = sunX - panelPivotX;
          const dyS = sunY - panelPivotY;
          const distS = Math.hypot(dxS, dyS) || 1;
          const sx = dxS / distS;
          const sy = dyS / distS;
          const sLen = vecLen;
          const sTipX = panelPivotX + sx * sLen;
          const sTipY = panelPivotY + sy * sLen;

          // Sun Vector S
          ctx.strokeStyle = '#D97706';
          ctx.fillStyle = '#D97706';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(panelPivotX, panelPivotY);
          ctx.lineTo(sTipX, sTipY);
          ctx.stroke();

          const sAng = Math.atan2(sy, sx);
          ctx.beginPath();
          ctx.moveTo(sTipX, sTipY);
          ctx.lineTo(sTipX - 10 * Math.cos(sAng - 0.4), sTipY - 10 * Math.sin(sAng - 0.4));
          ctx.lineTo(sTipX - 10 * Math.cos(sAng + 0.4), sTipY - 10 * Math.sin(sAng + 0.4));
          ctx.closePath();
          ctx.fill();

          ctx.fillText('S (Sun)', sTipX + (sx >= 0 ? 8 : -62), sTipY - 6);

          // Orthogonal Cosine Projection Drop-line onto Normal N!
          // proj_N(S) = (S . N) * N
          const dotProj = sx * nx + sy * ny;
          if (dotProj > 0.05) {
            const projX = panelPivotX + nx * (sLen * dotProj);
            const projY = panelPivotY + ny * (sLen * dotProj);

            ctx.save();
            ctx.strokeStyle = '#059669';
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(sTipX, sTipY);
            ctx.lineTo(projX, projY);
            ctx.stroke();

            // Highlighted cosine magnitude segment along N
            ctx.setLineDash([]);
            ctx.lineWidth = 4.5;
            ctx.strokeStyle = 'rgba(5, 150, 105, 0.8)';
            ctx.beginPath();
            ctx.moveTo(panelPivotX, panelPivotY);
            ctx.lineTo(projX, projY);
            ctx.stroke();

            // Label cos(theta_i) right at projection point
            ctx.fillStyle = '#065F46';
            ctx.font = '700 11px "IBM Plex Mono", monospace';
            ctx.fillText(`|S|cosθᵢ = ${inst.cosIncidence.toFixed(2)}`, projX + 8, projY + 12);
            ctx.restore();
          }

          // Shaded Sector Wedge for θᵢ
          ctx.fillStyle = 'rgba(245, 158, 11, 0.24)';
          ctx.beginPath();
          ctx.moveTo(panelPivotX, panelPivotY);
          const diff = ((sAng - nAng + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          ctx.arc(panelPivotX, panelPivotY, 44, nAng, nAng + diff, diff < 0);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 14. Live Accumulated Integral Waveform Mini-Scope (Fullscreen Maths Overlay)
      if (isFull) {
        const scopeW = 246;
        const scopeH = 112;
        const sx = 16;
        const sy = 82;

        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(sx, sy, scopeW, scopeH, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#E2E8F0';
        ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('Live Integral Accumulation ∫ P(t) dt', sx + 12, sy + 18);

        // Plot curve from 5h to 20h inside mini-scope
        const gx0 = sx + 12;
        const gy0 = sy + 92;
        const gw = scopeW - 24;
        const gh = 56;
        const maxCap = Math.max(1, p.arrayCapacityKw);

        // Accumulated area up to current timeOfDay
        let totalIntegral = 0;
        ctx.beginPath();
        ctx.moveTo(gx0, gy0);
        for (let t = 5; t <= Math.min(20, p.timeOfDay); t += 0.25) {
          const st = computeInstantSolarState(p, t);
          const px = gx0 + ((t - 5) / 15) * gw;
          const py = gy0 - Math.min(1, st.acPowerKw / maxCap) * gh;
          ctx.lineTo(px, py);
          totalIntegral += st.acPowerKw * 0.25;
        }
        const curX = gx0 + ((Math.min(20, Math.max(5, p.timeOfDay)) - 5) / 15) * gw;
        ctx.lineTo(curX, gy0);
        ctx.closePath();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
        ctx.fill();

        // Full day dashed outline
        ctx.beginPath();
        for (let t = 5; t <= 20; t += 0.25) {
          const st = computeInstantSolarState(p, t);
          const px = gx0 + ((t - 5) / 15) * gw;
          const py = gy0 - Math.min(1, st.acPowerKw / maxCap) * gh;
          if (t === 5) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = '#38BDF8';
        ctx.font = '700 11px "IBM Plex Mono", monospace';
        ctx.fillText(`Yield so far: ${totalIntegral.toFixed(2)} kWh`, sx + 12, sy + 106);
        ctx.restore();
      }

      // 15. Top-Left Live Trigonometry & Power Telemetry Card
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.93)';
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.95)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(16, 16, 286, 58, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = liveMode ? '#047857' : '#475569';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      const modeTag = liveMode ? 'REAL-TIME' : 'SIMULATION';
      ctx.fillText(
        `${modeTag} · ${formatTimeWithSeconds(p.timeOfDay)} · Tilt β = ${p.panelTilt}°`,
        26,
        36
      );

      ctx.fillStyle = '#0F172A';
      ctx.font = '700 13.5px "IBM Plex Mono", monospace';
      ctx.fillText(
        alt > 0.5
          ? `cos(${inst.incidenceAngleDeg.toFixed(1)}°) = ${(inst.cosIncidence * 100).toFixed(1)}% · ${inst.acPowerKw.toFixed(2)} kW`
          : `Sun below horizon (α=${alt.toFixed(1)}°) · 0.00 kW`,
        26,
        59
      );
      ctx.restore();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className="w-full h-full block" />;
};
