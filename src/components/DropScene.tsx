"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

type DropSceneProps = {
  reduced: boolean;
  onReady: () => void;
  onFail: () => void;
};

const VERT = `
varying vec3 vN;
varying vec3 vW;
void main() {
  vN = normalize(mat3(modelMatrix) * normal);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const FRAG = `
precision highp float;
uniform sampler2D uEnv;
uniform float uTime;
uniform vec3 uLight;
varying vec3 vN;
varying vec3 vW;

const float DROP_R = 1.16;

vec3 envUV(vec3 d) {
  d = normalize(d);
  float u = atan(d.z, d.x) / 6.2831853 + 0.5;
  float v = asin(clamp(d.y, -1.0, 1.0)) / 3.14159265 + 0.5;
  return texture2D(uEnv, vec2(u, v)).rgb;
}

/* Light enters, crosses the drop and leaves on the far side.
   The bent ray samples the landscape a second time: that is what
   makes the sphere read as water instead of glass. */
vec3 throughDrop(float ior, vec3 V, vec3 N, vec3 p0) {
  vec3 T = refract(-V, N, 1.0 / ior);
  float b = dot(p0, T);
  vec3 pe = p0 + T * (-2.0 * b);
  vec3 N2 = normalize(pe);
  vec3 T2 = refract(T, -N2, ior);
  if (dot(T2, T2) < 0.001) {
    /* total internal reflection: the rim turns into a mirror */
    T2 = reflect(T, -N2);
  }
  return envUV(T2);
}

void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);

  /* slow organic wobble, as if the drop is almost weightless */
  N = normalize(N + 0.03 * vec3(
    sin(vW.y * 4.2 + uTime * 0.7),
    cos(vW.x * 4.6 + uTime * 0.55),
    sin(vW.z * 4.0 + vW.y * 1.7 + uTime * 0.5)
  ));

  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float F = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);

  /* refracted landscape with slight chromatic dispersion */
  vec3 cR = throughDrop(1.329, V, N, vW);
  vec3 cG = throughDrop(1.333, V, N, vW);
  vec3 cB = throughDrop(1.339, V, N, vW);
  vec3 refr = vec3(cR.r, cG.g, cB.b);

  /* clear, cold water: a whisper of blue-green absorption */
  refr *= vec3(0.9, 0.97, 1.0);
  refr *= 0.86 + 0.2 * smoothstep(-0.9, 0.6, N.y);

  /* mirror of the sky, strongest at the rim */
  vec3 Refl = reflect(-V, N);
  Refl.y = abs(Refl.y) * 0.8 + 0.06;
  vec3 col = mix(refr, envUV(Refl), F);

  /* crisp key highlight and soft second highlight */
  vec3 L = normalize(uLight);
  float rl = max(dot(reflect(-L, N), V), 0.0);
  col += vec3(1.0, 0.975, 0.93) * pow(rl, 420.0) * 3.4;
  col += vec3(0.7, 0.85, 0.95) * pow(rl, 26.0) * 0.2;

  /* light gathered inside the drop, opposite the key */
  float caust = pow(max(dot(N, normalize(-L + vec3(0.0, 0.55, 0.0))), 0.0), 3.0);
  col += vec3(0.72, 0.9, 1.0) * caust * pow(1.0 - ndv, 1.6) * 0.5;

  /* bright rim where the light skims the surface */
  col += vec3(0.7, 0.86, 0.95) * pow(1.0 - ndv, 6.0) * 0.32;

  /* soft highlight roll-off */
  col = col / (1.0 + max(col - 0.82, 0.0) * 0.9);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

/** Painted panorama: a cold Nordic lake, dark ridge line, bright sky band, warm sun. */
function makeEnv(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, "#f4fafb");
    sky.addColorStop(0.16, "#dcecf1");
    sky.addColorStop(0.32, "#b4d0dc");
    sky.addColorStop(0.44, "#eef6f8");
    sky.addColorStop(0.47, "#ffffff");
    sky.addColorStop(0.5, "#d2e4ea");
    /* below the horizon: still water reflecting the bright sky */
    sky.addColorStop(0.54, "#9dbfcd");
    sky.addColorStop(0.68, "#7498ab");
    sky.addColorStop(0.82, "#476c81");
    sky.addColorStop(1, "#25455a");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1024, 512);

    /* dark mountain ridge along the horizon, snow on the peaks */
    const ridge = (pts: number[], fill: string) => {
      ctx.beginPath();
      ctx.moveTo(-20, 300);
      for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
      ctx.lineTo(1044, 300);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    /* Leave the horizon open behind the camera (x 170-340): that is the part
       the drop bends into its centre, and it must read bright and clear. */
    ctx.save();
    try {
      ctx.filter = "blur(2px)";
    } catch {
      /* keep the crisp edge */
    }
    ridge([0, 244, 60, 220, 120, 242, 165, 262, 240, 264, 320, 258, 380, 206, 450, 236, 520, 196, 600, 232, 680, 204, 760, 238, 840, 210, 920, 234, 1024, 240], "rgba(30,54,70,0.52)");
    ridge([0, 262, 70, 246, 130, 262, 180, 268, 250, 270, 330, 266, 400, 236, 470, 256, 540, 230, 620, 254, 700, 238, 780, 256, 880, 238, 980, 252, 1024, 246], "rgba(14,30,42,0.7)");
    ctx.restore();

    const glow = (x: number, y: number, r: number, rgb: string, a: number) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgb},${a})`);
      g.addColorStop(0.5, `rgba(${rgb},${a * 0.4})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    glow(150, 226, 150, "255,240,212", 0.9);
    glow(832, 214, 150, "228,244,250", 0.8);
    glow(500, 110, 200, "255,255,255", 0.7);

    /* soft studio strips give the drop clean highlights and streaks */
    const pillar = (x: number, w: number, top: number, bottom: number, a: number) => {
      const g = ctx.createLinearGradient(x - w, 0, x + w, 0);
      g.addColorStop(0, "rgba(240,248,251,0)");
      g.addColorStop(0.5, `rgba(240,248,251,${a})`);
      g.addColorStop(1, "rgba(240,248,251,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - w, top, w * 2, bottom - top);
    };
    pillar(64, 26, 20, 250, 0.7);
    pillar(312, 40, 0, 270, 0.75);
    pillar(610, 22, 40, 250, 0.45);
    pillar(700, 30, 10, 270, 0.6);
    pillar(950, 26, 30, 250, 0.55);

    /* a dark band and a sliver of warm light for contrast */
    const dark = ctx.createLinearGradient(360, 0, 430, 0);
    dark.addColorStop(0, "rgba(8,20,30,0)");
    dark.addColorStop(0.5, "rgba(8,20,30,0.34)");
    dark.addColorStop(1, "rgba(8,20,30,0)");
    ctx.fillStyle = dark;
    ctx.fillRect(360, 0, 70, 240);
    glow(700, 242, 90, "236,212,170", 0.3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/** Soft caustic pool under the drop so it sits in the light. */
function makeCaustic(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 120);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.55, "rgba(150,200,225,0.05)");
    g.addColorStop(0.78, "rgba(190,228,242,0.22)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const h = ctx.createRadialGradient(170, 150, 2, 170, 150, 46);
    h.addColorStop(0, "rgba(255,248,230,0.5)");
    h.addColorStop(1, "rgba(255,248,230,0)");
    ctx.fillStyle = h;
    ctx.fillRect(110, 96, 120, 110);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Large 3D water droplet: custom refraction shader on a sphere.
 * Works without a transmission pass, so it renders on every WebGL2 GPU.
 */
export default function DropScene({ reduced, onReady, onFail }: DropSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      onFail();
      return;
    }

    const isMobile = window.matchMedia("(max-width: 680px)").matches;
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
    const camBase = new THREE.Vector3(0, 0, 4.9);
    camera.position.copy(camBase);
    camera.lookAt(0, 0, 0);

    const env = makeEnv();
    const uniforms = {
      uEnv: { value: env },
      uTime: { value: 0 },
      uLight: { value: new THREE.Vector3(-0.45, 0.75, 0.55) },
    };

    const geo = new THREE.SphereGeometry(1.16, isMobile ? 64 : 128, isMobile ? 48 : 96);
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms,
    });
    const drop = new THREE.Mesh(geo, mat);
    scene.add(drop);

    /* soft caustic glow below the drop */
    const causticTex = makeCaustic();
    const causticMat = new THREE.MeshBasicMaterial({
      map: causticTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.85,
    });
    const caustic = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.5), causticMat);
    caustic.rotation.x = -Math.PI / 2;
    caustic.position.set(0.15, -1.42, 0.1);
    scene.add(caustic);

    const state = {
      raf: 0,
      visible: false,
      started: false,
      t: 0,
      last: 0,
      scroll: 0,
      scrollTarget: 0,
      px: 0,
      py: 0,
      tx: 0,
      ty: 0,
    };

    const resize = () => {
      const w = Math.max(1, canvas.clientWidth);
      const h = Math.max(1, canvas.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      updateScroll();
    };

    const updateScroll = () => {
      const rect = canvas.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const p = (vh - rect.top) / (vh + rect.height);
      state.scrollTarget = Math.max(0, Math.min(1, p)) - 0.5;
    };

    const render = () => {
      const p = state.scroll; // -0.5 .. 0.5 around the viewport centre
      drop.rotation.y = p * 2.6 + Math.sin(state.t * 0.22) * 0.18;
      drop.rotation.x = -0.12 + p * 0.35 + Math.sin(state.t * 0.3) * 0.05;
      drop.rotation.z = Math.sin(state.t * 0.17) * 0.06;
      camera.position.z = 4.9 - Math.abs(p) * 1.5;
      cameras();
      uniforms.uTime.value = state.t;
      uniforms.uLight.value.set(-0.45 + state.px * 0.35, 0.75 + state.py * 0.25, 0.55);
      renderer.render(scene, camera);
    };
    const cameras = () => camera.lookAt(0, 0, 0);

    const tick = (time: number) => {
      state.raf = requestAnimationFrame(tick);
      if (!state.visible || document.hidden) {
        state.last = time;
        return;
      }
      const dt = Math.min(0.05, (time - state.last) / 1000 || 0.016);
      state.last = time;
      state.t += dt;
      state.scroll += (state.scrollTarget - state.scroll) * 0.06;
      state.px += (state.tx - state.px) * 0.05;
      state.py += (state.ty - state.py) * 0.05;
      render();
    };

    const start = () => {
      if (state.raf) return;
      state.last = performance.now();
      state.raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      if (state.raf) cancelAnimationFrame(state.raf);
      state.raf = 0;
    };

    const onPointer = (event: PointerEvent) => {
      state.tx = (event.clientX / (window.innerWidth || 1) - 0.5) * 2;
      state.ty = (event.clientY / (window.innerHeight || 1) - 0.5) * -2;
    };

    const onScroll = () => updateScroll();
    const onResize = () => resize();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    if (!isMobile) window.addEventListener("pointermove", onPointer, { passive: true });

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
        { rootMargin: "80px 0px" },
      );
      io.observe(canvas);
    } else {
      state.visible = true;
    }

    resize();
    if (reduced) {
      state.t = 2.2;
      render();
    } else {
      start();
    }
    canvas.classList.add("is-ready");
    onReady();

    return () => {
      stop();
      io?.disconnect();
      ro?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      geo.dispose();
      mat.dispose();
      caustic.geometry.dispose();
      causticMat.dispose();
      causticTex.dispose();
      env.dispose();
      renderer.dispose();
    };
  }, [reduced, onFail, onReady]);

  return <canvas ref={canvasRef} className="droplet-canvas" />;
}
