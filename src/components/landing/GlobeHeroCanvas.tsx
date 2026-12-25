'use client';

import React, { useEffect, useRef } from 'react';

export interface GlobeHeroCanvasProps {
  autoRotate?: boolean;
  rotationSpeed?: number;
  arcCount?: number;
  dotColor?: string;
  arcColor?: string;
  className?: string;
}

const GLOBAL_HUBS = [
  { lat: 27.2579, lon: 33.8116 },
  { lat: 30.0444, lon: 31.2357 },
  { lat: 25.2048, lon: 55.2708 },
  { lat: 41.0082, lon: 28.9784 },
  { lat: 36.8969, lon: 30.7133 },
  { lat: 48.8566, lon: 2.3522 },
  { lat: 51.5074, lon: -0.1278 },
  { lat: 40.7128, lon: -74.006 },
  { lat: 35.6762, lon: 139.6503 },
  { lat: 4.1755, lon: 73.5093 },
];

function latLonToVec3(latDeg: number, lonDeg: number) {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  return {
    x: Math.cos(lat) * Math.sin(lon),
    y: Math.sin(lat),
    z: Math.cos(lat) * Math.cos(lon),
  };
}

export default function GlobeHeroCanvas({
  autoRotate = true,
  rotationSpeed = 1,
  arcCount = 12,
  dotColor = '#4A9EC0',
  arcColor = '#E8C15D',
  className = '',
}: GlobeHeroCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let angleY = 0.4;
    const tiltX = 0.25;

    const spherePoints: Array<{ x: number; y: number; z: number }> = [];
    const numDots = 460;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < numDots; i++) {
      const y = 1 - (i / (numDots - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      spherePoints.push({ x: Math.cos(theta) * r, y, z: Math.sin(theta) * r });
    }

    const totalArcs = Math.max(2, Math.min(20, arcCount));
    const arcs = Array.from({ length: totalArcs }, (_, idx) => {
      const from = GLOBAL_HUBS[idx % GLOBAL_HUBS.length];
      const to = GLOBAL_HUBS[(idx * 5 + 3) % GLOBAL_HUBS.length];
      return {
        a: latLonToVec3(from.lat, from.lon),
        b: latLonToVec3(to.lat, to.lon),
        phase: (idx / totalArcs) * Math.PI * 2,
      };
    });

    const project = (p: { x: number; y: number; z: number }, cx: number, cy: number, radius: number) => {
      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const x1 = p.x * cosY - p.z * sinY;
      const z1 = p.x * sinY + p.z * cosY;
      const cosX = Math.cos(tiltX);
      const sinX = Math.sin(tiltX);
      const y2 = p.y * cosX - z1 * sinX;
      const z2 = p.y * sinX + z1 * cosX;
      return { sx: cx + x1 * radius, sy: cy - y2 * radius, z: z2 };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w > 0 && h > 0) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    resize();
    window.addEventListener('resize', resize);
    const ro = typeof ResizeObserver !== 'undefined' && canvas.parentElement
      ? new ResizeObserver(resize)
      : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);

    let lastTime = performance.now();
    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (autoRotate) angleY += dt * 0.18 * rotationSpeed;

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      const radius = Math.min(w, h) * (w < 640 ? 0.48 : 0.44);
      const cx = w > 900 ? w * 0.72 : w * 0.5;
      const cy = h * 0.5;

      const grad = ctx.createRadialGradient(cx, cy, radius * 0.15, cx, cy, radius * 1.15);
      grad.addColorStop(0, 'rgba(74, 158, 192, 0.22)');
      grad.addColorStop(0.55, 'rgba(19, 34, 56, 0.34)');
      grad.addColorStop(1, 'rgba(12, 23, 38, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.15, 0, Math.PI * 2);
      ctx.fill();

      for (const pt of spherePoints) {
        const proj = project(pt, cx, cy, radius);
        if (proj.z < -0.15) continue;
        ctx.fillStyle = dotColor;
        ctx.globalAlpha = 0.22 + Math.max(0, proj.z) * 0.72;
        ctx.beginPath();
        ctx.arc(proj.sx, proj.sy, proj.z > 0.3 ? 1.7 : 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const tGlobal = now * 0.001 * Math.max(0.2, rotationSpeed);
      for (const arc of arcs) {
        const pA = project(arc.a, cx, cy, radius);
        const pB = project(arc.b, cx, cy, radius);
        if (pA.z < -0.25 && pB.z < -0.25) continue;
        const pMid = project(
          { x: (arc.a.x + arc.b.x) * 0.68, y: (arc.a.y + arc.b.y) * 0.68, z: (arc.a.z + arc.b.z) * 0.68 },
          cx,
          cy,
          radius,
        );

        // Faint base arc
        ctx.setLineDash([]);
        ctx.strokeStyle = arcColor;
        ctx.globalAlpha = 0.16;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pA.sx, pA.sy);
        ctx.quadraticCurveTo(pMid.sx, pMid.sy, pB.sx, pB.sy);
        ctx.stroke();

        // Flowing animated dashed line along the 3D globe arc
        ctx.setLineDash([5, 6]);
        ctx.lineDashOffset = -(now * 0.03 * Math.max(0.25, rotationSpeed) + arc.phase * 30);
        ctx.strokeStyle = arcColor;
        ctx.globalAlpha = 0.6;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pA.sx, pA.sy);
        ctx.quadraticCurveTo(pMid.sx, pMid.sy, pB.sx, pB.sy);
        ctx.stroke();
        ctx.setLineDash([]);

        const progress = ((tGlobal * 0.45 + arc.phase) % 1 + 1) % 1;
        const inv = 1 - progress;
        const px = inv * inv * pA.sx + 2 * inv * progress * pMid.sx + progress * progress * pB.sx;
        const py = inv * inv * pA.sy + 2 * inv * progress * pMid.sy + progress * progress * pB.sy;

        // Tangent angle for airplane chevron orientation
        const tx = 2 * inv * (pMid.sx - pA.sx) + 2 * progress * (pB.sx - pMid.sx);
        const ty = 2 * inv * (pMid.sy - pA.sy) + 2 * progress * (pB.sy - pMid.sy);
        const angle = Math.atan2(ty, tx);

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle);
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = '#F4F7FA';
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(-4, -3.5);
        ctx.lineTo(-1.5, 0);
        ctx.lineTo(-4, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.globalAlpha = 1;
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      ro?.disconnect();
    };
  }, [autoRotate, rotationSpeed, arcCount, dotColor, arcColor]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none h-full w-full ${className}`}
    />
  );
}
