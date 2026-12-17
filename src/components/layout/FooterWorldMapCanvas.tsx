'use client';

import React, { useEffect, useRef } from 'react';

export interface FooterWorldMapCanvasProps {
  enabled?: boolean;
  speed?: number;
  dotColor?: string;
  arcColor?: string;
}

// Approximate continent bounding boxes (lonMin, lonMax, latMin, latMax) for clean flat dot-matrix world silhouette
const LAND_BOXES: Array<[number, number, number, number]> = [
  [-165, -55, 15, 70],   // North America
  [-82, -35, -55, 12],   // South America
  [-10, 40, 36, 70],     // Europe
  [-18, 51, -35, 35],    // Africa
  [40, 145, 8, 72],      // Asia
  [112, 154, -42, -12],  // Australia
];

const MAP_HUBS: Array<{ lat: number; lon: number }> = [
  { lat: 27.25, lon: 33.81 },  // Hurghada
  { lat: 30.04, lon: 31.23 },  // Cairo
  { lat: 36.89, lon: 30.71 },  // Antalya
  { lat: 41.01, lon: 28.97 },  // Istanbul
  { lat: 25.2, lon: 55.27 },   // Dubai
  { lat: 48.85, lon: 2.35 },   // Paris
  { lat: 51.5, lon: -0.12 },   // London
  { lat: 40.71, lon: -74.0 },  // New York
  { lat: 35.67, lon: 139.65 }, // Tokyo
  { lat: -33.86, lon: 151.2 }, // Sydney
];

function isLand(lon: number, lat: number): boolean {
  for (const [x1, x2, y1, y2] of LAND_BOXES) {
    if (lon >= x1 && lon <= x2 && lat >= y1 && lat <= y2) {
      // Carve out Atlantic/Mediterranean/Sahara gaps subtly for organic shape
      if (lat > 32 && lat < 38 && lon > -5 && lon < 28) return false;
      return true;
    }
  }
  return false;
}

export default function FooterWorldMapCanvas({
  enabled = true,
  speed = 1,
  dotColor = '#00E5FF',
  arcColor = '#EAB308',
}: FooterWorldMapCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const landDots: Array<{ nx: number; ny: number }> = [];
    for (let lon = -170; lon <= 170; lon += 6) {
      for (let lat = -55; lat <= 70; lat += 6) {
        if (isLand(lon, lat)) {
          landDots.push({
            nx: (lon + 180) / 360,
            ny: (90 - lat) / 180,
          });
        }
      }
    }

    const routes = Array.from({ length: 10 }, (_, idx) => {
      const a = MAP_HUBS[idx % MAP_HUBS.length];
      const b = MAP_HUBS[(idx * 3 + 2) % MAP_HUBS.length];
      return {
        ax: (a.lon + 180) / 360,
        ay: (90 - a.lat) / 180,
        bx: (b.lon + 180) / 360,
        by: (90 - b.lat) / 180,
        phase: idx * 0.37,
      };
    });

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

    let animId = 0;
    const render = (now: number) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      // Flat map grid dots
      ctx.fillStyle = dotColor;
      ctx.globalAlpha = 0.22;
      for (const d of landDots) {
        ctx.beginPath();
        ctx.arc(d.nx * w, d.ny * h, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Hub dots
      ctx.globalAlpha = 0.65;
      for (const hub of MAP_HUBS) {
        const hx = ((hub.lon + 180) / 360) * w;
        const hy = ((90 - hub.lat) / 180) * h;
        ctx.beginPath();
        ctx.arc(hx, hy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Airline-style animated arcs between hubs
      const t = now * 0.00035 * Math.max(0.2, speed);
      for (const r of routes) {
        const x1 = r.ax * w;
        const y1 = r.ay * h;
        const x2 = r.bx * w;
        const y2 = r.by * h;
        const dist = Math.hypot(x2 - x1, y2 - y1);
        const mx = (x1 + x2) / 2;
        const my = Math.min(y1, y2) - Math.min(90, dist * 0.28);

        ctx.strokeStyle = arcColor;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(mx, my, x2, y2);
        ctx.stroke();

        const p = ((t + r.phase) % 1 + 1) % 1;
        const inv = 1 - p;
        const px = inv * inv * x1 + 2 * inv * p * mx + p * p * x2;
        const py = inv * inv * y1 + 2 * inv * p * my + p * p * y2;

        ctx.globalAlpha = 0.95;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.5;
        ctx.fillStyle = arcColor;
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [enabled, speed, dotColor, arcColor]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-44 w-full opacity-55 sm:inset-0 sm:h-full sm:opacity-75"
    />
  );
}
