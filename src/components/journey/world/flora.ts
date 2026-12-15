// Plants and rocks generated in code: ghaf trees, desert shrubs, grey mangroves and boulders.

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { hash, mulberry, vnoise } from "./noise";

export function canvasTex(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, srgb = true) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d")!, size);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Fine wind ripples for sand (bump map). */
export const rippleTexture = (repeat = 70) => {
  const t = canvasTex(
    512,
    (g, s) => {
      const img = g.createImageData(s, s);
      for (let y = 0; y < s; y++)
        for (let x = 0; x < s; x++) {
          const w = Math.sin((y + Math.sin(x * 0.045) * 9 + vnoise(x * 0.03, y * 0.03) * 14) * 0.42);
          const v = 128 + w * 70 + (hash(x, y) - 0.5) * 40;
          const i = (y * s + x) * 4;
          img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
          img.data[i + 3] = 255;
        }
      g.putImageData(img, 0, 0);
    },
    false,
  );
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  return t;
};

/** A ghaf sprig: drooping stems with many tiny grey-green leaflets, on transparency. */
export const foliageTexture = (seed = 7, tint: [number, number, number] = [118, 136, 92]) =>
  canvasTex(256, (g, s) => {
    const rnd = mulberry(seed);
    for (let k = 0; k < 7; k++) {
      const x0 = s * (0.2 + rnd() * 0.6);
      const y0 = s * (0.12 + rnd() * 0.2);
      const len = s * (0.45 + rnd() * 0.35);
      const bend = (rnd() - 0.5) * 0.9;
      const steps = 16;
      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        const x = x0 + Math.sin(t * 1.6 + bend) * len * 0.18;
        const y = y0 + t * len;
        for (const side of [-1, 1]) {
          const shade = 0.75 + rnd() * 0.35;
          g.fillStyle = `rgb(${Math.round(tint[0] * shade)},${Math.round(tint[1] * shade)},${Math.round(tint[2] * shade)})`;
          g.save();
          g.translate(x + side * 6, y + 2);
          g.rotate(side * (0.9 + rnd() * 0.3) + 0.157);
          g.beginPath();
          g.ellipse(0, 0, 7, 2.4, 0, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
      }
      g.strokeStyle = "rgba(80,90,55,0.9)";
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(x0, y0);
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        g.lineTo(x0 + Math.sin(t * 1.6 + bend) * len * 0.18, y0 + t * len);
      }
      g.stroke();
    }
  });

/** Recursive branching tree with drooping outer limbs, the ghaf's silhouette. */
export function buildTree(rnd: () => number, baseY: number, trunkLen = 3, trunkRad = 0.36, depth = 5) {
  const wood: THREE.BufferGeometry[] = [];
  const tips: THREE.Vector3[] = [];
  const mids: THREE.Vector3[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion();

  const seg = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number) => {
    const len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r1, r0, len, 7, 1);
    g.translate(0, len / 2, 0);
    q.setFromUnitVectors(up, b.clone().sub(a).normalize());
    g.applyQuaternion(q);
    g.translate(a.x, a.y, a.z);
    wood.push(g);
  };

  const grow = (start: THREE.Vector3, dir: THREE.Vector3, len: number, rad: number, d: number) => {
    const midDir = dir.clone().add(new THREE.Vector3((rnd() - 0.5) * 0.25, 0, (rnd() - 0.5) * 0.25)).normalize();
    const mid = start.clone().addScaledVector(dir, len * 0.5);
    const end = mid.clone().addScaledVector(midDir, len * 0.5);
    seg(start, mid, rad, rad * 0.86);
    seg(mid, end, rad * 0.86, rad * 0.7);
    if (d <= 2) mids.push(mid);
    if (d === 0) {
      tips.push(end);
      return;
    }
    const n = d >= depth - 1 ? 3 : rnd() < 0.55 ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const angle = (i / n) * Math.PI * 2 + rnd() * 1.2;
      const spread = d >= depth - 1 ? 0.75 + rnd() * 0.3 : 0.4 + rnd() * 0.45;
      const side = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
      const nd = midDir.clone().multiplyScalar(Math.cos(spread)).addScaledVector(side, Math.sin(spread));
      if (d <= 2) nd.y -= 0.18;
      nd.normalize();
      grow(end, nd, len * (0.66 + rnd() * 0.14), rad * 0.6, d - 1);
    }
  };

  grow(new THREE.Vector3(0, baseY - 0.3, 0), new THREE.Vector3((rnd() - 0.5) * 0.25, 1, (rnd() - 0.5) * 0.2).normalize(), trunkLen, trunkRad, depth);
  return { wood: mergeGeometries(wood)!, tips, mids };
}

/** A whole tree as two geometries (wood + merged foliage cards), ready to instance. */
export function treeVariant(seed: number, opts: { trunkLen?: number; cards?: number; cardSize?: number; depth?: number; hsl?: [number, number, number] } = {}) {
  const rnd = mulberry(seed);
  const { wood, tips, mids } = buildTree(rnd, 0, opts.trunkLen ?? 3, 0.36, opts.depth ?? 5);
  const anchors = [...tips.flatMap((t) => Array(opts.cards ?? 10).fill(t) as THREE.Vector3[]), ...mids.flatMap((m) => Array(3).fill(m) as THREE.Vector3[])];
  const cards: THREE.BufferGeometry[] = [];
  const m = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const rot = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const c = new THREE.Color();
  const size = opts.cardSize ?? 1.3;
  for (const a of anchors) {
    const g = new THREE.PlaneGeometry(size, size);
    pos.set(a.x + (rnd() - 0.5) * 1.6, a.y + (rnd() - 0.6) * 0.9, a.z + (rnd() - 0.5) * 1.6);
    rot.setFromEuler(new THREE.Euler((rnd() - 0.5) * 1.8, rnd() * Math.PI * 2, (rnd() - 0.5) * 1.2));
    const s = 0.8 + rnd() * 0.7;
    scl.set(s, s, s);
    m.compose(pos, rot, scl);
    g.applyMatrix4(m);
    const [hh, ss, ll] = opts.hsl ?? [0.17, 0.12, 0.55];
    c.setHSL(hh + rnd() * 0.07, ss + rnd() * 0.1, ll + rnd() * 0.16);
    const cols = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < cols.length; i += 3) {
      cols[i] = c.r;
      cols[i + 1] = c.g;
      cols[i + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    cards.push(g);
  }
  const top = Math.max(...tips.map((t) => t.y));
  return { wood, foliage: mergeGeometries(cards)!, top, tips };
}

/** Wind sway for instanced vegetation: the higher a vertex, the more it moves. */
export function addWind(mat: THREE.Material, time: { value: number }, amount: number, from = 1.5) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       #ifdef USE_INSTANCING
         vec3 ipos = vec3(instanceMatrix[3]);
       #else
         vec3 ipos = vec3(0.0);
       #endif
       float ph = ipos.x * 0.31 + ipos.z * 0.17 + position.x * 0.6;
       float hk = max(position.y - ${from.toFixed(2)}, 0.0) * ${amount.toFixed(3)};
       transformed.x += sin(uTime * 1.5 + ph) * hk;
       transformed.z += cos(uTime * 1.1 + ph * 1.3) * hk * 0.8;`,
    );
  };
  mat.customProgramCacheKey = () => `wind-${amount}-${from}`;
}

function colorize(g: THREE.BufferGeometry, fn: (p: THREE.Vector3, i: number) => THREE.Color) {
  const p = g.attributes.position as THREE.BufferAttribute;
  const cols = new Float32Array(p.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const c = fn(v, i);
    cols[i * 3] = c.r;
    cols[i * 3 + 1] = c.g;
    cols[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  return g;
}

/** Twiggy desert shrub texture (rimth / arta-like): grey-green stems with tiny leaves. */
export const bushTexture = (seed = 3) =>
  canvasTex(256, (g, s) => {
    const rnd = mulberry(seed);
    const stem = (x: number, y: number, ang: number, len: number, w: number, d: number) => {
      const x2 = x + Math.cos(ang) * len;
      const y2 = y + Math.sin(ang) * len;
      g.strokeStyle = `rgba(${96 + rnd() * 30},${92 + rnd() * 24},${70 + rnd() * 18},1)`;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x2, y2);
      g.stroke();
      if (d > 0) {
        const n = 2 + Math.floor(rnd() * 2);
        for (let i = 0; i < n; i++) stem(x2, y2, ang + (rnd() - 0.5) * 1.1, len * (0.6 + rnd() * 0.25), w * 0.7, d - 1);
      } else {
        for (let i = 0; i < 9; i++) {
          const shade = 0.75 + rnd() * 0.4;
          g.fillStyle = `rgb(${Math.round(132 * shade)},${Math.round(140 * shade)},${Math.round(96 * shade)})`;
          g.beginPath();
          g.ellipse(x2 + (rnd() - 0.5) * 16, y2 + (rnd() - 0.5) * 16, 3.2, 1.6, rnd() * 3, 0, Math.PI * 2);
          g.fill();
        }
      }
    };
    for (let k = 0; k < 6; k++) stem(s / 2 + (rnd() - 0.5) * 30, s - 4, -Math.PI / 2 + (rnd() - 0.5) * 1.3, s * 0.2, 3, 3);
  });

/** A desert shrub made of crossed cards, so it reads as twigs rather than a solid blob. */
export function bushGeometry(seed: number) {
  const rnd = mulberry(seed);
  const parts: THREE.BufferGeometry[] = [];
  const n = 5 + Math.floor(rnd() * 3);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const w = 1.1 + rnd() * 0.6;
    const g = new THREE.PlaneGeometry(w, w * 0.8);
    g.translate(0, w * 0.4 - 0.06, 0);
    g.rotateX((rnd() - 0.5) * 0.4);
    g.rotateY((i / n) * Math.PI + rnd() * 0.3);
    g.translate((rnd() - 0.5) * 0.4, 0, (rnd() - 0.5) * 0.4);
    c.setHSL(0.16 + rnd() * 0.05, 0.12 + rnd() * 0.12, 0.5 + rnd() * 0.2);
    const cols = new Float32Array(g.attributes.position.count * 3).map((_, k) => (k % 3 === 0 ? c.r : k % 3 === 1 ? c.g : c.b));
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    parts.push(g);
  }
  return mergeGeometries(parts)!;
}

/** A weathered boulder. */
export function rockGeometry(seed: number, tones: [string, string] = ["#5b4a3f", "#8a7562"]) {
  const g = new THREE.IcosahedronGeometry(1, 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  const r = mulberry(seed);
  const sx = 0.8 + r() * 0.6;
  const sy = 0.5 + r() * 0.4;
  const sz = 0.8 + r() * 0.5;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = vnoise(v.x * 2.1 + seed, v.z * 2.1 + v.y * 1.7) * 0.45 + vnoise(v.x * 5 + seed, v.y * 5) * 0.12;
    v.multiplyScalar(0.8 + n);
    // flatten facets a little, like cleaved rock
    v.y = v.y < -0.2 ? -0.2 + (v.y + 0.2) * 0.2 : v.y;
    p.setXYZ(i, v.x * sx, v.y * sy, v.z * sz);
  }
  g.computeVertexNormals();
  const a = new THREE.Color(tones[0]);
  const b = new THREE.Color(tones[1]);
  return colorize(g, (q) => a.clone().lerp(b, Math.min(1, Math.max(0, 0.5 + q.y * 0.6 + (hash(q.x * 7, q.z * 7) - 0.5) * 0.5))));
}

/** One pneumatophore: the pencil-like breathing root of the grey mangrove. */
export function pneumatophoreGeometry() {
  const g = new THREE.CylinderGeometry(0.012, 0.025, 0.32, 4, 1);
  g.translate(0, 0.12, 0);
  return g;
}
