'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { MapPin } from 'lucide-react';
import type { PublicTourCardData } from '@/components/tours/PublicTourCard';
import { useCurrency } from '@/context/CurrencyContext';

export interface MappableTour extends PublicTourCardData {
  latitude?: number | null;
  longitude?: number | null;
  destination: {
    name: string;
    slug: string;
    latitude?: number | null;
    longitude?: number | null;
  } | null;
}

export default function CatalogMapView({ tours }: { tours: MappableTour[] }) {
  const mapRef = useRef<HTMLDivElement>(null);
  const { formatPrice } = useCurrency();

  const pins = tours
    .map((t) => {
      const lat = t.latitude ?? t.destination?.latitude ?? null;
      const lng = t.longitude ?? t.destination?.longitude ?? null;
      if (typeof lat !== 'number' || typeof lng !== 'number') return null;
      const trans = t.translations as Record<string, { title?: string }> | null;
      const title = trans?.en?.title || t.slug;
      const price = t.priceAdult ?? t.adultPrice ?? t.basePriceUSD ?? t.basePrice ?? 0;
      return {
        id: t.id,
        slug: t.slug,
        title,
        lat,
        lng,
        priceLabel: price > 0 ? formatPrice(price) : 'View',
        destinationName: t.destination?.name || 'Global',
      };
    })
    .filter((p): p is NonNullable<typeof p> => p !== null);

  useEffect(() => {
    if (!mapRef.current || pins.length === 0) return;

    let mapInstance: any = null;
    let isMounted = true;

    (async () => {
      const L = (await import('leaflet')).default;
      if (!isMounted || !mapRef.current) return;

      // Inject Leaflet CSS once
      if (!document.getElementById('talago-leaflet-css')) {
        const link = document.createElement('link');
        link.id = 'talago-leaflet-css';
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
      }

      mapInstance = L.map(mapRef.current, {
        center: [pins[0].lat, pins[0].lng],
        zoom: 10,
        scrollWheelZoom: false,
      });

      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        maxZoom: 19,
      }).addTo(mapInstance);

      const bounds = L.latLngBounds([]);

      pins.forEach((p) => {
        const icon = L.divIcon({
          className: 'talago-price-pin',
          html: `<div style="background:#0B1528;color:#00E5FF;border:1.5px solid #00E5FF;border-radius:9999px;padding:4px 10px;font-weight:800;font-size:11px;white-space:nowrap;box-shadow:0 6px 16px rgba(0,0,0,0.45);">${p.priceLabel}</div>`,
          iconSize: [70, 26],
          iconAnchor: [35, 13],
        });

        const marker = L.marker([p.lat, p.lng], { icon }).addTo(mapInstance);
        marker.bindPopup(
          `<div style="min-width:180px;font-family:system-ui,sans-serif;">
            <strong style="display:block;font-size:13px;margin-bottom:4px;color:#070F1E;">${p.title}</strong>
            <span style="display:block;font-size:11px;color:#475569;margin-bottom:6px;">${p.destinationName} · ${p.priceLabel}</span>
            <a href="/experiences/${p.slug}" style="color:#0284C7;font-weight:700;font-size:12px;text-decoration:none;">View Details →</a>
          </div>`
        );
        bounds.extend([p.lat, p.lng]);
      });

      if (pins.length > 1) {
        mapInstance.fitBounds(bounds, { padding: [40, 40] });
      }
    })();

    return () => {
      isMounted = false;
      if (mapInstance) {
        mapInstance.remove();
      }
    };
  }, [pins]);

  if (pins.length === 0) {
    return (
      <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-12 text-center">
        <MapPin className="mx-auto h-10 w-10 text-[#00E5FF]/50" />
        <p className="mt-3 text-sm font-bold text-white">No geo-located listings in this filter yet</p>
        <p className="mt-1 text-xs text-slate-400">
          Add GPS coordinates to destinations or listings in Admin to display them on the live map.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#0B1528] shadow-2xl">
        <div ref={mapRef} className="h-[460px] w-full" />
      </div>
      <div className="flex flex-wrap gap-2">
        {pins.slice(0, 8).map((p) => (
          <Link
            key={p.id}
            href={`/experiences/${p.slug}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0B1528] px-3 py-1.5 text-xs text-slate-300 hover:border-[#00E5FF]/40 hover:text-white"
          >
            <span className="font-bold text-[#00E5FF]">{p.priceLabel}</span>
            <span className="truncate max-w-[160px]">{p.title}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
