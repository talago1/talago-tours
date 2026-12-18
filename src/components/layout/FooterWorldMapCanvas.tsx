'use client';

import React, { useEffect, useRef } from 'react';

export interface FooterWorldMapCanvasProps {
  enabled?: boolean;
  speed?: number;
  dotColor?: string;
  arcColor?: string;
}

// Continent polygons in [lon, lat] degrees for an accurate world dot-matrix silhouette
const CONTINENT_POLYGONS: Array<Array<[number, number]>> = [
  // North America
  [[-168, 65], [-140, 70], [-95, 70], [-60, 52], [-66, 44], [-80, 25], [-90, 21], [-83, 9], [-78, 8], [-92, 14], [-105, 20], [-115, 32], [-125, 48], [-150, 60]],
  // Greenland
  [[-55, 60], [-42, 60], [-20, 72], [-25, 82], [-62, 80]],
  // South America
  [[-78, 10], [-62, 10], [-35, -6], [-38, -16], [-48, -26], [-58, -38], [-68, -54], [-74, -50], [-72, -30], [-81, -5]],
  // Europe
  [[-10, 36], [-9, 43], [-2, 43], [2, 51], [8, 55], [10, 58], [18, 68], [30, 70], [45, 66], [42, 44], [28, 41], [23, 37], [15, 38], [8, 44], [3, 42], [-5, 36]],
  // UK & Ireland
  [[-10, 51], [-5, 58], [1, 57], [1, 51]],
  // Africa
  [[-17, 15], [-6, 35], [10, 37], [32, 31], [43, 12], [51, 12], [40, -10], [35, -26], [20, -35], [15, -25], [10, -5], [5, 5], [-8, 5], [-17, 14]],
  // Madagascar
  [[44, -25], [47, -25], [50, -13], [45, -16]],
  // Asia + Middle East + India + SE Asia
  [[27, 41], [42, 43], [60, 68], [105, 73], [145, 70], [175, 65], [160, 55], [140, 50], [130, 40], [122, 30], [110, 20], [104, 2], [96, 16], [80, 8], [72, 20], [60, 25], [48, 29], [36, 30], [34, 36]],
  // Japan
  [[130, 31], [135, 34], [141, 41], [145, 44], [139, 36]],
  // Indonesia / Borneo / New Guinea
  [[96, 5], [118, 4], [120, -8], [106, -7]],
  [[131, -2], [148, -6], [148, -10], [135, -6]],
  // Australia
  [[114, -22], [130, -12], [142, -11], [153, -25], [148, -38], [136, -35], [115, -34]],
  // New Zealand
  [[167, -46], [178, -37], [174, -36], [166, -45]],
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

function pointInPoly(lon: number, lat: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect =
      yi > lat !== yj > lat &&
      lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isLand(lon: number, lat: number): boolean {
  return CONTINENT_POLYGONS.some((poly) => pointInPoly(lon, lat, poly));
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
    for (let lon = -172; lon <= 178; lon += 4.5) {
      for (let lat = -54; lat <= 74; lat += 4.5) {
        if (isLand(lon, lat)) {
          landDots.push({
            nx: (lon + 180) / 360,
            ny: (85 - lat) / 150,
          });
        }
      }
    }

    const routes = Array.from({ length: 10 }, (_, idx) => {
      const a = MAP_HUBS[idx % MAP_HUBS.length];
      const b = MAP_HUBS[(idx * 3 + 2) % MAP_HUBS.length];
      return {
        ax: (a.lon + 180) / 360,
        ay: (85 - a.lat) / 150,
        bx: (b.lon + 180) / 360,
        by: (85 - b.lat) / 150,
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

      // Keep a locked 2.2:1 map aspect ratio centered inside the footer so continents never stretch
      const mapW = Math.min(w, h * 2.35);
      const mapH = mapW / 2.2;
      const ox = (w - mapW) / 2;
      const oy = (h - mapH) / 2;

      // Faint lat/lon terrain graticule
      ctx.strokeStyle = dotColor;
      ctx.globalAlpha = 0.05;
      ctx.lineWidth = 0.7;
      for (let gLon = -150; gLon <= 150; gLon += 30) {
        const gx = ox + ((gLon + 180) / 360) * mapW;
        ctx.beginPath();
        ctx.moveTo(gx, oy);
        ctx.lineTo(gx, oy + mapH);
        ctx.stroke();
      }
      for (let gLat = -30; gLat <= 60; gLat += 30) {
        const gy = oy + ((85 - gLat) / 150) * mapH;
        ctx.beginPath();
        ctx.moveTo(ox, gy);
        ctx.lineTo(ox + mapW, gy);
        ctx.stroke();
      }

      // Faint continent & regional borders
      ctx.strokeStyle = dotColor;
      ctx.globalAlpha = 0.17;
      ctx.lineWidth = 0.85;
      for (const poly of CONTINENT_POLYGONS) {
        if (poly.length < 2) continue;
        ctx.beginPath();
        poly.forEach(([lon, lat], idx) => {
          const px = ox + ((lon + 180) / 360) * mapW;
          const py = oy + ((85 - lat) / 150) * mapH;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.stroke();
      }

      // Flat map grid dots (terrain texture)
      ctx.fillStyle = dotColor;
      ctx.globalAlpha = 0.26;
      const dotR = w < 640 ? 1.0 : 1.3;
      for (const d of landDots) {
        ctx.beginPath();
        ctx.arc(ox + d.nx * mapW, oy + d.ny * mapH, dotR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Hub dots
      ctx.globalAlpha = 0.72;
      for (const hub of MAP_HUBS) {
        const hx = ox + ((hub.lon + 180) / 360) * mapW;
        const hy = oy + ((85 - hub.lat) / 150) * mapH;
        ctx.beginPath();
        ctx.arc(hx, hy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Animated flowing airline route lines + moving pulse
      const t = now * 0.00035 * Math.max(0.2, speed);
      for (const r of routes) {
        const x1 = ox + r.ax * mapW;
        const y1 = oy + r.ay * mapH;
        const x2 = ox + r.bx * mapW;
        const y2 = oy + r.by * mapH;
        const dist = Math.hypot(x2 - x1, y2 - y1);
        const mx = (x1 + x2) / 2;
        const my = Math.min(y1, y2) - Math.min(75, dist * 0.26);

        // Soft base route arc
        ctx.setLineDash([]);
        ctx.strokeStyle = arcColor;
        ctx.globalAlpha = 0.16;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(mx, my, x2, y2);
        ctx.stroke();

        // Flowing animated dashed line moving along the route
        ctx.setLineDash([6, 7]);
        ctx.lineDashOffset = -(now * 0.032 * Math.max(0.25, speed) + r.phase * 40);
        ctx.strokeStyle = arcColor;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(mx, my, x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);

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
      className="pointer-events-none absolute inset-0 h-full w-full opacity-65 sm:opacity-75"
    />
  );
}
