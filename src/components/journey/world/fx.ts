// Shared cinematic touches for the 3D scenes: a post pass (grain, vignette, cursor ripple,
// transition warp) and drifting dust that the cursor pushes aside.

import * as THREE from "three";

export interface Post {
  uniforms: { uTime: { value: number }; uMouse: { value: THREE.Vector2 }; uVel: { value: number }; uTrans: { value: number }; uFade: { value: number } };
  resize: (w: number, h: number) => void;
  render: (scene: THREE.Scene, camera: THREE.Camera) => void;
  dispose: () => void;
}

export function createPost(renderer: THREE.WebGLRenderer, hi: boolean, reducedMotion: boolean): Post {
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: hi ? 4 : 0 });
  const u = {
    tScene: { value: rt.texture },
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uVel: { value: 0 },
    uTrans: { value: 0 },
    uFade: { value: 0 },
    uAspect: { value: 1 },
    uFx: { value: reducedMotion ? 0 : 1 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `uniform sampler2D tScene; uniform float uTime, uVel, uTrans, uFade, uAspect, uFx; uniform vec2 uMouse; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 uv = vUv;
        vec2 dm = (uv - uMouse) * vec2(uAspect, 1.0); float d = length(dm);
        uv += normalize(dm + 1e-5) * sin(d * 48.0 - uTime * 7.0) * exp(-d * 9.0) * 0.0035 * uVel * uFx;
        vec2 c = uv - 0.5;
        uv += c * uTrans * 0.05 * sin(uv.y * 14.0 + uTime * 2.5) * uFx;
        float ca = (0.0012 + uTrans * 0.006) * uFx;
        vec3 col = vec3(texture2D(tScene, uv + c * ca).r, texture2D(tScene, uv).g, texture2D(tScene, uv - c * ca).b);
        col *= 1.0 + uTrans * 0.18 * uFx;
        col *= mix(1.0, smoothstep(1.05, 0.25, length(c * vec2(uAspect * 0.8, 1.0))), 0.55);
        col += (h(vUv * 911.0 + fract(uTime * 7.0)) - 0.5) * 0.028 * uFx;
        col *= 1.0 - uFade;
        gl_FragColor = vec4(max(col, 0.0), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  const postScene = new THREE.Scene();
  postScene.add(quad);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    uniforms: u,
    resize: (w, h) => {
      const pr = renderer.getPixelRatio();
      rt.setSize(Math.floor(w * pr), Math.floor(h * pr));
      u.uAspect.value = w / h;
    },
    render: (scene, camera) => {
      renderer.setRenderTarget(rt);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(postScene, cam);
    },
    dispose: () => {
      rt.dispose();
      quad.geometry.dispose();
      mat.dispose();
    },
  };
}

export interface Dust {
  update: (cam: THREE.Vector3, mouseNdc: THREE.Vector2, night: number) => void;
}

export function createDust(scene: THREE.Scene, time: { value: number }, count: number, pixelRatio: number, reducedMotion: boolean, rnd: () => number): Dust {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: time, uCam: { value: new THREE.Vector3() }, uMouse: { value: new THREE.Vector2(9, 9) }, uColor: { value: new THREE.Color(0xf3d6a8) }, uOpacity: { value: 0.4 }, uScale: { value: pixelRatio } },
    vertexShader: `attribute float aSeed; uniform float uTime, uScale; uniform vec3 uCam; uniform vec2 uMouse; varying float vA;
      void main(){
        vec3 p = position + vec3(uTime * 1.4, sin(uTime * 0.4 + aSeed * 6.0) * 0.6, uTime * 0.5);
        p = mod(p - uCam + vec3(35.0, 6.0, 35.0), vec3(70.0, 14.0, 70.0)) - vec3(35.0, 6.0, 35.0) + uCam;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        vec4 clip = projectionMatrix * mv;
        vec2 nd = clip.xy / clip.w; vec2 dm = nd - uMouse;
        float k = exp(-dot(dm, dm) * 22.0) * 0.12;
        clip.xy += normalize(dm + 1e-5) * k * clip.w;
        gl_Position = clip;
        float dist = -mv.z;
        gl_PointSize = clamp(42.0 / dist, 1.0, 7.0) * uScale * (0.6 + aSeed * 0.8);
        vA = smoothstep(70.0, 10.0, dist) * smoothstep(0.5, 3.0, dist);
      }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA * uOpacity; gl_FragColor = vec4(uColor * a, a); }`,
  });
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (rnd() - 0.5) * 70;
    pos[i * 3 + 1] = (rnd() - 0.5) * 14;
    pos[i * 3 + 2] = (rnd() - 0.5) * 70;
    seed[i] = rnd();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  scene.add(pts);
  return {
    update: (cam, mouseNdc, night) => {
      mat.uniforms.uCam.value.copy(cam);
      mat.uniforms.uMouse.value.copy(mouseNdc);
      mat.uniforms.uOpacity.value = (reducedMotion ? 0 : 0.42) * (1 - night * 0.6);
      mat.uniforms.uColor.value.setRGB(0.95 - night * 0.3, 0.84 - night * 0.15, 0.66 + night * 0.2);
    },
  };
}
