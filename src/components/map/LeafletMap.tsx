"use client";

import { useEffect, useRef } from "react";
import type { Map as LMap, LayerGroup, Marker, Circle, Renderer } from "leaflet";
import type { LatLng } from "@/lib/types";
import { tx } from "@/lib/i18n";

export interface MapMarker {
  id: string;
  coords: LatLng;
  color: string;
  svg: string; // inner icon markup
  label: string;
  pulse?: boolean;
  approximate?: boolean;
  dashed?: boolean;
  /** Draw as a light dot (used for hundreds of everyday places) until selected. */
  small?: boolean;
}

interface Props {
  markers: MapMarker[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  center?: LatLng;
  zoom?: number;
  /** When provided, clicking the map reports coordinates (location picking). */
  onPick?: (c: LatLng) => void;
  picked?: LatLng | null;
  className?: string;
  /** Change this value to make the map fit all markers. */
  fitKey?: string;
  interactive?: boolean;
  /** The visitor's live position, drawn as a blue dot with its accuracy circle. */
  me?: { pos: [number, number]; accuracy: number | null } | null;
  /** Change focus.key to fly the map to focus.to. */
  focus?: { key: string; to: LatLng; zoom?: number } | null;
}

// Standard OpenStreetMap tiles: free, no key. Fine for a low-traffic prototype under the OSM tile usage policy.
const TILE = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

function pinHtml(m: MapMarker, selected: boolean) {
  const size = selected ? 42 : 34;
  return `<div class="hy-marker ${selected ? "hy-marker-selected" : ""}" style="position:relative;width:${size}px;height:${size}px;color:${m.color}">
    ${m.pulse ? '<span class="hy-pulse"></span>' : ""}
    <div style="width:100%;height:100%;border-radius:9999px;background:${m.dashed ? "#fffdf9" : m.color};border:${m.dashed ? `2px dashed ${m.color}` : "2.5px solid #fffdf9"};box-shadow:0 4px 12px -2px rgb(40 25 10 / .35);display:flex;align-items:center;justify-content:center;color:${m.dashed ? m.color : "#fff"}">
      <div style="width:${size * 0.48}px;height:${size * 0.48}px;display:flex">${m.svg}</div>
    </div>
  </div>`;
}

export default function LeafletMap({ markers, selectedId, onSelect, center = [23.55, 53.3], zoom = 8, onPick, picked, className, fitKey, interactive = true, me, focus }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const layer = useRef<LayerGroup | null>(null);
  const pickMarker = useRef<Marker | null>(null);
  const L = useRef<typeof import("leaflet") | null>(null);
  const canvas = useRef<Renderer | null>(null);
  const meLayer = useRef<LayerGroup | null>(null);
  const onSelectRef = useRef(onSelect);
  const onPickRef = useRef(onPick);
  useEffect(() => {
    onSelectRef.current = onSelect;
    onPickRef.current = onPick;
  });

  // Create map once
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const leaflet = await import("leaflet");
      if (cancelled || !el.current || map.current) return;
      L.current = leaflet;
      const m = leaflet.map(el.current, {
        center,
        zoom,
        zoomControl: false,
        scrollWheelZoom: interactive,
        dragging: interactive,
        doubleClickZoom: interactive,
        touchZoom: interactive,
        attributionControl: true,
      });
      if (interactive) leaflet.control.zoom({ position: "bottomright", zoomInTitle: tx("Zoom in"), zoomOutTitle: tx("Zoom out") }).addTo(m);
      leaflet.tileLayer(TILE, { attribution: ATTR, maxZoom: 19, className: "hy-tiles" }).addTo(m);
      m.on("click", (e) => onPickRef.current?.([e.latlng.lat, e.latlng.lng]));
      canvas.current = leaflet.canvas({ padding: 0.4 });
      layer.current = leaflet.layerGroup().addTo(m);
      meLayer.current = leaflet.layerGroup().addTo(m);
      map.current = m;
      // Trigger a render of markers now that the map exists
      el.current.dispatchEvent(new CustomEvent("hy-ready"));
      setTimeout(() => m.invalidateSize(), 50);
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      layer.current = null;
      meLayer.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Draw markers
  useEffect(() => {
    const draw = () => {
      const leaflet = L.current;
      if (!leaflet || !layer.current) return;
      layer.current.clearLayers();
      const circles: Circle[] = [];
      markers.forEach((mk) => {
        const selected = mk.id === selectedId;
        if (mk.small && !selected) {
          const dot = leaflet.circleMarker(mk.coords, { renderer: canvas.current ?? undefined, radius: 6, color: "#fffdf9", weight: 1.5, fillColor: mk.color, fillOpacity: 0.95 });
          dot.bindTooltip(mk.label, { direction: "top", offset: [0, -6] });
          dot.on("click", () => onSelectRef.current?.(mk.id));
          dot.addTo(layer.current!);
          return;
        }
        if (mk.approximate) {
          circles.push(
            leaflet.circle(mk.coords, { radius: 5000, color: mk.color, weight: 1, fillColor: mk.color, fillOpacity: 0.1, dashArray: "4 4", interactive: false }).addTo(layer.current!),
          );
        }
        const size = selected ? 42 : 34;
        const icon = leaflet.divIcon({ html: pinHtml(mk, selected), className: "", iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
        const marker = leaflet.marker(mk.coords, { icon, title: tx(mk.label), alt: tx(mk.label), keyboard: true, riseOnHover: true, zIndexOffset: selected ? 1000 : 0 });
        marker.on("click", () => onSelectRef.current?.(mk.id));
        marker.on("keypress", (e) => {
          const key = (e.originalEvent as KeyboardEvent).key;
          if (key === "Enter" || key === " ") onSelectRef.current?.(mk.id);
        });
        marker.addTo(layer.current!);
      });
    };
    draw();
    const node = el.current;
    node?.addEventListener("hy-ready", draw);
    return () => node?.removeEventListener("hy-ready", draw);
  }, [markers, selectedId]);

  // Fly to selection
  useEffect(() => {
    const m = map.current;
    if (!m || !selectedId) return;
    const mk = markers.find((x) => x.id === selectedId);
    if (mk) m.flyTo(mk.coords, Math.max(m.getZoom(), 10), { duration: 0.6 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // Fit bounds on demand
  useEffect(() => {
    const leaflet = L.current;
    const m = map.current;
    if (!leaflet || !m || !fitKey || markers.length === 0) return;
    const b = leaflet.latLngBounds(markers.map((x) => x.coords));
    m.fitBounds(b.pad(0.15), { maxZoom: 11, animate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  // The visitor's own position
  const meKey = me ? `${me.pos[0].toFixed(5)},${me.pos[1].toFixed(5)},${me.accuracy}` : "";
  useEffect(() => {
    const draw = () => {
      const leaflet = L.current;
      if (!leaflet || !meLayer.current) return;
      meLayer.current.clearLayers();
      if (!me) return;
      if (me.accuracy && me.accuracy < 3000) {
        leaflet.circle(me.pos, { radius: me.accuracy, color: "#2563eb", weight: 1, fillColor: "#2563eb", fillOpacity: 0.08, interactive: false }).addTo(meLayer.current);
      }
      const icon = leaflet.divIcon({ className: "", html: '<div class="hy-me"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });
      leaflet.marker(me.pos, { icon, interactive: false, zIndexOffset: 2000, keyboard: false }).addTo(meLayer.current);
    };
    draw();
    const node = el.current;
    node?.addEventListener("hy-ready", draw);
    return () => node?.removeEventListener("hy-ready", draw);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meKey]);

  // Fly to a requested point (e.g. "Near me")
  useEffect(() => {
    if (!focus) return;
    const go = () => map.current?.flyTo(focus.to, focus.zoom ?? 12, { duration: 0.8 });
    if (map.current) go();
    else {
      const node = el.current;
      node?.addEventListener("hy-ready", go, { once: true });
      return () => node?.removeEventListener("hy-ready", go);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.key]);

  // Picked location marker
  useEffect(() => {
    const leaflet = L.current;
    const m = map.current;
    if (!leaflet || !m) return;
    pickMarker.current?.remove();
    pickMarker.current = null;
    if (picked) {
      const icon = leaflet.divIcon({
        className: "",
        html: `<div style="width:22px;height:22px;border-radius:9999px;background:#c2643f;border:3px solid #fff;box-shadow:0 0 0 6px rgb(194 100 63 / .25)"></div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });
      pickMarker.current = leaflet.marker(picked, { icon }).addTo(m);
    }
  }, [picked]);

  // Keep map sized when container changes
  useEffect(() => {
    if (!el.current) return;
    const ro = new ResizeObserver(() => map.current?.invalidateSize());
    ro.observe(el.current);
    return () => ro.disconnect();
  }, []);

  return <div ref={el} className={className} style={{ cursor: onPick ? "crosshair" : undefined }} role="application" aria-label={tx("Interactive map of Al Dhafra")} />;
}
