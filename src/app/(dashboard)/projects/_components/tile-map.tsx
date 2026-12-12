/* eslint-disable @next/next/no-img-element -- map tiles are plain OpenStreetMap images */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Minus, Navigation, Plus, Star } from "lucide-react";
import type { GeoPoint } from "./projects-api";

const TILE = 256;
const MIN_ZOOM = 3;
const MAX_ZOOM = 18;
const METERS_PER_MILE = 1609.344;

export type MapMarker = GeoPoint & { id: string; color: string; label: string; detail?: string };

/** Web-Mercator world pixel coordinates at a zoom level */
const project = ({ lat, lng }: GeoPoint, zoom: number) => {
  const scale = TILE * 2 ** zoom;
  const sin = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180);
  return { x: ((lng + 180) / 360) * scale, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale };
};

const metersPerPixel = (lat: number, zoom: number) => (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom;

/** Zoom at which the ring fills roughly 40% of the shorter side */
const fitZoom = (lat: number, miles: number, size: number) => {
  for (let zoom = MAX_ZOOM; zoom >= MIN_ZOOM; zoom -= 1) {
    if ((miles * METERS_PER_MILE) / metersPerPixel(lat, zoom) <= size * 0.4) return zoom;
  }
  return MIN_ZOOM;
};

type Props = { center: GeoPoint; ringMiles: number; markers: MapMarker[]; centerLabel?: string };

export default function TileMap({ center, ringMiles, markers, centerLabel = "Selected Property" }: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(14);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hovered, setHovered] = useState<string | null>(null);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Re-frame whenever the ring or the property changes
  useEffect(() => {
    if (!size.width) return;
    setZoom(fitZoom(center.lat, ringMiles, Math.min(size.width, size.height)));
    setPan({ x: 0, y: 0 });
  }, [center.lat, center.lng, ringMiles, size.width, size.height]);

  const origin = useMemo(() => {
    const middle = project(center, zoom);
    return { x: middle.x - size.width / 2 - pan.x, y: middle.y - size.height / 2 - pan.y };
  }, [center, zoom, size, pan]);

  const tiles = useMemo(() => {
    if (!size.width) return [];
    const count = 2 ** zoom;
    const list: Array<{ key: string; src: string; left: number; top: number }> = [];
    for (let tx = Math.floor(origin.x / TILE); tx <= Math.floor((origin.x + size.width) / TILE); tx += 1) {
      for (let ty = Math.floor(origin.y / TILE); ty <= Math.floor((origin.y + size.height) / TILE); ty += 1) {
        if (ty < 0 || ty >= count) continue;
        const wrapped = ((tx % count) + count) % count;
        list.push({ key: `${zoom}-${tx}-${ty}`, src: `https://tile.openstreetmap.org/${zoom}/${wrapped}/${ty}.png`, left: tx * TILE - origin.x, top: ty * TILE - origin.y });
      }
    }
    return list;
  }, [origin, size, zoom]);

  const toScreen = (point: GeoPoint) => {
    const world = project(point, zoom);
    return { left: world.x - origin.x, top: world.y - origin.y };
  };
  const centerPos = toScreen(center);
  const ringRadius = (ringMiles * METERS_PER_MILE) / metersPerPixel(center.lat, zoom);
  const changeZoom = (step: number) => { setZoom((value) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value + step))); setPan({ x: 0, y: 0 }); };

  return (
    <div
      ref={frame}
      className="relative h-full w-full cursor-grab touch-none select-none overflow-hidden bg-[#E8EEF4] active:cursor-grabbing"
      onPointerDown={(event) => { drag.current = { x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId); }}
      onPointerMove={(event) => {
        if (!drag.current) return;
        const dx = event.clientX - drag.current.x;
        const dy = event.clientY - drag.current.y;
        drag.current = { x: event.clientX, y: event.clientY };
        setPan((value) => ({ x: value.x + dx, y: value.y + dy }));
      }}
      onPointerUp={() => { drag.current = null; }}
      onPointerCancel={() => { drag.current = null; }}
    >
      {tiles.map((tile) => <img key={tile.key} src={tile.src} alt="" draggable={false} className="absolute h-64 w-64 max-w-none" style={{ left: tile.left, top: tile.top }} />)}

      <span className="pointer-events-none absolute rounded-full border-2 border-[#2861E7] bg-[#2861E7]/10" style={{ left: centerPos.left - ringRadius, top: centerPos.top - ringRadius, width: ringRadius * 2, height: ringRadius * 2 }} />

      {markers.map((marker) => {
        const pos = toScreen(marker);
        return (
          <button
            type="button"
            key={marker.id}
            aria-label={marker.label}
            onPointerDown={(event) => event.stopPropagation()}
            onMouseEnter={() => setHovered(marker.id)}
            onMouseLeave={() => setHovered(null)}
            onFocus={() => setHovered(marker.id)}
            onBlur={() => setHovered(null)}
            className="absolute -translate-x-1/2 -translate-y-full"
            style={{ left: pos.left, top: pos.top }}
          >
            <svg viewBox="0 0 24 32" className="h-7 w-[21px] drop-shadow"><path d="M12 0C5.4 0 0 5.3 0 11.9 0 20.8 12 32 12 32s12-11.2 12-20.1C24 5.3 18.6 0 12 0z" fill={marker.color} /><circle cx="12" cy="12" r="4.5" fill="white" /></svg>
            {hovered === marker.id && (
              <span className="absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 whitespace-nowrap rounded-[3px] bg-[#151D30] px-2 py-1 text-left text-[10px] text-white shadow">
                <b className="block">{marker.label}</b>{marker.detail && <span className="text-[#C9D5E4]">{marker.detail}</span>}
              </span>
            )}
          </button>
        );
      })}

      <span className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-full flex-col items-center" style={{ left: centerPos.left, top: centerPos.top }}>
        <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#E5303A] shadow-md"><Star className="h-4 w-4 fill-white text-white" /></span>
        <span className="mt-1 whitespace-nowrap rounded-[3px] bg-[#E5303A] px-2 py-0.5 text-[10px] font-medium text-white shadow">{centerLabel}</span>
      </span>

      <span className="pointer-events-none absolute left-3 top-3 flex h-11 w-11 flex-col items-center justify-center rounded-md bg-white text-[9px] font-semibold text-[#151D30] shadow"><span>N</span><Navigation className="h-4 w-4 fill-[#151D30]" /></span>

      <div className="absolute bottom-6 right-3 flex flex-col overflow-hidden rounded-md bg-white shadow" onPointerDown={(event) => event.stopPropagation()}>
        <button type="button" aria-label="Zoom in" onClick={() => changeZoom(1)} className="flex h-9 w-9 items-center justify-center border-b border-[#E2E8F0] text-[#151D30] hover:bg-[#F1F5FA]"><Plus className="h-4 w-4" /></button>
        <button type="button" aria-label="Zoom out" onClick={() => changeZoom(-1)} className="flex h-9 w-9 items-center justify-center text-[#151D30] hover:bg-[#F1F5FA]"><Minus className="h-4 w-4" /></button>
      </div>

      <span className="absolute bottom-0 right-0 bg-white/80 px-1.5 text-[9px] text-[#46566E]">
        © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline" onPointerDown={(event) => event.stopPropagation()}>OpenStreetMap</a> contributors
      </span>
    </div>
  );
}
