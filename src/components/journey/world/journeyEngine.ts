// The UAE nature journey: one continuous 3D world (three.js, MIT), driven by scroll.
// Desert → ghaf woodland → Hajar wadi → mangrove coast → desert night, all generated in code.
// The sky follows the real position of the sun and moon over Al Dhafra (see sky.ts).

import * as THREE from "three";
import { chapters, chapterX, LANDSCAPE_CHAPTERS } from "@/data/journey";
import { dubaiAt, skyAt, type SkyState } from "@/lib/skyClock";
import { createSky } from "./sky";
import { createDust, createPost } from "./fx";
import { addWind, bushGeometry, bushTexture, foliageTexture, pneumatophoreGeometry, rippleTexture, rockGeometry, treeVariant } from "./flora";
import { fbm, hash, mulberry, ridged, smooth, vnoise } from "./noise";
import { createRegion } from "./region";

// ─── the land ─────────────────────────────────────────────
const BOUNDS = [-260, -540, -880, -1200];
const BLEND = 48;

export const wadiX = (z: number) => Math.sin(z * 0.011) * 16 + Math.sin(z * 0.027) * 5;
export const shoreX = (z: number) => -4 + Math.sin(z * 0.018) * 10;
const POOL = { z: -742 };

/** How much each of the five landscapes applies at depth z (sums to 1). */
export function biomeWeights(z: number): [number, number, number, number, number] {
  const c = BOUNDS.map((b) => smooth(b + BLEND, b - BLEND, z));
  return [1 - c[0], c[0] - c[1], c[1] - c[2], c[2] - c[3], c[3]];
}

const farDunes = (x: number, z: number) => smooth(70, 230, Math.abs(x)) * fbm(x * 0.006 + 40, z * 0.006) * 34;

function desertH(x: number, z: number) {
  const warp = fbm(x * 0.012 + 3, z * 0.012 - 7) * 18;
  const t = (x * 0.8 + z * 0.6) * 0.035 + warp * 0.18;
  const ridge = Math.pow(0.5 + 0.5 * Math.sin(t), 2.2);
  return ridge * 9 + fbm(x * 0.02, z * 0.02) * 7 - 5 + farDunes(x, z);
}
const ghafH = (x: number, z: number) => fbm(x * 0.015, z * 0.015) * 3.5 - 1.2 + farDunes(x, z) * 0.7;
function wadiH(x: number, z: number) {
  const dx = x - wadiX(z);
  const valley = smooth(6, 40, Math.abs(dx));
  const mount = 10 + ridged(x * 0.011 + 11, z * 0.011) * 95 + fbm(x * 0.035, z * 0.035) * 14;
  let h = 0.6 + fbm(x * 0.08, z * 0.08) * 0.7 + mount * valley;
  const pd = Math.hypot(dx, z - POOL.z);
  h -= 1.7 * (1 - smooth(4, 12, pd));
  return h;
}
function coastH(x: number, z: number) {
  const dx = x - shoreX(z);
  let h = 0.2 - dx * 0.065 + (fbm(x * 0.05, z * 0.05) - 0.5) * 0.7;
  h += 0.75 * smooth(0.55, 0.72, fbm(x * 0.04 + 5, z * 0.04)) * (1 - smooth(18, 50, dx)); // mudflat islands
  h += smooth(6, 60, -dx) * fbm(x * 0.03, z * 0.03) * 7; // dunes inland
  return Math.max(-6, h);
}
function nightH(x: number, z: number) {
  const crest = 17 * Math.exp(-((z + 1445) ** 2) / (2 * 48 * 48) - (x * x) / (2 * 80 * 80));
  return desertH(x * 0.8, z * 0.8) * 1.3 + crest;
}

export function height(x: number, z: number) {
  const w = biomeWeights(z);
  let h = 0;
  if (w[0] > 0) h += w[0] * desertH(x, z);
  if (w[1] > 0) h += w[1] * ghafH(x, z);
  if (w[2] > 0) h += w[2] * wadiH(x, z);
  if (w[3] > 0) h += w[3] * coastH(x, z);
  if (w[4] > 0) h += w[4] * nightH(x, z);
  return h;
}

const C = (s: string) => new THREE.Color(s);
const PAL = {
  duneD: C("#b8693c"),
  duneL: C("#eaa86c"),
  plainD: C("#c99a6a"),
  plainL: C("#e6c193"),
  olive: C("#8f8a58"),
  rockD: C("#33281f"),
  rockL: C("#6b5646"),
  rockR: C("#7d5a43"),
  gravel: C("#a3907a"),
  mud: C("#7d6b55"),
  beach: C("#e2cfa6"),
  seabed: C("#c7b58e"),
};

function groundColor(x: number, z: number, h: number, ny: number, out: THREE.Color) {
  const w = biomeWeights(z);
  const n = vnoise(x * 0.08, z * 0.08);
  const r = new THREE.Color(0, 0, 0);
  const tmp = new THREE.Color();
  const dune = (amp: number) => tmp.copy(PAL.duneD).lerp(PAL.duneL, Math.min(1, smooth(-5, 8 * amp, h) * 0.85 + n * 0.15));
  if (w[0] > 0) r.add(dune(1).multiplyScalar(w[0]));
  if (w[1] > 0) {
    tmp.copy(PAL.plainD).lerp(PAL.plainL, smooth(-2, 3, h) * 0.8 + n * 0.2);
    tmp.lerp(PAL.olive, smooth(0.56, 0.72, fbm(x * 0.05, z * 0.05)) * 0.45);
    r.add(tmp.multiplyScalar(w[1]));
  }
  if (w[2] > 0) {
    const steep = 1 - smooth(0.55, 0.9, ny);
    const strata = 0.5 + 0.5 * Math.sin(h * 0.55 + fbm(x * 0.02, z * 0.02) * 4);
    tmp.copy(PAL.rockL).lerp(PAL.rockR, strata * 0.45).lerp(PAL.rockD, Math.min(1, 0.2 + steep * 0.55 + n * 0.3));
    const floor = (1 - smooth(1.5, 4, h)) * smooth(0.85, 0.97, ny);
    tmp.lerp(PAL.gravel, floor * 0.85);
    r.add(tmp.multiplyScalar(w[2]));
  }
  if (w[3] > 0) {
    if (h < 0) tmp.copy(PAL.seabed).lerp(PAL.mud, smooth(-2, 0, h) * 0.6);
    else if (h < 0.5) tmp.copy(PAL.mud).lerp(PAL.beach, smooth(0.15, 0.5, h));
    else tmp.copy(PAL.beach).lerp(PAL.plainL, smooth(0.5, 3, h));
    r.add(tmp.multiplyScalar(w[3]));
  }
  if (w[4] > 0) r.add(dune(1.4).multiplyScalar(w[4]));
  out.copy(r);
  out.multiplyScalar(0.94 + hash(x * 1.3, z * 1.7) * 0.08);
  return out;
}

// ─── camera route ─────────────────────────────────────────
// [x, z, eye height] and [x, z, look height] for 17 stations: an aerial intro, then entry · hero · exit
// for each chapter, then the final overlook.
type Station = { at: [number, number, number]; look: [number, number, number] };
const W = wadiX;
const S = shoreX;
const STATIONS: Station[] = [
  { at: [46, 150, 64], look: [0, -60, 0] },
  { at: [10, 60, 6], look: [0, -40, 3] },
  { at: [-6, -110, 4.2], look: [-34, -175, 7] },
  { at: [4, -210, 5], look: [0, -300, 4] },
  { at: [0, -292, 3.4], look: [2, -350, 4] },
  { at: [-3, -398, 2.4], look: [9, -418, 4.6] },
  { at: [6, -490, 3.2], look: [W(-560), -570, 7] },
  { at: [W(-585), -585, 11], look: [W(-660), -660, 10] },
  { at: [W(-712), -712, 3.4], look: [W(-742), -742, 0.6] },
  { at: [W(-830), -830, 7], look: [W(-900), -900, 6] },
  { at: [S(-920) - 3, -920, 5], look: [S(-980) + 20, -980, 0.5] },
  { at: [S(-1040) + 3, -1040, 1.9], look: [S(-1062) + 9, -1062, 1.4] },
  { at: [S(-1140) - 2, -1140, 4.5], look: [S(-1220) - 8, -1220, 5] },
  { at: [0, -1232, 5], look: [0, -1300, 6] },
  { at: [-4, -1340, 4], look: [-12, -1400, 12] },
  { at: [0, -1405, 5], look: [0, -1470, 16] },
  { at: [0, -1442, 3.2], look: [-10, -1620, 70] },
];

const FEATURE_ANCHORS: Record<string, [number, number, number]> = {
  dunes: [-34, -175, 9],
  plants: [7, -62, 1.4],
  "ghaf-tree": [9, -418, 5.6],
  woodland: [-22, -468, 4.2],
  ophiolite: [W(-700) + 30, -700, 3],
  "wadi-pool": [W(-742), -742, 1.1],
  mangrove: [S(-1062) + 9, -1062, 2.6],
  marawah: [S(-1010) + 120, -1010, 0],
};

export interface JourneyFrame {
  /** Smoothed scroll progress, 0..1. */
  p: number;
  chapter: number;
  /** 0..1 inside the current chapter. */
  local: number;
  weights: number[];
  sky: SkyState;
  /** 0..1 how far the night chapter has fast-forwarded the sky to tonight. */
  timeLapse: number;
  started: boolean;
  /** Towns chapter: the town the camera is looking at. */
  focus: string | null;
}

export interface JourneyOptions {
  quality: "high" | "low";
  reducedMotion: boolean;
  onLoad: (p: number) => void;
  onFrame: (f: JourneyFrame) => void;
}

export interface JourneyApi {
  start: () => void;
  setScroll: (p: number) => void;
  setTimeOverride: (d: Date | null) => void;
  setHotspot: (id: string, el: HTMLElement | null) => void;
  setInputEnabled: (on: boolean) => void;
  dispose: () => void;
}

/** Landscape progress (0..1 over the five landscape chapters) → position along the route; slows down at each chapter's hero view. */
export function routeT(p: number) {
  const n = LANDSCAPE_CHAPTERS;
  const x = Math.min(0.99999, Math.max(0, p)) * n;
  const i = Math.floor(x);
  const q = x - i;
  const eased = q + (0.72 * Math.sin(2 * Math.PI * q)) / (2 * Math.PI);
  // first half: entry → hero; second half: hero → exit → next chapter's entry
  const station = eased < 0.5 ? 1 + 3 * i + eased * 2 : 2 + 3 * i + (eased - 0.5) * 4;
  return station / (STATIONS.length - 1);
}

export async function createJourney(canvas: HTMLCanvasElement, input: HTMLElement, opts: JourneyOptions): Promise<JourneyApi> {
  const hi = opts.quality === "high";
  const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
  const t0 = performance.now();
  const perfLog = typeof location !== "undefined" && location.search.includes("perf");
  const load = (p: number) => {
    if (perfLog) console.log(`[journey] ${Math.round(p * 100)}% at ${Math.round(performance.now() - t0)} ms`);
    opts.onLoad(Math.min(1, p));
  };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  let pixelRatio = Math.min(window.devicePixelRatio, hi ? 1.6 : 1.25);
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.2, 2200);
  const sky = createSky(scene, renderer, { shadowSize: hi ? 2048 : 1024, shadowExtent: 48, starCount: hi ? 4800 : 2600 });
  const fog = scene.fog as THREE.Fog;
  fog.near = 70;
  fog.far = 420;
  load(0.08);
  await frame();

  // terrain
  const WID = 720;
  const Z0 = 170;
  const Z1 = -1820;
  const LEN = Z0 - Z1;
  const segX = hi ? 200 : 120;
  const segZ = hi ? 640 : 380;
  const tg = new THREE.PlaneGeometry(WID, LEN, segX, segZ);
  tg.rotateX(-Math.PI / 2);
  tg.translate(0, 0, (Z0 + Z1) / 2);
  {
    const p = tg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
    load(0.22);
    await frame();
    tg.computeVertexNormals();
    const nrm = tg.attributes.normal as THREE.BufferAttribute;
    const cols = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      groundColor(p.getX(i), p.getZ(i), p.getY(i), nrm.getY(i), c);
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }
    tg.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    // where ripples belong: sand yes, rock and mud no
    const sand = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const w = biomeWeights(p.getZ(i));
      const h = p.getY(i);
      sand[i] = 1 - w[2] * smooth(1.5, 4, h) - w[3] * (1 - smooth(0.3, 0.8, h)) * 0.9;
    }
    tg.setAttribute("aSand", new THREE.BufferAttribute(sand, 1));
  }
  const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, bumpMap: rippleTexture(220), bumpScale: 0.9 });
  terrainMat.onBeforeCompile = (sh) => {
    sh.vertexShader = `attribute float aSand;\nvarying float vSand;\n${sh.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\nvSand = aSand;");
    const bump = THREE.ShaderChunk.bumpmap_pars_fragment.replace(/bumpScale \* texture2D/g, "bumpScale * vSand * texture2D");
    sh.fragmentShader = `varying float vSand;\n${sh.fragmentShader}`.replace("#include <bumpmap_pars_fragment>", bump);
  };
  const terrain = new THREE.Mesh(tg, terrainMat);
  terrain.receiveShadow = true;
  terrain.castShadow = true;
  scene.add(terrain);
  load(0.38);
  await frame();

  // route
  const routeP = new THREE.CatmullRomCurve3(STATIONS.map((s) => new THREE.Vector3(s.at[0], height(s.at[0], s.at[1]) + s.at[2], s.at[1])), false, "centripetal");
  const routeL = new THREE.CatmullRomCurve3(STATIONS.map((s) => new THREE.Vector3(s.look[0], height(s.look[0], s.look[1]) + s.look[2], s.look[1])), false, "centripetal");
  const routePts = routeP.getSpacedPoints(400);
  const clearOfRoute = (x: number, z: number, d: number) => {
    for (const q of routePts) if ((q.x - x) ** 2 + (q.z - z) ** 2 < d * d) return false;
    return true;
  };

  // shared time for wind and water
  const time = { value: 0 };
  const rnd = mulberry(2026);
  const m4 = new THREE.Matrix4();
  const qn = new THREE.Quaternion();
  const v3 = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const place = (mesh: THREE.InstancedMesh, list: { x: number; z: number; s: number; sy?: number; y?: number; tilt?: number }[]) => {
    list.forEach((it, i) => {
      qn.setFromEuler(new THREE.Euler((rnd() - 0.5) * (it.tilt ?? 0), rnd() * Math.PI * 2, (rnd() - 0.5) * (it.tilt ?? 0)));
      v3.set(it.x, it.y ?? height(it.x, it.z), it.z);
      sc.set(it.s, it.s * (it.sy ?? 1), it.s);
      m4.compose(v3, qn, sc);
      mesh.setMatrixAt(i, m4);
    });
    mesh.count = list.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  };
  const scatter = (n: number, accept: (x: number, z: number) => boolean, xr = 230, tries = 40) => {
    const out: { x: number; z: number }[] = [];
    let guard = 0;
    while (out.length < n && guard++ < n * tries) {
      const x = (rnd() * 2 - 1) * xr;
      const z = Z0 - 20 - rnd() * (LEN - 40);
      if (accept(x, z)) out.push({ x, z });
    }
    return out;
  };

  // ghaf trees
  const foliageTex = foliageTexture();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x3e2a1e, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ map: foliageTex, vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85, emissive: 0x2c3326, emissiveIntensity: 0.3 });
  addWind(leafMat, time, 0.012, 1.5);
  const leafDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: foliageTex, alphaTest: 0.45 });
  const trees = [treeVariant(2008), treeVariant(2011, { trunkLen: 2.6 }), treeVariant(2015, { trunkLen: 3.3, cards: 9 })];
  type Spot = { x: number; z: number; s: number; sy?: number };
  const treeSpots: Spot[][] = [[], [], []];
  treeSpots[0].push({ x: 9, z: -418, s: 1.3 });
  const treeOk = (x: number, z: number) => {
    const w = biomeWeights(z);
    const want = w[1] * 0.9 + w[0] * 0.012 + w[4] * 0.012 + w[2] * 0.05 * (Math.abs(x - wadiX(z)) < 12 ? 1 : 0);
    if (rnd() > want) return false;
    if (w[1] > 0.5 && smooth(0.4, 0.62, fbm(x * 0.03 + 9, z * 0.03)) < rnd()) return false;
    if (Math.hypot(x - 9, z + 418) < 9) return false;
    return clearOfRoute(x, z, 4.5) && height(x, z) > 0.4;
  };
  scatter(hi ? 150 : 90, treeOk, 160, 60).forEach((p, i) => treeSpots[i % 3].push({ ...p, s: 0.75 + rnd() * 0.55, sy: biomeWeights(p.z)[2] > 0.5 ? 0.7 : 1 }));
  const treeMeshes: THREE.InstancedMesh[] = [];
  trees.forEach((t, k) => {
    const wood = new THREE.InstancedMesh(t.wood, woodMat, Math.max(1, treeSpots[k].length));
    const leaves = new THREE.InstancedMesh(t.foliage, leafMat, Math.max(1, treeSpots[k].length));
    leaves.customDepthMaterial = leafDepth;
    wood.castShadow = leaves.castShadow = true;
    wood.receiveShadow = leaves.receiveShadow = true;
    place(wood, treeSpots[k].map((s) => ({ ...s, y: height(s.x, s.z) - 0.1 })));
    place(leaves, treeSpots[k].map((s) => ({ ...s, y: height(s.x, s.z) - 0.1 })));
    scene.add(wood, leaves);
    treeMeshes.push(wood, leaves);
  });
  load(0.55);
  await frame();

  // shrubs
  const bushTex = bushTexture();
  const shrubMat = new THREE.MeshStandardMaterial({ map: bushTex, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 });
  addWind(shrubMat, time, 0.06, 0.15);
  const shrubDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: bushTex, alphaTest: 0.4 });
  const shrubOk = (x: number, z: number) => {
    const w = biomeWeights(z);
    const h = height(x, z);
    const want = w[0] * 0.35 + w[1] * 0.8 + w[2] * (Math.abs(x - wadiX(z)) < 9 ? 0.5 : 0.02) + w[3] * (h > 0.6 ? 0.35 : 0) + w[4] * 0.3;
    return rnd() < want && clearOfRoute(x, z, 1.6) && h > -0.2;
  };
  const shrubSpots = scatter(hi ? 1500 : 700, shrubOk, 140);
  for (let i = 0; i < 7; i++) shrubSpots.push({ x: 7 + (rnd() - 0.5) * 6, z: -62 + (rnd() - 0.5) * 6 });
  [11, 12, 13].forEach((seed, k) => {
    const list = shrubSpots.filter((_, i) => i % 3 === k).map((p) => ({ ...p, s: 0.6 + rnd() * 1.1, y: height(p.x, p.z) - 0.08 }));
    const mesh = new THREE.InstancedMesh(bushGeometry(seed), shrubMat, Math.max(1, list.length));
    mesh.customDepthMaterial = shrubDepth;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    place(mesh, list);
    scene.add(mesh);
  });

  // boulders in the wadi
  const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true });
  const rockOk = (x: number, z: number) => {
    const w = biomeWeights(z);
    const dx = Math.abs(x - wadiX(z));
    return rnd() < w[2] * (dx < 16 ? 1 : dx < 30 ? 0.25 : 0) + w[3] * 0.02 && clearOfRoute(x, z, 2.2);
  };
  const rockSpots = scatter(hi ? 520 : 260, rockOk, 160);
  [21, 22, 23].forEach((seed, k) => {
    const list = rockSpots.filter((_, i) => i % 3 === k).map((p) => {
      const dx = Math.abs(p.x - wadiX(p.z));
      const s = dx < 9 ? 0.35 + rnd() * 1.1 : 0.7 + rnd() * 1.8;
      // sink rocks on slopes by how steep the ground is around them
      const slope = Math.abs(height(p.x + 1, p.z) - height(p.x - 1, p.z)) + Math.abs(height(p.x, p.z + 1) - height(p.x, p.z - 1));
      return { ...p, s, y: height(p.x, p.z) - s * (0.25 + Math.min(0.6, slope * 0.25)), tilt: 0.5 };
    });
    const mesh = new THREE.InstancedMesh(rockGeometry(seed), rockMat, Math.max(1, list.length));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    place(mesh, list);
    scene.add(mesh);
  });
  load(0.66);
  await frame();

  // mangroves and their breathing roots
  const mangTex = foliageTexture(31, [70, 104, 64]);
  const mangroveLeaf = new THREE.MeshStandardMaterial({ map: mangTex, vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 });
  addWind(mangroveLeaf, time, 0.02, 0.6);
  const mangroveWood = new THREE.MeshStandardMaterial({ color: 0x7d776c, roughness: 0.95 });
  const mangDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mangTex, alphaTest: 0.45 });
  const mangOk = (x: number, z: number) => {
    const w = biomeWeights(z);
    if (w[3] < 0.6) return false;
    const h = height(x, z);
    const dx = x - shoreX(z);
    return h > -0.8 && h < 0.25 && dx > -1 && dx < 34 && clearOfRoute(x, z, 3.2);
  };
  const mangSpots = scatter(hi ? 320 : 180, mangOk, 80, 120);
  for (let i = 0; i < 4; i++) mangSpots.push({ x: shoreX(-1062) + 9 + (rnd() - 0.5) * 7, z: -1062 + (rnd() - 0.5) * 7 });
  [31, 32, 33].forEach((seed, k) => {
    const list = mangSpots.filter((_, i) => i % 3 === k).map((p) => ({ ...p, s: 0.75 + rnd() * 0.55, sy: 0.85, y: Math.min(height(p.x, p.z), 0.1) - 0.2 }));
    const v = treeVariant(seed, { trunkLen: 0.9, depth: 4, cards: 10, cardSize: 1.25, hsl: [0.24, 0.2, 0.3] });
    for (const [geo, mat] of [[v.wood, mangroveWood], [v.foliage, mangroveLeaf]] as const) {
      const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
      if (mat === mangroveLeaf) mesh.customDepthMaterial = mangDepth;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      place(mesh, list);
      scene.add(mesh);
    }
  });
  {
    const roots: { x: number; z: number; s: number; y: number; tilt: number }[] = [];
    const per = hi ? 22 : 10;
    for (const m of mangSpots)
      for (let i = 0; i < per; i++) {
        const a = rnd() * Math.PI * 2;
        const r = 0.6 + rnd() * 2.8;
        const x = m.x + Math.cos(a) * r;
        const z = m.z + Math.sin(a) * r;
        const h = height(x, z);
        if (h < -0.35 || h > 0.4) continue;
        roots.push({ x, z, s: 0.7 + rnd() * 0.8, y: h, tilt: 0.25 });
      }
    const mesh = new THREE.InstancedMesh(pneumatophoreGeometry(), new THREE.MeshStandardMaterial({ color: 0x8b8170, roughness: 1 }), Math.max(1, roots.length));
    place(mesh, roots);
    scene.add(mesh);
  }
  load(0.76);
  await frame();

  // water: the Gulf shallows and a wadi pool
  const waterU = {
    uTime: time,
    uZenith: sky.uniforms.uZenith,
    uHorizon: sky.uniforms.uHorizon,
    uSunDir: sky.uniforms.uSunDir,
    uSunColor: sky.uniforms.uSunColor,
    uNight: sky.uniforms.uNight,
    uFogColor: { value: fog.color },
    uFogNear: { value: fog.near },
    uFogFar: { value: fog.far },
  };
  const waterMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: waterU,
    vertexShader: `attribute float aDepth; attribute float aMask; varying vec3 vW; varying float vD; varying float vM;
      void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vD = aDepth; vM = aMask; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime, uNight, uFogNear, uFogFar; uniform vec3 uZenith, uHorizon, uSunDir, uSunColor, uFogColor;
      varying vec3 vW; varying float vD; varying float vM;
      void main(){
        vec2 p = vW.xz; float t = uTime; vec2 g = vec2(0.0);
        g += vec2(0.8,0.6) * cos(dot(p, vec2(0.8,0.6)) * 0.9 + t * 1.3) * 0.05;
        g += vec2(-0.5,0.85) * cos(dot(p, vec2(-0.5,0.85)) * 1.7 + t * 1.9) * 0.035;
        g += vec2(0.3,-0.95) * cos(dot(p, vec2(0.3,-0.95)) * 3.1 + t * 2.7) * 0.022;
        g += vec2(0.95,0.3) * cos(dot(p, vec2(0.95,0.3)) * 6.3 + t * 3.6) * 0.014;
        vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
        vec3 v = normalize(cameraPosition - vW);
        vec3 r = reflect(-v, n);
        float fres = 0.04 + 0.96 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
        vec3 skyc = mix(uHorizon, uZenith, smoothstep(0.0, 0.5, r.y));
        float lit = mix(1.0, 0.1, uNight);
        vec3 body = mix(vec3(0.1, 0.42, 0.42), vec3(0.01, 0.12, 0.2), smoothstep(0.0, 3.5, vD)) * lit;
        vec3 col = mix(body, skyc, fres * 0.75);
        col += uSunColor * pow(max(dot(r, normalize(uSunDir)), 0.0), 220.0) * 4.0;
        float foam = (1.0 - smoothstep(0.0, 0.22, vD)) * (0.55 + 0.45 * sin(t * 1.6 + p.x * 0.7 + p.y * 0.45));
        col = mix(col, vec3(0.9, 0.88, 0.82) * lit, foam * 0.45);
        float a = mix(0.55, 0.95, smoothstep(0.0, 1.2, vD));
        a = max(a, foam * 0.5) * vM;
        float fd = length(cameraPosition - vW);
        col = mix(col, uFogColor, smoothstep(uFogNear, uFogFar, fd));
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const makeWater = (x0: number, x1: number, z0: number, z1: number, level: number, mask: (x: number, z: number) => number, seg: number) => {
    const g = new THREE.PlaneGeometry(x1 - x0, z0 - z1, seg, Math.round((seg * (z0 - z1)) / (x1 - x0)));
    g.rotateX(-Math.PI / 2);
    g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    const d = new Float32Array(p.count);
    const mk = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      d[i] = Math.max(0, level - height(x, z));
      mk[i] = mask(x, z);
    }
    g.setAttribute("aDepth", new THREE.BufferAttribute(d, 1));
    g.setAttribute("aMask", new THREE.BufferAttribute(mk, 1));
    const mesh = new THREE.Mesh(g, waterMat);
    mesh.position.y = level;
    mesh.renderOrder = 2;
    scene.add(mesh);
  };
  makeWater(-90, 360, -850, -1250, 0, (_, z) => smooth(0.25, 0.75, biomeWeights(z)[3]), hi ? 110 : 70);
  makeWater(W(POOL.z) - 16, W(POOL.z) + 16, POOL.z + 16, POOL.z - 16, 0.15, (x, z) => 1 - smooth(9, 15, Math.hypot(x - W(POOL.z), z - POOL.z)), 32);
  load(0.86);
  await frame();

  // drifting dust (pushed aside by the cursor)
  const dust = createDust(scene, time, hi ? 900 : 380, pixelRatio, opts.reducedMotion, rnd);

  // ─── post-processing: grain, vignette, cursor ripple, chapter transitions ───
  const post = createPost(renderer, hi, opts.reducedMotion);

  // ─── input ──────────────────────────────────────────────
  let enabled = true;
  let started = false;
  let target = 0;
  let cur = 0;
  let override: Date | null = null;
  const mouse = new THREE.Vector2(0.5, 0.5);
  const mouseNdc = new THREE.Vector2(9, 9);
  let vel = 0;
  const look = { yaw: 0, pitch: 0, ty: 0, tp: 0 };
  let drag: { x: number; y: number; yaw: number; pitch: number; id: number } | null = null;
  let lastDrag = 0;
  const hotspots = new Map<string, HTMLElement>();

  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width;
    const ny = 1 - (e.clientY - r.top) / r.height;
    vel = Math.min(1, vel + Math.hypot(nx - mouse.x, ny - mouse.y) * 6);
    mouse.set(nx, ny);
    mouseNdc.set(nx * 2 - 1, ny * 2 - 1);
    if (drag && drag.id === e.pointerId && enabled) {
      const k = e.pointerType === "touch" ? 0.005 : 0.0035;
      look.ty = Math.max(-1.3, Math.min(1.3, drag.yaw + (e.clientX - drag.x) * k));
      look.tp = e.pointerType === "touch" ? look.tp : Math.max(-0.45, Math.min(0.5, drag.pitch + (e.clientY - drag.y) * k));
      lastDrag = performance.now();
    }
  };
  const onDown = (e: PointerEvent) => {
    if (!enabled || !started || e.button > 0) return;
    if ((e.target as HTMLElement).closest("button,a")) return;
    drag = { x: e.clientX, y: e.clientY, yaw: look.ty, pitch: look.tp, id: e.pointerId };
  };
  const onUp = () => {
    drag = null;
    lastDrag = performance.now();
  };
  const onLeave = () => mouseNdc.set(9, 9);
  input.addEventListener("pointermove", onMove);
  input.addEventListener("pointerdown", onDown);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  input.addEventListener("pointerleave", onLeave);

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 70 : 52;
    camera.updateProjectionMatrix();
    post.resize(w, h);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  // chapter 6: the stylised model of Al Dhafra's towns (its own scene)
  const region = createRegion(chapters.find((c) => c.id === "towns")?.features ?? [], { hi, reducedMotion: opts.reducedMotion });
  load(0.97);
  await frame();

  // ─── loop ───────────────────────────────────────────────
  const clock = new THREE.Clock();
  let raf = 0;
  let introK = opts.reducedMotion ? 1 : 0;
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  const introPos = routeP.getPoint(0);
  const introLook = routeL.getPoint(0);
  const projV = new THREE.Vector3();
  const fwd = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  // adaptive quality: watch the frame time once the journey starts
  let perfFrames = 0;
  let perfTime = 0;
  let perfChecks = 0;

  const effectiveDate = (p: number) => {
    const base = override ?? new Date();
    const k = smooth(0.8, 0.885, p);
    if (k <= 0) return { date: base, k: 0 };
    const now = skyAt(base);
    if (now.sun.alt < -12) return { date: base, k: 0 };
    const tonight = dubaiAt(base, 22 * 60);
    if (tonight.getTime() <= base.getTime()) return { date: base, k: 0 };
    return { date: new Date(base.getTime() + (tonight.getTime() - base.getTime()) * easeIO(k)), k };
  };

  const render = (dt: number) => {
    if (!opts.reducedMotion) time.value += dt;
    const t = time.value;
    // inertia: the camera trails the scroll position a little
    cur += (target - cur) * (1 - Math.exp(-dt * (opts.reducedMotion ? 12 : 2.6)));
    if (Math.abs(target - cur) < 1e-5) cur = target;

    const X = chapterX(cur);
    const landP = Math.min(1, X / LANDSCAPE_CHAPTERS);
    const inTowns = X >= LANDSCAPE_CHAPTERS;
    const rt01 = routeT(landP);
    routeP.getPoint(rt01, camPos);
    routeL.getPoint(Math.min(1, rt01 + 0.004), camLook);
    if (started && introK < 1) introK = Math.min(1, introK + dt / 5.2);
    if (introK < 1) {
      const k = easeIO(introK);
      camPos.lerpVectors(introPos, camPos, k);
      camLook.lerpVectors(introLook, camLook, k);
    }
    // gentle hand-held drift
    if (!opts.reducedMotion) {
      camPos.x += Math.sin(t * 0.37) * 0.12;
      camPos.y += Math.sin(t * 0.52) * 0.08;
    }
    const rv = inTowns ? region.cameraAt(X - LANDSCAPE_CHAPTERS, camPos, camLook) : null;
    const street = rv?.mode === "town";
    const near = street ? 0.8 : 0.2;
    if (camera.near !== near) {
      camera.near = near;
      camera.updateProjectionMatrix();
    }
    const ground = inTowns ? -1e9 : height(camPos.x, camPos.z) + 1.2;
    if (camPos.y < ground) camPos.y = ground;
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    // look-around offset from dragging, springing back after a moment
    if (!drag && performance.now() - lastDrag > 1600) {
      look.ty *= Math.exp(-dt * 1.4);
      look.tp *= Math.exp(-dt * 1.4);
    }
    look.yaw += (look.ty - look.yaw) * Math.min(1, dt * 6);
    look.pitch += (look.tp - look.pitch) * Math.min(1, dt * 6);
    const par = opts.reducedMotion ? 0 : 1;
    camera.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), -look.yaw - (mouse.x - 0.5) * 0.05 * par);
    camera.rotateX(-look.pitch + (mouse.y - 0.5) * 0.03 * par);

    // sky from the real clock (or the preview), with the night chapter's time-lapse
    const eff = effectiveDate(landP);
    const st = sky.update(eff.date, camPos);
    waterU.uFogNear.value = fog.near;
    waterU.uFogFar.value = fog.far;
    const night = sky.uniforms.uNight.value;
    if (!inTowns) dust.update(camPos, mouseNdc, night);
    const focus = rv?.town ?? null;
    if (rv) region.update(t, dt, rv, camPos);
    if (street) renderer.toneMappingExposure = 1.05;

    // chapter state
    const n = chapters.length;
    const chapter = Math.min(n - 1, Math.floor(X));
    const local = X - chapter;
    const weights = chapters.map((_, i) => Math.max(0, 1 - Math.abs(X - (i + 0.5))));
    let trans = 0;
    for (let i = 1; i < LANDSCAPE_CHAPTERS; i++) trans += Math.exp(-(((X - i) / 0.065) ** 2));
    // a short fade to black hides the cut from the landscape to the town model
    const fade = 1 - smooth(0, 0.07, Math.abs(X - LANDSCAPE_CHAPTERS));

    // hotspots: project their anchors and move the DOM markers
    camera.getWorldDirection(fwd);
    for (const [id, el] of hotspots) {
      const ci = chapters.findIndex((c) => c.features.some((f) => f.id === id));
      let show = ci === chapter && local > 0.18 && local < 0.88 && introK >= 1;
      let far = 260;
      const town = id.startsWith("town-") ? region.anchor(id) : null;
      if (town) {
        show = !!rv && rv.mode === "map" && local > 0.04 && local < 0.96;
        far = 900;
        projV.copy(town);
      } else if (id === "star-names") projV.copy(camPos).add(tmp.set(-0.25, 0.62, -0.75).normalize().multiplyScalar(160));
      else if (id === "suhail") {
        if (st.suhail.alt < 1) show = false;
        const a = (st.suhail.alt * Math.PI) / 180;
        const z = (st.suhail.az * Math.PI) / 180;
        projV.copy(camPos).add(tmp.set(Math.cos(a) * Math.sin(z), Math.sin(a), -Math.cos(a) * Math.cos(z)).multiplyScalar(160));
      } else {
        const a = FEATURE_ANCHORS[id];
        if (!a) continue;
        projV.set(a[0], (id === "marawah" ? 0 : height(a[0], a[1])) + a[2], a[1]);
      }
      tmp.copy(projV).sub(camPos);
      const dist = tmp.length();
      if (tmp.dot(fwd) <= 0 || dist > far) show = false;
      projV.project(camera);
      if (Math.abs(projV.x) > 0.92 || Math.abs(projV.y) > 0.85) show = false;
      el.style.opacity = show ? "1" : "0";
      el.style.pointerEvents = show && enabled ? "auto" : "none";
      el.style.transform = `translate3d(${((projV.x + 1) / 2) * 100}vw, ${((1 - projV.y) / 2) * 100}vh, 0) translate(-50%, -50%)`;
      el.dataset.near = (town ? id === focus || dist < 70 : dist < 40) ? "1" : "0";
    }

    // draw
    vel *= Math.exp(-dt * 2.5);
    post.uniforms.uTime.value = t;
    post.uniforms.uVel.value = vel;
    post.uniforms.uMouse.value.copy(mouse);
    post.uniforms.uTrans.value = Math.min(1, trans);
    post.uniforms.uFade.value = Math.max(fade, rv?.fade ?? 0);
    post.render(street ? region.streetScene : inTowns ? region.scene : scene, camera);

    opts.onFrame({ p: cur, chapter, local, weights, sky: st, timeLapse: eff.k, started, focus });
  };

  const tick = () => {
    raf = requestAnimationFrame(tick);
    if (document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    render(dt);
    if (started && perfChecks < 3) {
      perfFrames++;
      perfTime += dt;
      if (perfFrames >= 120) {
        const avg = perfTime / perfFrames;
        if (avg > 1 / 38 && pixelRatio > 0.8) {
          pixelRatio = Math.max(0.75, pixelRatio - 0.3);
          renderer.setPixelRatio(pixelRatio);
          resize();
        }
        perfFrames = 0;
        perfTime = 0;
        perfChecks++;
      }
    }
  };

  // compile behind the loader, then start the loop
  camera.position.copy(introPos);
  camera.lookAt(introLook);
  sky.update(new Date(), introPos);
  renderer.compile(scene, camera);
  region.compile(renderer, camera);
  render(0);
  load(1);
  tick();

  return {
    start: () => {
      started = true;
      clock.getDelta();
    },
    setScroll: (p) => {
      target = Math.min(1, Math.max(0, p));
    },
    setTimeOverride: (d) => {
      override = d;
    },
    setHotspot: (id, el) => {
      if (el) {
        el.style.opacity = "0";
        hotspots.set(id, el);
      } else hotspots.delete(id);
    },
    setInputEnabled: (on) => {
      enabled = on;
      if (!on) drag = null;
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      input.removeEventListener("pointermove", onMove);
      input.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      input.removeEventListener("pointerleave", onLeave);
      for (const s of [scene, region.scene, region.streetScene])
        s.traverse((o) => {
          const m = o as THREE.Mesh;
          m.geometry?.dispose();
          const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
          mats.forEach((mat) => {
            Object.values(mat).forEach((v) => v instanceof THREE.Texture && v.dispose());
            mat.dispose();
          });
        });
      post.dispose();
      renderer.dispose();
    },
  };
}
