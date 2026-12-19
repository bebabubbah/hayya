"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { GeoJSONSource, Map as MlMap, Marker as MlMarker } from "maplibre-gl";
import { Box, Layers2, Map as MapIcon, Mountain, Satellite } from "lucide-react";
import type { LatLng } from "@/lib/types";
import { UAE_VIEW } from "@/data/uae";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";
import type { MapMarker } from "./LeafletMap";

// Hayya's map in 3D, built only on free, key-less sources:
//  • Vector map and building footprints with heights: OpenFreeMap ("Liberty" style), from OpenStreetMap data.
//  • Terrain elevation: AWS Terrain Tiles (Terrarium encoding, from SRTM and other public elevation data).
//  • Satellite imagery: Esri World Imagery (free, no key; attribution shown on the map).
// Buildings rise only where OpenStreetMap has them; heights come from mapped heights or levels, so
// coverage varies by city. Nothing is invented where data is missing: the map simply stays flat there.

const LeafletMap = dynamic(() => import("./LeafletMap"), { ssr: false, loading: () => <div className="h-full w-full skeleton" /> });

const STYLE = "https://tiles.openfreemap.org/styles/liberty";
const TERRAIN = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
const TERRAIN_ATTR = '<a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles</a>';
const SATELLITE = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const SATELLITE_ATTR = 'Imagery © <a href="https://www.esri.com/" target="_blank" rel="noopener">Esri</a>, Maxar, Earthstar Geographics';
const PITCH_3D = 55;

export interface Map3DProps {
  markers: MapMarker[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  center?: LatLng;
  zoom?: number;
  /** Location picking: clicking the map or dragging the pin reports coordinates. */
  onPick?: (c: LatLng) => void;
  picked?: LatLng | null;
  className?: string;
  /** Change this value to fit all markers. */
  fitKey?: string;
  interactive?: boolean;
  me?: { pos: [number, number]; accuracy: number | null } | null;
  /** Change focus.key to fly to focus.to. */
  focus?: { key: string; to: LatLng; zoom?: number } | null;
  /** Start tilted in 3D (default true). */
  start3d?: boolean;
  /** Start with satellite imagery instead of the street map (default true). */
  satellite?: boolean;
  /** Show the 3D / rotate controls overlay. */
  controls?: boolean;
  /** Reports the map's centre after it moves (used by pickers). */
  onMoveEnd?: (c: LatLng) => void;
  label?: string;
}

function webglOk() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

const ll = (c: LatLng): [number, number] => [c[1], c[0]];

/** A circle polygon of `radius` metres, for approximate areas and location accuracy. */
function circle(c: LatLng, radius: number, steps = 48) {
  const coords: [number, number][] = [];
  const dLat = radius / 111_320;
  const dLon = radius / (111_320 * Math.cos((c[0] * Math.PI) / 180));
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    coords.push([c[1] + dLon * Math.cos(a), c[0] + dLat * Math.sin(a)]);
  }
  return { type: "Feature" as const, properties: {}, geometry: { type: "Polygon" as const, coordinates: [coords] } };
}

function pinEl(m: MapMarker, selected: boolean) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = cx("hy-pin3d", selected && "hy-pin3d-selected", m.dashed && "hy-pin3d-dashed");
  el.style.setProperty("--pin", m.color);
  el.setAttribute("aria-label", tx(m.label));
  el.title = tx(m.label);
  el.innerHTML = `<span class="hy-pin3d-body">${m.pulse ? '<span class="hy-pulse"></span>' : ""}<span class="hy-pin3d-head"><span class="hy-pin3d-icon">${m.svg}</span></span><span class="hy-pin3d-stem"></span></span>`;
  return el;
}

/** The style's own label colours, saved before satellite changes them, so the street map gets them back. */
const labelColours = new WeakMap<MlMap, Map<string, { text: unknown; halo: unknown }>>();

/** On satellite, 3D buildings go see-through and labels turn white with a dark halo so they read on imagery. */
function styleForSatellite(m: MlMap, on: boolean) {
  let saved = labelColours.get(m);
  if (!saved) {
    saved = new Map();
    for (const l of m.getStyle().layers) if (l.type === "symbol") saved.set(l.id, { text: m.getPaintProperty(l.id, "text-color"), halo: m.getPaintProperty(l.id, "text-halo-color") });
    labelColours.set(m, saved);
  }
  for (const l of m.getStyle().layers) {
    if (l.type === "fill-extrusion") m.setPaintProperty(l.id, "fill-extrusion-opacity", on ? 0.55 : 0.88);
    const orig = saved.get(l.id);
    if (!orig || orig.text === undefined) continue;
    m.setPaintProperty(l.id, "text-color", (on ? "#ffffff" : orig.text) as never);
    m.setPaintProperty(l.id, "text-halo-color", (on ? "rgba(0,0,0,0.75)" : (orig.halo ?? "#ffffff")) as never);
  }
}

export default function Map3D(props: Map3DProps) {
  const [gl, setGl] = useState<boolean | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setGl(webglOk());
  }, []);
  if (gl === null) return <div className={cx("skeleton", props.className)} />;
  if (!gl) return <LeafletMap {...props} />;
  return <Map3DInner {...props} />;
}

function Map3DInner({ markers, selectedId, onSelect, center = UAE_VIEW.center, zoom = UAE_VIEW.zoom, onPick, picked, className, fitKey, interactive = true, me, focus, start3d = true, satellite = true, controls = true, onMoveEnd, label }: Map3DProps) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const lib = useRef<typeof import("maplibre-gl") | null>(null);
  const pins = useRef<Map<string, MlMarker>>(new Map());
  const pickPin = useRef<MlMarker | null>(null);
  const meMarker = useRef<MlMarker | null>(null);
  const [ready, setReady] = useState(false);
  const [is3d, setIs3d] = useState(start3d);
  const [sat, setSat] = useState(satellite);
  const cb = useRef({ onSelect, onPick, onMoveEnd });
  useEffect(() => {
    cb.current = { onSelect, onPick, onMoveEnd };
  });

  // Create the map once
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const maplibre = await import("maplibre-gl");
      if (cancelled || !el.current) return;
      // the worker is copied to public/vendor by scripts/copy-maplibre-worker.mjs (bundlers can't place it)
      maplibre.setWorkerUrl(`/vendor/maplibre-gl-worker.mjs?v=${maplibre.getVersion()}`);
      lib.current = maplibre;
      const m = new maplibre.Map({
        container: el.current,
        style: STYLE,
        center: ll(center),
        zoom,
        pitch: start3d ? PITCH_3D : 0,
        bearing: start3d ? -12 : 0,
        maxPitch: 75,
        interactive,
        attributionControl: { compact: true, customAttribution: [TERRAIN_ATTR, SATELLITE_ATTR] },
        cooperativeGestures: false,
        dragRotate: true,
        touchPitch: true,
        locale: { "NavigationControl.ZoomIn": tx("Zoom in"), "NavigationControl.ZoomOut": tx("Zoom out"), "NavigationControl.ResetBearing": tx("Reset rotation") },
      });
      map.current = m;
      // development only: lets automated browser checks drive the camera
      if (process.env.NODE_ENV !== "production") (window as unknown as { __hyMap?: MlMap }).__hyMap = m;
      if (interactive) m.addControl(new maplibre.NavigationControl({ visualizePitch: true, showCompass: true }), "bottom-right");
      m.on("load", () => {
        // Terrain (one source for 3D relief, a second one for soft hillshading, as MapLibre recommends)
        m.addSource("hy-terrain", { type: "raster-dem", tiles: [TERRAIN], encoding: "terrarium", tileSize: 256, maxzoom: 13 });
        m.addSource("hy-hillshade", { type: "raster-dem", tiles: [TERRAIN], encoding: "terrarium", tileSize: 256, maxzoom: 13 });
        const firstSymbol = m.getStyle().layers.find((l) => l.type === "symbol")?.id;
        m.addLayer({ id: "hy-hillshade", type: "hillshade", source: "hy-hillshade", paint: { "hillshade-exaggeration": 0.35, "hillshade-shadow-color": "#6b5a48", "hillshade-highlight-color": "#fffaf2", "hillshade-accent-color": "#8a7660" } }, firstSymbol);
        // Satellite imagery under the labels, draped over the terrain in 3D
        m.addSource("hy-satellite", { type: "raster", tiles: [SATELLITE], tileSize: 256, maxzoom: 19 });
        m.addLayer({ id: "hy-satellite", type: "raster", source: "hy-satellite", layout: { visibility: satellite ? "visible" : "none" }, paint: { "raster-fade-duration": 200 } }, firstSymbol);
        if (start3d) m.setTerrain({ source: "hy-terrain", exaggeration: 1.5 });
        m.setSky({ "sky-color": "#bcd7ea", "horizon-color": "#f4e7d4", "fog-color": "#f6ecdf", "sky-horizon-blend": 0.6, "horizon-fog-blend": 0.7, "fog-ground-blend": 0.55, "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 1, 10, 0.6, 14, 0] });
        // A warmer palette for land and water, kept close to the original for readability
        const set = (id: string, prop: string, v: unknown) => m.getLayer(id) && m.setPaintProperty(id, prop as never, v as never);
        set("background", "background-color", "#f6f0e6");
        set("water", "fill-color", "#a9d3df");
        set("building-3d", "fill-extrusion-color", ["interpolate", ["linear"], ["get", "render_height"], 0, "#ece4d8", 40, "#e2d6c5", 150, "#d3c3ad"]);
        set("building-3d", "fill-extrusion-opacity", 0.88);
        if (satellite) styleForSatellite(m, true);
        // Everyday places as light dots (hundreds of them), approximate areas and the "me" accuracy ring
        m.addSource("hy-dots", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        m.addSource("hy-areas", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        m.addSource("hy-me", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        m.addLayer({ id: "hy-areas-fill", type: "fill", source: "hy-areas", paint: { "fill-color": ["get", "color"], "fill-opacity": 0.12 } });
        m.addLayer({ id: "hy-areas-line", type: "line", source: "hy-areas", paint: { "line-color": ["get", "color"], "line-width": 1.2, "line-dasharray": [2, 2] } });
        m.addLayer({ id: "hy-me-fill", type: "fill", source: "hy-me", paint: { "fill-color": "#2563eb", "fill-opacity": 0.1 } });
        m.addLayer({
          id: "hy-dots",
          type: "circle",
          source: "hy-dots",
          paint: {
            "circle-color": ["get", "color"],
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 7, 3, 12, 6, 16, 8],
            "circle-stroke-color": "#fffdf9",
            "circle-stroke-width": 1.5,
            "circle-pitch-alignment": "viewport",
          },
        });
        m.on("click", "hy-dots", (e) => {
          const id = e.features?.[0]?.properties?.id as string | undefined;
          if (id) cb.current.onSelect?.(id);
        });
        m.on("mouseenter", "hy-dots", () => (m.getCanvas().style.cursor = "pointer"));
        m.on("mouseleave", "hy-dots", () => (m.getCanvas().style.cursor = cb.current.onPick ? "crosshair" : ""));
        setReady(true);
      });
      m.on("click", (e) => {
        if (!cb.current.onPick) return;
        const hit = m.getLayer("hy-dots") ? m.queryRenderedFeatures(e.point, { layers: ["hy-dots"] }) : [];
        if (!hit.length) cb.current.onPick([e.lngLat.lat, e.lngLat.lng]);
      });
      m.on("moveend", () => {
        const c = m.getCenter();
        cb.current.onMoveEnd?.([c.lat, c.lng]);
      });
    })();
    const pinMap = pins.current;
    return () => {
      cancelled = true;
      pinMap.forEach((p) => p.remove());
      pinMap.clear();
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Markers: big pins as HTML markers (keyboard reachable), small ones as a GL layer
  useEffect(() => {
    const m = map.current;
    const L = lib.current;
    if (!ready || !m || !L) return;
    const dots = markers.filter((x) => x.small && x.id !== selectedId);
    (m.getSource("hy-dots") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: dots.map((x) => ({ type: "Feature", properties: { id: x.id, color: x.color }, geometry: { type: "Point", coordinates: ll(x.coords) } })),
    });
    (m.getSource("hy-areas") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: markers.filter((x) => x.approximate).map((x) => ({ ...circle(x.coords, 5000), properties: { color: x.color } })),
    });
    const wanted = new Map(markers.filter((x) => !x.small || x.id === selectedId).map((x) => [x.id, x]));
    for (const [id, p] of pins.current) {
      if (!wanted.has(id)) {
        p.remove();
        pins.current.delete(id);
      }
    }
    for (const [id, x] of wanted) {
      const sel = id === selectedId;
      const key = `${x.color}|${sel}|${x.dashed}|${x.pulse}|${x.coords.join(",")}`;
      const cur = pins.current.get(id);
      if (cur && cur.getElement().dataset.key === key) continue;
      cur?.remove();
      const node = pinEl(x, sel);
      node.dataset.key = key;
      node.addEventListener("click", (ev) => {
        ev.stopPropagation();
        cb.current.onSelect?.(id);
      });
      const mk = new L.Marker({ element: node, anchor: "bottom", pitchAlignment: "viewport", rotationAlignment: "viewport", subpixelPositioning: true }).setLngLat(ll(x.coords)).addTo(m);
      if (sel) node.style.zIndex = "5";
      pins.current.set(id, mk);
    }
  }, [markers, selectedId, ready]);

  // Fly to the selected item, tilted: once per selection, as soon as its pin exists (shared items load later)
  const flownTo = useRef<string | null>(null);
  useEffect(() => {
    const m = map.current;
    if (!selectedId) flownTo.current = null;
    if (!ready || !m || !selectedId || flownTo.current === selectedId) return;
    const x = markers.find((k) => k.id === selectedId);
    if (!x) return;
    flownTo.current = selectedId;
    const fly = () => m.flyTo({ center: ll(x.coords), zoom: Math.max(m.getZoom(), 13.5), pitch: is3d ? 60 : 0, duration: 1600, essential: true, padding: { top: 0, bottom: 0, left: 0, right: 0 } });
    // Right after load the terrain is still settling and cancels any animation, so wait for the first quiet moment.
    if (m.areTilesLoaded()) return void fly();
    let done = false;
    const once = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      m.off("idle", once);
      fly();
    };
    const timer = setTimeout(once, 4000); // slow devices: don't wait forever
    m.once("idle", once);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, ready, markers]);

  // Fit all markers on demand
  useEffect(() => {
    const m = map.current;
    const L = lib.current;
    if (!ready || !m || !L || !fitKey || !markers.length) return;
    const b = new L.LngLatBounds();
    markers.forEach((x) => b.extend(ll(x.coords)));
    m.fitBounds(b, { padding: 60, maxZoom: 11.5, pitch: is3d ? PITCH_3D : 0, duration: 1200 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, ready]);

  // Fly to a requested point
  useEffect(() => {
    const m = map.current;
    if (!ready || !m || !focus) return;
    m.flyTo({ center: ll(focus.to), zoom: focus.zoom ?? 12, pitch: is3d ? PITCH_3D : 0, duration: 1800, essential: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.key, ready]);

  // The visitor's own position
  const meKey = me ? `${me.pos[0].toFixed(5)},${me.pos[1].toFixed(5)},${me.accuracy}` : "";
  useEffect(() => {
    const m = map.current;
    const L = lib.current;
    if (!ready || !m || !L) return;
    meMarker.current?.remove();
    meMarker.current = null;
    (m.getSource("hy-me") as GeoJSONSource).setData({ type: "FeatureCollection", features: me && me.accuracy && me.accuracy < 3000 ? [circle(me.pos, me.accuracy)] : [] });
    if (!me) return;
    const dot = document.createElement("div");
    dot.className = "hy-me";
    meMarker.current = new L.Marker({ element: dot }).setLngLat(ll(me.pos)).addTo(m);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meKey, ready]);

  // The picked location: a draggable pin
  const pickKey = picked ? `${picked[0]},${picked[1]}` : "";
  useEffect(() => {
    const m = map.current;
    const L = lib.current;
    if (!ready || !m || !L) return;
    if (!picked) {
      pickPin.current?.remove();
      pickPin.current = null;
      return;
    }
    if (!pickPin.current) {
      const node = document.createElement("div");
      node.className = "hy-pick";
      node.setAttribute("aria-label", tx("Selected location. Drag to adjust."));
      pickPin.current = new L.Marker({ element: node, draggable: true, anchor: "bottom" }).setLngLat(ll(picked)).addTo(m);
      pickPin.current.on("dragend", () => {
        const p = pickPin.current!.getLngLat();
        cb.current.onPick?.([p.lat, p.lng]);
      });
    } else pickPin.current.setLngLat(ll(picked));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickKey, ready]);

  const toggle3d = () => {
    const m = map.current;
    if (!m) return;
    const next = !is3d;
    setIs3d(next);
    if (next) {
      m.setTerrain({ source: "hy-terrain", exaggeration: 1.5 });
      m.easeTo({ pitch: PITCH_3D, bearing: m.getBearing() || -12, duration: 900 });
    } else {
      m.setTerrain(null);
      m.easeTo({ pitch: 0, bearing: 0, duration: 900 });
    }
  };
  const toggleSatellite = () => {
    const m = map.current;
    if (!m) return;
    const next = !sat;
    setSat(next);
    m.setLayoutProperty("hy-satellite", "visibility", next ? "visible" : "none");
    styleForSatellite(m, next);
  };
  const rotate = () => map.current?.easeTo({ bearing: (map.current.getBearing() + 45) % 360, duration: 900 });

  return (
    <div className={cx("relative", className)}>
      <div ref={el} className="h-full w-full" style={{ position: "absolute", inset: 0, cursor: onPick ? "crosshair" : undefined }} role="application" aria-label={label ?? tx("Interactive 3D map of the UAE")} />
      {controls && interactive && ready && (
        <div className="absolute bottom-[132px] end-2.5 z-[2] flex flex-col overflow-hidden rounded-xl border border-line bg-white/95 shadow-card backdrop-blur" role="group" aria-label={tx("Map view")}>
          <button type="button" onClick={toggleSatellite} aria-pressed={sat} title={sat ? tx("Switch to the street map") : tx("Switch to satellite")} className={cx("grid h-[29px] w-[29px] place-items-center border-b border-line", sat ? "text-terra-600" : "text-ink-2")}>
            {sat ? <Satellite className="h-4 w-4" /> : <MapIcon className="h-4 w-4" />}
            <span className="sr-only">{sat ? tx("Satellite on") : tx("Satellite off")}</span>
          </button>
          <button type="button" onClick={toggle3d} aria-pressed={is3d} title={is3d ? tx("Switch to flat 2D") : tx("Switch to 3D")} className={cx("grid h-[29px] w-[29px] place-items-center text-[10px] font-bold", is3d ? "text-terra-600" : "text-ink-2")}>
            {is3d ? <Mountain className="h-4 w-4" /> : <Layers2 className="h-4 w-4" />}
            <span className="sr-only">{is3d ? tx("3D on") : tx("3D off")}</span>
          </button>
          <button type="button" onClick={rotate} title={tx("Rotate the view")} className="grid h-[29px] w-[29px] place-items-center border-t border-line text-ink-2">
            <Box className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
