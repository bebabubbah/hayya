// Stylised 3D wildlife companions, built entirely in code with three.js (MIT). No downloaded models.
// Friendly proportions (large heads and eyes, soft rounded forms, sheen on fur) while keeping each
// species' real silhouette and colouring. Every character gets its own rig and species-specific idles.

import * as THREE from "three";
import type { Behaviour, Build, CompanionLook, Species } from "@/data/companions";

// ─── materials and helpers ───────────────────────────────────
const col = (h: string) => new THREE.Color(h);

/** Countershading: blend from the top colour to the belly colour by surface direction (baked in vertex colours). */
function shade(geo: THREE.BufferGeometry, top: string, belly: string, sharp = 1.6, bias = 0) {
  const n = geo.attributes.normal as THREE.BufferAttribute;
  const cols = new Float32Array(n.count * 3);
  const a = col(top);
  const b = col(belly);
  const c = new THREE.Color();
  for (let i = 0; i < n.count; i++) {
    const y = n.getY(i);
    const k = THREE.MathUtils.clamp(-(y + bias + 0.12) * sharp * 1.25, 0, 1);
    c.copy(a).lerp(b, k * k * (3 - 2 * k));
    cols[i * 3] = c.r;
    cols[i * 3 + 1] = c.g;
    cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  return geo;
}

function furMat(sheen = "#ffffff", rough = 0.78) {
  return new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: rough, sheen: 0.32, sheenRoughness: 0.7, sheenColor: col(sheen), metalness: 0 });
}
function solid(color: string, rough = 0.7, extra: THREE.MeshPhysicalMaterialParameters = {}) {
  return new THREE.MeshPhysicalMaterial({ color: col(color), roughness: rough, metalness: 0, ...extra });
}

const sphere = (r: number, w = 32, h = 22) => new THREE.SphereGeometry(r, w, h);

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, pos?: [number, number, number], scale?: [number, number, number], rot?: [number, number, number]) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(...pos);
  if (scale) m.scale.set(...scale);
  if (rot) m.rotation.set(...rot);
  m.castShadow = true;
  return m;
}
function group(pos?: [number, number, number], rot?: [number, number, number]) {
  const g = new THREE.Group();
  if (pos) g.position.set(...pos);
  if (rot) g.rotation.set(...rot);
  return g;
}
/** A soft blob that is shaded top → belly: the basic building block of every body. */
function blob(r: number, top: string, belly: string, mat: THREE.Material, scale: [number, number, number], pos: [number, number, number] = [0, 0, 0], sharp = 1.6) {
  return mesh(shade(sphere(r), top, belly, sharp), mat, pos, scale);
}
/** A tapered limb from a to b. */
function limb(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, mat: THREE.Material) {
  const len = a.distanceTo(b);
  const geo = new THREE.CylinderGeometry(r1, r0, len, 14, 1);
  geo.translate(0, len / 2, 0);
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(a);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  m.castShadow = true;
  const capA = new THREE.Mesh(sphere(r0, 12, 8), mat);
  capA.position.copy(a);
  const capB = new THREE.Mesh(sphere(r1, 12, 8), mat);
  capB.position.copy(b);
  const g = new THREE.Group();
  g.add(m, capA, capB);
  return g;
}
/** A tube along a curve, tapering from r0 to r1 (tails, necks, horns, beaks). */
function taper(points: THREE.Vector3[], r0: number, r1: number, mat: THREE.Material, seg = 24, radial = 12) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, seg, 1, radial, false);
  const p = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const r = THREE.MathUtils.lerp(r0, r1, t);
    const c = curve.getPointAt(t);
    for (let j = 0; j <= radial; j++) {
      const idx = i * (radial + 1) + j;
      v.fromBufferAttribute(p, idx).sub(c).multiplyScalar(r).add(c);
      p.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  const end = new THREE.Mesh(sphere(Math.max(r1, 0.004), 10, 8), mat);
  end.position.copy(points[points.length - 1]);
  const g = new THREE.Group();
  g.add(m, end);
  return g;
}

function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, repeat = 1) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d")!, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, 1);
  t.anisotropy = 4;
  return t;
}

// ─── eyes and face ───────────────────────────────────────────
interface Eye {
  root: THREE.Group;
  lid: THREE.Mesh;
  look: THREE.Group;
}

const EYE_BASE = { round: 1.12, almond: 1, sleepy: 1 } as const;

/** Mix a colour towards near-black so the eye reads as a soft, deep "button" eye. */
function deepen(hex: string, k = 0.55) {
  return "#" + new THREE.Color(hex).lerp(new THREE.Color("#120c09"), k).getHexString();
}

/**
 * A cute cartoon eye: a large, deep, glossy oval (barely any white), a softly lighter iris ring,
 * one big sparkle and a small one, and a lid for blinking. Flattened so it sits into the face
 * instead of bulging out.
 */
function makeEye(r: number, style: CompanionLook["eyes"], iris: string, lidColour: string): Eye {
  const root = new THREE.Group();
  const tall = style === "almond" ? 0.9 : 1.14;
  // thin pale rim that gives the eye a clean edge against fur
  const rim = mesh(sphere(r * 1.06, 28, 20), solid("#fffaf2", 0.45), [0, 0, -r * 0.04], [1, tall, 0.42]);
  root.add(rim);
  const look = new THREE.Group();
  const ball = mesh(sphere(r, 32, 24), solid(deepen(iris, 0.72), 0.18, { clearcoat: 1, clearcoatRoughness: 0.05 }), [0, 0, 0], [1, tall, 0.5]);
  const ring = mesh(sphere(r * 0.78, 28, 20), solid(deepen(iris, 0.25), 0.25, { clearcoat: 1, clearcoatRoughness: 0.06 }), [0, -r * 0.12, r * 0.1], [1, tall, 0.45]);
  const pupil = mesh(sphere(r * 0.5, 24, 16), solid("#070504", 0.15, { clearcoat: 1 }), [0, -r * 0.05, r * 0.2], [1, tall, 0.4]);
  const glint = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const g1 = new THREE.Mesh(sphere(r * 0.3, 16, 12), glint);
  g1.scale.set(1, 1.1, 0.35);
  g1.position.set(r * 0.3, r * 0.36 * tall, r * 0.42);
  const g2 = new THREE.Mesh(sphere(r * 0.13, 10, 8), glint);
  g2.scale.set(1, 1, 0.35);
  g2.position.set(-r * 0.26, -r * 0.34 * tall, r * 0.42);
  look.add(ball, ring, pupil, g1, g2);
  root.add(look);
  // upper lid: a shell of skin that rolls down over the eye (squashed to the eye's shape by its box)
  const lidBox = new THREE.Group();
  lidBox.scale.set(1.02, tall * 1.04, 0.56);
  const lidGeo = new THREE.SphereGeometry(r * 1.1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const lid = mesh(lidGeo, solid(lidColour, 0.75));
  lidBox.add(lid);
  root.add(lidBox);
  return { root, lid, look };
}

function setLid(e: Eye, closed: number) {
  // closed 0 → lid rolled back behind the eye; 0.5 → covers the top half; 1 → covers the whole eye
  e.lid.rotation.x = THREE.MathUtils.lerp(-Math.PI / 2 - 0.15, Math.PI / 2, closed);
}

/** A small mouth curve: smile, open "o" or neutral. */
function mouth(width: number, kind: CompanionLook["expression"], colour: string) {
  const mat = solid(colour, 0.6);
  if (kind === "curious") return mesh(new THREE.TorusGeometry(width * 0.18, width * 0.06, 8, 16), mat, [0, 0, 0], [1, 1.2, 0.6]);
  const arc = kind === "happy" ? Math.PI * 0.8 : Math.PI * 0.45;
  const geo = new THREE.TorusGeometry(width * 0.5, width * 0.065, 8, 20, arc);
  geo.rotateZ(-Math.PI / 2 - arc / 2);
  return mesh(geo, mat, [0, width * 0.45, 0], [1, kind === "happy" ? 0.7 : 0.45, 0.6]);
}

// ─── accessory pieces ───────────────────────────────────────
const saduTex = () =>
  canvasTexture(
    128,
    (g, s) => {
      const bands = ["#9c2f25", "#1d1716", "#efe6d6", "#9c2f25", "#c9963a", "#1d1716"];
      const h = s / bands.length;
      bands.forEach((b, i) => {
        g.fillStyle = b;
        g.fillRect(0, i * h, s, h);
      });
      g.fillStyle = "#efe6d6";
      for (let x = 0; x < s; x += 16) {
        g.beginPath();
        g.moveTo(x, h * 3);
        g.lineTo(x + 8, h * 2);
        g.lineTo(x + 16, h * 3);
        g.fill();
      }
    },
    6,
  );
const weaveTex = () =>
  canvasTexture(
    64,
    (g, s) => {
      g.fillStyle = "#d9b877";
      g.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 8)
        for (let x = 0; x < s; x += 8) {
          g.fillStyle = (x + y) % 16 ? "#c7a25e" : "#e6c98c";
          g.fillRect(x, y, 8, 4);
        }
    },
    8,
  );
const ghafLeafTex = () =>
  canvasTexture(64, (g, s) => {
    g.translate(s / 2, s - 6);
    g.strokeStyle = "#4e6a33";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -s + 12);
    g.stroke();
    for (let i = 0; i < 7; i++)
      for (const side of [-1, 1]) {
        g.save();
        g.translate(side * 5, -10 - i * 6.5);
        g.rotate(side * 0.9);
        g.fillStyle = i % 2 ? "#7f9a4c" : "#6c8a3e";
        g.beginPath();
        g.ellipse(0, 0, 6, 2.4, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
  });

function scarf(radius: number, colour: string, sadu: boolean) {
  const g = new THREE.Group();
  const mat = sadu ? solid("#ffffff", 0.85, { map: saduTex(), sheen: 0.6, sheenColor: col("#ffffff") }) : solid(colour, 0.85, { sheen: 0.8, sheenColor: col("#ffffff"), sheenRoughness: 0.5 });
  const ring = mesh(new THREE.TorusGeometry(radius, radius * 0.24, 14, 40), mat, [0, 0, 0], [1, 1, 1.05], [Math.PI / 2, 0, 0]);
  const knot = mesh(sphere(radius * 0.28, 14, 10), mat, [radius * 0.55, -radius * 0.1, radius * 0.82]);
  const tailA = mesh(new THREE.BoxGeometry(radius * 0.36, radius * 0.9, radius * 0.1), mat, [radius * 0.62, -radius * 0.55, radius * 0.9], [1, 1, 1], [0.1, 0, 0.22]);
  const tailB = mesh(new THREE.BoxGeometry(radius * 0.32, radius * 0.75, radius * 0.1), mat, [radius * 0.38, -radius * 0.5, radius * 0.95], [1, 1, 1], [0.15, 0, -0.18]);
  g.add(ring, knot, tailA, tailB);
  return g;
}
function leafPin(size: number) {
  const mat = new THREE.MeshPhysicalMaterial({ map: ghafLeafTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6, transparent: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  const pin = new THREE.Mesh(sphere(size * 0.09, 10, 8), solid("#c9a24a", 0.3, { metalness: 0.6 }));
  pin.position.set(0, -size * 0.38, 0.01);
  const g = new THREE.Group();
  g.add(m, pin);
  return g;
}
function hat(radius: number) {
  const mat = solid("#ffffff", 0.9, { map: weaveTex() });
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(radius * 1.5, radius * 1.5, radius * 0.06, 32), mat));
  const crown = mesh(new THREE.CylinderGeometry(radius * 0.62, radius * 0.78, radius * 0.55, 28), mat, [0, radius * 0.28, 0]);
  const band = mesh(new THREE.CylinderGeometry(radius * 0.8, radius * 0.8, radius * 0.12, 28), solid("#7a3b2a", 0.7), [0, radius * 0.08, 0]);
  g.add(crown, band);
  return g;
}
function satchel(size: number) {
  const g = new THREE.Group();
  const leather = solid("#8a5a36", 0.65, { clearcoat: 0.3 });
  g.add(mesh(new THREE.BoxGeometry(size, size * 0.8, size * 0.35), leather));
  g.add(mesh(new THREE.BoxGeometry(size * 1.02, size * 0.35, size * 0.38), solid("#6e4428", 0.6), [0, size * 0.25, 0.01]));
  g.add(mesh(sphere(size * 0.07, 10, 8), solid("#c9a24a", 0.3, { metalness: 0.7 }), [0, size * 0.1, size * 0.2]));
  return g;
}

// ─── the rig ────────────────────────────────────────────────
export interface Rig {
  root: THREE.Group;
  body: THREE.Object3D;
  head: THREE.Object3D;
  neck: THREE.Object3D;
  ears: THREE.Object3D[];
  tail: THREE.Object3D | null;
  legs: THREE.Object3D[];
  wings: THREE.Object3D[];
  flippers: THREE.Object3D[];
  eyes: Eye[];
  snout: THREE.Object3D | null;
  crest: THREE.Object3D | null;
  tongue: THREE.Object3D | null;
  spines: THREE.Object3D | null;
  /** Where to hang a scarf (neck), a pin (chest) and a hat (head top), in body or head space. */
  anchors: { neck?: { parent: THREE.Object3D; pos: THREE.Vector3; radius: number; tilt?: number }; chest: { parent: THREE.Object3D; pos: THREE.Vector3; rot?: number }; top?: { parent: THREE.Object3D; pos: THREE.Vector3; radius: number }; side?: { parent: THREE.Object3D; pos: THREE.Vector3 } };
  floats: boolean;
}

function newRig(): Rig {
  return {
    root: new THREE.Group(),
    body: new THREE.Group(),
    head: new THREE.Group(),
    neck: new THREE.Group(),
    ears: [],
    tail: null,
    legs: [],
    wings: [],
    flippers: [],
    eyes: [],
    snout: null,
    crest: null,
    tongue: null,
    spines: null,
    anchors: { chest: { parent: new THREE.Group(), pos: new THREE.Vector3() } },
    floats: false,
  };
}

function addEyes(rig: Rig, head: THREE.Object3D, r: number, spread: number, y: number, z: number, look: CompanionLook, lidColour: string, yaw = 0.32) {
  const size = r * EYE_BASE[look.eyes];
  const blush = solid("#f2a7a0", 0.9, { transparent: true, opacity: 0.55, depthWrite: false });
  for (const side of [-1, 1]) {
    const e = makeEye(size, look.eyes, look.eyeColour, lidColour);
    e.root.position.set(side * spread, y, z);
    // face mostly forward so the gaze meets the viewer (cute), with just a little turn to follow the head
    e.root.rotation.y = side * yaw * 0.7;
    head.add(e.root);
    rig.eyes.push(e);
    // soft blush under and outside each eye
    const cheek = mesh(sphere(size * 0.55, 16, 10), blush, [side * (spread + size * 0.25), y - size * 1.25, z - size * 0.15], [1.25, 0.7, 0.35], [0, side * yaw * 0.9, 0]);
    head.add(cheek);
  }
}

// ─── quadrupeds ─────────────────────────────────────────────
function buildQuad(b: Extract<Build, { kind: "quad" }>, s: Species, look: CompanionLook, rig: Rig) {
  const coat = s.coats[look.coat] ?? s.coats[0];
  const fur = furMat(coat.belly);
  const [L, H] = b.body;
  const W = H * 0.86;
  const legLen = b.leg * 0.8;
  const bodyY = legLen + H * 0.38;
  rig.body.position.y = bodyY;
  rig.root.add(rig.body);
  const torso = blob(0.5, coat.base, coat.belly, fur, [W, H, L], [0, 0, 0], 1.4);
  rig.body.add(torso);
  // chest bump for a friendlier front
  rig.body.add(blob(0.5, coat.base, coat.belly, fur, [W * 0.92, H * 0.95, L * 0.55], [0, H * 0.05, L * 0.3]));

  // legs (hips in body space)
  const legMat = furMat(coat.belly);
  const legGeoColour = (g: THREE.Object3D, top: string, bottom: string) =>
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) shadeByHeight(m.geometry, top, bottom);
    });
  for (const [x, z] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ] as const) {
    const hip = group([x * W * 0.3, -H * 0.12, z * L * 0.3]);
    const footY = -bodyY + 0.02;
    const l = limb(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, footY + b.legThick * 0.6, z * 0.02), b.legThick * 1.25, b.legThick * 0.8, legMat);
    legGeoColour(l, coat.base, b.mask === "oryx" ? coat.dark : coat.belly);
    hip.add(l);
    if (b.hoof) hip.add(mesh(new THREE.CylinderGeometry(b.legThick * 0.85, b.legThick, b.legThick * 1.1, 12), solid(coat.dark, 0.5), [0, footY + b.legThick * 0.4, z * 0.02]));
    else hip.add(mesh(shade(sphere(b.legThick * 1.35, 14, 10), coat.base, coat.belly), fur, [0, footY + b.legThick * 0.7, b.legThick * 0.5], [1, 0.7, 1.35]));
    rig.body.add(hip);
    rig.legs.push(hip);
  }

  // neck and head
  const neckBase = new THREE.Vector3(0, H * 0.22, L * 0.38);
  rig.neck.position.copy(neckBase);
  rig.body.add(rig.neck);
  const neckTip = new THREE.Vector3(0, b.neck * 0.9 + 0.05, b.neck * 0.45 + 0.04);
  if (b.neck > 0.12) rig.neck.add(limb(new THREE.Vector3(0, 0, 0), neckTip, H * 0.26, b.head * 0.36, fur));
  rig.neck.children.forEach((c) => c.traverse((o) => (o as THREE.Mesh).isMesh && shade((o as THREE.Mesh).geometry, coat.base, coat.belly, 1.2)));
  rig.head.position.copy(b.neck > 0.12 ? neckTip : new THREE.Vector3(0, -H * 0.06, L * 0.13));
  rig.neck.add(rig.head);
  const hr = b.head * 0.7;
  const headMesh = blob(0.5, coat.base, coat.belly, fur, [hr * 2.1, hr * 1.9, hr * 2], [0, 0, 0], 1.2);
  rig.head.add(headMesh);
  // snout / muzzle
  const snout = new THREE.Group();
  snout.position.set(0, -hr * 0.28, hr * 0.62);
  const muzzleColour = b.mask === "fox" || b.mask === "caracal" ? "#f7f1e8" : coat.belly;
  snout.add(blob(0.5, b.mask === "gazelle" || b.mask === "oryx" ? coat.base : muzzleColour, muzzleColour, fur, [hr * 1.05, hr * 0.8, hr * 0.7 + b.snout * hr * 1.6], [0, 0, b.snout * hr * 0.55]));
  const noseZ = hr * 0.35 + b.snout * hr * 1.35;
  snout.add(mesh(sphere(hr * 0.17, 16, 12), solid("#1d1715", 0.35, { clearcoat: 0.8 }), [0, hr * 0.12, noseZ], [1.25, 0.85, 0.9]));
  const m = mouth(hr * 0.28, look.expression, "#2a1f1c");
  m.position.add(new THREE.Vector3(0, -hr * 0.2, noseZ - hr * 0.08));
  snout.add(m);
  rig.head.add(snout);
  rig.snout = snout;
  // face markings
  if (b.mask === "oryx") {
    const dark = solid(coat.dark, 0.7);
    for (const side of [-1, 1]) rig.head.add(mesh(sphere(0.5, 16, 12), dark, [side * hr * 0.38, -hr * 0.05, hr * 0.7], [hr * 0.22, hr * 0.95, hr * 0.25], [0.2, 0, side * 0.12]));
    rig.head.add(mesh(sphere(0.5, 16, 12), dark, [0, hr * 0.62, hr * 0.42], [hr * 0.35, hr * 0.3, hr * 0.35]));
  }
  if (b.mask === "gazelle") {
    for (const side of [-1, 1]) {
      rig.head.add(mesh(sphere(0.5, 14, 10), solid("#f8f3ea", 0.7), [side * hr * 0.42, hr * 0.05, hr * 0.72], [hr * 0.16, hr * 0.7, hr * 0.14], [0.3, 0, side * 0.25]));
      rig.body.add(mesh(sphere(0.5, 18, 12), solid(coat.accent, 0.8), [side * W * 0.44, -H * 0.1, 0], [W * 0.08, H * 0.16, L * 0.8]));
    }
  }
  if (b.mask === "caracal") for (const side of [-1, 1]) rig.head.add(mesh(sphere(0.5, 12, 10), solid(coat.dark, 0.7), [side * hr * 0.3, hr * 0.15, hr * 0.85], [hr * 0.06, hr * 0.32, hr * 0.06], [0, 0, side * 0.15]));

  // ears
  for (const side of [-1, 1]) {
    const pivot = group([side * hr * (b.ears === "long" ? 0.3 : 0.55), hr * 0.62, -hr * 0.05], [0, 0, -side * (b.ears === "long" ? 0.12 : 0.42)]);
    const earLen = b.ear;
    let ear: THREE.Object3D;
    if (b.ears === "round") {
      ear = blob(0.5, coat.base, coat.accent, fur, [earLen * 0.9, earLen, earLen * 0.35], [0, earLen * 0.35, 0]);
    } else if (b.ears === "long") {
      ear = blob(0.5, coat.base, coat.belly, fur, [earLen * 0.34, earLen, earLen * 0.16], [0, earLen * 0.5, 0], 0.6);
      const tip = mesh(sphere(0.5, 12, 8), solid(coat.dark, 0.8), [0, earLen * 0.95, 0], [earLen * 0.26, earLen * 0.14, earLen * 0.14]);
      pivot.add(tip);
    } else {
      const geo = new THREE.ConeGeometry(earLen * (b.ears === "tall" ? 0.28 : 0.42), earLen, 16, 1);
      geo.translate(0, earLen / 2, 0);
      ear = mesh(shade(geo, b.mask === "fox" || b.mask === "caracal" ? coat.dark : coat.base, coat.base, 1), furMat(), [0, 0, 0], [1, 1, 0.45]);
      const inner = new THREE.ConeGeometry(earLen * (b.ears === "tall" ? 0.17 : 0.27), earLen * 0.78, 14, 1);
      inner.translate(0, earLen * 0.39, 0);
      pivot.add(mesh(inner, solid("#e9c3b4", 0.8), [0, earLen * 0.04, earLen * 0.06], [1, 1, 0.3]));
      if (b.ears === "tufted") {
        const tuft = new THREE.ConeGeometry(earLen * 0.07, earLen * 0.5, 8);
        tuft.translate(0, earLen * 0.25, 0);
        pivot.add(mesh(tuft, solid(coat.dark, 0.8), [0, earLen * 0.92, 0]));
      }
    }
    pivot.add(ear);
    rig.head.add(pivot);
    rig.ears.push(pivot);
  }

  // horns
  if (b.horns) {
    const horn = solid(coat.dark, 0.45, { clearcoat: 0.6 });
    for (const side of [-1, 1]) {
      const base = new THREE.Vector3(side * hr * 0.28, hr * 0.7, hr * 0.15);
      const pts =
        b.horns === "oryx"
          ? [base, base.clone().add(new THREE.Vector3(side * 0.03, 0.35, -0.12)), base.clone().add(new THREE.Vector3(side * 0.06, 0.78, -0.32))]
          : [base, base.clone().add(new THREE.Vector3(side * 0.07, 0.15, -0.06)), base.clone().add(new THREE.Vector3(side * 0.03, 0.32, -0.06)), base.clone().add(new THREE.Vector3(side * 0.06, 0.42, 0.04))];
      rig.head.add(taper(pts, b.horns === "oryx" ? 0.035 : 0.03, 0.008, horn, 20, 10));
      // growth rings on gazelle horns
      if (b.horns === "gazelle") for (let i = 1; i < 5; i++) rig.head.add(mesh(new THREE.TorusGeometry(0.028 - i * 0.003, 0.006, 6, 12), horn, [base.x + side * 0.03 * (i / 4), base.y + i * 0.06, base.z - 0.03], [1, 1, 1], [Math.PI / 2, 0, 0]));
    }
  }

  addEyes(rig, rig.head, hr * 0.34, hr * 0.42, hr * 0.12, hr * 0.72, look, coat.base, 0.34);

  // tail
  const tailPivot = group([0, H * 0.18, -L * 0.48]);
  if (b.tail === "bushy") {
    const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.12, -0.18), new THREE.Vector3(0, -0.2, -0.42)];
    tailPivot.add(taper(pts, 0.1, 0.14, fur, 16, 12));
    tailPivot.traverse((o) => (o as THREE.Mesh).isMesh && shade((o as THREE.Mesh).geometry, coat.base, coat.base, 1));
    tailPivot.add(mesh(sphere(0.12, 16, 12), solid(s.id === "arabian-wolf" || s.id === "striped-hyena" ? coat.dark : "#f7f2ea", 0.85, { sheen: 1, sheenColor: col("#ffffff") }), [0, -0.21, -0.48], [1, 1, 1.3]));
  } else if (b.tail === "tuft") {
    tailPivot.add(taper([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.2, -0.08), new THREE.Vector3(0, -0.42, -0.06)], 0.035, 0.02, fur, 12, 8));
    tailPivot.add(mesh(sphere(0.07, 12, 10), solid(coat.dark, 0.9), [0, -0.46, -0.06], [0.8, 1.4, 0.8]));
  } else if (b.tail === "long") {
    tailPivot.add(taper([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.05, -0.22), new THREE.Vector3(0, 0.08, -0.45), new THREE.Vector3(0, 0.22, -0.52)], 0.06, 0.045, fur, 24, 10));
    tailPivot.traverse((o) => (o as THREE.Mesh).isMesh && shade((o as THREE.Mesh).geometry, coat.base, coat.base, 1));
    for (let i = 0; i < 3; i++) tailPivot.add(mesh(new THREE.TorusGeometry(0.05, 0.016, 8, 16), solid(coat.dark, 0.85), [0, 0.05 + i * 0.06, -0.4 - i * 0.04], [1, 1, 1], [Math.PI / 2 - 0.6, 0, 0]));
  } else if (b.tail === "puff") {
    tailPivot.add(mesh(sphere(0.09, 16, 12), solid("#fbf8f2", 0.9, { sheen: 1, sheenColor: col("#ffffff") }), [0, 0, -0.02]));
  } else {
    tailPivot.add(blob(0.5, coat.base, coat.belly, fur, [0.08, 0.16, 0.08], [0, -0.06, -0.03]));
  }
  rig.body.add(tailPivot);
  rig.tail = tailPivot;

  // stripes and mane
  if (b.stripes) {
    const sm = solid(coat.dark, 0.85);
    for (let i = -2; i <= 2; i++) {
      const z = i * L * 0.11;
      const rr = W * 0.5 * Math.sqrt(1 - (z / (L * 0.5)) ** 2) * 1.0;
      const ring = new THREE.TorusGeometry(rr, 0.012, 6, 24, Math.PI * 0.9);
      ring.rotateZ(Math.PI * 0.05);
      const sm2 = mesh(ring, sm, [0, -H * 0.02, z], [1, (H / W) * 1.02, 1]);
      rig.body.add(sm2);
    }
  }
  if (b.mane) {
    const mm = solid(coat.dark, 0.9);
    for (let i = 0; i < 9; i++) {
      const z = L * 0.4 - i * L * 0.09;
      const cone = new THREE.ConeGeometry(0.035, 0.12, 8);
      rig.body.add(mesh(cone, mm, [0, H * 0.48 * Math.sqrt(Math.max(0, 1 - (z / (L * 0.52)) ** 2)) + 0.03, z], [1, 1, 1], [-0.4, 0, 0]));
    }
  }
  if (b.spines) {
    // a coat of soft spines over the back (instanced); the face and belly stay smooth
    const spineGeo = new THREE.ConeGeometry(0.022, 0.13, 6);
    spineGeo.translate(0, 0.065, 0);
    const n = 260;
    const inst = new THREE.InstancedMesh(spineGeo, solid(coat.base, 0.7, { sheen: 0.4, sheenColor: col(coat.belly) }), n);
    const tipCol = col(coat.belly);
    const baseCol = col(coat.base);
    const mtx = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    let k = 0;
    for (let i = 0; k < n && i < n * 4; i++) {
      const u = (i * 0.618034) % 1;
      const v = ((i * 0.754877) % 1) * 0.95;
      const theta = u * Math.PI * 2;
      const phi = Math.acos(1 - v * 1.35);
      const dir = new THREE.Vector3(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta));
      if (dir.z > 0.55) continue; // keep the face clear
      const p = new THREE.Vector3(dir.x * W * 0.5, dir.y * H * 0.5, dir.z * L * 0.5);
      q.setFromUnitVectors(up, dir.clone().add(new THREE.Vector3(0, 0.2, -0.6)).normalize());
      mtx.compose(p, q, new THREE.Vector3(1, 0.8 + ((i * 7) % 5) * 0.08, 1));
      inst.setMatrixAt(k, mtx);
      inst.setColorAt(k, k % 3 ? baseCol : tipCol);
      k++;
    }
    inst.count = k;
    inst.castShadow = true;
    rig.body.add(inst);
    rig.spines = inst;
  }

  rig.anchors = {
    neck: { parent: rig.neck, pos: b.neck > 0.12 ? neckTip.clone().multiplyScalar(0.28) : new THREE.Vector3(0, -H * 0.05, -0.02), radius: Math.max(H * 0.27, b.head * 0.34), tilt: b.neck > 0.12 ? -0.55 : 0 },
    chest: { parent: rig.body, pos: new THREE.Vector3(W * 0.22, H * 0.0, L * 0.5), rot: 0.3 },
    top: { parent: rig.head, pos: new THREE.Vector3(0, hr * 0.92, -hr * 0.05), radius: hr * 0.55 },
    side: { parent: rig.body, pos: new THREE.Vector3(W * 0.5, H * 0.02, -L * 0.05) },
  };
}

function shadeByHeight(geo: THREE.BufferGeometry, top: string, bottom: string) {
  const p = geo.attributes.position as THREE.BufferAttribute;
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const cols = new Float32Array(p.count * 3);
  const a = col(top);
  const b = col(bottom);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) - bb.min.y) / Math.max(1e-4, bb.max.y - bb.min.y);
    c.copy(b).lerp(a, Math.pow(t, 0.8));
    cols[i * 3] = c.r;
    cols[i * 3 + 1] = c.g;
    cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
}

// ─── reptiles ───────────────────────────────────────────────
function buildReptile(b: Extract<Build, { kind: "reptile" }>, s: Species, look: CompanionLook, rig: Rig) {
  const coat = s.coats[look.coat] ?? s.coats[0];
  const skin = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: b.head === "wedge" ? 0.28 : 0.6, clearcoat: b.head === "wedge" ? 0.9 : 0.25, clearcoatRoughness: 0.3 });
  const L = b.body;
  const bodyY = b.leg * 0.9 + 0.12;
  rig.body.position.y = bodyY;
  rig.root.add(rig.body);
  rig.body.add(blob(0.5, coat.base, coat.belly, skin, [L * 0.48, L * 0.26, L], [0, 0, 0], 1.4));
  // soft dorsal spots (not stripes, which read as ribs)
  const spot = solid(coat.accent, 0.6);
  for (let i = 0; i < 6; i++) {
    const zz = (0.32 - i * 0.13) * L;
    const xx = (i % 2 ? 1 : -1) * L * 0.07;
    const yy = L * 0.13 * Math.sqrt(Math.max(0.05, 1 - (zz / (L * 0.5)) ** 2)) - L * 0.012;
    rig.body.add(mesh(sphere(0.5, 14, 10), spot, [xx, yy, zz], [L * 0.09, L * 0.035, L * 0.08]));
  }

  // legs, splayed out to the side
  for (const [x, z] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ] as const) {
    const hip = group([x * L * 0.2, -L * 0.04, z * L * 0.3]);
    const elbow = new THREE.Vector3(x * b.leg * 0.85, -bodyY * 0.15, z * 0.05);
    hip.add(limb(new THREE.Vector3(0, 0, 0), elbow, 0.06, 0.05, skin));
    hip.add(mesh(sphere(0.05, 12, 8), skin, [elbow.x, elbow.y, elbow.z]));
    hip.add(limb(elbow, new THREE.Vector3(x * b.leg * 1.1, -bodyY + 0.05, z * 0.06), 0.05, 0.042, skin));
    hip.add(mesh(sphere(0.06, 12, 8), skin, [x * b.leg * 1.15, -bodyY + 0.03, z * 0.04 + 0.03], [1.1, 0.5, 1.4]));
    hip.traverse((o) => (o as THREE.Mesh).isMesh && shade((o as THREE.Mesh).geometry, coat.base, coat.belly));
    rig.body.add(hip);
    rig.legs.push(hip);
  }
  // head
  rig.neck.position.set(0, L * 0.04, L * 0.48);
  rig.body.add(rig.neck);
  rig.head.position.set(0, 0.02, 0.08);
  rig.neck.add(rig.head);
  const hr = b.head === "long" ? 0.17 : b.head === "wedge" ? 0.16 : 0.2;
  const hlen = b.head === "long" ? 1.9 : b.head === "wedge" ? 1.6 : 1.25;
  rig.head.add(blob(0.5, coat.base, coat.belly, skin, [hr * 2.1, hr * 1.55, hr * 2 * hlen], [0, 0, hr * (hlen - 1) * 0.8]));
  if (b.head === "wedge") rig.head.add(mesh(new THREE.ConeGeometry(hr * 0.6, hr * 1.4, 16), skin, [0, -hr * 0.1, hr * (hlen + 0.4)], [1, 1, 0.55], [Math.PI / 2, 0, 0]));
  const m = mouth(hr * 0.5, look.expression, "#3a2a20");
  m.position.set(0, -hr * 0.42, hr * (hlen * 0.95));
  m.scale.multiplyScalar(1.2);
  rig.head.add(m);
  addEyes(rig, rig.head, hr * 0.42, hr * 0.62, hr * 0.38, hr * 0.5, look, coat.base, 0.55);
  // tongue (hidden until it flicks)
  const tongue = new THREE.Group();
  tongue.position.set(0, -hr * 0.25, hr * hlen * 1.1);
  const tMat = solid("#c9485a", 0.4);
  for (const side of [-1, 1]) tongue.add(mesh(new THREE.BoxGeometry(0.012, 0.008, 0.12), tMat, [side * 0.012, 0, 0.1], [1, 1, 1], [0, side * 0.25, 0]));
  tongue.add(mesh(new THREE.BoxGeometry(0.02, 0.01, 0.12), tMat, [0, 0, 0.03]));
  tongue.scale.set(1, 1, 0.001);
  rig.head.add(tongue);
  rig.tongue = tongue;
  rig.snout = rig.head;

  // tail: a chain of shrinking segments (spiked for the dhub)
  const tail = group([0, -L * 0.02, -L * 0.46]);
  const segs = 9;
  let parent: THREE.Object3D = tail;
  const segLen = (b.tail * 1.05) / segs;
  for (let i = 0; i < segs; i++) {
    const r = THREE.MathUtils.lerp(L * 0.16, 0.018, i / (segs - 1));
    const seg = group(i === 0 ? [0, 0, 0] : [0, 0, -segLen]);
    seg.add(blob(0.5, coat.base, coat.belly, skin, [r * 2, r * 1.6, segLen * 1.6], [0, 0, -segLen * 0.5]));
    if (b.spikyTail && i < segs - 2)
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        if (Math.sin(ang) < -0.3) continue;
        const cone = new THREE.ConeGeometry(r * 0.22, r * 0.7, 6);
        seg.add(mesh(cone, solid(coat.accent, 0.5), [Math.cos(ang) * r, Math.sin(ang) * r * 0.8, -segLen * 0.5], [1, 1, 1], [0, 0, ang - Math.PI / 2]));
      }
    parent.add(seg);
    parent = seg;
  }
  rig.body.add(tail);
  rig.tail = tail;
  rig.anchors = {
    chest: { parent: rig.body, pos: new THREE.Vector3(L * 0.2, L * 0.06, L * 0.32), rot: 0.6 },
    top: { parent: rig.head, pos: new THREE.Vector3(0, hr * 0.7, hr * 0.2), radius: hr * 0.7 },
  };
}

// ─── birds ──────────────────────────────────────────────────
function buildBird(b: Extract<Build, { kind: "bird" }>, s: Species, look: CompanionLook, rig: Rig) {
  const coat = s.coats[look.coat] ?? s.coats[0];
  const fur = furMat(coat.belly, 0.85);
  const B = b.body;
  const legLen = b.leg;
  const bodyY = legLen + B * 0.42;
  rig.body.position.y = bodyY;
  rig.body.rotation.x = b.beak === "flamingo" ? 0.15 : b.neck > 0.25 ? 0.2 : -0.12;
  rig.root.add(rig.body);
  rig.body.add(blob(0.5, coat.base, coat.belly, fur, [B * 0.82, B, B * 1.05], [0, 0, 0], 1.1));
  // breast
  rig.body.add(blob(0.5, coat.belly, coat.belly, fur, [B * 0.62, B * 0.7, B * 0.4], [0, -B * 0.08, B * 0.34]));
  if (b.wingBars || b.mask === "falcon") {
    // fine breast markings
    for (let i = 0; i < 8; i++) rig.body.add(mesh(sphere(0.5, 8, 6), solid(coat.accent, 0.8), [((i % 3) - 1) * B * 0.12, -B * 0.05 - Math.floor(i / 3) * B * 0.1, B * 0.53], [B * 0.04, B * 0.06, B * 0.02]));
  }

  // legs
  const legMat = solid(b.beak === "flamingo" ? "#e9a0a0" : b.mask ? "#e8c24a" : "#8a7a6a", 0.5);
  for (const side of [-1, 1]) {
    const hip = group([side * B * 0.16, -B * 0.38, 0.02]);
    hip.rotation.x = -rig.body.rotation.x;
    const foot = new THREE.Vector3(0, -(bodyY - B * 0.38) + 0.02, 0.02);
    hip.add(limb(new THREE.Vector3(0, 0, 0), foot, b.leg > 0.5 ? 0.018 : 0.028, b.leg > 0.5 ? 0.014 : 0.022, legMat));
    for (const a of [-0.5, 0, 0.5]) hip.add(mesh(new THREE.CapsuleGeometry(0.012, 0.07, 4, 8), legMat, [Math.sin(a) * 0.04, foot.y + 0.01, 0.04 * Math.cos(a)], [1, 1, 1], [Math.PI / 2, 0, -a]));
    rig.body.add(hip);
    rig.legs.push(hip);
  }

  // wings: soft folded shapes along the sides, with feather tips
  for (const side of [-1, 1]) {
    const shoulder = group([side * B * 0.36, B * 0.12, B * 0.12]);
    const wing = blob(0.5, coat.base, coat.accent, fur, [B * 0.18, B * 0.58, B * 0.95], [side * 0.02, -B * 0.06, -B * 0.32], 0.9);
    shoulder.add(wing);
    if (b.wingBars)
      for (let i = 0; i < 4; i++) shoulder.add(mesh(sphere(0.5, 10, 8), solid(i % 2 ? "#f4efe6" : "#1e1a18", 0.8), [side * (B * 0.1), -B * 0.12 - i * 0.02, -B * 0.2 - i * B * 0.12], [B * 0.04, B * 0.32, B * 0.08]));
    for (let i = 0; i < 4; i++) shoulder.add(mesh(sphere(0.5, 10, 8), solid(coat.dark, 0.85), [side * 0.02, -B * 0.22 + i * 0.02, -B * 0.72 - i * 0.03], [B * 0.08, B * 0.06, B * 0.28]));
    rig.body.add(shoulder);
    rig.wings.push(shoulder);
  }
  // tail feathers
  const tail = group([0, -B * 0.05, -B * 0.48], [0.5, 0, 0]);
  const tl = b.tail === "long" ? 0.42 : b.tail === "fan" ? 0.32 : 0.22;
  for (let i = -2; i <= 2; i++) tail.add(mesh(sphere(0.5, 10, 8), solid(i % 2 ? coat.base : coat.accent, 0.85), [i * 0.03, 0, -tl * 0.45], [0.07, 0.02, tl], [0, i * 0.1, 0]));
  rig.body.add(tail);
  rig.tail = tail;

  // neck and head
  rig.neck.position.set(0, B * 0.3, B * 0.28);
  rig.body.add(rig.neck);
  const hr = b.head * 0.55;
  let headPos = new THREE.Vector3(0, hr * 0.6, hr * 0.15);
  if (b.neck > 0.25) {
    const n = b.neck;
    const pts =
      b.beak === "flamingo"
        ? [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, n * 0.35, n * 0.22), new THREE.Vector3(0, n * 0.7, -n * 0.02), new THREE.Vector3(0, n * 1.0, n * 0.12)]
        : [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, n * 0.45, n * 0.2), new THREE.Vector3(0, n * 0.85, n * 0.18)];
    const neckMesh = taper(pts, B * 0.2, hr * 0.42, fur, 24, 12);
    neckMesh.traverse((o) => (o as THREE.Mesh).isMesh && shade((o as THREE.Mesh).geometry, coat.base, coat.belly, 1.1));
    rig.neck.add(neckMesh);
    headPos = pts[pts.length - 1].clone().add(new THREE.Vector3(0, hr * 0.5, 0));
  }
  rig.head.position.copy(headPos);
  rig.head.rotation.x = -rig.body.rotation.x;
  rig.neck.add(rig.head);
  rig.head.add(blob(0.5, coat.base, b.mask === "osprey" ? "#f6f2ea" : coat.belly, fur, [hr * 2, hr * 1.95, hr * 2.05], [0, 0, 0], 1.0));
  if (b.mask === "osprey") rig.head.add(blob(0.5, "#f6f2ea", "#f6f2ea", fur, [hr * 2.02, hr * 1.2, hr * 1.9], [0, hr * 0.38, 0]));
  // facial marks
  if (b.mask === "falcon") for (const side of [-1, 1]) rig.head.add(mesh(sphere(0.5, 12, 8), solid(coat.dark, 0.8), [side * hr * 0.55, -hr * 0.35, hr * 0.62], [hr * 0.24, hr * 0.62, hr * 0.15], [0.2, 0, side * 0.15]));
  if (b.mask === "osprey") for (const side of [-1, 1]) rig.head.add(mesh(sphere(0.5, 12, 8), solid(coat.base, 0.8), [side * hr * 0.75, hr * 0.0, hr * 0.1], [hr * 0.12, hr * 0.22, hr * 1.2], [0, side * 0.5, 0]));

  // beak
  const beakCol = b.beak === "flamingo" ? "#f1d6c8" : b.beak === "hook" ? "#3a3a44" : b.beak === "cormorant" ? "#3c3a36" : "#3a3028";
  const beakMat = solid(beakCol, 0.35, { clearcoat: 0.6 });
  const beak = new THREE.Group();
  beak.position.set(0, -hr * 0.12, hr * 0.85);
  const base = new THREE.Vector3(0, 0, 0);
  switch (b.beak) {
    case "hook":
      beak.add(mesh(sphere(hr * 0.32, 14, 10), solid("#e8c24a", 0.5), [0, hr * 0.05, -hr * 0.05], [1, 0.8, 0.8]));
      beak.add(taper([base, new THREE.Vector3(0, 0.0, hr * 0.32), new THREE.Vector3(0, -hr * 0.22, hr * 0.42)], hr * 0.24, hr * 0.04, beakMat, 14, 10));
      break;
    case "curved":
      beak.add(taper([base, new THREE.Vector3(0, -hr * 0.1, hr * 0.7), new THREE.Vector3(0, -hr * 0.4, hr * 1.4)], hr * 0.16, hr * 0.035, beakMat, 18, 10));
      break;
    case "short":
      beak.add(taper([base, new THREE.Vector3(0, -hr * 0.02, hr * 0.3), new THREE.Vector3(0, -hr * 0.08, hr * 0.48)], hr * 0.18, hr * 0.03, beakMat, 10, 10));
      break;
    case "bustard":
      beak.add(taper([base, new THREE.Vector3(0, -hr * 0.02, hr * 0.35), new THREE.Vector3(0, -hr * 0.1, hr * 0.6)], hr * 0.2, hr * 0.05, solid("#8a7a68", 0.5), 10, 10));
      break;
    case "cormorant":
      beak.add(taper([base, new THREE.Vector3(0, 0, hr * 0.6), new THREE.Vector3(0, -hr * 0.04, hr * 1.1), new THREE.Vector3(0, -hr * 0.16, hr * 1.18)], hr * 0.16, hr * 0.04, beakMat, 18, 10));
      break;
    case "flamingo":
      beak.add(taper([base, new THREE.Vector3(0, -hr * 0.05, hr * 0.45), new THREE.Vector3(0, -hr * 0.5, hr * 0.7), new THREE.Vector3(0, -hr * 0.8, hr * 0.62)], hr * 0.32, hr * 0.1, beakMat, 18, 12));
      beak.add(mesh(sphere(hr * 0.13, 12, 8), solid("#1e1a1c", 0.4), [0, -hr * 0.8, hr * 0.62]));
      break;
  }
  rig.head.add(beak);
  rig.snout = beak;
  addEyes(rig, rig.head, hr * 0.32, hr * 0.48, hr * 0.15, hr * 0.62, look, coat.base, 0.5);
  if (look.expression === "happy") for (const side of [-1, 1]) rig.head.add(mesh(sphere(hr * 0.16, 12, 8), new THREE.MeshBasicMaterial({ color: 0xe69a8a, transparent: true, opacity: 0.45 }), [side * hr * 0.66, -hr * 0.25, hr * 0.55], [1, 0.6, 0.4]));

  // crest
  if (b.crest === "hoopoe") {
    const crest = group([0, hr * 0.75, -hr * 0.05]);
    for (let i = 0; i < 7; i++) {
      const a = -0.9 + i * 0.3;
      const f = group([0, 0, 0], [a, 0, 0]);
      f.add(mesh(sphere(0.5, 10, 8), solid(coat.base, 0.8), [0, hr * 0.5, 0], [hr * 0.16, hr * 1.0, hr * 0.05]));
      f.add(mesh(sphere(0.5, 10, 8), solid("#1e1a18", 0.8), [0, hr * 0.98, 0], [hr * 0.15, hr * 0.22, hr * 0.06]));
      crest.add(f);
    }
    rig.head.add(crest);
    rig.crest = crest;
  }
  if (b.crest === "houbara") {
    const ruff = group([0, 0, 0]);
    for (const side of [-1, 1])
      for (let i = 0; i < 5; i++)
        ruff.add(mesh(sphere(0.5, 10, 8), solid(i % 2 ? "#f6f2ea" : "#1e1a18", 0.8), [side * hr * 0.6, -hr * 0.9 - i * hr * 0.25, hr * 0.1], [hr * 0.18, hr * 0.5, hr * 0.12], [0, 0, side * 0.3]));
    rig.neck.add(ruff);
    const tuft = group([0, hr * 0.85, 0]);
    for (let i = 0; i < 4; i++) tuft.add(mesh(sphere(0.5, 8, 6), solid("#f6f2ea", 0.8), [(i - 1.5) * hr * 0.1, hr * 0.15, -hr * 0.05 * i], [hr * 0.06, hr * 0.4, hr * 0.06], [-0.4, 0, (i - 1.5) * 0.2]));
    rig.head.add(tuft);
    rig.crest = ruff;
  }

  rig.anchors = {
    neck: { parent: rig.neck, pos: b.neck > 0.25 ? new THREE.Vector3(0, b.neck * 0.12, 0.02) : new THREE.Vector3(0, hr * 0.05, 0.02), radius: b.neck > 0.25 ? B * 0.2 : hr * 0.75, tilt: b.neck > 0.25 ? -0.4 : -0.2 },
    chest: { parent: rig.body, pos: new THREE.Vector3(B * 0.18, -B * 0.05, B * 0.5), rot: 0.2 },
  };
}

// ─── sea creatures ──────────────────────────────────────────
function lathe(profile: [number, number][], segs = 32) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r), y));
  const geo = new THREE.LatheGeometry(pts, segs);
  geo.rotateX(Math.PI / 2); // lie along +z
  return geo;
}
function fin(shape: [number, number][], depth: number, mat: THREE.Material) {
  const s = new THREE.Shape();
  shape.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: depth * 0.6, bevelThickness: depth * 0.6, bevelSegments: 3 });
  geo.translate(0, 0, -depth / 2);
  return mesh(geo, mat);
}

function buildTurtle(b: Extract<Build, { kind: "turtle" }>, s: Species, look: CompanionLook, rig: Rig) {
  const coat = s.coats[look.coat] ?? s.coats[0];
  rig.floats = true;
  rig.body.position.y = 0.42;
  rig.root.add(rig.body);
  const S = b.shell;
  // shell: a dome with scute plates painted on
  const scutes = canvasTexture(256, (g, sz) => {
    g.fillStyle = coat.base;
    g.fillRect(0, 0, sz, sz);
    const cols = b.hawksbill ? [coat.accent, coat.dark, coat.base] : [coat.accent, coat.base];
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 6; x++) {
        const cx = (x + (y % 2) * 0.5) * (sz / 6);
        const cy = y * (sz / 4) + sz / 8;
        const grd = g.createRadialGradient(cx, cy, 2, cx, cy, sz / 7);
        grd.addColorStop(0, cols[(x + y) % cols.length]);
        grd.addColorStop(1, coat.dark);
        g.fillStyle = grd;
        g.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          g.lineTo(cx + Math.cos(a) * sz / 13, cy + Math.sin(a) * sz / 9);
        }
        g.fill();
      }
  });
  const shellGeo = new THREE.SphereGeometry(0.5, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
  const shell = mesh(shellGeo, solid("#ffffff", 0.45, { map: scutes, clearcoat: 0.7, clearcoatRoughness: 0.25 }), [0, 0, 0], [S * 0.82, S * 0.36, S]);
  rig.body.add(shell);
  rig.body.add(mesh(sphere(0.5, 32, 12), solid(coat.belly, 0.7), [0, -0.01, 0], [S * 0.8, S * 0.1, S * 0.96]));
  // flippers
  const skin = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.55 });
  const fl: [number, number, number, number][] = [
    [-1, 0.28, 0.62, 0.24],
    [1, 0.28, 0.62, 0.24],
    [-1, -0.32, 0.32, 0.16],
    [1, -0.32, 0.32, 0.16],
  ];
  fl.forEach(([side, z, len, wid], i) => {
    const pivot = group([side * S * 0.36, 0.0, z * S]);
    const f = blob(0.5, coat.dark, coat.belly, skin, [len * S, 0.05, wid * S], [side * len * S * 0.45, 0, i < 2 ? -0.04 : -0.02]);
    f.rotation.y = side * (i < 2 ? -0.5 : 0.6);
    // scale-pattern speckles
    pivot.add(f);
    rig.body.add(pivot);
    rig.flippers.push(pivot);
  });
  // head
  rig.neck.position.set(0, 0.02, S * 0.5);
  rig.body.add(rig.neck);
  rig.head.position.set(0, 0.04, 0.1);
  rig.neck.add(rig.head);
  rig.neck.add(blob(0.5, coat.dark, coat.belly, skin, [0.16, 0.13, 0.2], [0, 0.01, 0.02]));
  const hr = 0.13;
  rig.head.add(blob(0.5, coat.dark, coat.belly, skin, [hr * 2, hr * 1.7, hr * 2.4], [0, 0.02, 0.05]));
  // head scales
  for (let i = 0; i < 5; i++) rig.head.add(mesh(sphere(0.5, 8, 6), solid(coat.accent, 0.6), [((i % 3) - 1) * hr * 0.4, hr * 0.8, hr * 0.1 + Math.floor(i / 3) * hr * 0.4], [hr * 0.34, hr * 0.08, hr * 0.34]));
  if (b.hawksbill) rig.head.add(mesh(new THREE.ConeGeometry(hr * 0.35, hr * 0.7, 12), solid("#3a3026", 0.4), [0, -hr * 0.1, hr * 1.45], [1, 0.8, 1], [Math.PI / 2 + 0.3, 0, 0]));
  const m = mouth(hr * 0.45, look.expression, "#2a2218");
  m.position.set(0, -hr * 0.35, hr * 1.18);
  rig.head.add(m);
  addEyes(rig, rig.head, hr * 0.36, hr * 0.58, hr * 0.25, hr * 0.85, look, coat.dark, 0.5);
  rig.snout = rig.head;
  rig.tail = null;
  rig.anchors = { chest: { parent: rig.body, pos: new THREE.Vector3(S * 0.26, S * 0.15, S * 0.3), rot: 0.4 } };
}

function buildDugong(s: Species, look: CompanionLook, rig: Rig) {
  const coat = s.coats[look.coat] ?? s.coats[0];
  rig.floats = true;
  rig.body.position.y = 0.48;
  rig.root.add(rig.body);
  const skin = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.55, sheen: 0.3, sheenColor: col("#ffffff") });
  const geo = lathe([
    [0.0, -0.85],
    [0.08, -0.8],
    [0.16, -0.62],
    [0.27, -0.3],
    [0.32, 0.0],
    [0.3, 0.25],
    [0.24, 0.42],
    [0.0, 0.5],
  ]);
  rig.body.add(mesh(shade(geo, coat.base, coat.belly, 1.5), skin));
  // fluke (two lobes, like a dolphin's)
  const tail = group([0, 0, -0.82]);
  for (const side of [-1, 1]) tail.add(blob(0.5, coat.base, coat.belly, skin, [0.34, 0.05, 0.18], [side * 0.15, 0, -0.06], 1));
  rig.body.add(tail);
  rig.tail = tail;
  for (const side of [-1, 1]) {
    const p = group([side * 0.26, -0.12, 0.2]);
    p.add(blob(0.5, coat.base, coat.belly, skin, [0.24, 0.05, 0.12], [side * 0.1, 0, 0], 1));
    p.rotation.z = side * -0.4;
    rig.body.add(p);
    rig.flippers.push(p);
  }
  // head with the broad, downturned snout
  rig.neck.position.set(0, 0.02, 0.42);
  rig.body.add(rig.neck);
  rig.neck.add(rig.head);
  rig.head.add(blob(0.5, coat.base, coat.belly, skin, [0.44, 0.38, 0.3], [0, 0, 0.02], 1.2));
  const snout = group([0, -0.1, 0.12]);
  snout.add(blob(0.5, coat.belly, coat.belly, skin, [0.3, 0.22, 0.2], [0, 0, 0.02]));
  for (let i = 0; i < 14; i++) snout.add(mesh(sphere(0.008, 6, 4), solid("#4a443e", 0.6), [((i % 7) - 3) * 0.035, -0.03 - Math.floor(i / 7) * 0.03, 0.11]));
  for (const side of [-1, 1]) snout.add(mesh(sphere(0.02, 8, 6), solid("#3a3430", 0.5), [side * 0.05, 0.08, 0.08], [1.4, 0.6, 1]));
  rig.head.add(snout);
  rig.snout = snout;
  const m = mouth(0.08, look.expression, "#3a3430");
  m.position.set(0, -0.12, 0.13);
  snout.add(m);
  addEyes(rig, rig.head, 0.055, 0.12, 0.07, 0.11, look, coat.base, 0.5);
  rig.anchors = { chest: { parent: rig.body, pos: new THREE.Vector3(0.2, 0.15, 0.15), rot: 0.6 } };
}

function buildDolphin(b: Extract<Build, { kind: "dolphin" }>, s: Species, look: CompanionLook, rig: Rig) {
  const coat = s.coats[look.coat] ?? s.coats[0];
  rig.floats = true;
  rig.body.position.y = 0.55;
  rig.root.add(rig.body);
  const skin = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const beak = b.beak;
  const geo = lathe([
    [0.0, -0.95],
    [0.05, -0.9],
    [0.09, -0.7],
    [0.18, -0.4],
    [0.26, -0.05],
    [0.28, 0.15],
    [0.25, 0.35],
    [0.17, 0.5],
    [0.07, 0.56],
    [0.065, 0.56 + beak * 0.5],
    [0.04, 0.56 + beak * 0.9],
    [0.0, 0.58 + beak],
  ]);
  rig.body.add(mesh(shade(geo, coat.base, coat.belly, 1.8, -0.15), skin));
  if (b.hump) rig.body.add(blob(0.5, coat.base, coat.base, skin, [0.12, 0.16, 0.5], [0, 0.22, -0.02]));
  const finMat = solid(coat.accent, 0.35, { clearcoat: 0.6 });
  const dorsal = fin(
    [
      [0, 0],
      [0.1, 0.22],
      [0.16, 0.26],
      [0.13, 0.18],
      [0.24, 0],
    ],
    0.02,
    finMat,
  );
  dorsal.rotation.y = Math.PI / 2;
  dorsal.position.set(0, b.hump ? 0.28 : 0.24, 0.02);
  dorsal.scale.setScalar(b.hump ? 0.75 : 1);
  rig.body.add(dorsal);
  for (const side of [-1, 1]) {
    const p = group([side * 0.2, -0.12, 0.25]);
    const f = blob(0.5, coat.accent, coat.belly, skin, [0.24, 0.03, 0.1], [side * 0.1, -0.02, -0.04], 1);
    f.rotation.y = side * 0.4;
    p.add(f);
    rig.body.add(p);
    rig.flippers.push(p);
  }
  const tail = group([0, 0, -0.92]);
  for (const side of [-1, 1]) {
    const lobe = blob(0.5, coat.accent, coat.belly, skin, [0.3, 0.025, 0.12], [side * 0.13, 0, -0.04], 1);
    lobe.rotation.y = side * 0.35;
    tail.add(lobe);
  }
  rig.body.add(tail);
  rig.tail = tail;
  // the head is the front of the body; give it a pivot for nods
  rig.neck.position.set(0, 0, 0.3);
  rig.body.add(rig.neck);
  rig.neck.add(rig.head);
  const m = mouth(0.1, look.expression, "#2a3036");
  m.position.set(0, -0.06, 0.32 + beak * 0.55);
  m.rotation.x = -0.25;
  rig.head.add(m);
  addEyes(rig, rig.head, 0.055, 0.16, 0.04, 0.14, look, coat.base, 0.75);
  rig.snout = rig.head;
  rig.anchors = { chest: { parent: rig.body, pos: new THREE.Vector3(0.2, 0.08, 0.1), rot: 0.7 } };
}

// ─── accessories on the rig ─────────────────────────────────
function dress(rig: Rig, look: CompanionLook) {
  const a = look.accessory;
  if ((a === "scarf" || a === "sadu") && rig.anchors.neck) {
    const { parent, pos, radius, tilt } = rig.anchors.neck;
    const s = scarf(radius * 1.02, look.scarfColour, a === "sadu");
    s.position.copy(pos);
    s.rotation.x = tilt ?? 0;
    parent.add(s);
  }
  if (a === "leaf") {
    const { parent, pos, rot } = rig.anchors.chest;
    const p = leafPin(0.16);
    p.position.copy(pos);
    p.rotation.set(-0.2, rot ?? 0, -0.3);
    parent.add(p);
  }
  if (a === "hat" && rig.anchors.top) {
    const { parent, pos, radius } = rig.anchors.top;
    const h = hat(radius * 0.9);
    h.position.copy(pos);
    h.rotation.x = -0.12;
    parent.add(h);
  }
  if (a === "satchel" && rig.anchors.side) {
    const { parent, pos } = rig.anchors.side;
    const s = satchel(0.16);
    s.position.copy(pos).add(new THREE.Vector3(0.04, -0.05, 0));
    s.rotation.y = Math.PI / 2;
    parent.add(s);
    const strap = mesh(new THREE.TorusGeometry(pos.x * 1.05, 0.012, 6, 40), solid("#6e4428", 0.6), [0, 0, pos.z], [1, 1.1, 1], [0, 0, 0.5]);
    parent.add(strap);
  }
}

// ─── public API ─────────────────────────────────────────────
export interface Character {
  root: THREE.Group;
  /** Advance animations (seconds). */
  update: (t: number, dt: number) => void;
  /** Play one of the species' behaviours now. */
  play: (b?: Behaviour) => void;
  floats: boolean;
  dispose: () => void;
}

export function buildCharacter(s: Species, look: CompanionLook, opts: { reducedMotion?: boolean } = {}): Character {
  const rig = newRig();
  const b = s.build;
  if (b.kind === "quad") buildQuad(b, s, look, rig);
  else if (b.kind === "reptile") buildReptile(b, s, look, rig);
  else if (b.kind === "bird") buildBird(b, s, look, rig);
  else if (b.kind === "turtle") buildTurtle(b, s, look, rig);
  else if (b.kind === "dugong") buildDugong(s, look, rig);
  else buildDolphin(b, s, look, rig);
  dress(rig, look);

  // resting lid position from the chosen eye style and expression
  const restLid = (look.eyes === "sleepy" ? 0.35 : look.eyes === "almond" ? 0.18 : 0.08) + (look.expression === "sleepy" ? 0.35 : look.expression === "calm" ? 0.15 : 0);
  rig.eyes.forEach((e) => setLid(e, restLid));
  if (look.expression === "curious") rig.head.rotation.z = 0.12;

  const reduced = !!opts.reducedMotion;
  const base = {
    head: rig.head.rotation.clone(),
    neck: rig.neck.rotation.clone(),
    body: rig.body.position.clone(),
    bodyRot: rig.body.rotation.clone(),
    tail: rig.tail?.rotation.clone(),
    ears: rig.ears.map((e) => e.rotation.clone()),
    wings: rig.wings.map((w) => w.rotation.clone()),
    legs: rig.legs.map((l) => l.rotation.clone()),
    flippers: rig.flippers.map((f) => f.rotation.clone()),
    crest: rig.crest?.scale.clone(),
    head0: rig.head.position.clone(),
  };

  let current: { b: Behaviour; t: number; dur: number } | null = null;
  let nextAt = 2.5;
  let blinkAt = 1.5;
  let blinkT = -1;
  const pool = s.behaviours;
  const durations: Partial<Record<Behaviour, number>> = { graze: 4.5, howl: 3.2, curl: 3.6, oneLeg: 5, wingStretch: 2.8, swimArc: 3.6, pushup: 2.6, groom: 3.4, preen: 3, crestRaise: 2.6, paddle: 3.2, float: 4 };
  const env = (t: number, d: number, edge = 0.35) => {
    const k = t / d;
    if (k <= 0 || k >= 1) return 0;
    const e = Math.min(1, k / edge, (1 - k) / edge);
    return e * e * (3 - 2 * e);
  };

  const update = (t: number, dt: number) => {
    // reset to rest pose
    rig.head.rotation.copy(base.head);
    rig.neck.rotation.copy(base.neck);
    rig.body.position.copy(base.body);
    rig.body.rotation.copy(base.bodyRot);
    if (rig.tail && base.tail) rig.tail.rotation.copy(base.tail);
    rig.ears.forEach((e, i) => e.rotation.copy(base.ears[i]));
    rig.wings.forEach((w, i) => w.rotation.copy(base.wings[i]));
    rig.legs.forEach((l, i) => l.rotation.copy(base.legs[i]));
    rig.flippers.forEach((f, i) => f.rotation.copy(base.flippers[i]));
    if (rig.crest && base.crest) rig.crest.scale.copy(base.crest);
    rig.head.position.copy(base.head0);
    if (rig.tongue) rig.tongue.scale.z = 0.001;
    if (rig.spines) rig.spines.scale.setScalar(1);
    rig.body.scale.set(1, 1, 1);
    if (reduced) return;

    // always: breathing, small looks around, gentle tail, floating for sea animals
    const breath = Math.sin(t * 2.1) * 0.012;
    rig.body.scale.set(1 + breath * 0.6, 1 + breath, 1 + breath * 0.4);
    rig.head.rotation.y += Math.sin(t * 0.37) * 0.22 + Math.sin(t * 0.91) * 0.05;
    rig.head.rotation.x += Math.sin(t * 0.53) * 0.05;
    if (rig.tail) rig.tail.rotation.y += Math.sin(t * 1.3) * 0.12;
    if (rig.floats) {
      rig.body.position.y += Math.sin(t * 1.1) * 0.04;
      rig.body.rotation.z += Math.sin(t * 0.8) * 0.05;
      rig.flippers.forEach((f, i) => (f.rotation.z += Math.sin(t * 1.6 + i) * 0.12 * (i % 2 ? -1 : 1)));
    }

    // blinking (both eyes together, occasionally a double blink)
    blinkAt -= dt;
    if (blinkAt <= 0 && blinkT < 0) {
      blinkT = 0;
      blinkAt = 2.2 + Math.random() * 3.2;
    }
    let lid = restLid;
    if (blinkT >= 0) {
      blinkT += dt;
      const k = blinkT / 0.18;
      lid = Math.max(restLid, k < 0.5 ? k * 2 : 2 - k * 2);
      if (blinkT > 0.18) blinkT = -1;
    }
    rig.eyes.forEach((e) => {
      setLid(e, lid);
      e.look.position.x = Math.sin(t * 0.37) * 0.004;
    });

    // species behaviours
    nextAt -= dt;
    if (!current && nextAt <= 0) {
      const b = pool[Math.floor(Math.random() * pool.length)];
      current = { b, t: 0, dur: durations[b] ?? 2.2 };
    }
    if (!current) return;
    current.t += dt;
    const { b, t: bt, dur } = current;
    const e = env(bt, dur);
    switch (b) {
      case "graze":
        rig.neck.rotation.x += e * 0.95;
        rig.head.rotation.x += e * 0.35 + Math.sin(bt * 9) * 0.04 * e;
        break;
      case "earFlick":
        if (rig.ears[0]) rig.ears[bt < dur / 2 ? 0 : 1].rotation.x += Math.sin(bt * 30) * 0.35 * e;
        break;
      case "tailWag":
        if (rig.tail) rig.tail.rotation.y += Math.sin(bt * 14) * 0.5 * e;
        break;
      case "groom":
        rig.neck.rotation.y += e * 0.6;
        rig.head.rotation.x += e * 0.5;
        if (rig.legs[0]) rig.legs[0].rotation.x -= e * 0.6;
        rig.head.rotation.z += Math.sin(bt * 10) * 0.08 * e;
        break;
      case "sniff":
        rig.neck.rotation.x += e * 0.35;
        rig.head.rotation.y += Math.sin(bt * 4) * 0.25 * e;
        if (rig.snout) rig.snout.scale.setScalar(1 + Math.max(0, Math.sin(bt * 22)) * 0.05 * e);
        break;
      case "howl":
        rig.neck.rotation.x -= e * 0.7;
        rig.head.rotation.x -= e * 0.55;
        rig.ears.forEach((ear) => (ear.rotation.x -= e * 0.4));
        break;
      case "curl": {
        const k = e;
        rig.head.position.z -= k * 0.12;
        rig.head.position.y -= k * 0.06;
        rig.body.scale.set(1 + k * 0.1, 1 - k * 0.12, 1 - k * 0.2);
        rig.legs.forEach((l) => (l.scale.y = 1 - k * 0.8));
        break;
      }
      case "noseTwitch":
        if (rig.snout) rig.snout.position.y += Math.sin(bt * 28) * 0.006 * e;
        rig.ears.forEach((ear, i) => (ear.rotation.z += Math.sin(bt * 3 + i) * 0.15 * e));
        break;
      case "pushup":
        rig.body.position.y += Math.abs(Math.sin(bt * 5)) * 0.06 * e;
        rig.body.rotation.x -= Math.abs(Math.sin(bt * 5)) * 0.12 * e;
        rig.head.rotation.x -= Math.abs(Math.sin(bt * 5)) * 0.1 * e;
        break;
      case "tongue":
        if (rig.tongue) rig.tongue.scale.z = Math.max(0.001, Math.max(0, Math.sin(bt * 12)) * (bt < dur * 0.8 ? 1 : 0));
        rig.head.rotation.x -= e * 0.1;
        break;
      case "wiggle":
        rig.body.rotation.y += Math.sin(bt * 10) * 0.18 * e;
        if (rig.tail) rig.tail.rotation.y += Math.sin(bt * 10 + 1.5) * 0.5 * e;
        rig.head.rotation.y -= Math.sin(bt * 10) * 0.2 * e;
        break;
      case "headTilt":
        rig.head.rotation.z += (bt < dur / 2 ? 1 : -1) * 0.32 * e;
        break;
      case "wingStretch":
        rig.wings.forEach((w, i) => {
          w.rotation.z += (i === 0 ? 1 : -1) * e * 1.1;
          w.rotation.x -= e * 0.3;
        });
        rig.head.rotation.x -= e * 0.15;
        break;
      case "oneLeg":
        if (rig.legs[1]) {
          rig.legs[1].rotation.x -= e * 1.2;
          rig.legs[1].scale.y = 1 - e * 0.45;
        }
        rig.body.rotation.z += e * 0.05;
        break;
      case "crestRaise":
        if (rig.crest) rig.crest.scale.set(1 + e * 0.3, 1 + e * 0.5, 1 + e * 0.3);
        rig.head.rotation.x -= e * 0.12;
        break;
      case "preen":
        rig.neck.rotation.y += e * 1.0;
        rig.head.rotation.y += e * 0.6;
        rig.head.rotation.x += e * 0.3 + Math.sin(bt * 12) * 0.06 * e;
        break;
      case "paddle":
        rig.flippers.forEach((f, i) => (f.rotation.z += Math.sin(bt * 5 + (i < 2 ? 0 : 1.5)) * 0.45 * e * (i % 2 ? -1 : 1)));
        rig.body.position.z += Math.sin(bt * 2.5) * 0.03 * e;
        break;
      case "swimArc":
        rig.body.position.y += Math.sin((bt / dur) * Math.PI) * 0.18 * e;
        rig.body.rotation.x -= Math.cos((bt / dur) * Math.PI) * 0.35 * e;
        if (rig.tail) rig.tail.rotation.x += Math.sin(bt * 8) * 0.35 * e;
        break;
      case "float":
        rig.body.rotation.z += Math.sin(bt * 1.5) * 0.1 * e;
        rig.head.rotation.x -= e * 0.12;
        break;
    }
    if (current.t >= current.dur) {
      current = null;
      nextAt = 1.8 + Math.random() * 3;
      rig.legs.forEach((l) => (l.scale.y = 1));
    }
  };

  // build the skeleton from data, so dispose can clean everything
  const dispose = () => {
    rig.root.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      mats.forEach((mat) => {
        Object.values(mat).forEach((x) => x instanceof THREE.Texture && x.dispose());
        mat.dispose();
      });
    });
  };

  return {
    root: rig.root,
    update,
    play: (b) => {
      const pick = b ?? pool[Math.floor(Math.random() * pool.length)];
      current = { b: pick, t: 0, dur: durations[pick] ?? 2.2 };
    },
    floats: rig.floats,
    dispose,
  };
}
