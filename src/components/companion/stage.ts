// A small studio for companions: soft key, rim and fill lights, a room environment for gentle
// reflections, a sand or water pedestal, and drag to turn. One live renderer for the large preview;
// thumbnails come from a single shared offscreen renderer, one character at a time.

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { CompanionLook, Species } from "@/data/companions";
import { buildCharacter, type Character } from "./character";

function setupScene(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  const hemi = new THREE.HemisphereLight(0xfff4e2, 0xc9a77a, 1.1);
  const key = new THREE.DirectionalLight(0xfff0dc, 2.4);
  key.position.set(2.2, 3.6, 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -1.6;
  key.shadow.camera.right = key.shadow.camera.top = 1.6;
  key.shadow.radius = 6;
  key.shadow.bias = -0.0008;
  const rim = new THREE.DirectionalLight(0xbcd4ff, 1.6);
  rim.position.set(-2.5, 2.2, -2.8);
  const fill = new THREE.DirectionalLight(0xffe2c4, 0.6);
  fill.position.set(-2.4, 0.8, 2.2);
  scene.add(hemi, key, rim, fill);
  return { scene, env };
}

function pedestal(marine: boolean) {
  const g = new THREE.Group();
  if (marine) {
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(1.25, 1.3, 0.08, 64),
      new THREE.MeshPhysicalMaterial({ color: 0x5fa3b0, roughness: 0.12, transmission: 0, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, opacity: 0.92 }),
    );
    water.position.y = -0.04;
    water.receiveShadow = true;
    const sand = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.34, 0.08, 64), new THREE.MeshStandardMaterial({ color: 0xe7cfa6, roughness: 1 }));
    sand.position.y = -0.11;
    g.add(water, sand);
    for (let i = 1; i <= 2; i++) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.42 * i, 0.42 * i + 0.012, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.005;
      ring.userData.ripple = i;
      g.add(ring);
    }
  } else {
    const sand = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.32, 0.12, 64), new THREE.MeshStandardMaterial({ color: 0xe9d3ae, roughness: 1 }));
    sand.position.y = -0.06;
    sand.receiveShadow = true;
    g.add(sand);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.27, 0.02, 8, 80), new THREE.MeshStandardMaterial({ color: 0xc9a77a, roughness: 0.9 }));
    rim.rotation.x = Math.PI / 2;
    g.add(rim);
  }
  return g;
}

function frame(camera: THREE.PerspectiveCamera, obj: THREE.Object3D, aspect: number, tight = 1, minWidth = 0) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const a = Math.max(0.6, aspect);
  // flat animals (lizards, turtles, dolphins) are seen a little more from above so they read clearly
  const flat = THREE.MathUtils.clamp(0.75 - size.y / Math.max(size.x, size.z, 0.01), 0, 0.6);
  const h = Math.max(size.y * 1.05 + flat * size.z * 0.5, (Math.max(size.x, minWidth) * 0.95) / a, (size.z * 0.55) / a);
  const dist = (h / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.25 * tight;
  camera.position.set(center.x, center.y + h * (0.18 + flat * 0.8), dist + center.z * 0.3);
  camera.lookAt(center.x, center.y * 0.92, center.z * 0.3);
}

export interface Stage {
  set: (s: Species, look: CompanionLook) => void;
  /** A PNG portrait of the current character. */
  snapshot: (size?: number) => string;
  dispose: () => void;
}

export function createStage(canvas: HTMLCanvasElement, opts: { reducedMotion: boolean; onDrag?: () => void }): Stage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const { scene, env } = setupScene(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  const turn = new THREE.Group();
  scene.add(turn);
  let ped: THREE.Group | null = null;
  let char: Character | null = null;
  let yaw = -0.45;
  let yawTarget = -0.45;
  let drag: { x: number; yaw: number; id: number } | null = null;
  let lastInput = 0;

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (char) frame(camera, char.root, camera.aspect, 1, 1.5);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const down = (e: PointerEvent) => {
    drag = { x: e.clientX, yaw: yawTarget, id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!drag || drag.id !== e.pointerId) return;
    yawTarget = drag.yaw + (e.clientX - drag.x) * 0.012;
    lastInput = performance.now();
    opts.onDrag?.();
  };
  const up = () => (drag = null);
  const key = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft") yawTarget -= 0.35;
    else if (e.key === "ArrowRight") yawTarget += 0.35;
    else return;
    lastInput = performance.now();
    e.preventDefault();
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("keydown", key);

  const clock = new THREE.Clock();
  let t = 0;
  let raf = 0;
  const tick = () => {
    raf = requestAnimationFrame(tick);
    if (document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    t += dt;
    // after a while without input, drift back to a three-quarter view
    if (!drag && performance.now() - lastInput > 6000 && !opts.reducedMotion) yawTarget += (-0.45 + Math.sin(t * 0.25) * 0.25 - yawTarget) * dt * 0.6;
    yaw += (yawTarget - yaw) * (1 - Math.exp(-dt * 8));
    turn.rotation.y = yaw;
    char?.update(t, dt);
    ped?.children.forEach((c) => {
      if (c.userData.ripple && !opts.reducedMotion) c.scale.setScalar(1 + ((t * 0.25 + c.userData.ripple * 0.5) % 1) * 0.3);
    });
    renderer.render(scene, camera);
  };
  resize();
  tick();

  return {
    set: (s, look) => {
      if (char) {
        turn.remove(char.root);
        char.dispose();
      }
      const marine = s.build.kind === "turtle" || s.build.kind === "dugong" || s.build.kind === "dolphin";
      if (ped) {
        turn.remove(ped);
        ped.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      }
      ped = pedestal(marine);
      turn.add(ped);
      char = buildCharacter(s, look, { reducedMotion: opts.reducedMotion });
      char.root.traverse((o) => ((o as THREE.Mesh).isMesh ? ((o as THREE.Mesh).castShadow = true) : null));
      turn.add(char.root);
      const keep = turn.rotation.y;
      turn.rotation.y = 0;
      frame(camera, char.root, camera.aspect, 1, 1.5);
      turn.rotation.y = keep;
      char.play();
    },
    snapshot: (size = 256) => snap(renderer, scene, camera, size),
    dispose: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("keydown", key);
      char?.dispose();
      env.dispose();
      renderer.dispose();
    },
  };
}

function snap(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, size: number) {
  const prev = new THREE.Vector2();
  renderer.getSize(prev);
  const prevRatio = renderer.getPixelRatio();
  const aspect = camera.aspect;
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  camera.aspect = 1;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  const url = (renderer.domElement as HTMLCanvasElement).toDataURL("image/png");
  renderer.setPixelRatio(prevRatio);
  renderer.setSize(prev.x, prev.y, false);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  return url;
}

// ─── thumbnails: one hidden renderer, a queue, and a cache ───
let thumbRenderer: { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; holder: THREE.Group } | null = null;
const thumbCache = new Map<string, string>();
const queue: { key: string; s: Species; look: CompanionLook; resolve: (u: string) => void }[] = [];
let busy = false;

export const lookKey = (s: Species, look: CompanionLook) => `${s.id}|${look.coat}|${look.eyes}|${look.eyeColour}|${look.expression}|${look.accessory}|${look.scarfColour}`;

function ensureThumbRenderer() {
  if (thumbRenderer) return thumbRenderer;
  const canvas = document.createElement("canvas");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(320, 320, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const { scene } = setupScene(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  const holder = new THREE.Group();
  holder.rotation.y = -0.5;
  scene.add(holder);
  thumbRenderer = { renderer, scene, camera, holder };
  return thumbRenderer;
}

function pump() {
  if (busy) return;
  const job = queue.shift();
  if (!job) return;
  busy = true;
  const run = () => {
    const tr = ensureThumbRenderer();
    const ch = buildCharacter(job.s, job.look, { reducedMotion: true });
    tr.holder.add(ch.root);
    const keep = tr.holder.rotation.y;
    tr.holder.rotation.y = 0;
    frame(tr.camera, tr.holder, 1, 0.92);
    tr.holder.rotation.y = keep;
    tr.renderer.render(tr.scene, tr.camera);
    const url = tr.renderer.domElement.toDataURL("image/png");
    tr.holder.remove(ch.root);
    ch.dispose();
    thumbCache.set(job.key, url);
    job.resolve(url);
    busy = false;
    pump();
  };
  const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
  if (ric) ric(run, { timeout: 300 });
  else setTimeout(run, 16);
}

/** A cached PNG portrait for gallery cards and avatars. */
export function thumbnail(s: Species, look: CompanionLook): Promise<string> {
  const key = lookKey(s, look);
  const hit = thumbCache.get(key);
  if (hit) return Promise.resolve(hit);
  return new Promise((resolve) => {
    queue.push({ key, s, look, resolve });
    pump();
  });
}

export function webglAvailable() {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}
