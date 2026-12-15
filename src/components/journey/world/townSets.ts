// Chapter 6 at street level: a 3D sketch of each Al Dhafra town, generated in code (three.js).
// Streets, homes and landmarks are representative and placed approximately. This is an
// illustration, not a survey or a live digital twin. Landmark names are places the app already
// describes (src/data/journey.ts, src/data/places.ts); generic buildings carry no names.

import * as THREE from "three";
import { isArNow, tx } from "@/lib/i18n";
import { canvasTex } from "./flora";
import { fbm, mulberry, ridged, smooth, strSeed } from "./noise";

type LandmarkType = "mosque" | "oldMosque" | "fort" | "market" | "festival" | "refinery" | "harbour" | "museum" | "ruins" | "farms" | "park" | "centre" | "label";

interface Landmark {
  type: LandmarkType;
  x: number;
  z: number;
  label?: string;
  /** footprint radius (keeps houses away) */
  r?: number;
  /** label height above the ground */
  y?: number;
}

interface TownConf {
  land: "inland" | "coast" | "island";
  /** coast: the sea lies where z < coastZ */
  coastZ?: number;
  islandR?: number;
  density: number;
  radius: number;
  /** share of apartment blocks */
  tall?: number;
  dunes: number;
  /** a quiet island: a single road and no street grid */
  rural?: boolean;
  hero: [number, number];
  landmarks: Landmark[];
}

const TOWNS: Record<string, TownConf> = {
  "town-liwa": {
    land: "inland",
    density: 0.5,
    radius: 300,
    dunes: 95,
    hero: [330, 70],
    landmarks: [
      { type: "fort", x: 330, z: 70, r: 60, label: "Mezaira'a Fort", y: 22 },
      { type: "farms", x: -70, z: -200, r: 120, label: "Date palm farms", y: 18 },
      { type: "farms", x: 190, z: -210, r: 95 },
      { type: "market", x: -60, z: 48, r: 24, label: "Market", y: 16 },
      { type: "mosque", x: -200, z: -70, r: 32, label: "Town mosque", y: 40 },
      { type: "label", x: 120, z: 640, label: "Dunes of the Rub' al Khali", y: 40 },
    ],
  },
  "town-madinat-zayed": {
    land: "inland",
    density: 0.8,
    radius: 370,
    dunes: 40,
    hero: [390, 150],
    landmarks: [
      { type: "festival", x: 390, z: 150, r: 125, label: "Al Dhafra Festival grounds", y: 26 },
      { type: "mosque", x: -150, z: -72, r: 34, label: "Town mosque", y: 40 },
      { type: "market", x: 20, z: 48, r: 24, label: "Market", y: 16 },
      { type: "centre", x: 170, z: -64, r: 36, label: "Town centre", y: 26 },
    ],
  },
  "town-mirfa": {
    land: "coast",
    coastZ: -170,
    density: 0.62,
    radius: 330,
    dunes: 25,
    hero: [250, -182],
    landmarks: [
      { type: "harbour", x: 250, z: -182, r: 70, label: "Fishing harbour", y: 14 },
      { type: "label", x: -150, z: -168, label: "Beach and corniche", y: 12 },
      { type: "mosque", x: -60, z: -90, r: 34, label: "Town mosque", y: 40 },
      { type: "market", x: 110, z: 48, r: 24 },
    ],
  },
  "town-ghayathi": {
    land: "inland",
    density: 0.55,
    radius: 290,
    dunes: 55,
    hero: [320, -40],
    landmarks: [
      { type: "mosque", x: 320, z: -40, r: 40, label: "Town mosque", y: 44 },
      { type: "market", x: -30, z: 48, r: 24, label: "Market", y: 16 },
      { type: "farms", x: -170, z: 230, r: 120, label: "Farms", y: 16 },
    ],
  },
  "town-ruwais": {
    land: "coast",
    coastZ: -270,
    density: 0.85,
    tall: 0.32,
    radius: 330,
    dunes: 20,
    hero: [600, -60],
    landmarks: [
      { type: "refinery", x: 600, z: -60, r: 190, label: "Refinery and petrochemical complex", y: 105 },
      { type: "mosque", x: -150, z: -72, r: 34, label: "Town mosque", y: 40 },
      { type: "market", x: 60, z: 48, r: 24 },
    ],
  },
  "town-sila": {
    land: "coast",
    coastZ: -150,
    density: 0.42,
    radius: 240,
    dunes: 30,
    hero: [190, -162],
    landmarks: [
      { type: "harbour", x: 190, z: -162, r: 60, label: "Fishing harbour", y: 14 },
      { type: "mosque", x: -90, z: -72, r: 34, label: "Town mosque", y: 40 },
      { type: "label", x: -430, z: 0, label: "Road west to Saudi Arabia", y: 12 },
    ],
  },
  "town-delma": {
    land: "island",
    islandR: 540,
    density: 0.45,
    radius: 260,
    dunes: 6,
    hero: [240, -60],
    landmarks: [
      { type: "museum", x: 240, z: -60, r: 30, label: "Delma Museum", y: 20 },
      { type: "oldMosque", x: 170, z: 72, r: 18, label: "Heritage mosque", y: 18 },
      { type: "harbour", x: -120, z: -500, r: 60, label: "Ferry harbour", y: 14 },
      { type: "mosque", x: -170, z: -72, r: 34 },
    ],
  },
  "town-sir-bani-yas": {
    land: "island",
    islandR: 780,
    rural: true,
    density: 0,
    radius: 120,
    dunes: 0,
    hero: [280, -40],
    landmarks: [
      { type: "ruins", x: 280, z: -40, r: 40, label: "Early Christian monastery remains", y: 12 },
      { type: "park", x: -80, z: 170, r: 330, label: "Arabian Wildlife Park", y: 26 },
    ],
  },
};

export interface TownSet {
  id: string;
  group: THREE.Group;
  /** camera path through the town, 0..1 */
  at: (t: number, pos: THREE.Vector3, look: THREE.Vector3) => void;
  update: (t: number, dt: number, cam: THREE.Vector3) => void;
}

// ─── shared materials ─────────────────────────────────────
type Shader = Parameters<NonNullable<THREE.Material["onBeforeCompile"]>>[0];
const worldVaryings = (sh: Shader) => {
  sh.vertexShader = `varying vec3 vW; varying vec3 vWN;\n${sh.vertexShader}`.replace(
    "#include <worldpos_vertex>",
    `#include <worldpos_vertex>
     vec4 wpos = vec4(transformed, 1.0);
     vec3 wnor = objectNormal;
     #ifdef USE_INSTANCING
       wpos = instanceMatrix * wpos;
       wnor = mat3(instanceMatrix) * wnor;
     #endif
     vW = (modelMatrix * wpos).xyz;
     vWN = normalize(mat3(modelMatrix) * wnor);`,
  );
  sh.fragmentShader = `varying vec3 vW; varying vec3 vWN;\n${sh.fragmentShader}`;
};

/** Plain walls with a grid of windows, some lit, and a warm glow from the street at their feet. */
function buildingMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.92, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    worldVaryings(sh);
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         float side = 1.0 - step(0.5, abs(vWN.y));
         bool alongZ = abs(vWN.x) > abs(vWN.z);
         vec2 fuv = alongZ ? vec2(vW.z, vW.y) : vec2(vW.x, vW.y);
         vec2 cell = vec2(3.4, 3.5);
         vec2 cid = floor(fuv / cell);
         vec2 fw = fract(fuv / cell);
         float win = step(0.27, fw.x) * step(fw.x, 0.73) * step(0.3, fw.y) * step(fw.y, 0.8) * step(2.2, vW.y) * side;
         float face = alongZ ? floor(vW.x + 0.37) : floor(vW.z + 0.37) + 71.0;
         float seed = fract(sin(dot(cid + vec2(face, face * 0.31), vec2(12.9898, 78.233))) * 43758.5453);
         float lit = step(0.5, seed);
         diffuseColor.rgb *= 1.0 - win * 0.6;`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
         vec3 wc = mix(vec3(1.0, 0.7, 0.4), vec3(0.72, 0.84, 1.0), step(0.93, seed));
         totalEmissiveRadiance += win * lit * wc * (0.55 + 0.7 * fract(seed * 7.13));
         totalEmissiveRadiance += vec3(1.0, 0.6, 0.3) * 0.22 * (1.0 - smoothstep(0.0, 9.0, vW.y)) * side * (1.0 - win);`,
      );
  };
  return m;
}

/** Floodlit stone or plaster: light rises from the ground and fades with height. */
function uplitMaterial(color: string, glow: string, k: number, h: number, extra: THREE.MeshStandardMaterialParameters = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0, ...extra });
  const g = new THREE.Color(glow);
  m.onBeforeCompile = (sh) => {
    worldVaryings(sh);
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
       totalEmissiveRadiance += vec3(${g.r.toFixed(3)}, ${g.g.toFixed(3)}, ${g.b.toFixed(3)}) * ${k.toFixed(3)} * pow(1.0 - clamp(vW.y / ${h.toFixed(1)}, 0.0, 1.0), 1.6);`,
    );
  };
  return m;
}

/** Night water: dark blue with slow moonlit ripples, so the sea reads against the land. */
function waterMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: "#10233f", roughness: 0.35, metalness: 0.1 });
  m.onBeforeCompile = (sh) => {
    worldVaryings(sh);
    sh.uniforms.uT = waterTime;
    sh.fragmentShader = `uniform float uT;\n${sh.fragmentShader}`.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
       float rp = sin(vW.x * 0.31 + uT * 0.9 + sin(vW.z * 0.11) * 2.0) * sin(vW.z * 0.47 - uT * 0.7 + sin(vW.x * 0.07) * 1.6);
       float rp2 = sin(vW.x * 0.83 - uT * 1.3 + vW.z * 0.21) * sin(vW.z * 1.1 + uT * 1.1);
       float gl = pow(max(rp * 0.6 + rp2 * 0.4, 0.0), 8.0);
       totalEmissiveRadiance += vec3(0.02, 0.045, 0.095) + vec3(0.5, 0.6, 0.85) * gl * 0.22;`,
    );
  };
  return m;
}
const waterTime = { value: 0 };

const glowTex = () =>
  canvasTex(64, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.25, "rgba(255,255,255,0.55)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, s, s);
  });

function labelSprite(text: string) {
  const ar = isArNow();
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  const font = `600 30px ${ar ? '"Noto Naskh Arabic", "Geeza Pro", system-ui' : "system-ui, -apple-system, sans-serif"}`;
  g.font = font;
  const tw = Math.ceil(g.measureText(text).width);
  const H = 60;
  const W = tw + 70;
  c.width = W * 2;
  c.height = H * 2;
  g.scale(2, 2);
  g.font = font;
  g.fillStyle = "rgba(9,11,22,0.66)";
  g.strokeStyle = "rgba(255,255,255,0.28)";
  g.lineWidth = 1.5;
  g.beginPath();
  g.roundRect(1, 1, W - 2, H - 2, (H - 2) / 2);
  g.fill();
  g.stroke();
  g.fillStyle = "#ffcf8a";
  g.beginPath();
  g.arc(ar ? W - 28 : 28, H / 2, 6, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#ffffff";
  g.textBaseline = "middle";
  g.direction = ar ? "rtl" : "ltr";
  g.textAlign = ar ? "right" : "left";
  g.fillText(text, ar ? W - 46 : 46, H / 2 + 1);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false, fog: false });
  const sp = new THREE.Sprite(mat);
  const h = 0.042;
  sp.scale.set((h * W) / H, h, 1);
  sp.renderOrder = 20;
  return sp;
}

/** A date palm: a slightly leaning trunk and a crown of drooping fronds (one geometry, instanced). */
function palmGeometries() {
  const trunk = new THREE.CylinderGeometry(0.2, 0.32, 1, 7, 1, true).translate(0, 0.5, 0);
  const parts: THREE.BufferGeometry[] = [];
  const FR = 12;
  for (let i = 0; i < FR; i++) {
    const a = (i / FR) * Math.PI * 2 + (i % 2) * 0.2;
    const droop = 0.35 + (i % 3) * 0.18;
    const seg = 6;
    const pos: number[] = [];
    const idx: number[] = [];
    for (let k = 0; k <= seg; k++) {
      const t = k / seg;
      const r = t * 4.2;
      const y = Math.sin(t * Math.PI * 0.55) * 1.3 - t * t * droop * 3.2;
      const w = Math.sin(t * Math.PI) * 0.55 + 0.05;
      const cx = Math.cos(a) * r;
      const cz = Math.sin(a) * r;
      const px = -Math.sin(a) * w;
      const pz = Math.cos(a) * w;
      pos.push(cx + px, y, cz + pz, cx - px, y - 0.12, cz - pz);
      if (k < seg) {
        const b = k * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    fg.setIndex(idx);
    parts.push(fg);
  }
  const crown = mergeSimple(parts);
  crown.computeVertexNormals();
  return { trunk, crown };
}

/** Merge non-indexed or indexed geometries that only carry positions. */
function mergeSimple(parts: THREE.BufferGeometry[]) {
  const pos: number[] = [];
  const idx: number[] = [];
  let off = 0;
  for (const p of parts) {
    const a = p.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) pos.push(a.getX(i), a.getY(i), a.getZ(i));
    const ix = p.index;
    if (ix) for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + off);
    else for (let i = 0; i < a.count; i++) idx.push(i + off);
    off += a.count;
    p.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

/** A dhow-like wooden hull: a box pinched at both ends and raised at the bow and stern. */
function hullGeometry() {
  const g = new THREE.BoxGeometry(12, 2, 3.6, 10, 1, 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const k = Math.abs(x) / 6;
    p.setZ(i, p.getZ(i) * (1 - k * k * 0.88));
    p.setY(i, p.getY(i) + k * k * (x > 0 ? 1.3 : 0.7) + (p.getY(i) < 0 ? k * 0.6 : 0));
  }
  g.computeVertexNormals();
  return g;
}

export function createTownSets(ids: string[], opts: { hi: boolean; reducedMotion: boolean }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#05070f");
  scene.fog = new THREE.Fog("#121729", 260, 1500);
  scene.add(new THREE.HemisphereLight("#77708a", "#2a1c12", 0.7));
  const moon = new THREE.DirectionalLight("#c9cfff", 0.5);
  moon.position.set(-300, 500, 200);
  scene.add(moon);

  // sky: a deep blue dome with a warm haze of town light at the horizon, and stars
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `varying vec3 vD; void main(){
      float y = max(vD.y, 0.0);
      vec3 col = mix(vec3(0.10, 0.11, 0.19), vec3(0.012, 0.018, 0.045), pow(y, 0.45));
      col += vec3(0.32, 0.17, 0.08) * exp(-y * 14.0) * 0.55;
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1900, 32, 16), skyMat);
  scene.add(sky);
  const srnd = mulberry(42);
  const STARS = opts.hi ? 2200 : 1200;
  const sp = new Float32Array(STARS * 3);
  for (let i = 0; i < STARS; i++) {
    const a = srnd() * Math.PI * 2;
    const e = Math.asin(0.08 + srnd() * 0.92);
    sp.set([Math.cos(a) * Math.cos(e) * 1800, Math.sin(e) * 1800, Math.sin(a) * Math.cos(e) * 1800], i * 3);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: "#dfe6ff", size: 1.5, sizeAttenuation: false, transparent: true, opacity: 0.85, fog: false }));
  scene.add(stars);

  const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const unitPlane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 18).translate(0, 0.5, 0);
  const tankGeo = new THREE.CylinderGeometry(1, 1, 1, 28).translate(0, 0.5, 0);
  const dome = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const tent = new THREE.ConeGeometry(1, 1, 4).translate(0, 0.5, 0).rotateY(Math.PI / 4);
  const canopyGeo = new THREE.IcosahedronGeometry(1, 1);
  const palm = palmGeometries();
  const hull = hullGeometry();
  const glow = glowTex();

  const M = {
    building: buildingMaterial(),
    wall: new THREE.MeshStandardMaterial({ color: "#a8977f", roughness: 1 }),
    heritage: uplitMaterial("#b48c63", "#ffae5e", 0.75, 14),
    white: uplitMaterial("#e9e4da", "#ffe2b8", 0.6, 38),
    domeMat: uplitMaterial("#ece6da", "#fff0d6", 0.85, 48, { roughness: 0.6 }),
    metal: uplitMaterial("#8e989e", "#ffb060", 0.35, 30, { metalness: 0.45, roughness: 0.55 }),
    asphalt: new THREE.MeshStandardMaterial({ color: "#17181d", roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    paving: new THREE.MeshStandardMaterial({ color: "#6b6156", roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    curb: new THREE.MeshStandardMaterial({ color: "#8d8579", roughness: 0.9 }),
    dash: new THREE.MeshBasicMaterial({ color: "#8f8a80", polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    trunk: new THREE.MeshStandardMaterial({ color: "#4e3d2c", roughness: 1 }),
    frond: new THREE.MeshStandardMaterial({ color: "#2d4628", roughness: 0.9, side: THREE.DoubleSide }),
    acacia: new THREE.MeshStandardMaterial({ color: "#4b6338", roughness: 1, flatShading: true, emissive: "#0e1608" }),
    pole: new THREE.MeshStandardMaterial({ color: "#3a3b40", roughness: 0.6, metalness: 0.5 }),
    shop: new THREE.MeshBasicMaterial({ color: "#ffd9a8" }),
    tentMat: uplitMaterial("#b9b2a6", "#ffcf94", 0.22, 8),
    boat: new THREE.MeshStandardMaterial({ color: "#6b4a2e", roughness: 0.8 }),
    rock: new THREE.MeshStandardMaterial({ color: "#4a443d", roughness: 1 }),
    water: waterMaterial(),
    car: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.4, metalness: 0.4 }),
    pool: new THREE.MeshBasicMaterial({ map: glow, color: "#ff9d4d", transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false }),
  };
  const pts = (color: string, size: number, opacity = 1) =>
    new THREE.PointsMaterial({ map: glow, color, size, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, vertexColors: false });

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0);

  const sets: TownSet[] = [];
  for (const [ti, id] of ids.entries()) {
    const conf = TOWNS[id];
    if (!conf) continue;
    const group = new THREE.Group();
    group.position.set(ti * 6000, 0, 0);
    group.visible = false;
    scene.add(group);
    const rnd = mulberry(strSeed(id));
    const sd = (strSeed(id) % 97) * 1.3;

    // ─── land ───
    const coastAt = (x: number) => (conf.coastZ ?? 0) + (fbm(x * 0.004 + sd, 3.1) - 0.5) * 16;
    const landK = (x: number, z: number) => {
      if (conf.land === "coast") return smooth(-8, 6, z - coastAt(x));
      if (conf.land === "island") return smooth(-8, 6, (conf.islandR ?? 500) + (fbm(Math.atan2(z, x) * 2 + sd, 1.7) - 0.5) * 120 - Math.hypot(x, z));
      return 1;
    };
    const flatR = Math.max(conf.radius, ...conf.landmarks.filter((l) => l.type !== "label" && l.type !== "park").map((l) => Math.hypot(l.x, l.z) + (l.r ?? 20))) + 70;
    const heightAt = (x: number, z: number) => {
      const d = Math.hypot(x, z);
      let h = smooth(flatR, flatR + 380, d) * conf.dunes * (0.3 + 0.7 * ridged(x * 0.0035 + sd, z * 0.0035)) + fbm(x * 0.02, z * 0.02) * 1.5 * smooth(flatR * 0.8, flatR * 1.2, d);
      if (conf.rural) h += ridged(x * 0.004 + 3, z * 0.004 + sd) * 50 * smooth(flatR, flatR + 220, d) * smooth(80, 260, Math.hypot(x + 80, z - 170));
      const k = landK(x, z);
      return -4 + k * (4 + h);
    };
    const onLand = (x: number, z: number) => landK(x, z) > 0.98;
    const farms = conf.landmarks.filter((l) => l.type === "farms");
    const SEG = opts.hi ? 170 : 120;
    const gg = new THREE.PlaneGeometry(2600, 2600, SEG, SEG).rotateX(-Math.PI / 2);
    const gp = gg.attributes.position as THREE.BufferAttribute;
    const gc = new Float32Array(gp.count * 3);
    const c = new THREE.Color();
    const sandD = new THREE.Color("#2e241b");
    const sandL = new THREE.Color("#6a5039");
    const wet = new THREE.Color("#1d1a17");
    const urban = new THREE.Color("#35302b");
    const green = new THREE.Color("#1f2d1a");
    for (let i = 0; i < gp.count; i++) {
      const x = gp.getX(i);
      const z = gp.getZ(i);
      const h = heightAt(x, z);
      gp.setY(i, h);
      c.copy(sandD).lerp(sandL, Math.min(1, Math.max(0, h / 60)) * 0.7 + fbm(x * 0.01, z * 0.01) * 0.25);
      c.lerp(urban, (1 - smooth(conf.radius * 0.7, conf.radius * 1.1, Math.hypot(x, z))) * 0.6);
      for (const f of farms) c.lerp(green, (1 - smooth((f.r ?? 100) * 0.8, (f.r ?? 100) * 1.05, Math.hypot(x - f.x, z - f.z))) * 0.8);
      c.lerp(wet, 1 - smooth(0.3, 1, landK(x, z)));
      gc.set([c.r, c.g, c.b], i * 3);
    }
    gg.setAttribute("color", new THREE.BufferAttribute(gc, 3));
    gg.computeVertexNormals();
    group.add(new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
    if (conf.land !== "inland") {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(7000, 7000).rotateX(-Math.PI / 2), M.water);
      w.position.y = -0.7;
      group.add(w);
    }

    // ─── collectors ───
    const L = {
      bodies: [] as THREE.Matrix4[],
      bodyCol: [] as THREE.Color[],
      walls: [] as THREE.Matrix4[],
      heritage: [] as THREE.Matrix4[],
      white: [] as THREE.Matrix4[],
      metal: [] as THREE.Matrix4[],
      roads: [] as THREE.Matrix4[],
      paving: [] as THREE.Matrix4[],
      rocks: [] as THREE.Matrix4[],
      curbs: [] as THREE.Matrix4[],
      dashes: [] as THREE.Matrix4[],
      shops: [] as THREE.Matrix4[],
      palms: [] as THREE.Matrix4[],
      acacias: [] as THREE.Matrix4[],
      poles: [] as THREE.Matrix4[],
      pools: [] as THREE.Matrix4[],
      tanks: [] as THREE.Matrix4[],
      tents: [] as THREE.Matrix4[],
      boats: [] as { x: number; z: number; ry: number; s: number }[],
      lamp: [] as number[],
      warm: [] as number[],
      bollards: [] as number[],
      red: [] as number[],
      green: [] as number[],
      flares: [] as THREE.Vector3[],
    };
    const mat = (x: number, y: number, z: number, w: number, h: number, d: number, ry = 0) => {
      q.setFromAxisAngle(Y, ry);
      return new THREE.Matrix4().compose(v.set(x, y, z), q, s.set(w, h, d));
    };
    const blocked = (x: number, z: number, pad = 12) => conf.landmarks.some((l) => l.type !== "label" && l.type !== "park" && Math.hypot(x - l.x, z - l.z) < (l.r ?? 20) + pad);
    const addPalm = (x: number, z: number, h = 6 + rnd() * 4) => {
      const y = heightAt(x, z);
      L.palms.push(mat(x, y, z, 1, h, 1, rnd() * 6.28));
    };
    const addLamp = (x: number, z: number, h = 9) => {
      const y = heightAt(x, z);
      L.poles.push(mat(x, y, z, 0.16, h, 0.16));
      L.lamp.push(x, y + h, z);
      L.pools.push(mat(x, y + 0.18, z, 22, 1, 22));
    };
    const road = (x: number, z: number, len: number, w: number, alongX: boolean, list = L.roads) => {
      list.push(alongX ? mat(x, 0.05, z, len, 1, w) : mat(x, 0.05, z, w, 1, len));
    };

    // ─── streets ───
    const refinery = conf.landmarks.find((l) => l.type === "refinery");
    const AV0 = -470;
    const AV1 = refinery ? refinery.x - (refinery.r ?? 100) - 20 : 470;
    const avLen = AV1 - AV0;
    const avMid = (AV0 + AV1) / 2;
    const lanes: { a: [number, number]; b: [number, number] }[] = [];
    if (conf.rural) {
      road(avMid, 0, avLen, 8, true);
      for (let x = AV0 + 20; x < AV1; x += 30) addLamp(x, 7, 6);
      lanes.push({ a: [AV0, 2], b: [AV1, 2] }, { a: [AV1, -2], b: [AV0, -2] });
    } else {
      road(avMid, -8, avLen, 12, true);
      road(avMid, 8, avLen, 12, true);
      L.curbs.push(mat(avMid, 0, 0, avLen, 0.3, 4));
      for (let x = AV0 + 6; x < AV1; x += 9) {
        L.dashes.push(mat(x, 0.07, -8, 3, 1, 0.25), mat(x, 0.07, 8, 3, 1, 0.25));
      }
      for (let x = AV0 + 10; x < AV1; x += 26) {
        addPalm(x, 0, 7 + rnd() * 2);
        if ((x - AV0) % 52 < 26) addLamp(x + 13, 0, 11);
      }
      // pavements
      road(avMid, -16, avLen, 4, true, L.paving);
      road(avMid, 16, avLen, 4, true, L.paving);
      lanes.push({ a: [AV0, 10], b: [AV1, 10] }, { a: [AV0, 5.5], b: [AV1, 5.5] }, { a: [AV1, -10], b: [AV0, -10] }, { a: [AV1, -5.5], b: [AV0, -5.5] });
      // cross streets and parallel streets
      const R = conf.radius;
      const rows: [number, number][] = [
        [18, 140],
        [140, 280],
        [-140, -18],
        [-280, -140],
      ];
      for (let x = -350; x <= 350; x += 70) {
        for (const [z0, z1] of rows) {
          const zc = (z0 + z1) / 2;
          if (Math.hypot(x, zc) > R * 1.12 || !onLand(x, z0) || !onLand(x, z1) || blocked(x, zc, 4)) continue;
          road(x, zc, Math.abs(z1 - z0), 11, false);
          for (const zz of [z0 + 25, zc, z1 - 25]) addLamp(x + 7, zz, 8);
          lanes.push(rnd() < 0.5 ? { a: [x - 2.5, z0], b: [x - 2.5, z1] } : { a: [x + 2.5, z1], b: [x + 2.5, z0] });
        }
      }
      for (let x = -350; x < 350; x += 70) {
        for (const zz of [140, -140, 280, -280]) {
          const xc = x + 35;
          if (Math.hypot(xc, zz) > R * 1.12 || !onLand(xc, zz) || blocked(xc, zz, 4)) continue;
          road(xc, zz, 70, 11, true);
        }
      }

      // ─── plots: homes behind compound walls, shops on the avenue, flats where it's dense ───
      for (let x = -350; x < 350; x += 70) {
        for (const [z0, z1] of rows) {
          for (let px = 0; px < 2; px++) {
            for (let pz = 0; pz < 2; pz++) {
              const cx = x + 6 + 14.5 + px * 29;
              const zlo = Math.min(z0, z1) + 6;
              const cz = zlo + 14 + pz * 28.5;
              const d = Math.hypot(cx, cz);
              if (d > R * (0.85 + rnd() * 0.3) || rnd() > conf.density + 0.25 * (1 - d / R)) continue;
              if (!onLand(cx, cz + 15) || !onLand(cx, cz - 15) || blocked(cx, cz)) continue;
              const front = Math.abs(cz) < 50 && Math.abs(cx) < R * 0.75;
              const h = heightAt(cx, cz);
              if (front) {
                // two-storey shops with lit fronts facing the avenue
                const fz = cz > 0 ? 22 : -22;
                const zz = fz + (cz > 0 ? 7 : -7);
                const hh = 8 + rnd() * 5;
                L.bodies.push(mat(cx, h, zz, 26, hh, 14));
                L.bodyCol.push(new THREE.Color().setHSL(0.09 + rnd() * 0.03, 0.18 + rnd() * 0.15, 0.62 + rnd() * 0.2));
                L.shops.push(mat(cx, 1.2, fz + (cz > 0 ? -0.05 : 0.05), 22, 2.6, 0.1));
                continue;
              }
              if (conf.tall && rnd() < conf.tall) {
                const hh = 16 + rnd() * 22;
                L.bodies.push(mat(cx, h, cz, 20, hh, 22));
                L.bodyCol.push(new THREE.Color().setHSL(0.08 + rnd() * 0.05, 0.12, 0.6 + rnd() * 0.18));
                continue;
              }
              // villa: compound wall, house, sometimes an annexe, a palm or two
              const wy = h;
              L.walls.push(mat(cx, wy, cz - 13.5, 27, 2.6, 0.35), mat(cx, wy, cz + 13.5, 27, 2.6, 0.35), mat(cx - 13.5, wy, cz, 0.35, 2.6, 27), mat(cx + 13.5, wy, cz, 0.35, 2.6, 27));
              const w = 13 + rnd() * 6;
              const dd = 10 + rnd() * 5;
              const hh = 7 + rnd() * 4;
              L.bodies.push(mat(cx + (rnd() - 0.5) * 3, wy, cz + (rnd() - 0.5) * 3, w, hh, dd));
              const col = new THREE.Color().setHSL(0.08 + rnd() * 0.04, 0.2 + rnd() * 0.2, 0.68 + rnd() * 0.2);
              L.bodyCol.push(col);
              L.bodies.push(mat(cx + w / 2 - 2, wy + hh, cz, 4, 0.9, dd)); // parapet strip
              L.bodyCol.push(col);
              if (rnd() < 0.45) {
                L.bodies.push(mat(cx - 8, wy, cz + 8, 6, 4, 6));
                L.bodyCol.push(col);
              }
              if (rnd() < 0.7) addPalm(cx + 10, cz - 10);
              if (rnd() < 0.35) addPalm(cx - 10, cz + 9);
            }
          }
        }
      }
    }

    // ─── landmarks ───
    const labels: { sp: THREE.Sprite; p: THREE.Vector3 }[] = [];
    for (const l of conf.landmarks) {
      const gy = heightAt(l.x, l.z);
      if (l.label) {
        const sp = labelSprite(tx(l.label));
        const p = new THREE.Vector3(l.x, gy + (l.y ?? 20), l.z);
        sp.position.copy(p);
        group.add(sp);
        labels.push({ sp, p });
      }
      const x = l.x;
      const z = l.z;
      switch (l.type) {
        case "mosque": {
          L.white.push(mat(x, 0, z, 30, 11, 24));
          L.white.push(mat(x, 0, z + 16, 30, 6, 8)); // portico
          L.walls.push(mat(x, 0, z - 17, 40, 2.6, 0.4), mat(x - 20, 0, z, 0.4, 2.6, 34), mat(x + 20, 0, z, 0.4, 2.6, 34));
          const dm = (dx: number, dz: number, r: number, y0: number) => {
            const drum = new THREE.Mesh(cyl, M.white);
            drum.scale.set(r, 2.4, r);
            drum.position.set(x + dx, y0, z + dz);
            const dd = new THREE.Mesh(dome, M.domeMat);
            dd.scale.set(r, r * 1.08, r);
            dd.position.set(x + dx, y0 + 2.4, z + dz);
            group.add(drum, dd);
          };
          dm(0, -2, 7.5, 11);
          dm(-11, 10, 3, 6);
          dm(11, 10, 3, 6);
          for (const mx of [-16, 16]) {
            const mn = new THREE.Mesh(cyl, M.white);
            mn.scale.set(1.5, 30, 1.5);
            mn.position.set(x + mx, 0, z + 14);
            const bal = new THREE.Mesh(cyl, M.white);
            bal.scale.set(2.3, 0.9, 2.3);
            bal.position.set(x + mx, 23, z + 14);
            const tip = new THREE.Mesh(dome, M.domeMat);
            tip.scale.set(1.6, 2.6, 1.6);
            tip.position.set(x + mx, 30, z + 14);
            group.add(mn, bal, tip);
            L.green.push(x + mx, 33.2, z + 14);
          }
          for (let k = -12; k <= 12; k += 8) L.pools.push(mat(x + k, 0.2, z + 22, 16, 1, 16));
          break;
        }
        case "oldMosque": {
          L.heritage.push(mat(x, 0, z, 14, 5.5, 11));
          for (let k = -6.5; k <= 6.5; k += 1.6) L.heritage.push(mat(x + k, 5.5, z - 5.3, 0.8, 0.8, 0.4), mat(x + k, 5.5, z + 5.3, 0.8, 0.8, 0.4));
          const mn = new THREE.Mesh(cyl, M.heritage);
          mn.scale.set(1.1, 10, 1.1);
          mn.position.set(x + 6, 0, z + 4.5);
          group.add(mn);
          L.pools.push(mat(x, 0.2, z + 9, 20, 1, 20));
          break;
        }
        case "fort": {
          const S = 44;
          const H = 9;
          L.heritage.push(mat(x, 0, z - S / 2, S, H, 2.2), mat(x, 0, z + S / 2, S, H, 2.2), mat(x - S / 2, 0, z, 2.2, H, S), mat(x + S / 2, 0, z, 2.2, H, S));
          for (let k = -S / 2 + 1; k < S / 2; k += 1.8) {
            L.heritage.push(mat(x + k, H, z - S / 2, 0.9, 1, 2.2), mat(x + k, H, z + S / 2, 0.9, 1, 2.2), mat(x - S / 2, H, z + k, 2.2, 1, 0.9), mat(x + S / 2, H, z + k, 2.2, 1, 0.9));
          }
          for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
            const tw = new THREE.Mesh(cyl, M.heritage);
            tw.scale.set(4.4, 13, 4.4);
            tw.position.set(x + (dx * S) / 2, 0, z + (dz * S) / 2);
            group.add(tw);
            for (let a = 0; a < 12; a++) {
              const ang = (a / 12) * Math.PI * 2;
              L.heritage.push(mat(x + (dx * S) / 2 + Math.cos(ang) * 4.1, 13, z + (dz * S) / 2 + Math.sin(ang) * 4.1, 0.9, 1.1, 0.9, -ang));
            }
          }
          L.heritage.push(mat(x + 6, 0, z - 4, 10, 15, 10)); // the keep
          for (let k = -4.4; k <= 4.4; k += 1.6) L.heritage.push(mat(x + 6 + k, 15, z - 9, 0.8, 1, 0.8), mat(x + 6 + k, 15, z + 1, 0.8, 1, 0.8));
          L.walls.push(mat(x - 6, 0, z + S / 2 + 0.6, 6, 5, 0.6)); // gate
          for (let k = -S / 2; k <= S / 2; k += 11) L.pools.push(mat(x + k, 0.2, z + S / 2 + 8, 26, 1, 26), mat(x - S / 2 - 8, 0.2, z + k, 26, 1, 26));
          for (let k = 0; k < 14; k++) addPalm(x - 40 + rnd() * 80, z + S / 2 + 18 + rnd() * 30);
          break;
        }
        case "museum": {
          L.heritage.push(mat(x, 0, z, 24, 9.5, 16));
          for (let k = -11; k <= 11; k += 1.7) L.heritage.push(mat(x + k, 9.5, z + 7.8, 0.9, 1.1, 0.4), mat(x + k, 9.5, z - 7.8, 0.9, 1.1, 0.4));
          for (let k = -9; k <= 9; k += 4.5) {
            L.shops.push(mat(x + k, 0.6, z + 8.05, 2.2, 3, 0.1));
            L.shops.push(mat(x + k, 5.4, z + 8.05, 2.2, 2.8, 0.1));
          }
          L.walls.push(mat(x, 0, z + 20, 40, 2.4, 0.5), mat(x - 20, 0, z + 6, 0.5, 2.4, 28), mat(x + 20, 0, z + 6, 0.5, 2.4, 28));
          for (let k = -16; k <= 16; k += 8) L.pools.push(mat(x + k, 0.2, z + 12, 18, 1, 18));
          for (let k = 0; k < 6; k++) addPalm(x - 18 + k * 7, z + 15);
          break;
        }
        case "market": {
          L.white.push(mat(x, 0, z + 6, 60, 7.5, 16));
          for (let k = -27; k <= 27; k += 6) {
            L.shops.push(mat(x + k, 0.5, z - 2.05, 4.2, 3.6, 0.1));
            L.white.push(mat(x + k + 3, 0, z - 2.6, 0.7, 5.5, 0.7)); // arcade piers
          }
          L.white.push(mat(x, 5.5, z - 2.6, 60, 0.8, 2)); // arcade beam
          for (let k = -24; k <= 24; k += 12) L.pools.push(mat(x + k, 0.2, z - 5, 18, 1, 18));
          break;
        }
        case "centre": {
          L.bodies.push(mat(x, 0, z, 60, 18, 30));
          L.bodyCol.push(new THREE.Color("#e6ddcf"));
          L.white.push(mat(x, 18, z, 62, 1.4, 32));
          for (let k = -26; k <= 26; k += 6.5) L.white.push(mat(x + k, 0, z + 16, 1.2, 12, 1.2));
          road(x, z + 26, 70, 18, true, L.paving);
          for (let k = -28; k <= 28; k += 14) addLamp(x + k, z + 32, 6);
          const pole = new THREE.Mesh(cyl, M.pole);
          pole.scale.set(0.25, 28, 0.25);
          pole.position.set(x - 34, 0, z + 28);
          group.add(pole);
          break;
        }
        case "festival": {
          const W = 220;
          const D = 140;
          for (let k = -W / 2; k <= W / 2; k += 6) L.walls.push(mat(x + k, 0, z - D / 2, 0.3, 1.4, 0.3), mat(x + k, 0, z + D / 2, 0.3, 1.4, 0.3));
          for (let k = -D / 2; k <= D / 2; k += 6) L.walls.push(mat(x - W / 2, 0, z + k, 0.3, 1.4, 0.3), mat(x + W / 2, 0, z + k, 0.3, 1.4, 0.3));
          L.walls.push(mat(x, 1.2, z - D / 2, W, 0.12, 0.12), mat(x, 1.2, z + D / 2, W, 0.12, 0.12), mat(x - W / 2, 1.2, z, 0.12, 0.12, D), mat(x + W / 2, 1.2, z, 0.12, 0.12, D));
          // grandstand
          for (let k = 0; k < 4; k++) L.white.push(mat(x, k * 2.2, z - D / 2 - 10 - k * 3, 90, 2.2, 3.2));
          L.white.push(mat(x, 13, z - D / 2 - 15, 96, 0.5, 18));
          for (let k = -45; k <= 45; k += 15) L.white.push(mat(x + k, 0, z - D / 2 - 6, 0.5, 13, 0.5));
          // heritage market tents
          for (let k = 0; k < 18; k++) L.tents.push(mat(x - 100 + (k % 9) * 24, 0, z + D / 2 + 22 + Math.floor(k / 9) * 18, 8, 7, 8));
          // light towers
          for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
            const tx0 = x + (dx * W) / 2 + dx * 6;
            const tz0 = z + (dz * D) / 2 + dz * 6;
            L.poles.push(mat(tx0, 0, tz0, 0.6, 28, 0.6));
            L.warm.push(tx0, 28, tz0);
            L.pools.push(mat(x + (dx * W) / 3, 0.2, z + (dz * D) / 3, 50, 1, 50));
          }
          for (let k = -W / 2; k <= W / 2; k += 22) {
            L.poles.push(mat(x + k, 0, z + D / 2 + 6, 0.12, 8, 0.12));
            L.red.push(x + k, 8.3, z + D / 2 + 6);
          }
          break;
        }
        case "farms": {
          const r = l.r ?? 100;
          const step = opts.hi ? 7 : 9;
          for (let fx = -r; fx <= r; fx += 46) {
            for (let fz = -r; fz <= r; fz += 46) {
              if (Math.hypot(fx, fz) > r || rnd() < 0.15) continue;
              const bx = x + fx;
              const bz = z + fz;
              L.walls.push(mat(bx, heightAt(bx, bz - 20), bz - 20, 40, 1.6, 0.3), mat(bx - 20, heightAt(bx - 20, bz), bz, 0.3, 1.6, 40));
              for (let px = -16; px <= 16; px += step) for (let pz = -16; pz <= 16; pz += step) addPalm(bx + px + (rnd() - 0.5), bz + pz + (rnd() - 0.5), 5 + rnd() * 4);
              if (rnd() < 0.3) L.warm.push(bx + 18, heightAt(bx, bz) + 3, bz + 18);
            }
          }
          break;
        }
        case "harbour": {
          const toShore = conf.land === "island" ? new THREE.Vector2(-x, -z).normalize() : new THREE.Vector2(0, 1);
          const sea = toShore.clone().negate();
          const side = new THREE.Vector2(-sea.y, sea.x);
          const ry = Math.atan2(-sea.y, sea.x);
          // two breakwater arms reaching out to sea, a quay between them
          for (const sgn of [-1, 1]) {
            for (let k = 0; k < 74; k += 4) {
              const bx = x + side.x * sgn * 45 + sea.x * (k - 14);
              const bz = z + side.y * sgn * 45 + sea.y * (k - 14);
              L.rocks.push(mat(bx, -1, bz, 5, 2.6, 5, ry));
              if (k % 16 === 0) addLamp(bx, bz, 6);
            }
            const ex = x + side.x * sgn * 45 + sea.x * 62;
            const ez = z + side.y * sgn * 45 + sea.y * 62;
            (sgn < 0 ? L.red : L.green).push(ex, 5, ez);
          }
          for (let k = -40; k <= 40; k += 4) L.rocks.push(mat(x + side.x * k - sea.x * 4, -1, z + side.y * k - sea.y * 4, 4.4, 2.6, 6, ry));
          for (let k = 0; k < 16; k++) {
            const along = -34 + (k % 8) * 9.5;
            const out = 10 + Math.floor(k / 8) * 9 + rnd() * 2;
            L.boats.push({ x: x + side.x * along + sea.x * out, z: z + side.y * along + sea.y * out, ry: ry + Math.PI / 2 + (rnd() - 0.5) * 0.2, s: k % 3 === 0 ? 1 : 0.62 });
          }
          break;
        }
        case "refinery": {
          // storage tanks
          for (let i = 0; i < 4; i++)
            for (let k = 0; k < 3; k++) {
              const r = 11 + rnd() * 5;
              L.tanks.push(mat(x - 120 + i * 38, 0, z + 70 + k * 38, r, 13 + rnd() * 6, r));
              L.warm.push(x - 120 + i * 38, 1.5, z + 70 + k * 38 + r + 1);
            }
          // process units: columns with platforms and lights
          for (let i = 0; i < 14; i++) {
            const cx = x - 60 + (i % 7) * 26 + rnd() * 8;
            const cz = z - 60 + Math.floor(i / 7) * 40 + rnd() * 8;
            const r = 2 + rnd() * 2.6;
            const h = 34 + rnd() * 42;
            L.tanks.push(mat(cx, 0, cz, r, h, r));
            for (let y = 8; y < h; y += 8) {
              L.metal.push(mat(cx, y, cz, r * 2.8, 0.4, r * 2.8));
              L.lamp.push(cx + r + 1.2, y + 0.6, cz);
            }
            L.red.push(cx, h + 1, cz);
          }
          // pipe racks
          for (const zz of [z - 15, z + 25]) {
            L.metal.push(mat(x, 7, zz, 220, 1.2, 6));
            for (let k = -105; k <= 105; k += 12) {
              L.metal.push(mat(x + k, 0, zz, 0.6, 7, 6));
              L.lamp.push(x + k, 8.6, zz + 3.4);
            }
          }
          // blocks of plant
          for (let k = 0; k < 10; k++) L.metal.push(mat(x - 140 + rnd() * 250, 0, z - 120 + rnd() * 60, 18 + rnd() * 20, 8 + rnd() * 10, 14 + rnd() * 14));
          // chimneys and a flare stack
          for (let k = 0; k < 3; k++) {
            const sx = x + 70 + k * 16;
            L.tanks.push(mat(sx, 0, z - 110, 2.2, 80, 2.2));
            L.red.push(sx, 81, z - 110, sx, 55, z - 110);
          }
          L.tanks.push(mat(x + 150, 0, z + 40, 1.3, 95, 1.3));
          L.flares.push(new THREE.Vector3(x + 150, 98, z + 40));
          L.red.push(x + 150, 70, z + 40);
          for (let k = 0; k < 10; k++) L.pools.push(mat(x - 140 + k * 30, 0.2, z + (k % 2 ? 0 : 60), 60, 1, 60));
          break;
        }
        case "ruins": {
          // the outline of a walled complex with rooms, kept low as excavated walls are
          const wallsAt: [number, number, number, number][] = [
            [0, -14, 44, 1],
            [0, 14, 44, 1],
            [-22, 0, 1, 28],
            [22, 0, 1, 28],
            [-6, 0, 1, 28],
            [8, -4, 1, 20],
            [-14, 4, 16, 1],
            [15, 6, 14, 1],
            [0, 26, 30, 1],
            [-15, 20, 1, 12],
            [15, 20, 1, 12],
          ];
          for (const [dx, dz, w, d] of wallsAt) L.heritage.push(mat(x + dx, 0, z + dz, w, 1.2 + rnd() * 1.4, d));
          road(x - 40, z + 30, 70, 3, true, L.paving);
          for (let k = -24; k <= 24; k += 8) L.pools.push(mat(x + k, 0.25, z - 2, 30, 1, 30), mat(x + k, 0.25, z + 22, 22, 1, 22));
          for (let k = -30; k <= 30; k += 5) L.bollards.push(x + k, 0.6, z - 20, x + k, 0.6, z + 34);
          break;
        }
        case "park": {
          const r = l.r ?? 300;
          for (let k = 0; k < (opts.hi ? 420 : 260); k++) {
            const a = rnd() * Math.PI * 2;
            const rr = Math.sqrt(rnd()) * r;
            const ax = x + Math.cos(a) * rr;
            const az = z + Math.sin(a) * rr;
            if (!onLand(ax, az) || Math.abs(az) < 12) continue;
            const hs = 3 + rnd() * 3;
            L.acacias.push(mat(ax, heightAt(ax, az) + hs, az, 4 + rnd() * 3, 1 + rnd() * 0.6, 4 + rnd() * 3, rnd() * 6));
            L.poles.push(mat(ax, heightAt(ax, az), az, 0.25, hs + 0.5, 0.25));
          }
          // a few low lodges
          for (let k = 0; k < 6; k++) {
            const lx = x + 120 + k * 22;
            const lz = z - 120 + (k % 2) * 16;
            L.white.push(mat(lx, heightAt(lx, lz), lz, 14, 4.5, 9));
            L.warm.push(lx, heightAt(lx, lz) + 2.5, lz + 5);
            L.pools.push(mat(lx, heightAt(lx, lz) + 0.2, lz + 8, 26, 1, 26));
          }
          break;
        }
      }
    }

    // ─── corniche for coastal towns ───
    if (conf.land === "coast") {
      for (let x = -520; x <= 520; x += 20) {
        const z = coastAt(x) + 16;
        L.paving.push(mat(x, 0.06, z, 21, 1, 7));
        if (blocked(x, z, 0)) continue;
        if ((x / 20) % 2 === 0) addLamp(x, z + 4, 6);
        else addPalm(x, z + 5, 6 + rnd() * 2);
      }
    }

    // ─── build the instanced meshes ───
    const inst = (geo: THREE.BufferGeometry, m: THREE.Material, list: THREE.Matrix4[], cols?: THREE.Color[]) => {
      if (!list.length) return null;
      const im = new THREE.InstancedMesh(geo, m, list.length);
      list.forEach((mm, i) => im.setMatrixAt(i, mm));
      if (cols) cols.forEach((cc, i) => im.setColorAt(i, cc));
      im.computeBoundingSphere();
      group.add(im);
      return im;
    };
    inst(unitBox, M.building, L.bodies, L.bodyCol);
    inst(unitBox, M.wall, L.walls);
    inst(unitBox, M.heritage, L.heritage);
    inst(unitBox, M.white, L.white);
    inst(unitBox, M.metal, L.metal);
    inst(tankGeo, M.metal, L.tanks);
    inst(unitPlane, M.asphalt, L.roads);
    inst(unitPlane, M.paving, L.paving);
    inst(unitBox, M.rock, L.rocks);
    inst(unitBox, M.curb, L.curbs);
    inst(unitPlane, M.dash, L.dashes);
    inst(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), M.shop, L.shops);
    inst(cyl, M.pole, L.poles);
    inst(canopyGeo, M.acacia, L.acacias);
    inst(tent, M.tentMat, L.tents);
    const pools = inst(unitPlane, M.pool, L.pools);
    if (pools) pools.renderOrder = 2;
    inst(palm.trunk, M.trunk, L.palms);
    inst(
      palm.crown,
      M.frond,
      L.palms.map((p) => {
        const pp = new THREE.Vector3();
        const qq = new THREE.Quaternion();
        const ss = new THREE.Vector3();
        p.decompose(pp, qq, ss);
        return new THREE.Matrix4().compose(pp.setY(pp.y + ss.y), qq, s.set(1, 1, 1).clone());
      }),
    );
    // boats bob on the water
    const boatMesh = L.boats.length ? new THREE.InstancedMesh(hull, M.boat, L.boats.length) : null;
    const mastMesh = L.boats.length ? new THREE.InstancedMesh(cyl, M.pole, L.boats.length) : null;
    if (boatMesh && mastMesh) group.add(boatMesh, mastMesh);
    const boatLights = new Float32Array(L.boats.length * 3);
    const placeBoats = (t: number) => {
      L.boats.forEach((b, i) => {
        const bob = Math.sin(t * 1.1 + i * 1.7) * 0.18;
        const roll = Math.sin(t * 0.9 + i) * 0.04;
        q.setFromEuler(new THREE.Euler(roll, b.ry, 0, "YXZ"));
        boatMesh!.setMatrixAt(i, m4.compose(v.set(b.x, -0.6 + bob, b.z), q, s.setScalar(b.s)));
        mastMesh!.setMatrixAt(i, m4.compose(v.set(b.x, 0 + bob, b.z), q, s.set(0.12, 9 * b.s, 0.12)));
        boatLights.set([b.x, 9 * b.s + 0.2 + bob, b.z], i * 3);
      });
      if (boatMesh && mastMesh) {
        boatMesh.instanceMatrix.needsUpdate = true;
        mastMesh.instanceMatrix.needsUpdate = true;
      }
    };
    if (boatMesh) placeBoats(0);

    // glowing points: street lamps, warm lights, red beacons, green lights, boat lights
    const addPts = (arr: number[] | Float32Array, m: THREE.PointsMaterial) => {
      if (!arr.length) return null;
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(arr instanceof Float32Array ? arr : new Float32Array(arr), 3));
      const p = new THREE.Points(g, m);
      p.frustumCulled = false;
      group.add(p);
      return p;
    };
    addPts(L.lamp, pts("#ffc27a", 5));
    addPts(L.warm, pts("#ffb56b", 9));
    addPts(L.bollards, pts("#ffcf94", 1.6));
    const reds = addPts(L.red, pts("#ff3b2f", 5));
    addPts(L.green, pts("#8affc4", 5));
    const boatPts = addPts(boatLights, pts("#ffe7b8", 2.5));

    // the flare: a flickering flame on top of its stack
    const flames = L.flares.map((p) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: "#ff9a3c", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
      sp.position.copy(p);
      sp.scale.set(14, 22, 1);
      group.add(sp);
      const pool = new THREE.Mesh(unitPlane, M.pool);
      pool.scale.set(160, 1, 160);
      pool.position.set(p.x, 0.25, p.z);
      group.add(pool);
      return sp;
    });

    // cars along the lanes
    const CARS = conf.rural ? 4 : opts.hi ? 46 : 30;
    const cars = Array.from({ length: CARS }, (_, i) => ({ lane: lanes[i % lanes.length], t: rnd(), v: 11 + rnd() * 6 }));
    const carMesh = new THREE.InstancedMesh(unitBox, M.car, CARS);
    const carCols = ["#d9d9d9", "#1f2228", "#f2f2f0", "#5b6066", "#8a1e1e", "#c8b9a0"];
    cars.forEach((_, i) => carMesh.setColorAt(i, new THREE.Color(carCols[i % carCols.length])));
    group.add(carMesh);
    const head = new Float32Array(CARS * 3);
    const tail = new Float32Array(CARS * 3);
    const headPts = addPts(head, pts("#fff4dc", 3.2));
    const tailPts = addPts(tail, pts("#ff2a1a", 2.2));
    const placeCars = (dt: number) => {
      cars.forEach((car, i) => {
        const [ax, az] = car.lane.a;
        const [bx, bz] = car.lane.b;
        const len = Math.hypot(bx - ax, bz - az);
        car.t = (car.t + (car.v * dt) / len) % 1;
        const x = ax + (bx - ax) * car.t;
        const z = az + (bz - az) * car.t;
        const dx = (bx - ax) / len;
        const dz = (bz - az) / len;
        q.setFromAxisAngle(Y, Math.atan2(-dz, dx));
        carMesh.setMatrixAt(i, m4.compose(v.set(x, 0.25, z), q, s.set(4.4, 1.45, 1.9)));
        head.set([x + dx * 2.4, 0.9, z + dz * 2.4], i * 3);
        tail.set([x - dx * 2.3, 0.9, z - dz * 2.3], i * 3);
      });
      carMesh.instanceMatrix.needsUpdate = true;
      (headPts!.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (tailPts!.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    };
    placeCars(0);

    // ─── the camera: in from the sky, down the main street, then around the landmark ───
    const [hx, hz] = conf.hero;
    const hy = 10;
    const start = conf.land === "coast" ? new THREE.Vector3(-620, 170, -420) : new THREE.Vector3(-640, 170, 260);
    const eyes = [
      start,
      new THREE.Vector3(-430, 60, 60),
      new THREE.Vector3(-280, 16, 8),
      new THREE.Vector3(-110, 12, 8),
      new THREE.Vector3(60, 13, 7),
      new THREE.Vector3(Math.min(hx - 140, 220), 24, hz * 0.4),
      new THREE.Vector3(hx - 110, 40, hz + 100),
      new THREE.Vector3(hx + 10, 55, hz + 150),
      new THREE.Vector3(hx + 160, 105, hz + 60),
    ];
    const looks = [
      new THREE.Vector3(-180, 0, 0),
      new THREE.Vector3(-150, 8, 0),
      new THREE.Vector3(0, 9, 8),
      new THREE.Vector3(150, 9, 8),
      new THREE.Vector3((hx + 150) / 2, hy, hz * 0.6),
      new THREE.Vector3(hx, hy, hz),
      new THREE.Vector3(hx, hy, hz),
      new THREE.Vector3(hx, hy, hz),
      new THREE.Vector3(hx, 0, hz),
    ];
    const eyeC = new THREE.CatmullRomCurve3(eyes, false, "centripetal");
    const lookC = new THREE.CatmullRomCurve3(looks, false, "centripetal");
    const off = group.position;

    sets.push({
      id,
      group,
      at: (t, pos, look) => {
        const k = Math.min(1, Math.max(0, t));
        eyeC.getPoint(k, pos).add(off);
        lookC.getPoint(k, look).add(off);
      },
      update: (t, dt, cam) => {
        waterTime.value = t;
        if (!opts.reducedMotion) {
          placeCars(dt);
          if (boatMesh) placeBoats(t);
          if (boatPts) (boatPts.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
          flames.forEach((f, i) => {
            const fl = 0.8 + Math.sin(t * 13 + i) * 0.1 + Math.sin(t * 29.7) * 0.08;
            f.scale.set(13 * fl, 22 * fl + Math.sin(t * 7.3) * 2, 1);
          });
          if (reds) (reds.material as THREE.PointsMaterial).opacity = 0.55 + 0.45 * Math.max(0, Math.sin(t * 2.2));
        }
        for (const lb of labels) {
          const d = v.copy(lb.p).add(off).distanceTo(cam);
          lb.sp.material.opacity = (1 - smooth(520, 760, d)) * smooth(14, 40, d);
        }
      },
    });
  }

  return {
    scene,
    sets,
    show: (id: string | null) => {
      for (const st of sets) st.group.visible = st.id === id;
    },
    follow: (cam: THREE.Vector3) => {
      // keep the sky and the stars centred on the camera
      sky.position.copy(cam);
      stars.position.copy(cam);
    },
  };
}
