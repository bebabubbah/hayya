// Ghaf mode: one great ghaf tree in the dunes of Al Dhafra (three.js, MIT, all generated in code).
// Each story is a golden leaf still hanging on the tree. Today's leaf drifts down like a real leaf,
// lands on the sand in front of you and opens its story when picked up. Nothing else lies around.
// Shares its sky, sand, plants and film look with the Sand to Stars journey.

import * as THREE from "three";
import type { SkyState } from "@/lib/skyClock";
import { createSky } from "@/components/journey/world/sky";
import { createDust, createPost } from "@/components/journey/world/fx";
import { addWind, bushGeometry, bushTexture, canvasTex, foliageTexture, rippleTexture, treeVariant } from "@/components/journey/world/flora";
import { fbm, hash, mulberry, smooth, vnoise } from "@/components/journey/world/noise";

export type TodayState = "onTree" | "falling" | "landed" | "collected";

export interface GhafOptions {
  quality: "high" | "low";
  reducedMotion: boolean;
  /** Story leaves still hanging on the tree (not counting today's). */
  onTree: number;
  /** Today's leaf: falls on entry, or is already lying on the sand, or was already read. */
  today: { id: string; start: "fall" | "landed" | "collected" } | null;
  onLoad: (p: number) => void;
  onToday: (s: TodayState) => void;
  onCollect: (id: string) => void;
  /** A leaf still on the tree was tapped (index among them, 0 = next to fall). */
  onTreeLeaf: (i: number) => void;
  onSky: (s: SkyState) => void;
  onFrame?: (p: number) => void;
  /** Community leaves grown from approved contributions (data-driven). */
  community?: CommunityLeaf[];
  onCommunityLeaf?: (id: string) => void;
  /** New leaves finished their growth animation. */
  onGrown?: (ids: string[]) => void;
}

/** Leaf tints for the four sharing branches (Knowledge, Resources, Experiences, Memories). Muted, natural. */
const BRANCH_TINTS = ["#a9b86a", "#c9a45a", "#b98a5e", "#9fb3a4"];

function hashStr(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export interface CommunityLeaf {
  id: string;
  leafId: string;
  /** 0 Knowledge · 1 Resources · 2 Experiences · 3 Memories */
  branch: number;
  /** Already shown growing on an earlier visit. */
  grown: boolean;
}

export interface GhafApi {
  /** Turn the view towards a community leaf and make it stand out (null to clear). */
  highlight: (id: string | null) => void;
  start: () => void;
  setScroll: (p: number) => void;
  pickUp: () => void;
  /** Bring today's leaf back into view. */
  focusToday: () => void;
  setLabel: (el: HTMLElement | null) => void;
  setTimeOverride: (d: Date | null) => void;
  setInputEnabled: (on: boolean) => void;
  dispose: () => void;
}

// ─── ground ───────────────────────────────────────────────
function dunes(x: number, z: number) {
  const warp = fbm(x * 0.012 + 3, z * 0.012 - 7) * 18;
  const t = (x * 0.8 + z * 0.6) * 0.035 + warp * 0.18;
  const ridge = Math.pow(0.5 + 0.5 * Math.sin(t), 2.2);
  return ridge * 9 + fbm(x * 0.02, z * 0.02) * 7 - 5 + smooth(60, 200, Math.hypot(x, z)) * fbm(x * 0.006 + 40, z * 0.006) * 30;
}
/** The tree stands in a shallow, wind-sheltered bowl. */
export function ground(x: number, z: number) {
  const r = Math.hypot(x, z);
  const k = smooth(9, 46, r);
  return dunes(x, z) * k + (1 - k) * (0.45 * Math.exp(-(r * r) / 70));
}

const PAL = { duneD: new THREE.Color("#b8693c"), duneL: new THREE.Color("#eaa86c"), litter: new THREE.Color("#8d7a52"), firm: new THREE.Color("#d9a774") };

/** The golden collectable leaf: a bipinnate ghaf leaf. */
const leafTexture = () =>
  canvasTex(256, (g, s) => {
    const c = s / 2;
    g.translate(c, c + 44);
    g.lineCap = "round";
    g.strokeStyle = "#8a6a2a";
    g.lineWidth = 3.2;
    g.beginPath();
    g.moveTo(0, 72);
    g.lineTo(0, 0);
    g.stroke();
    for (const side of [-1, 1]) {
      g.save();
      g.rotate(side * 0.36);
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(side * 6, -62, side * 3, -124);
      g.stroke();
      for (let i = 0; i < 12; i++) {
        const y = -9 - i * 9.6;
        const sz = 1 - i * 0.045;
        for (const ls of [-1, 1]) {
          g.save();
          g.translate(side * 2 + ls * 9 * sz, y);
          g.rotate(ls * 0.95);
          const grd = g.createLinearGradient(-11, 0, 11, 0);
          grd.addColorStop(0, i % 2 ? "#f3d37a" : "#e9c25c");
          grd.addColorStop(1, i % 2 ? "#d9a73e" : "#c99632");
          g.fillStyle = grd;
          g.beginPath();
          g.ellipse(0, 0, 11 * sz, 4.2 * sz, 0, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
      }
      g.restore();
    }
  });

const glowTexture = () =>
  canvasTex(128, (g, s) => {
    const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0, "rgba(255,236,190,0.9)");
    grd.addColorStop(0.12, "rgba(255,210,140,0.45)");
    grd.addColorStop(0.4, "rgba(255,180,100,0.12)");
    grd.addColorStop(1, "rgba(255,160,80,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
  });

/** A curled leaf card. pivot "stem" hangs from its stalk; "centre" tumbles about its middle. */
function leafGeometry(size: number, pivot: "stem" | "centre") {
  const g = new THREE.PlaneGeometry(size, size, 6, 6);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / size;
    const y = p.getY(i) / size;
    p.setZ(i, (x * x * 0.55 - y * 0.12) * size);
  }
  if (pivot === "stem") g.translate(0, -size * 0.42, 0);
  g.computeVertexNormals();
  return g;
}

export async function createGhafWorld(canvas: HTMLCanvasElement, input: HTMLElement, opts: GhafOptions): Promise<GhafApi> {
  const hi = opts.quality === "high";
  const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
  const load = (p: number) => opts.onLoad(Math.min(1, p));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  let pixelRatio = Math.min(window.devicePixelRatio, hi ? 1.6 : 1.25);
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2200);
  const sky = createSky(scene, renderer, { shadowSize: hi ? 2048 : 1024, shadowExtent: 22, starCount: hi ? 4800 : 2600 });
  const fog = scene.fog as THREE.Fog;
  fog.near = 60;
  fog.far = 340;
  const time = { value: 0 };
  const rnd = mulberry(2008);
  load(0.1);
  await frame();

  // sand
  const SIZE = 520;
  const seg = hi ? 220 : 130;
  const tg = new THREE.PlaneGeometry(SIZE, SIZE, seg, seg);
  tg.rotateX(-Math.PI / 2);
  {
    const p = tg.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const h = ground(x, z);
      p.setY(i, h);
      const r = Math.hypot(x, z);
      c.copy(PAL.duneD).lerp(PAL.duneL, Math.min(1, smooth(-5, 8, h) * 0.85 + vnoise(x * 0.08, z * 0.08) * 0.15));
      c.lerp(PAL.firm, (1 - smooth(8, 30, r)) * 0.35);
      c.lerp(PAL.litter, (1 - smooth(2.5, 8.5, r + (vnoise(x * 0.6, z * 0.6) - 0.5) * 3)) * 0.55);
      c.multiplyScalar(0.94 + hash(x * 1.3, z * 1.7) * 0.08);
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }
    tg.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    tg.computeVertexNormals();
  }
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, bumpMap: rippleTexture(160), bumpScale: 0.9 }));
  terrain.receiveShadow = true;
  scene.add(terrain);
  load(0.3);
  await frame();

  // the great ghaf
  const S = 1.55;
  const hero = treeVariant(2008, { trunkLen: 3.2, depth: 6, cards: 8, cardSize: 1.45 });
  const tree = new THREE.Group();
  tree.position.y = ground(0, 0) - 0.15;
  tree.scale.setScalar(S);
  const foliageTex = foliageTexture();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x3e2a1e, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ map: foliageTex, vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85, emissive: 0x2c3326, emissiveIntensity: 0.3 });
  addWind(leafMat, time, 0.012, 1.5);
  const leafDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: foliageTex, alphaTest: 0.45 });
  const wood = new THREE.Mesh(hero.wood, woodMat);
  const crown = new THREE.Mesh(hero.foliage, leafMat);
  crown.customDepthMaterial = leafDepth;
  wood.castShadow = crown.castShadow = true;
  wood.receiveShadow = crown.receiveShadow = true;
  tree.add(wood, crown);
  scene.add(tree);
  load(0.5);
  await frame();

  // distant ghafs and shrubs
  const others = [treeVariant(2011, { trunkLen: 2.6 }), treeVariant(2015, { trunkLen: 3.3, cards: 9 })];
  const spots: { x: number; z: number; s: number }[] = [];
  for (let i = 0; spots.length < (hi ? 22 : 12) && i < 400; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 38 + rnd() * 140;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (z > 0 && Math.abs(x) < 30) continue; // keep the view behind the camera clear
    spots.push({ x, z, s: 0.7 + rnd() * 0.6 });
  }
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const placeAll = (mesh: THREE.InstancedMesh, list: { x: number; z: number; s: number; y?: number }[]) => {
    list.forEach((it, i) => {
      q.setFromEuler(new THREE.Euler(0, rnd() * Math.PI * 2, 0));
      m4.compose(v.set(it.x, it.y ?? ground(it.x, it.z) - 0.1, it.z), q, sc.setScalar(it.s));
      mesh.setMatrixAt(i, m4);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  };
  others.forEach((t, k) => {
    const list = spots.filter((_, i) => i % 2 === k);
    for (const [geo, mat] of [[t.wood, woodMat], [t.foliage, leafMat]] as const) {
      const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
      if (mat === leafMat) mesh.customDepthMaterial = leafDepth;
      mesh.castShadow = true;
      placeAll(mesh, list);
      scene.add(mesh);
    }
  });
  const bushTex = bushTexture();
  const bushMat = new THREE.MeshStandardMaterial({ map: bushTex, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 });
  addWind(bushMat, time, 0.06, 0.15);
  const bushDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: bushTex, alphaTest: 0.4 });
  [3, 4, 5].forEach((seed) => {
    const list: { x: number; z: number; s: number }[] = [];
    for (let i = 0; list.length < (hi ? 170 : 80) && i < 2000; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 6 + Math.pow(rnd(), 0.7) * 150;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (z > 2 && z < 28 && Math.abs(x - 4) < 7) continue; // the camera's path
      list.push({ x, z, s: 0.5 + rnd() * 1.1 });
    }
    const mesh = new THREE.InstancedMesh(bushGeometry(seed), bushMat, list.length);
    mesh.customDepthMaterial = bushDepth;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    placeAll(mesh, list);
    scene.add(mesh);
  });
  load(0.66);
  await frame();

  // story leaves hanging on the tree
  const leafTex = leafTexture();
  const glowTex = glowTexture();
  const goldMat = new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.3, side: THREE.DoubleSide, color: 0xffe6b0, emissive: 0xffa53a, emissiveMap: leafTex, emissiveIntensity: 0.55, roughness: 0.6 });
  const hangGeo = leafGeometry(0.62, "stem");
  const tips = [...hero.tips].map((t) => t.clone().multiplyScalar(S).add(new THREE.Vector3(0, tree.position.y, 0)));
  // today's leaf hangs on a low branch facing the camera; the others spread around the crown
  tips.sort((a, b) => b.z - Math.abs(b.x) * 0.4 - b.y * 0.25 - (a.z - Math.abs(a.x) * 0.4 - a.y * 0.25));
  const todayTip = tips[0].clone().add(new THREE.Vector3(0, -0.35, 0.2));
  const rest = tips.slice(4).filter((_, i) => i % Math.max(1, Math.floor((tips.length - 4) / Math.max(1, opts.onTree))) === 0).slice(0, opts.onTree);
  const hitTargets: THREE.Object3D[] = [];
  const hanging: { group: THREE.Group; leaf: THREE.Mesh; glow: THREE.Sprite; ph: number }[] = [];
  const glowMat = (color: number, opacity: number) => new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  rest.forEach((p, i) => {
    const group = new THREE.Group();
    group.position.copy(p).add(new THREE.Vector3((rnd() - 0.5) * 0.4, -0.2, (rnd() - 0.5) * 0.4));
    const leaf = new THREE.Mesh(hangGeo, goldMat);
    leaf.rotation.set(0.2, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.4);
    leaf.castShadow = false;
    const glow = new THREE.Sprite(glowMat(0xffc070, 0.45));
    glow.scale.setScalar(1.1);
    glow.position.y = -0.25;
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = -0.25;
    hit.userData.tree = i;
    group.add(leaf, glow, hit);
    scene.add(group);
    hitTargets.push(hit);
    hanging.push({ group, leaf, glow, ph: rnd() * 6 });
  });

  // ─── community leaves: one permanent leaf per approved contribution, on its branch ───
  // The crown is divided into four sectors around the trunk (Knowledge, Resources, Experiences,
  // Memories). Each leaf's place comes from a hash of its id, so it never moves between visits.
  const sectorOf = (p: THREE.Vector3) => Math.floor(((Math.atan2(p.x, p.z) + Math.PI) / (Math.PI * 2)) * 4) % 4;
  const crownTips = tips.slice(2);
  // prefer the outer, lower edge of the crown, where a hanging leaf is not hidden by foliage
  const yMin = Math.min(...crownTips.map((p) => p.y));
  const edge = (p: THREE.Vector3) => Math.hypot(p.x, p.z) - (p.y - yMin) * 0.9;
  const sectorTips = [0, 1, 2, 3].map((s) => crownTips.filter((p) => sectorOf(p) === s).sort((a, b) => edge(b) - edge(a)).filter((p, i, arr) => arr.findIndex((q) => q.distanceTo(p) < 0.9) === i).slice(0, 24));
  const commGeo = leafGeometry(0.72, "stem");
  // a pale copy of the leaf texture, so the branch tint (not gold) gives community leaves their colour
  const commTex = (() => {
    const src = leafTex.image as HTMLCanvasElement;
    const cv = document.createElement("canvas");
    cv.width = src.width;
    cv.height = src.height;
    const g2 = cv.getContext("2d")!;
    g2.filter = "grayscale(1) brightness(1.9)";
    g2.drawImage(src, 0, 0);
    const tx = new THREE.CanvasTexture(cv);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = leafTex.anisotropy;
    return tx;
  })();
  const commMats = BRANCH_TINTS.map(
    (c) => new THREE.MeshStandardMaterial({ map: commTex, alphaTest: 0.3, side: THREE.DoubleSide, color: new THREE.Color(c), emissive: new THREE.Color(c).multiplyScalar(0.55), emissiveMap: commTex, emissiveIntensity: 0.3, roughness: 0.75 }),
  );
  const community: { id: string; leafId: string; group: THREE.Group; leaf: THREE.Mesh; ph: number; az: number; grow: number; growing: boolean; delay: number; base: number }[] = [];
  const commGlows: THREE.Sprite[] = [];
  const used = new Map<THREE.Vector3, number>();
  let growQueue = 0;
  for (const c of opts.community ?? []) {
    const list = sectorTips[c.branch]?.length ? sectorTips[c.branch] : crownTips;
    const h = hashStr(c.leafId);
    let idx = h % list.length;
    // spread leaves out: step to the next free tip in the sector before doubling up
    for (let k = 0; k < list.length && (used.get(list[idx]) ?? 0) > 0; k++) idx = (idx + 1) % list.length;
    const tipKey = list[idx];
    const n = used.get(tipKey) ?? 0;
    used.set(tipKey, n + 1);
    const jitter = (s: number) => ((((h >>> s) & 255) / 255) - 0.5) * (0.5 + n * 0.35);
    const group = new THREE.Group();
    group.position.copy(list[idx]).add(new THREE.Vector3(jitter(3), -1.55 - n * 0.3 + jitter(11) * 0.25, jitter(19)));
    const leaf = new THREE.Mesh(commGeo, commMats[c.branch] ?? commMats[0]);
    const base = ((h >>> 7) % 628) / 100;
    leaf.rotation.set(0.25, base, 0);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = -0.2;
    const glow = new THREE.Sprite(glowMat(new THREE.Color(BRANCH_TINTS[c.branch] ?? BRANCH_TINTS[0]).getHex(), 0.28));
    glow.scale.setScalar(0.85);
    glow.position.y = -0.22;
    commGlows.push(glow);
    hit.userData.community = c.id;
    group.add(leaf, hit);
    group.add(glow);
    scene.add(group);
    hitTargets.push(hit);
    const growing = !c.grown && !opts.reducedMotion;
    community.push({ id: c.id, leafId: c.leafId, group, leaf, ph: (h % 100) / 16, az: Math.atan2(group.position.x, group.position.z), grow: growing ? 0 : 1, growing, delay: growing ? 1.2 + growQueue++ * 1.6 : 0, base });
    if (growing) group.scale.setScalar(0.001);
  }
  let breeze = 0;
  let highlighted: string | null = null;
  const grownNow: string[] = [];

  // today's leaf
  const todayGroup = new THREE.Group();
  const todayLeaf = new THREE.Mesh(leafGeometry(1.15, "centre"), goldMat.clone());
  (todayLeaf.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.9;
  todayLeaf.castShadow = true;
  const todayGlow = new THREE.Sprite(glowMat(0xffc46a, 0.8));
  todayGlow.scale.setScalar(1.5);
  const todayHit = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
  todayHit.userData.today = true;
  todayGroup.add(todayLeaf, todayGlow, todayHit);
  scene.add(todayGroup);
  hitTargets.push(todayHit);
  // a ripple on the sand where it lands
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.6, 0.75, 48),
    new THREE.MeshBasicMaterial({ color: 0xffd28a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  scene.add(ring);
  const LAND = new THREE.Vector3(1.6, 0, 6.4);
  LAND.y = ground(LAND.x, LAND.z) + 0.06;
  ring.position.copy(LAND).add(new THREE.Vector3(0, 0.02, 0));

  let todayState: TodayState = !opts.today ? "collected" : opts.today.start === "collected" ? "collected" : opts.today.start === "landed" ? "landed" : "onTree";
  const setToday = (s: TodayState) => {
    todayState = s;
    opts.onToday(s);
  };
  if (todayState === "onTree") todayGroup.position.copy(todayTip);
  if (todayState === "landed") todayGroup.position.copy(LAND);
  todayGroup.visible = todayState !== "collected";
  let fallT = -1;
  let collectT = -1;
  const FALL = opts.reducedMotion ? 0.01 : 9.5;

  const dust = createDust(scene, time, hi ? 700 : 300, pixelRatio, opts.reducedMotion, rnd);
  const post = createPost(renderer, hi, opts.reducedMotion);
  load(0.84);
  await frame();

  // ─── camera: wide → three-quarter → by today's leaf → under the canopy ───
  const ST: { at: [number, number, number]; look: [number, number, number] }[] = [
    { at: [5, 2.4, 25], look: [0, 5.6, 0] },
    { at: [11, 1.9, 13.5], look: [0, 4.8, 0] },
    { at: [4.6, 1.75, 10.2], look: [1.4, 0.9, 5.6] },
    { at: [2.4, 1.45, 3.6], look: [-0.6, 9.5, -1.2] },
  ];
  const routeP = new THREE.CatmullRomCurve3(ST.map((s) => new THREE.Vector3(s.at[0], ground(s.at[0], s.at[2]) + s.at[1], s.at[2])), false, "centripetal");
  const routeL = new THREE.CatmullRomCurve3(ST.map((s) => new THREE.Vector3(...s.look)), false, "centripetal");
  const introFrom = new THREE.Vector3(36, 26, 72);
  const introLook = new THREE.Vector3(0, 4, 0);

  let started = false;
  let enabled = true;
  let introK = opts.reducedMotion ? 1 : 0;
  let target = 0;
  let cur = 0;
  let orbit = 0;
  let orbitTarget = 0;
  let override: Date | null = null;
  let label: HTMLElement | null = null;
  const mouse = new THREE.Vector2(0.5, 0.5);
  const mouseNdc = new THREE.Vector2(9, 9);
  let vel = 0;
  let drag: { x: number; orbit: number; id: number; moved: boolean } | null = null;
  const ray = new THREE.Raycaster();

  const pick = (cx: number, cy: number) => {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(hitTargets.filter((o) => o.parent?.visible !== false), false)[0];
    return hit?.object.userData ?? null;
  };
  const onDown = (e: PointerEvent) => {
    if (!enabled || !started || e.button > 0) return;
    drag = { x: e.clientX, orbit: orbitTarget, id: e.pointerId, moved: false };
  };
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width;
    const ny = 1 - (e.clientY - r.top) / r.height;
    vel = Math.min(1, vel + Math.hypot(nx - mouse.x, ny - mouse.y) * 6);
    mouse.set(nx, ny);
    mouseNdc.set(nx * 2 - 1, ny * 2 - 1);
    if (drag && drag.id === e.pointerId) {
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6) drag.moved = true;
      if (drag.moved) orbitTarget = drag.orbit - dx * (e.pointerType === "touch" ? 0.006 : 0.004);
    } else if (started && enabled && e.pointerType === "mouse") {
      const d = pick(e.clientX, e.clientY);
      input.style.cursor = d && (d.tree !== undefined || d.community || (d.today && todayState === "landed")) ? "pointer" : "grab";
    }
  };
  const onUp = (e: PointerEvent) => {
    const d0 = drag;
    drag = null;
    if (!d0 || d0.id !== e.pointerId || d0.moved || !enabled) return;
    const d = pick(e.clientX, e.clientY);
    if (!d) return;
    if (d.today && todayState === "landed") collect();
    else if (d.tree !== undefined) opts.onTreeLeaf(d.tree as number);
    else if (d.community) opts.onCommunityLeaf?.(d.community as string);
  };
  const onLeave = () => mouseNdc.set(9, 9);
  input.addEventListener("pointerdown", onDown);
  input.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  input.addEventListener("pointerleave", onLeave);

  const collect = () => {
    if (todayState !== "landed") return;
    collectT = 0;
    setToday("collected");
  };

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 66 : 50;
    camera.updateProjectionMatrix();
    post.resize(w, h);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  // ─── loop ───────────────────────────────────────────────
  const clock = new THREE.Clock();
  let raf = 0;
  let skyTimer = 0;
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const fallFrom = todayTip.clone();
  const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const rotY = (p: THREE.Vector3, a: number) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const x = p.x * c + p.z * s;
    p.z = -p.x * s + p.z * c;
    p.x = x;
    return p;
  };
  let perfFrames = 0;
  let perfTime = 0;
  let perfChecks = 0;

  const render = (dt: number) => {
    if (!opts.reducedMotion) time.value += dt;
    const t = time.value;
    cur += (target - cur) * (1 - Math.exp(-dt * (opts.reducedMotion ? 12 : 2.8)));
    orbit += (orbitTarget - orbit) * (1 - Math.exp(-dt * 5));

    routeP.getPoint(cur, camPos);
    routeL.getPoint(cur, camLook);
    rotY(camPos, orbit);
    rotY(camLook, orbit);
    camPos.y = Math.max(camPos.y, ground(camPos.x, camPos.z) + 1.1);
    if (started && introK < 1) introK = Math.min(1, introK + dt / 5);
    if (introK < 1) {
      const k = easeIO(introK);
      camPos.lerpVectors(introFrom, camPos, k);
      camLook.lerpVectors(introLook, camLook, k);
    }
    if (!opts.reducedMotion) {
      camPos.x += Math.sin(t * 0.37) * 0.06;
      camPos.y += Math.sin(t * 0.52) * 0.04;
    }
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    const par = opts.reducedMotion ? 0 : 1;
    camera.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), -(mouse.x - 0.5) * 0.04 * par);
    camera.rotateX((mouse.y - 0.5) * 0.025 * par);

    // sky
    const st = sky.update(override ?? new Date(), camPos);
    skyTimer -= dt;
    if (skyTimer <= 0) {
      skyTimer = 0.5;
      opts.onSky(st);
    }
    const night = sky.uniforms.uNight.value;

    // tree and hanging leaves sway (a soft extra breeze while a new leaf grows)
    breeze = Math.max(0, breeze - dt * 0.35);
    const bz = opts.reducedMotion ? 0 : breeze;
    tree.rotation.z = Math.sin(t * 0.6) * (0.005 + bz * 0.01);
    tree.rotation.x = Math.cos(t * 0.45) * (0.004 + bz * 0.006);

    // community leaves: unfold from the branch tip, then hang and move with the wind
    for (const c of community) {
      if (c.growing && started && introK > 0.6) {
        if (c.delay > 0) c.delay -= dt;
        else {
          if (c.grow === 0) breeze = 1;
          c.grow = Math.min(1, c.grow + dt / 2.6);
          if (c.grow >= 1) {
            c.growing = false;
            grownNow.push(c.leafId);
          }
        }
      }
      const g = c.grow;
      const e = 1 - (1 - g) ** 3;
      const on = highlighted === c.id;
      c.group.scale.setScalar(Math.max(0.001, e * (on ? 1.35 + Math.sin(t * 3) * 0.08 : 1)));
      // folded upright while young, opening outwards as it grows
      c.leaf.rotation.x = 0.25 + (1 - e) * 1.1 + (opts.reducedMotion ? 0 : Math.sin(t * 0.9 + c.ph * 2) * 0.1 * e);
      c.leaf.rotation.z = opts.reducedMotion ? 0 : Math.sin(t * 1.2 + c.ph) * (0.18 + bz * 0.25) * e;
      c.leaf.rotation.y = c.base + (1 - e) * 0.6;
    }
    if (grownNow.length) opts.onGrown?.(grownNow.splice(0));
    commMats.forEach((m) => (m.emissiveIntensity = 0.3 + night * 0.35));
    for (const g of commGlows) g.material.opacity = 0.08 + night * 0.14;
    for (const h of hanging) {
      h.leaf.rotation.z = Math.sin(t * 1.3 + h.ph) * 0.25;
      h.leaf.rotation.x = 0.2 + Math.sin(t * 0.9 + h.ph * 2) * 0.12;
      h.glow.material.opacity = (0.3 + 0.2 * Math.sin(t * 1.6 + h.ph)) * (0.7 + night * 0.6);
    }

    // today's leaf
    if (todayState === "onTree") {
      todayGroup.position.copy(fallFrom);
      todayLeaf.rotation.set(0.25, t * 0.3, Math.sin(t * 1.4) * 0.3);
      if (started && introK > 0.75) {
        if (fallT < 0) fallT = 0;
        fallT += dt;
        if (fallT > 1.2) {
          fallT = 0;
          setToday("falling");
        }
      }
    } else if (todayState === "falling") {
      fallT += dt;
      const k = Math.min(1, fallT / FALL);
      const drop = 1 - Math.pow(1 - k, 1.25);
      const sway = (1 - k) ** 0.7;
      const w = fallT * 1.85;
      todayGroup.position.set(
        fallFrom.x + (LAND.x - fallFrom.x) * k + Math.sin(w) * 1.15 * sway,
        fallFrom.y + (LAND.y + 0.05 - fallFrom.y) * drop,
        fallFrom.z + (LAND.z - fallFrom.z) * k + Math.cos(w * 0.6) * 0.45 * sway,
      );
      // rock with the swing, then settle flat on the sand
      todayLeaf.rotation.set(-Math.PI / 2 * k ** 3 + 0.3 * (1 - k), fallT * 0.6, -Math.cos(w) * 0.85 * sway);
      if (k >= 1) {
        fallT = 0;
        setToday("landed");
      }
    } else if (todayState === "landed") {
      todayGroup.position.copy(LAND);
      todayLeaf.rotation.set(-Math.PI / 2 + 0.08, 0.6, Math.sin(t * 0.8) * 0.05);
      todayLeaf.position.y = 0.05 + Math.sin(t * 1.4) * 0.03;
      fallT += dt;
    } else if (collectT >= 0) {
      collectT += dt;
      const k = Math.min(1, collectT / 1);
      camera.getWorldDirection(tmp);
      const dest = camera.position.clone().addScaledVector(tmp, 1.3).add(new THREE.Vector3(0, -0.25, 0));
      todayGroup.position.lerp(dest, k * 0.22);
      todayLeaf.rotation.y += dt * 3;
      todayGroup.scale.setScalar(1 - k * 0.6);
      if (k >= 1) {
        collectT = -1;
        todayGroup.visible = false;
        if (opts.today) opts.onCollect(opts.today.id);
      }
    }
    todayGlow.material.opacity = todayState === "collected" ? 0 : 0.35 + 0.15 * Math.sin(t * 2.2) + night * 0.15;
    // landing ripple
    const rm = ring.material as THREE.MeshBasicMaterial;
    if (todayState === "landed" && !opts.reducedMotion) {
      const k = (fallT % 2.4) / 2.4;
      ring.scale.setScalar(1 + k * 2.2);
      rm.opacity = (1 - k) * 0.55;
    } else rm.opacity = 0;

    // label next to today's leaf
    if (label) {
      const show = todayState === "landed" && introK >= 1 && enabled;
      tmp.copy(todayGroup.position).add(new THREE.Vector3(0, 0.6, 0));
      const inFront = tmp.clone().sub(camPos).dot(camera.getWorldDirection(new THREE.Vector3())) > 0;
      tmp.project(camera);
      const on = show && inFront && Math.abs(tmp.x) < 0.95 && Math.abs(tmp.y) < 0.9;
      label.style.opacity = on ? "1" : "0";
      label.style.pointerEvents = on ? "auto" : "none";
      label.style.transform = `translate3d(${((tmp.x + 1) / 2) * 100}vw, ${((1 - tmp.y) / 2) * 100}vh, 0) translate(-50%, -100%)`;
    }

    dust.update(camPos, mouseNdc, night);
    vel *= Math.exp(-dt * 2.5);
    post.uniforms.uTime.value = t;
    post.uniforms.uVel.value = vel;
    post.uniforms.uMouse.value.copy(mouse);
    post.uniforms.uTrans.value = 0;
    post.render(scene, camera);
    opts.onFrame?.(cur);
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
        if (perfTime / perfFrames > 1 / 38 && pixelRatio > 0.8) {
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

  camera.position.copy(introFrom);
  camera.lookAt(introLook);
  opts.onSky(sky.update(new Date(), introFrom));
  renderer.compile(scene, camera);
  render(0);
  load(1);
  tick();

  return {
    highlight: (id) => {
      highlighted = id;
      const c = id ? community.find((x) => x.id === id) : null;
      if (c) {
        // turn the camera round to face the leaf's side of the tree
        const k = Math.round((orbitTarget - c.az) / (Math.PI * 2));
        orbitTarget = c.az + k * Math.PI * 2;
        if (c.growing) {
          c.delay = 0;
        }
      }
    },
    start: () => {
      started = true;
      clock.getDelta();
    },
    setScroll: (p) => {
      target = Math.min(1, Math.max(0, p));
    },
    pickUp: collect,
    focusToday: () => {
      orbitTarget = Math.round(orbitTarget / (Math.PI * 2)) * Math.PI * 2;
    },
    setLabel: (el) => {
      label = el;
    },
    setTimeOverride: (d) => {
      override = d;
      skyTimer = 0;
    },
    setInputEnabled: (on) => {
      enabled = on;
      if (!on) drag = null;
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      input.removeEventListener("pointerdown", onDown);
      input.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      input.removeEventListener("pointerleave", onLeave);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        mats.forEach((mat) => {
          Object.values(mat).forEach((x) => x instanceof THREE.Texture && x.dispose());
          mat.dispose();
        });
      });
      post.dispose();
      renderer.dispose();
    },
  };
}
