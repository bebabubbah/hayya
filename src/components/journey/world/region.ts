// Chapter 6: a stylised 3D model of the Al Dhafra region at night, generated in code (three.js).
// Town positions come from public coordinates (src/data/journey.ts). The coastline, islands, roads,
// farms and buildings are simplified shapes: this is an illustration, not a survey or a live model.
// Each town also has a street-level set (townSets.ts) that the camera dives into.

import * as THREE from "three";
import type { Feature } from "@/data/journey";
import { fbm, mulberry, ridged, smooth } from "./noise";
import { createTownSets } from "./townSets";

// ─── map projection: 1° of latitude ≈ 100 units ───────────
const LON0 = 52.9;
const LAT0 = 23.75;
const K = 100;
const KX = K * Math.cos((24 * Math.PI) / 180);
export const project = (lat: number, lon: number) => ({ x: (lon - LON0) * KX, z: -(lat - LAT0) * K });
const unproject = (x: number, z: number) => ({ lon: x / KX + LON0, lat: -z / K + LAT0 });

// Simplified coastline (lon, lat) from the Qatar side in the west to Abu Dhabi in the east.
const COAST: [number, number][] = [
  [51.2, 24.62], [51.55, 24.45], [51.62, 24.25], [51.78, 24.08], [52.05, 24.03], [52.4, 24.06],
  [52.73, 24.14], [53.0, 24.06], [53.3, 24.08], [53.45, 24.11], [53.75, 24.14], [54.05, 24.22], [54.45, 24.36], [54.9, 24.5],
];
function coastLat(lon: number) {
  if (lon <= COAST[0][0]) return COAST[0][1];
  for (let i = 1; i < COAST.length; i++) {
    const [x1, y1] = COAST[i];
    if (lon <= x1) {
      const [x0, y0] = COAST[i - 1];
      return y0 + ((lon - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return COAST[COAST.length - 1][1];
}
// Islands as soft ellipses (lat, lon, radius in units). Delma, Sir Bani Yas and Marawah are named in the app.
const ISLANDS: [number, number, number][] = [
  [24.5, 52.31, 2.6],
  [24.32, 52.6, 4.2],
  [24.29, 53.3, 3.4],
  [24.38, 52.9, 1.8],
  [24.22, 52.2, 1.4],
];

/** Height of the model at x, z: sea below 0, sabkha flats on the coast, dunes growing towards the Rub' al Khali. */
function heightAt(x: number, z: number) {
  const { lat, lon } = unproject(x, z);
  const inland = coastLat(lon) - lat; // degrees inland from the coast
  const south = smooth(23.9, 22.9, lat);
  const dunes = ridged(x * 0.05 + 7, z * 0.05) * 5.5 * south + fbm(x * 0.09, z * 0.09) * 1.1;
  let h = 0.25 + smooth(0, 0.25, inland) * (0.4 + dunes);
  h = inland < 0 ? -2.2 + smooth(-0.04, 0, inland) * 2.3 : h;
  for (const [ila, ilo, r] of ISLANDS) {
    const p = project(ila, ilo);
    const d = Math.hypot((x - p.x) * 0.8, z - p.z);
    h = Math.max(h, -2.2 + (1 - smooth(r * 0.6, r * 1.25, d)) * 2.9 + fbm(x * 0.3, z * 0.3) * 0.25 * (1 - smooth(0, r, d)));
  }
  return h;
}
/** Liwa's farms follow a crescent at the northern edge of the sands. */
const liwaLat = (lon: number) => 23.12 - 0.09 * ((lon - 53.75) / 0.5) ** 2;

// Approximate roads between towns (lon, lat waypoints). Simplified, not a road map.
const ROADS: [number, number][][] = [
  [[53.7, 23.65], [53.74, 23.4], [53.79, 23.13]],
  [[53.7, 23.65], [53.55, 23.9], [53.45, 24.1]],
  [[53.7, 23.65], [53.25, 23.76], [52.81, 23.84], [52.73, 24.11]],
  [[51.77, 24.05], [52.2, 24.02], [52.73, 24.11], [53.1, 24.03], [53.45, 24.1], [54.0, 24.18], [54.6, 24.38]],
  [[53.35, 23.13], [53.79, 23.13], [54.2, 23.06]],
  [[53.79, 23.13], [53.95, 22.98]],
];

export interface RegionView {
  /** map: the regional model; town: the street-level set of one town */
  mode: "map" | "town";
  /** dip to black while cutting between the map and a town */
  fade: number;
  /** the town being visited, if any */
  town: string | null;
}

export interface Region {
  scene: THREE.Scene;
  streetScene: THREE.Scene;
  /** Camera position and target for 0..1 through the chapter, and what is on screen. */
  cameraAt: (u: number, pos: THREE.Vector3, look: THREE.Vector3) => RegionView;
  anchor: (id: string) => THREE.Vector3 | null;
  update: (t: number, dt: number, view: RegionView, cam: THREE.Vector3) => void;
  compile: (renderer: THREE.WebGLRenderer, camera: THREE.Camera) => void;
}

export function createRegion(towns: Feature[], opts: { hi: boolean; reducedMotion: boolean }): Region {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#060914");
  scene.fog = new THREE.Fog("#0a0f1f", 160, 620);
  const rnd = mulberry(1971);

  scene.add(new THREE.HemisphereLight("#3a4a78", "#0b0a10", 0.9));
  const moon = new THREE.DirectionalLight("#b8c6ff", 1.1);
  moon.position.set(-120, 200, 80);
  scene.add(moon);

  // land
  const W = 420;
  const D = 300;
  const g = new THREE.PlaneGeometry(W, D, opts.hi ? 260 : 170, opts.hi ? 190 : 120);
  g.rotateX(-Math.PI / 2);
  g.translate(-10, 0, 0);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const sandD = new THREE.Color("#2a2019");
  const sandL = new THREE.Color("#7a5a3e");
  const sabkha = new THREE.Color("#5b5248");
  const farm = new THREE.Color("#23361f");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
    const { lat, lon } = unproject(x, z);
    c.copy(sandD).lerp(sandL, Math.min(1, Math.max(0, h / 6)) * 0.8 + fbm(x * 0.2, z * 0.2) * 0.2);
    const inland = coastLat(lon) - lat;
    c.lerp(sabkha, (1 - smooth(0.02, 0.18, inland)) * 0.55);
    if (lon > 53.25 && lon < 54.3) c.lerp(farm, (1 - smooth(0.015, 0.05, Math.abs(lat - liwaLat(lon)))) * 0.75);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const landMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  // a faint survey grid on the land, the "digital twin" look
  landMat.onBeforeCompile = (sh) => {
    sh.vertexShader = `varying vec3 vW;\n${sh.vertexShader}`.replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = `varying vec3 vW;\n${sh.fragmentShader}`.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
       vec2 gq = abs(fract(vW.xz / 10.0) - 0.5) / fwidth(vW.xz / 10.0);
       float gl = 1.0 - min(min(gq.x, gq.y), 1.0);
       totalEmissiveRadiance += vec3(0.85, 0.62, 0.38) * gl * 0.07 * step(0.05, vW.y);`,
    );
  };
  scene.add(new THREE.Mesh(g, landMat));

  // sea
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, D * 2), new THREE.MeshStandardMaterial({ color: "#0a1830", roughness: 0.35, metalness: 0.3, transparent: true, opacity: 0.92 }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.05;
  scene.add(sea);

  // glowing coastline
  const coastPts: THREE.Vector3[] = [];
  for (let lon = 51.2; lon <= 54.9; lon += 0.01) {
    const p = project(coastLat(lon), lon);
    coastPts.push(new THREE.Vector3(p.x, 0.08, p.z));
  }
  const glow = (color: string, opacity: number) => new THREE.LineBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(coastPts), glow("#5fb2e6", 0.55)));

  // roads, with moving lights along them
  const roadCurves: THREE.CatmullRomCurve3[] = [];
  for (const r of ROADS) {
    const pts = r.map(([lon, lat]) => {
      const p = project(lat, lon);
      return new THREE.Vector3(p.x, 0, p.z);
    });
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.2);
    const sampled = curve.getSpacedPoints(Math.ceil(curve.getLength() / 0.8)).map((q) => q.setY(Math.max(0.1, heightAt(q.x, q.z)) + 0.12));
    roadCurves.push(new THREE.CatmullRomCurve3(sampled));
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(sampled), glow("#f0b46e", 0.42)));
  }
  const CARS = opts.hi ? 90 : 50;
  const cars = Array.from({ length: CARS }, (_, i) => ({ road: i % roadCurves.length, t: rnd(), v: (0.004 + rnd() * 0.006) * (rnd() < 0.5 ? 1 : -1) }));
  const carPos = new Float32Array(CARS * 3);
  const carGeo = new THREE.BufferGeometry();
  carGeo.setAttribute("position", new THREE.BufferAttribute(carPos, 3));
  const carMat = new THREE.PointsMaterial({ color: "#ffe2b0", size: 0.55, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  scene.add(new THREE.Points(carGeo, carMat));
  const v = new THREE.Vector3();
  const placeCars = (dt: number) => {
    cars.forEach((car, i) => {
      const len = roadCurves[car.road].getLength();
      car.t = (((car.t + (car.v * dt * 60) / Math.max(1, len / 20)) % 1) + 1) % 1;
      roadCurves[car.road].getPointAt(car.t, v);
      carPos.set([v.x, v.y + 0.1, v.z], i * 3);
    });
    (carGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  };
  placeCars(0);

  // Liwa farms: small dark-green plots along the crescent
  const farms: { x: number; z: number }[] = [];
  for (let i = 0; i < (opts.hi ? 900 : 500); i++) {
    const lon = 53.3 + rnd() * 1.0;
    const lat = liwaLat(lon) + (rnd() - 0.5) * 0.05;
    farms.push(project(lat, lon));
  }
  const farmMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.12, 0.9), new THREE.MeshStandardMaterial({ color: "#2d4a26", roughness: 1 }), farms.length);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  farms.forEach((f, i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * Math.PI);
    s.set(0.6 + rnd(), 1, 0.6 + rnd());
    m4.compose(v.set(f.x, heightAt(f.x, f.z) + 0.05, f.z), q, s);
    farmMesh.setMatrixAt(i, m4);
  });
  scene.add(farmMesh);

  // towns: lit blocks, a beam of light and a ring on the ground
  const SIZE: Record<string, { n: number; r: number; tall?: number }> = {
    "town-liwa": { n: 160, r: 5 },
    "town-madinat-zayed": { n: 190, r: 3.6 },
    "town-mirfa": { n: 120, r: 2.6 },
    "town-ghayathi": { n: 100, r: 2.3 },
    "town-ruwais": { n: 200, r: 3.8, tall: 3.2 },
    "town-sila": { n: 70, r: 1.9 },
    "town-delma": { n: 45, r: 1.3 },
    "town-sir-bani-yas": { n: 14, r: 1.5 },
  };
  const blocks: { x: number; z: number; w: number; d: number; h: number; lit: number }[] = [];
  const anchors = new Map<string, THREE.Vector3>();
  const beams = new Map<string, { beam: THREE.Mesh; ring: THREE.Mesh; mat: THREE.ShaderMaterial; ringMat: THREE.MeshBasicMaterial }>();
  const beamGeo = new THREE.CylinderGeometry(0.12, 0.12, 18, 8, 1, true);
  beamGeo.translate(0, 9, 0);
  const ringGeo = new THREE.RingGeometry(0.9, 1.05, 48);
  ringGeo.rotateX(-Math.PI / 2);
  for (const t of towns) {
    if (!t.at) continue;
    const p = project(t.at.lat, t.at.lon);
    const conf = SIZE[t.id] ?? { n: 60, r: 2 };
    const isLiwa = t.id === "town-liwa";
    for (let i = 0; i < conf.n; i++) {
      let x: number;
      let z: number;
      if (isLiwa) {
        // villages strung along the crescent rather than one centre
        const lon = t.at.lon + (rnd() - 0.5) * 0.9;
        const pp = project(liwaLat(lon) + 0.035 + (rnd() - 0.5) * 0.02, lon);
        x = pp.x;
        z = pp.z;
        if (rnd() < 0.55) {
          x = p.x + (rnd() - 0.5) * conf.r * 1.6;
          z = p.z + (rnd() - 0.5) * conf.r * 0.9;
        }
      } else {
        const a = rnd() * Math.PI * 2;
        const rr = Math.sqrt(rnd()) * conf.r;
        x = p.x + Math.cos(a) * rr;
        z = p.z + Math.sin(a) * rr;
      }
      // snap to a street grid
      x = Math.round(x / 0.7) * 0.7;
      z = Math.round(z / 0.7) * 0.7;
      if (heightAt(x, z) < 0.05) continue;
      const tall = conf.tall && rnd() < 0.12 ? conf.tall * (0.5 + rnd()) : 0;
      blocks.push({ x, z, w: 0.3 + rnd() * 0.3, d: 0.3 + rnd() * 0.3, h: tall || 0.18 + rnd() * rnd() * 1.1, lit: rnd() });
    }
    const y = heightAt(p.x, p.z);
    anchors.set(t.id, new THREE.Vector3(p.x, y + 2.4, p.z));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uI: { value: 0.5 } },
      vertexShader: `varying float vY; void main(){ vY = position.y / 18.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uI; varying float vY; void main(){ gl_FragColor = vec4(vec3(1.0, 0.78, 0.5) * uI * pow(1.0 - vY, 2.2), 1.0); }`,
    });
    const beam = new THREE.Mesh(beamGeo, mat);
    beam.position.set(p.x, y, p.z);
    const ringMat = new THREE.MeshBasicMaterial({ color: "#ffd08a", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(p.x, y + 0.08, p.z);
    ring.scale.setScalar(conf.r * 1.3);
    scene.add(beam, ring);
    beams.set(t.id, { beam, ring, mat, ringMat });
  }
  const bMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: "#ffffff" }), blocks.length);
  const warm = new THREE.Color("#ffc983");
  const dim = new THREE.Color("#3b4054");
  blocks.forEach((b, i) => {
    m4.compose(v.set(b.x, heightAt(b.x, b.z), b.z), q.identity(), s.set(b.w, b.h, b.d));
    bMesh.setMatrixAt(i, m4);
    bMesh.setColorAt(i, c.copy(dim).lerp(warm, b.lit < 0.55 ? 0.15 + b.lit * 0.5 : 0.75 + b.lit * 0.25));
  });
  scene.add(bMesh);

  // stars
  const STARS = opts.hi ? 2400 : 1400;
  const sp = new Float32Array(STARS * 3);
  for (let i = 0; i < STARS; i++) {
    const a = rnd() * Math.PI * 2;
    const e = Math.asin(rnd() * 0.95 + 0.05);
    sp.set([Math.cos(a) * Math.cos(e) * 900, Math.sin(e) * 900, Math.sin(a) * Math.cos(e) * 900], i * 3);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: "#dfe6ff", size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.8, fog: false })));

  // ─── the tour: map overview → for each town: fly over the map, dive in, travel through the town, rise out → overview ───
  const order = ["town-liwa", "town-madinat-zayed", "town-mirfa", "town-sir-bani-yas", "town-delma", "town-ruwais", "town-ghayathi", "town-sila"].filter((id) => anchors.has(id));
  const streets = createTownSets(order, opts);
  const centre = project(23.75, 53.0);
  const overview = { eye: new THREE.Vector3(centre.x + 60, 230, centre.z + 230), look: new THREE.Vector3(centre.x + 20, 0, centre.z + 10) };
  const ending = { eye: new THREE.Vector3(centre.x - 10, 175, centre.z + 175), look: new THREE.Vector3(centre.x - 10, 0, centre.z - 5) };
  const high = (id: string) => {
    const a = anchors.get(id)!;
    return { eye: a.clone().add(new THREE.Vector3(7, 28, 32)), look: a.clone() };
  };
  const close = (id: string) => {
    const a = anchors.get(id)!;
    return { eye: a.clone().add(new THREE.Vector3(0.5, 1.2, 1.5)), look: a.clone().add(new THREE.Vector3(0, -2.4, -0.4)) };
  };
  type Pose = { eye: THREE.Vector3; look: THREE.Vector3 };
  const mid = new THREE.Vector3();
  const lerpPose = (a: Pose, b: Pose, k: number, pos: THREE.Vector3, look: THREE.Vector3, arc = 0) => {
    pos.lerpVectors(a.eye, b.eye, k);
    pos.y += Math.sin(Math.PI * k) * arc;
    look.lerpVectors(a.look, b.look, k);
  };
  const ease = (k: number) => k * k * (3 - 2 * k);
  const A = 0.1;
  const B = 0.94;
  const SEG = (B - A) / Math.max(1, order.length);
  const view: RegionView = { mode: "map", fade: 0, town: null };

  return {
    scene,
    streetScene: streets.scene,
    cameraAt: (u, pos, look) => {
      view.mode = "map";
      view.fade = 0;
      view.town = null;
      if (u < A || !order.length) {
        pos.copy(overview.eye);
        look.copy(overview.look);
        return view;
      }
      if (u >= B) {
        lerpPose(high(order[order.length - 1]), ending, ease(smooth(B, B + 0.035, u)), pos, look);
        return view;
      }
      const x = (u - A) / SEG;
      const i = Math.min(order.length - 1, Math.floor(x));
      const sgt = x - i;
      const id = order[i];
      const from = i === 0 ? overview : high(order[i - 1]);
      if (sgt >= 0.06 && sgt < 0.97) view.town = id;
      view.fade = Math.max(1 - smooth(0, 0.03, Math.abs(sgt - 0.2)), 1 - smooth(0, 0.03, Math.abs(sgt - 0.9)));
      if (sgt < 0.1) {
        const k = ease(sgt / 0.1);
        mid.subVectors(from.eye, high(id).eye);
        lerpPose(from, high(id), k, pos, look, Math.min(60, mid.length() * 0.25));
      } else if (sgt < 0.2) {
        const k = (sgt - 0.1) / 0.1;
        lerpPose(high(id), close(id), k * k * k, pos, look);
      } else if (sgt < 0.9) {
        view.mode = "town";
        const k = (sgt - 0.2) / 0.7;
        streets.sets[i].at(k * 0.12 + ease(k) * 0.88, pos, look);
      } else {
        const k = (sgt - 0.9) / 0.1;
        lerpPose(close(id), high(id), 1 - (1 - k) ** 3, pos, look);
      }
      return view;
    },
    anchor: (id) => anchors.get(id) ?? null,
    update: (t, dt, v, cam) => {
      if (v.mode === "town") {
        streets.show(v.town);
        streets.follow(cam);
        streets.sets.find((st) => st.id === v.town)?.update(t, dt, cam);
        return;
      }
      if (!opts.reducedMotion) placeCars(dt);
      for (const [id, b] of beams) {
        const on = id === v.town;
        b.mat.uniforms.uI.value += ((on ? 1.25 : 0.38) - b.mat.uniforms.uI.value) * Math.min(1, dt * 4);
        const pulse = opts.reducedMotion ? 0.5 : (t * 0.5 + id.length * 0.13) % 1;
        b.ring.scale.setScalar((SIZE[id]?.r ?? 2) * (1.1 + pulse * 0.8));
        b.ringMat.opacity = (on ? 0.75 : 0.3) * (1 - pulse);
      }
    },
    compile: (renderer, camera) => {
      renderer.compile(scene, camera);
      for (const st of streets.sets) st.group.visible = true;
      renderer.compile(streets.scene, camera);
      streets.show(null);
    },
  };
}
