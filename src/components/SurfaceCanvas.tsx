"use client";

import { useEffect, useRef, useState } from "react";

const VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
uniform float uTime;
uniform vec2 uRes;
uniform vec2 uPointer;
uniform float uScroll;
varying vec2 vUv;

vec2 gPtr;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    s += a * noise(p);
    p = p * 2.03 + 17.1;
    a *= 0.5;
  }
  return s;
}

/* author colours in sRGB, mix and light in linear space */
vec3 lin(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }

/* camera sits low over the water, looking slightly down toward a horizon */
vec3 rayDir(vec2 uv) {
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 n = uv * 2.0 - 1.0;
  n.x *= aspect;
  return normalize(vec3(n.x * 0.9, n.y * 0.62 - 0.2, 1.0));
}

vec2 hitWater(vec2 uv, float camH) {
  vec3 rd = rayDir(uv);
  float t = min(camH / max(-rd.y, 0.012), 44.0);
  return rd.xz * t;
}

/* cold overcast Nordic sky with a low warm sun and slow cloud bank */
vec3 skyColor(vec3 d) {
  float y = clamp(d.y, -0.05, 1.0);
  vec3 zen = lin(vec3(0.09, 0.18, 0.27));
  vec3 mid = lin(vec3(0.46, 0.62, 0.72));
  vec3 hor = lin(vec3(0.86, 0.92, 0.94));
  vec3 c = mix(hor, mid, smoothstep(0.0, 0.2, y));
  c = mix(c, zen, smoothstep(0.16, 0.85, y));

  vec3 sunDir = normalize(vec3(-0.52, 0.14, 0.84));
  float sd = max(dot(d, sunDir), 0.0);
  c += lin(vec3(1.0, 0.88, 0.7)) * pow(sd, 12.0) * 0.5;
  c += lin(vec3(1.0, 0.95, 0.86)) * pow(sd, 90.0) * 1.2;

  float cl = fbm(vec2(d.x * 2.6, d.y * 9.0) + vec2(uTime * 0.008, 0.0));
  c += lin(vec3(0.75, 0.82, 0.86)) * smoothstep(0.5, 0.95, cl) * smoothstep(0.02, 0.3, y) * 0.35;
  return c;
}

/* swell, capillary ripple and the pointer ring */
float height(vec2 p) {
  float t = uTime;
  float h = 0.0;
  h += sin(dot(p, vec2(0.86, 1.5)) - t * 0.95) * 0.24;
  h += sin(dot(p, vec2(-1.4, 1.15)) * 1.35 - t * 1.22) * 0.13;
  h += sin(dot(p, vec2(2.3, 0.7)) * 2.05 - t * 1.55) * 0.075;
  h += sin(dot(p, vec2(-2.8, -2.2)) * 2.9 - t * 1.85) * 0.04;
  vec2 fp = p * 2.1 + vec2(t * 0.06, -t * 0.05);
  h += (noise(fp) - 0.5) * 0.13;
  h += (noise(fp * 3.3 - t * 0.08) - 0.5) * 0.045;

  vec2 d = p - gPtr;
  float dist = length(d);
  h += sin(dist * 6.5 - t * 2.4) * exp(-dist * 0.75) * 0.3 * smoothstep(0.0, 0.2, dist);
  return h;
}

void main() {
  const float camH = 1.55;
  gPtr = hitWater(uPointer, camH);

  vec3 rd = rayDir(vUv);
  /* clamp the distance: far water stays a smooth mirror instead of noisy stripes */
  float t = min(camH / max(-rd.y, 0.012), 44.0);
  vec2 p = rd.xz * t;
  p.y += uScroll * 9.0;
  p.x += uTime * 0.04;

  float e = 0.055;
  float hC = height(p);
  float hX = height(p + vec2(e, 0.0));
  float hZ = height(p + vec2(0.0, e));
  vec3 N = normalize(vec3((hC - hX) * 1.6, 1.0, (hC - hZ) * 1.6));
  /* Fade the wave detail with distance: far water is a smooth mirror,
     which also removes the noise stripes from the horizon. */
  float far = smoothstep(12.0, 40.0, t);
  N = normalize(mix(N, vec3(0.0, 1.0, 0.0), far * 0.88));

  vec3 V = -rd;
  float ndv = max(dot(N, V), 0.0);
  float F = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);

  /* mirror of the sky */
  vec3 R = reflect(rd, N);
  R.y = abs(R.y) + 0.02;
  vec3 refl = skyColor(R);

  /* light entering the water and the caustic web on the bed */
  vec3 T = refract(rd, N, 1.0 / 1.333);
  vec2 rp = p + T.xz / max(-T.y, 0.08) * 1.6;
  float c1 = 1.0 - abs(noise(rp * 1.35 + vec2(uTime * 0.1, -uTime * 0.07)) * 2.0 - 1.0);
  float c2 = 1.0 - abs(fbm(rp * 2.2 - vec2(uTime * 0.06, uTime * 0.09)) * 2.0 - 1.0);
  float caustic = pow(c1, 3.0) * 0.9 + pow(c2, 5.0) * 0.6;
  caustic *= smoothstep(0.0, 1.0, c1);

  float depthf = smoothstep(0.5, 26.0, t);
  vec3 shallow = lin(vec3(0.1, 0.3, 0.36));
  vec3 deepc = lin(vec3(0.015, 0.075, 0.11));
  vec3 under = mix(shallow, deepc, depthf);
  under += lin(vec3(0.55, 0.78, 0.82)) * caustic * (0.35 + 0.25 * (1.0 - depthf));
  under += lin(vec3(0.18, 0.36, 0.4)) * pow(max(dot(V, -N), 0.0), 2.0) * 0.25;

  vec3 col = mix(under, refl, clamp(F, 0.0, 1.0));

  /* low sun glints and sparkle from the fine ripple */
  vec3 L = normalize(vec3(-0.42, 0.62, 0.66));
  vec3 H = normalize(L + V);
  float ndh = max(dot(N, H), 0.0);
  float spec = pow(ndh, 420.0) * 6.0 + pow(ndh, 60.0) * 0.35;
  float spark = noise(p * 9.0 + vec2(uTime * 0.4, uTime * 0.33));
  spec *= 0.55 + 0.9 * smoothstep(0.55, 0.95, spark);
  col += lin(vec3(1.0, 0.94, 0.84)) * spec;

  /* aerial haze over the far water */
  float haze = exp(-t * 0.035);
  col = mix(skyColor(vec3(rd.x, 0.04, rd.z)), col, 0.35 + 0.65 * haze);

  /* gently deepen the corners */
  vec2 q = vUv - 0.5;
  col *= 1.0 - dot(q, q) * 0.55;

  /* filmic tone map and sRGB, then dither to stop banding */
  col *= 0.92;
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
  col += (hash(vUv * uRes + fract(uTime)) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * Interactive water surface: a full-bleed shader film with slow ripples,
 * soft reflections and a pointer ripple. Pauses off-screen; static with
 * reduced motion; a CSS gradient stays behind it as fallback.
 */
export default function SurfaceCanvas() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    let supported = false;
    try {
      supported = Boolean(document.createElement("canvas").getContext("webgl2"));
    } catch {
      supported = false;
    }
    if (!supported) return;

    let reduced = false;
    try {
      reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      reduced = false;
    }

    let THREE: typeof import("three");
    let disposed = false;
    let cleanup: (() => void) | null = null;

    const boot = async () => {
      if (disposed) return;
      try {
        THREE = await import("three");
      } catch {
        return;
      }
      if (disposed) return;

      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
      } catch {
        return;
      }
      const isMobile = window.matchMedia("(max-width: 680px)").matches;
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      const scene = new THREE.Scene();
      const camera = new THREE.Camera();
      const uniforms = {
        uTime: { value: 0 },
        uRes: { value: new THREE.Vector2(1, 1) },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
        uScroll: { value: 0 },
      };
      const geo = new THREE.PlaneGeometry(2, 2);
      const mat = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms,
        depthTest: false,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      scene.add(mesh);

      const state = {
        raf: 0,
        visible: false,
        t: reduced ? 14.0 : 0,
        last: 0,
        scroll: 0,
        scrollTarget: 0,
        px: 0.5,
        py: 0.5,
        tx: 0.5,
        ty: 0.5,
      };

      const resize = () => {
        const w = Math.max(1, canvas.clientWidth);
        const h = Math.max(1, canvas.clientHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.35));
        renderer.setSize(w, h, false);
        uniforms.uRes.value.set(w, h);
        updateScroll();
      };

      const updateScroll = () => {
        const rect = wrap.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        state.scrollTarget = (vh - rect.top) / (vh + rect.height) - 0.5;
      };

      const draw = () => {
        uniforms.uTime.value = state.t;
        uniforms.uScroll.value = state.scroll;
        uniforms.uPointer.value.set(state.px, state.py);
        renderer.render(scene, camera);
      };

      const tick = (time: number) => {
        state.raf = requestAnimationFrame(tick);
        if (!state.visible || document.hidden) {
          state.last = time;
          return;
        }
        const dt = Math.min(0.05, (time - state.last) / 1000 || 0.016);
        state.last = time;
        state.t += dt;
        state.scroll += (state.scrollTarget - state.scroll) * 0.05;
        state.px += (state.tx - state.px) * 0.05;
        state.py += (state.ty - state.py) * 0.05;
        draw();
      };

      const onPointer = (event: PointerEvent) => {
        const rect = wrap.getBoundingClientRect();
        state.tx = (event.clientX - rect.left) / Math.max(1, rect.width);
        state.ty = 1 - (event.clientY - rect.top) / Math.max(1, rect.height);
      };

      window.addEventListener("scroll", updateScroll, { passive: true });
      window.addEventListener("resize", resize);
      if (!isMobile) wrap.addEventListener("pointermove", onPointer, { passive: true });

      let ro: ResizeObserver | null = null;
      if ("ResizeObserver" in window) {
        ro = new ResizeObserver(resize);
        ro.observe(canvas);
      }
      let io: IntersectionObserver | null = null;
      if ("IntersectionObserver" in window) {
        io = new IntersectionObserver(
          (entries) => {
            state.visible = entries[0]?.isIntersecting ?? true;
          },
          { rootMargin: "60px 0px" },
        );
        io.observe(wrap);
      } else {
        state.visible = true;
      }

      resize();
      draw();
      canvas.classList.add("is-ready");
      setReady(true);
      if (!reduced) {
        state.last = performance.now();
        state.raf = requestAnimationFrame(tick);
      }

      cleanup = () => {
        if (state.raf) cancelAnimationFrame(state.raf);
        window.removeEventListener("scroll", updateScroll);
        window.removeEventListener("resize", resize);
        wrap.removeEventListener("pointermove", onPointer);
        io?.disconnect();
        ro?.disconnect();
        geo.dispose();
        mat.dispose();
        renderer.dispose();
      };
    };

    let started = false;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !started) {
          started = true;
          io.disconnect();
          void boot();
        }
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(wrap);

    return () => {
      disposed = true;
      io.disconnect();
      cleanup?.();
    };
  }, []);

  return (
    <div ref={wrapRef} className={`surface-canvas ${ready ? "is-ready" : ""}`.trim()} aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
