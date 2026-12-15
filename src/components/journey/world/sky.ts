// A sky driven by the real position of the sun and moon over Al Dhafra (see lib/skyClock).
// Shared by the Wildlife Journey and Ghaf mode. Everything is generated in code.

import * as THREE from "three";
import { AL_DHAFRA, bodyDir, skyAt, type SkyState } from "@/lib/skyClock";

interface Key {
  a: number; // sun altitude, degrees
  zenith: string;
  mid: string;
  horizon: string;
  glow: string;
  fog: string;
  sun: string;
  sunI: number;
  hemiSky: string;
  hemiGround: string;
  hemiI: number;
  exposure: number;
}

// Colour script by sun altitude. Hand-tuned to UAE skies: hazy, warm horizons, deep blue zenith.
const KEYS: Key[] = [
  { a: -20, zenith: "#040919", mid: "#0a1430", horizon: "#1b284c", glow: "#1b284c", fog: "#16203c", sun: "#000000", sunI: 0, hemiSky: "#7d93d6", hemiGround: "#3a3448", hemiI: 2.4, exposure: 1.55 },
  { a: -12, zenith: "#071030", mid: "#131d48", horizon: "#2b3766", glow: "#3d3866", fog: "#1d2848", sun: "#000000", sunI: 0, hemiSky: "#8094d4", hemiGround: "#3c3446", hemiI: 2.1, exposure: 1.45 },
  { a: -6, zenith: "#0e1840", mid: "#2b3064", horizon: "#6b4a6e", glow: "#c46a52", fog: "#3d3552", sun: "#000000", sunI: 0, hemiSky: "#7a7cb8", hemiGround: "#4a3438", hemiI: 1.5, exposure: 1.25 },
  { a: -1.5, zenith: "#1d2a5c", mid: "#5d5486", horizon: "#e48a5f", glow: "#ff8a4a", fog: "#9c6e70", sun: "#ff7a3a", sunI: 0.6, hemiSky: "#8a80b8", hemiGround: "#8a5a44", hemiI: 0.85, exposure: 1.08 },
  { a: 3, zenith: "#2a3c78", mid: "#7c6f9e", horizon: "#f3a36a", glow: "#ffa060", fog: "#c08a76", sun: "#ff9a55", sunI: 2.2, hemiSky: "#9a90c4", hemiGround: "#b07850", hemiI: 1.0, exposure: 1.05 },
  { a: 10, zenith: "#3560a8", mid: "#8ea4cc", horizon: "#f0c290", glow: "#ffc888", fog: "#d4ae92", sun: "#ffbf80", sunI: 2.9, hemiSky: "#9fb4dc", hemiGround: "#c49068", hemiI: 1.05, exposure: 1.0 },
  { a: 25, zenith: "#3a6cbc", mid: "#8bb2de", horizon: "#e2d8c6", glow: "#fff0d0", fog: "#d6c8b2", sun: "#fff0d6", sunI: 3.3, hemiSky: "#a8c4e8", hemiGround: "#c9a07a", hemiI: 1.1, exposure: 0.95 },
  { a: 70, zenith: "#2f68c4", mid: "#80b0e6", horizon: "#dcdcd2", glow: "#fffaf0", fog: "#d2cdc0", sun: "#fff8ee", sunI: 3.6, hemiSky: "#b0cbec", hemiGround: "#cfa884", hemiI: 1.15, exposure: 0.92 },
];

const col = (s: string) => new THREE.Color(s);
const KEYC = KEYS.map((k) => ({ ...k, zenithC: col(k.zenith), midC: col(k.mid), horizonC: col(k.horizon), glowC: col(k.glow), fogC: col(k.fog), sunC: col(k.sun), hemiSkyC: col(k.hemiSky), hemiGroundC: col(k.hemiGround) }));

function sample(a: number) {
  let i = 0;
  while (i < KEYC.length - 2 && a > KEYC[i + 1].a) i++;
  const k0 = KEYC[i];
  const k1 = KEYC[i + 1];
  const t = Math.min(1, Math.max(0, (a - k0.a) / (k1.a - k0.a)));
  const lc = (x: THREE.Color, y: THREE.Color) => x.clone().lerp(y, t);
  const ln = (x: number, y: number) => x + (y - x) * t;
  return {
    zenith: lc(k0.zenithC, k1.zenithC),
    mid: lc(k0.midC, k1.midC),
    horizon: lc(k0.horizonC, k1.horizonC),
    glow: lc(k0.glowC, k1.glowC),
    fog: lc(k0.fogC, k1.fogC),
    sun: lc(k0.sunC, k1.sunC),
    sunI: ln(k0.sunI, k1.sunI),
    hemiSky: lc(k0.hemiSkyC, k1.hemiSkyC),
    hemiGround: lc(k0.hemiGroundC, k1.hemiGroundC),
    hemiI: ln(k0.hemiI, k1.hemiI),
    exposure: ln(k0.exposure, k1.exposure),
  };
}

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

function moonTexture(illum: number, waxing: boolean) {
  const s = 256;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const g = c.getContext("2d")!;
  const r = s * 0.34;
  const cx = s / 2;
  const lit = "#f3f0e4";
  const k = Math.cos(illum * Math.PI); // 1 new → −1 full
  const side = waxing ? 1 : -1; // waxing: lit on the right (as seen from the northern hemisphere)
  // lit half, then carve or extend it with an ellipse to make the terminator
  g.fillStyle = lit;
  g.beginPath();
  g.arc(cx, cx, r, -Math.PI / 2, Math.PI / 2, side < 0);
  g.closePath();
  g.fill();
  g.beginPath();
  g.ellipse(cx, cx, Math.max(0.001, Math.abs(k) * r), r, 0, 0, Math.PI * 2);
  if (k > 0) {
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#000";
  }
  g.fill();
  g.globalCompositeOperation = "source-atop";
  // maria, only on the lit part
  g.fillStyle = "rgba(120,118,128,0.22)";
  [
    [0.42, 0.38, 0.13],
    [0.56, 0.46, 0.1],
    [0.47, 0.6, 0.09],
    [0.6, 0.62, 0.06],
  ].forEach(([x, y, rr]) => {
    g.beginPath();
    g.arc(s * x, s * y, s * rr, 0, Math.PI * 2);
    g.fill();
  });
  // faint earthshine and a soft halo behind
  g.globalCompositeOperation = "destination-over";
  g.fillStyle = "rgba(70,78,110,0.14)";
  g.beginPath();
  g.arc(cx, cx, r, 0, Math.PI * 2);
  g.fill();
  const halo = g.createRadialGradient(cx, cx, r * 0.9, cx, cx, s / 2);
  halo.addColorStop(0, `rgba(200,215,255,${0.08 + illum * 0.16})`);
  halo.addColorStop(1, "rgba(200,215,255,0)");
  g.fillStyle = halo;
  g.fillRect(0, 0, s, s);
  g.globalCompositeOperation = "source-over";
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export interface SkyOptions {
  shadowSize?: number;
  shadowExtent?: number;
  shadows?: boolean;
  starCount?: number;
}

export interface Sky {
  sun: THREE.DirectionalLight;
  moon: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  /** Recompute for a moment in time; cheap enough to call every frame. */
  update: (date: Date, focus: THREE.Vector3) => SkyState;
  /** Colours of the current sky, for water and other custom shaders. */
  uniforms: { uZenith: { value: THREE.Color }; uHorizon: { value: THREE.Color }; uSunDir: { value: THREE.Vector3 }; uSunColor: { value: THREE.Color }; uNight: { value: number } };
  state: () => SkyState;
}

export function createSky(scene: THREE.Scene, renderer: THREE.WebGLRenderer, opts: SkyOptions = {}): Sky {
  const shadowExtent = opts.shadowExtent ?? 40;
  const fog = new THREE.Fog(0xd6c8b2, 60, 320);
  scene.fog = fog;

  const uniforms = {
    uSun: { value: new THREE.Vector3(0, 1, 0) },
    uMoon: { value: new THREE.Vector3(0, -1, 0) },
    uZenith: { value: new THREE.Color() },
    uMid: { value: new THREE.Color() },
    uHorizon: { value: new THREE.Color() },
    uGlow: { value: new THREE.Color() },
    uFog: { value: new THREE.Color() },
    uSunVis: { value: 1 },
    uMoonLight: { value: 0 },
  };
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(900, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
      fragmentShader: `
        uniform vec3 uSun, uMoon, uZenith, uMid, uHorizon, uGlow, uFog; uniform float uSunVis, uMoonLight; varying vec3 vDir;
        void main(){
          vec3 d = normalize(vDir); float y = d.y;
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.3, y));
          col = mix(col, uZenith, smoothstep(0.22, 0.85, y));
          // warm glow on the sun's side of the horizon (strongest at twilight)
          vec2 hs = normalize(uSun.xz + 1e-4); vec2 hd = normalize(d.xz + 1e-4);
          float side = pow(max(dot(hs, hd), 0.0), 3.0);
          float low = 1.0 - smoothstep(0.0, 0.45, abs(y));
          float twi = 1.0 - smoothstep(0.05, 0.5, abs(uSun.y));
          col = mix(col, uGlow, side * low * twi * 0.85);
          // sun disc and halo
          float s = max(dot(d, normalize(uSun)), 0.0);
          col += uGlow * pow(s, 8.0) * 0.45 * uSunVis + vec3(1.0, 0.92, 0.78) * smoothstep(0.9994, 0.9998, s) * 6.0 * uSunVis;
          // moonlit haze
          float m = max(dot(d, normalize(uMoon)), 0.0);
          col += vec3(0.55, 0.62, 0.85) * pow(m, 30.0) * 0.25 * uMoonLight;
          col = mix(col, uFog, smoothstep(0.06, -0.08, y));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  scene.add(dome);

  // stars: a celestial sphere tilted to Al Dhafra's latitude, turned by sidereal time
  const celestial = new THREE.Group();
  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uOpacity: { value: 0 }, uTime: { value: 0 }, uScale: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float aSize; attribute float aTw; attribute vec3 aCol; varying float vA; varying vec3 vC; uniform float uTime, uScale;
      void main(){ vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w * 0.9999;
        float tw = 0.75 + 0.25 * sin(uTime * (1.5 + aTw * 3.0) + aTw * 40.0);
        float up = normalize(mat3(modelMatrix) * position).y;
        gl_PointSize = aSize * uScale; vA = tw * smoothstep(0.02, 0.16, up); vC = aCol; }`,
    fragmentShader: `uniform float uOpacity; varying float vA; varying vec3 vC;
      void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); float a = smoothstep(0.5, 0.0, d); a *= a;
        vec3 col = vC * a * vA * uOpacity * 2.2; gl_FragColor = vec4(col, a * vA * uOpacity);
        #include <colorspace_fragment>
      }`,
  });
  {
    let seed = 1971;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const n = opts.starCount ?? 4200;
    const pos: number[] = [];
    const size: number[] = [];
    const tw: number[] = [];
    const cl: number[] = [];
    const R = 850;
    // galactic plane: a great circle tilted ~63° to the celestial equator
    const gal = new THREE.Vector3(0.5, 0.45, -0.74).normalize();
    const v = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      v.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1);
      if (v.lengthSq() > 1 || v.lengthSq() < 0.01) {
        i--;
        continue;
      }
      v.normalize();
      const band = Math.abs(v.dot(gal));
      const milky = i < n * 0.55; // more than half the stars hug the Milky Way
      if (milky && band > 0.12 + rnd() * 0.12) {
        i--;
        continue;
      }
      pos.push(v.x * R, v.y * R, v.z * R);
      const bright = rnd();
      size.push(milky ? 1.3 + rnd() * 1.6 : bright > 0.985 ? 5 + rnd() * 2.5 : bright > 0.9 ? 3.2 : 1.8 + rnd() * 1.2);
      tw.push(rnd());
      const temp = rnd();
      const c = temp < 0.15 ? [1, 0.82, 0.68] : temp < 0.3 ? [0.75, 0.84, 1] : [1, 0.97, 0.92];
      const k = milky ? 0.55 : 1;
      cl.push(c[0] * k, c[1] * k, c[2] * k);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("aSize", new THREE.Float32BufferAttribute(size, 1));
    g.setAttribute("aTw", new THREE.Float32BufferAttribute(tw, 1));
    g.setAttribute("aCol", new THREE.Float32BufferAttribute(cl, 3));
    const pts = new THREE.Points(g, starMat);
    pts.frustumCulled = false;
    pts.renderOrder = -9;
    celestial.add(pts);
  }
  celestial.renderOrder = -9;
  scene.add(celestial);

  // moon disc
  let moonTex: THREE.Texture | null = null;
  let moonKey = "";
  const moonMat = new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, color: new THREE.Color(2.4, 2.4, 2.4) });
  const moonSprite = new THREE.Sprite(moonMat);
  moonSprite.scale.setScalar(80);
  moonSprite.renderOrder = -8;
  moonSprite.frustumCulled = false;
  scene.add(moonSprite);

  // lights
  const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 3);
  if (opts.shadows !== false) {
    sun.castShadow = true;
    const sz = opts.shadowSize ?? 2048;
    sun.shadow.mapSize.set(sz, sz);
    Object.assign(sun.shadow.camera, { left: -shadowExtent, right: shadowExtent, top: shadowExtent, bottom: -shadowExtent, near: 1, far: 400 });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.05;
  }
  scene.add(sun, sun.target);
  const moon = new THREE.DirectionalLight(0x9fb2ff, 0);
  scene.add(moon, moon.target);

  const skyU = {
    uZenith: { value: new THREE.Color() },
    uHorizon: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uSunColor: { value: new THREE.Color() },
    uNight: { value: 0 },
  };

  const tilt = new THREE.Quaternion();
  const spin = new THREE.Quaternion();
  const east = new THREE.Vector3(1, 0, 0);
  tilt.setFromAxisAngle(east, -(90 - AL_DHAFRA.lat) * (Math.PI / 180));
  let last: SkyState = skyAt(new Date());
  const sunV = new THREE.Vector3();
  const moonV = new THREE.Vector3();

  const update = (date: Date, focus: THREE.Vector3) => {
    const st = skyAt(date);
    last = st;
    sunV.fromArray(bodyDir(st.sun));
    moonV.fromArray(bodyDir(st.moon));
    const k = sample(st.sun.alt);

    uniforms.uSun.value.copy(sunV);
    uniforms.uMoon.value.copy(moonV);
    uniforms.uZenith.value.copy(k.zenith);
    uniforms.uMid.value.copy(k.mid);
    uniforms.uHorizon.value.copy(k.horizon);
    uniforms.uGlow.value.copy(k.glow);
    uniforms.uFog.value.copy(k.fog);
    uniforms.uSunVis.value = smooth(-1.5, 0.5, st.sun.alt);
    const moonUp = smooth(-2, 4, st.moon.alt);
    const dark = 1 - smooth(-14, -3, st.sun.alt);
    uniforms.uMoonLight.value = moonUp * st.moon.illum * dark;

    fog.color.copy(k.fog);
    renderer.toneMappingExposure = k.exposure;

    hemi.color.copy(k.hemiSky);
    hemi.groundColor.copy(k.hemiGround);
    hemi.intensity = k.hemiI;

    // the sun light sits on the sun's side, following the focus point so shadows stay crisp
    const sunUp = smooth(-3, 2, st.sun.alt);
    sun.color.copy(k.sun);
    sun.intensity = k.sunI * sunUp;
    sun.position.copy(focus).addScaledVector(sunV.y < 0.06 ? sunV.clone().setY(0.06).normalize() : sunV, 150);
    sun.target.position.copy(focus);
    sun.visible = sun.intensity > 0.01;

    moon.intensity = 1.1 * moonUp * (0.25 + 0.75 * st.moon.illum) * dark;
    moon.position.copy(focus).addScaledVector(moonV.y < 0.1 ? moonV.clone().setY(0.1).normalize() : moonV, 150);
    moon.target.position.copy(focus);
    // the moon casts the shadows when the sun is down
    if (sun.castShadow) {
      const moonShadows = !sun.visible && moon.intensity > 0.08;
      moon.castShadow = moonShadows;
      if (moonShadows && moon.shadow.mapSize.x !== sun.shadow.mapSize.x) {
        moon.shadow.mapSize.copy(sun.shadow.mapSize);
        Object.assign(moon.shadow.camera, { left: -shadowExtent, right: shadowExtent, top: shadowExtent, bottom: -shadowExtent, near: 1, far: 400 });
        moon.shadow.bias = -0.0005;
        moon.shadow.normalBias = 0.05;
      }
    }

    // stars fade in through twilight; the sphere turns with sidereal time
    starMat.uniforms.uOpacity.value = smooth(-3, -14, st.sun.alt) * (1 - 0.45 * uniforms.uMoonLight.value);
    starMat.uniforms.uTime.value = performance.now() / 1000;
    spin.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -st.lst * (Math.PI / 180));
    celestial.quaternion.copy(tilt).multiply(spin);
    celestial.position.copy(focus);
    dome.position.copy(focus);

    // moon disc, redrawn only when its phase visibly changes
    const key = `${Math.round(st.moon.illum * 40)}${st.moon.waxing}`;
    if (key !== moonKey) {
      moonKey = key;
      moonTex?.dispose();
      moonTex = moonTexture(st.moon.illum, st.moon.waxing);
      moonMat.map = moonTex;
      moonMat.needsUpdate = true;
    }
    moonSprite.position.copy(focus).addScaledVector(moonV, 820);
    moonMat.opacity = smooth(-3, 1, st.moon.alt) * (0.35 + 0.65 * (1 - smooth(-6, 20, st.sun.alt) * 0.7));
    moonSprite.visible = moonMat.opacity > 0.01;

    skyU.uZenith.value.copy(k.zenith);
    skyU.uHorizon.value.copy(k.horizon).lerp(k.glow, 0.35);
    skyU.uSunDir.value.copy(sunV);
    skyU.uSunColor.value.copy(k.sun).multiplyScalar(sunUp);
    skyU.uNight.value = dark;
    return st;
  };

  update(new Date(), new THREE.Vector3());
  return { sun, moon, hemi, update, uniforms: skyU, state: () => last };
}
