"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

type BottleSceneProps = {
  reduced: boolean;
  onReady: () => void;
  onFail: () => void;
  /** Camera / rotation preset chosen in the bottle studio. */
  view?: string;
  /** Studio lighting preset. */
  light?: string;
};

/** Studio lighting presets: daylight, warm gallery, cool midnight. */
const LIGHTS: Record<
  string,
  { exposure: number; env: number; key: number; keyColor: number; rim: number; rimColor: number; fill: number; warm: number }
> = {
  daylight: { exposure: 1.28, env: 1.2, key: 2.05, keyColor: 0xffffff, rim: 2.3, rimColor: 0x9fd0ee, fill: 13, warm: 6 },
  gallery: { exposure: 1.16, env: 1.05, key: 2.45, keyColor: 0xfff0d8, rim: 1.6, rimColor: 0xd8c4a2, fill: 8, warm: 13 },
  midnight: { exposure: 1.0, env: 0.65, key: 1.15, keyColor: 0xbcd4ec, rim: 3.1, rimColor: 0x86c5f2, fill: 6, warm: 2 },
};

/** Rotation and camera target for each studio view. */
const VIEWS: Record<string, { rot: number; pos: [number, number, number]; look: [number, number, number] }> = {
  front: { rot: 0, pos: [0, 0.06, 10.7], look: [0, 0, 0] },
  side: { rot: -Math.PI / 2, pos: [0, 0.06, 10.7], look: [0, 0, 0] },
  back: { rot: Math.PI, pos: [0, 0.06, 10.7], look: [0, 0, 0] },
  cap: { rot: 0.6, pos: [0, 1.5, 5.6], look: [0, 1.46, 0] },
};

/** Bottle silhouette: [radius, height]. Shape follows the NORDVANTA concept. */
const PROFILE: [number, number][] = [
  [0, 0],
  [0.3, 0],
  [0.43, 0.015],
  [0.462, 0.08],
  [0.466, 0.4],
  [0.452, 0.78],
  [0.432, 1.12],
  [0.402, 1.46],
  [0.365, 1.76],
  [0.32, 2.02],
  [0.268, 2.24],
  [0.215, 2.42],
  [0.182, 2.56],
  [0.168, 2.68],
  [0.166, 2.9],
  [0.182, 2.95],
  [0.182, 3.0],
];

const CAP_PROFILE: [number, number][] = [
  [0, 2.985],
  [0.232, 2.985],
  [0.251, 3.0],
  [0.256, 3.03],
  [0.256, 3.2],
  [0.249, 3.252],
  [0.222, 3.29],
  [0.14, 3.305],
  [0, 3.31],
];

const LABEL = { bottom: 0.56, top: 1.96, theta: 2.05 };

const BASE_Y = -1.67;

function radiusAt(y: number) {
  for (let i = 1; i < PROFILE.length; i += 1) {
    const [r0, y0] = PROFILE[i - 1];
    const [r1, y1] = PROFILE[i];
    if (y <= y1) {
      const t = y1 === y0 ? 0 : (y - y0) / (y1 - y0);
      return r0 + (r1 - r0) * Math.max(0, Math.min(1, t));
    }
  }
  return PROFILE[PROFILE.length - 1][0];
}

function curvePoints(profile: [number, number][]): [number, number][] {
  return new THREE.CatmullRomCurve3(
    profile.map(([r, y]) => new THREE.Vector3(r, y, 0)),
    false,
    "centripetal",
  )
    .getPoints(110)
    .map((p) => [Math.max(0, p.x), p.y]);
}

/** Bottle silhouette points, shared by the glass, the condensation and the water inside. */
const PROFILE_POINTS = curvePoints(PROFILE);
const CAP_POINTS = curvePoints(CAP_PROFILE);

function latheFrom(points: [number, number][], segments = 96) {
  return new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
  );
}

/** Text with manual letter spacing (works in all browsers). */
function spacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  spacing: number,
) {
  const chars = Array.from(text);
  const widths = chars.map((char) => ctx.measureText(char).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let x = cx - total / 2;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  chars.forEach((char, i) => {
    ctx.fillText(char, x, y);
    x += widths[i] + spacing;
  });
}

function drawMountainMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-72, 40);
  ctx.lineTo(-16, -38);
  ctx.lineTo(14, 4);
  ctx.lineTo(36, -24);
  ctx.lineTo(78, 40);
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-16, -38);
  ctx.lineTo(-27, -20);
  ctx.moveTo(36, -24);
  ctx.lineTo(46, -10);
  ctx.stroke();
  ctx.restore();
}

function drawFlag(ctx: CanvasRenderingContext2D, cx: number, y: number) {
  const w = 46;
  const h = 33;
  const x = cx - w / 2;
  ctx.save();
  ctx.fillStyle = "#b6162f";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#f2f5f6";
  ctx.fillRect(x + 13, y, 9, h);
  ctx.fillRect(x, y + 12, w, 9);
  ctx.fillStyle = "#0d2740";
  ctx.fillRect(x + 15.5, y, 4, h);
  ctx.fillRect(x, y + 14.5, w, 4);
  ctx.restore();
}

function drawLabel(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  const cx = W / 2;
  ctx.clearRect(0, 0, W, H);

  let family = "'Helvetica Neue', Arial, sans-serif";
  try {
    const vars = getComputedStyle(document.documentElement);
    const grotesk = vars.getPropertyValue("--font-grotesk").trim();
    if (grotesk) family = grotesk;
  } catch {
    /* keep fallback */
  }

  /* Emblem */
  ctx.strokeStyle = "rgba(255,255,255,0.94)";
  drawMountainMark(ctx, cx, 248, 1.05);

  /* Wordmark */
  ctx.fillStyle = "#ffffff";
  ctx.font = `600 104px ${family}`;
  spacedText(ctx, "NORDVANTA", cx, 438, 20);

  /* Sub lines */
  ctx.fillStyle = "#ffffff";
  ctx.font = `400 42px ${family}`;
  spacedText(ctx, "NORWEGIAN", cx, 514, 10);
  spacedText(ctx, "MOUNTAIN WATER", cx, 570, 10);

  /* Mountain range illustration */
  const base = 1310;
  const back: [number, number][] = [
    [-20, 1100],
    [95, 1002],
    [188, 1056],
    [305, 902],
    [405, 986],
    [508, 846],
    [600, 954],
    [692, 884],
    [780, 994],
    [872, 922],
    [972, 1024],
    [1044, 978],
  ];
  const front: [number, number][] = [
    [-20, 1224],
    [86, 1136],
    [184, 1196],
    [296, 1052],
    [386, 1136],
    [498, 996],
    [586, 1098],
    [688, 1026],
    [778, 1130],
    [888, 1074],
    [1000, 1178],
    [1044, 1152],
  ];

  const drawRidge = (
    pts: [number, number][],
    topAlpha: number,
    bottomAlpha: number,
    lineWidth: number,
  ) => {
    const grad = ctx.createLinearGradient(0, 840, 0, base + 90);
    grad.addColorStop(0, `rgba(255,255,255,${topAlpha})`);
    grad.addColorStop(1, `rgba(176,208,228,${bottomAlpha})`);
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.lineTo(W + 20, base + 90);
    ctx.lineTo(-20, base + 90);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${Math.min(0.85, topAlpha + 0.25)})`;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = "round";
    ctx.stroke();
  };

  drawRidge(back, 0.15, 0.015, 2);
  drawRidge(front, 0.26, 0.03, 3);

  /* Snow facets on the front peaks */
  const facet = (pts: [number, number][], alpha: number) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.fill();
  };
  facet(
    [
      [498, 996],
      [556, 1118],
      [520, 1088],
      [496, 1140],
      [458, 1090],
    ],
    0.2,
  );
  facet(
    [
      [296, 1052],
      [342, 1150],
      [312, 1126],
      [294, 1170],
      [264, 1128],
    ],
    0.16,
  );
  facet(
    [
      [688, 1026],
      [726, 1110],
      [700, 1090],
      [686, 1128],
      [660, 1088],
    ],
    0.14,
  );

  /* Soft water line under the range */
  const mist = ctx.createLinearGradient(0, base + 40, 0, base + 120);
  mist.addColorStop(0, "rgba(255,255,255,0.2)");
  mist.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = mist;
  ctx.fillRect(0, base + 40, W, 90);

  /* Bottom origin lines */
  ctx.fillStyle = "#ffffff";
  ctx.font = `500 28px ${family}`;
  spacedText(ctx, "FROM JOTUNHEIMEN", cx, 1476, 8);
  spacedText(ctx, "NORWAY", cx, 1522, 10);
  drawFlag(ctx, cx, 1548);
}

function radialTexture(inner: string, mid: string, outer: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 2, 128, 128, 128);
    g.addColorStop(0, inner);
    g.addColorStop(0.55, mid);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Photo-studio panorama: a dark room with softboxes, a rim strip and a warm kicker. */
function makeStudioCanvas() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  const base = ctx.createLinearGradient(0, 0, 0, 512);
  base.addColorStop(0, "#172836");
  base.addColorStop(0.34, "#0e1d29");
  base.addColorStop(0.5, "#0c1a25");
  base.addColorStop(0.62, "#142634");
  base.addColorStop(0.8, "#0a141d");
  base.addColorStop(1, "#11212e");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 1024, 512);

  const softBox = (x: number, y: number, w: number, h: number, rgb: string, a: number, blur: number) => {
    ctx.save();
    try {
      ctx.filter = `blur(${blur}px)`;
    } catch {
      /* older browsers: keep the hard edge */
    }
    ctx.fillStyle = `rgba(${rgb},${a})`;
    const r = Math.min(w, h) * 0.22;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  /* large softbox on the left */
  softBox(84, 92, 176, 256, "232,246,252", 0.95, 14);
  softBox(114, 120, 116, 200, "255,255,255", 0.96, 8);
  /* tall narrow strip next to it */
  softBox(318, 36, 36, 300, "210,236,248", 0.82, 8);
  /* overhead key light */
  softBox(576, 84, 236, 72, "238,249,255", 0.9, 11);
  softBox(618, 104, 152, 34, "255,255,255", 0.92, 6);
  /* cool rim strips on the right */
  softBox(876, 64, 48, 306, "182,220,240", 0.86, 10);
  softBox(950, 126, 22, 226, "226,242,250", 0.7, 8);
  /* restrained warm kicker */
  softBox(452, 300, 92, 62, "226,196,148", 0.46, 16);

  /* floor bounce */
  const fl = ctx.createLinearGradient(0, 330, 0, 486);
  fl.addColorStop(0, "rgba(120,170,195,0)");
  fl.addColorStop(0.45, "rgba(120,170,195,0.3)");
  fl.addColorStop(1, "rgba(18,36,50,0.05)");
  ctx.fillStyle = fl;
  ctx.fillRect(0, 330, 1024, 156);
  return c;
}

const WATER_VERT = `
varying vec3 vN;
varying vec3 vW;
varying vec2 vUv;
void main() {
  vUv = uv;
  vN = normalize(mat3(modelMatrix) * normal);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const WATER_FRAG = `
precision highp float;
uniform sampler2D uEnv;
uniform float uTime;
varying vec3 vN;
varying vec3 vW;
varying vec2 vUv;
vec3 envUV(vec3 d) {
  d = normalize(d);
  float u = atan(d.z, d.x) / 6.2831853 + 0.5;
  float v = asin(clamp(d.y, -1.0, 1.0)) / 3.14159265 + 0.5;
  return texture2D(uEnv, vec2(u, v)).rgb;
}
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float F = 0.03 + 0.97 * pow(1.0 - ndv, 4.0);

  /* light bent through clear water */
  vec3 T = refract(-V, N, 1.0 / 1.333);
  T.y += 0.12;
  vec3 refr = envUV(T);
  float liv = 0.5 + 0.5 * sin(vW.y * 7.0 + vW.x * 5.0 - uTime * 0.9);
  refr *= 0.94 + 0.08 * liv;

  /* crystal clear and cold: bright at the top, a hint of glacier blue low down */
  float h = smoothstep(0.02, 0.98, vUv.y);
  refr *= mix(vec3(0.76, 0.9, 1.0), vec3(0.98, 0.995, 1.0), h);

  vec3 Refl = reflect(-V, N);
  vec3 col = mix(refr, envUV(Refl), F);
  col += vec3(0.5, 0.74, 0.86) * pow(F, 1.4) * 0.25;

  vec3 L = normalize(vec3(-0.55, 0.6, 0.62));
  col += vec3(1.0, 0.97, 0.9) * pow(max(dot(N, normalize(L + V)), 0.0), 160.0) * 1.25;
  col = col / (1.0 + max(col - 0.88, 0.0) * 0.8);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const RIM_VERT = `
varying vec3 vN;
varying vec3 vV;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

const RIM_FRAG = `
precision highp float;
varying vec3 vN;
varying vec3 vV;
void main() {
  float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
  float a = pow(f, 3.4) * 0.5 + pow(f, 9.0) * 0.35;
  gl_FragColor = vec4(0.82, 0.93, 1.0, a);
}
`;

export default function BottleScene({ reduced, onReady, onFail, view = "front", light = "daylight" }: BottleSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef(view);
  const lightRef = useRef(light);
  /* Set by the mounted scene: lets a reduced-motion view change redraw one frame. */
  const redrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    viewRef.current = view;
    lightRef.current = light;
    redrawRef.current?.();
  }, [view, light]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      onFail();
      return;
    }

    const isMobile = window.matchMedia("(max-width: 680px)").matches;
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 40);
    camera.position.set(0, 0.06, 10.7);
    camera.lookAt(0, 0.0, 0);

    const pmrem = new THREE.PMREMGenerator(renderer);
    let envTexture: THREE.Texture | null = null;
    const studioCanvas = makeStudioCanvas();
    const studioTex = new THREE.CanvasTexture(studioCanvas);
    studioTex.colorSpace = THREE.SRGBColorSpace;
    studioTex.mapping = THREE.EquirectangularReflectionMapping;
    try {
      envTexture = pmrem.fromEquirectangular(studioTex).texture;
      scene.environment = envTexture;
      scene.environmentIntensity = 1.15;
    } catch {
      /* lights alone still give a usable view */
    }

    /* Lights */
    const key = new THREE.DirectionalLight(0xffffff, 1.9);
    key.position.set(-4.5, 6, 6);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x9fd0ee, 2.2);
    rim.position.set(5.5, 3.5, -4);
    scene.add(rim);

    const fill = new THREE.PointLight(0xdcefff, 12, 14, 2);
    fill.position.set(3.2, 2.2, 5);
    scene.add(fill);

    const warm = new THREE.PointLight(0xc6ae83, 6, 12, 2);
    warm.position.set(-3.4, -0.4, 3.2);
    scene.add(warm);

    /* Studio light presets: light, exposure and atmosphere only. */
    const applyLight = (id: string) => {
      const cfg = LIGHTS[id] ?? LIGHTS.daylight;
      renderer.toneMappingExposure = cfg.exposure;
      scene.environmentIntensity = cfg.env;
      key.intensity = cfg.key;
      key.color.setHex(cfg.keyColor);
      rim.intensity = cfg.rim;
      rim.color.setHex(cfg.rimColor);
      fill.intensity = cfg.fill;
      warm.intensity = cfg.warm;
    };

    /* Bottle rig */
    const model = new THREE.Group();
    scene.add(model);

    /* Glass body */
    const glassGeo = latheFrom(PROFILE_POINTS, 96);
    /* Clear glass shell: transparent with strong glossy reflections.
       Reliable on every GPU (no transmission pass needed). */
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe8f4f9,
      metalness: 0,
      roughness: 0.02,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.5,
      specularIntensity: 1,
      ior: 1.5,
      side: THREE.FrontSide,
    });
    const glass = new THREE.Mesh(glassGeo, glassMat);
    glass.renderOrder = 2;
    model.add(glass);

    /* Inner wall: back faces give the wall thickness at the edges. */
    const innerMat = new THREE.MeshPhysicalMaterial({
      color: 0xdcecf2,
      metalness: 0,
      roughness: 0.04,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      envMapIntensity: 1.4,
      ior: 1.5,
      side: THREE.BackSide,
    });
    const innerGlass = new THREE.Mesh(glassGeo, innerMat);
    innerGlass.renderOrder = 1;
    model.add(innerGlass);

    /* Fresnel rim: real glass edges gather light and look bright. */
    const rimMat = new THREE.ShaderMaterial({
      vertexShader: RIM_VERT,
      fragmentShader: RIM_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const rimGlass = new THREE.Mesh(glassGeo, rimMat);
    rimGlass.scale.set(1.004, 1, 1.004);
    rimGlass.renderOrder = 5;
    model.add(rimGlass);

    /* Water inside */
    const waterPts: THREE.Vector2[] = [new THREE.Vector2(0, 0.07)];
    PROFILE_POINTS.forEach(([r, y]) => {
      if (y > 0.08 && y < 2.44) {
        waterPts.push(new THREE.Vector2(Math.max(0.001, r * 0.9), y));
      }
    });
    const topRadius = Math.max(0.02, radiusAt(2.44) * 0.9);
    waterPts.push(new THREE.Vector2(topRadius * 0.6, 2.46));
    waterPts.push(new THREE.Vector2(0.001, 2.46));
    const waterGeo = new THREE.LatheGeometry(waterPts, 64);
    const waterMat = new THREE.ShaderMaterial({
      vertexShader: WATER_VERT,
      fragmentShader: WATER_FRAG,
      uniforms: {
        uEnv: { value: studioTex },
        uTime: { value: 0 },
      },
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.renderOrder = 0;
    model.add(water);

    /* Label wrapped on the front of the glass */
    const labelCanvas = document.createElement("canvas");
    labelCanvas.width = 1024;
    labelCanvas.height = 1600;
    drawLabel(labelCanvas);
    const labelTex = new THREE.CanvasTexture(labelCanvas);
    labelTex.colorSpace = THREE.SRGBColorSpace;
    labelTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const rBottom = radiusAt(LABEL.bottom) + 0.004;
    const rTop = radiusAt(LABEL.top) + 0.004;
    const labelHeight = LABEL.top - LABEL.bottom;
    const labelGeo = new THREE.CylinderGeometry(
      rTop,
      rBottom,
      labelHeight,
      72,
      1,
      true,
      -LABEL.theta / 2,
      LABEL.theta,
    );
    labelGeo.translate(0, (LABEL.bottom + LABEL.top) / 2, 0);
    /* Unlit so the print-like label stays crisp white, like ink on glass. */
    const labelMat = new THREE.MeshBasicMaterial({
      map: labelTex,
      transparent: true,
      depthWrite: false,
      alphaTest: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const label = new THREE.Mesh(labelGeo, labelMat);
    label.renderOrder = 6;
    model.add(label);

    /* Condensation beads on the glass (procedural, subtle) */
    const beadsCanvas = document.createElement("canvas");
    beadsCanvas.width = 512;
    beadsCanvas.height = 1024;
    const bctx = beadsCanvas.getContext("2d");
    if (bctx) {
      let s = 20261222;
      const rnd = () => {
        s = (s * 1664525 + 1013904223) % 4294967296;
        return s / 4294967296;
      };
      for (let i = 0; i < 230; i += 1) {
        const x = rnd() * 512;
        const y = 300 + rnd() * 680;
        const r = 0.7 + rnd() * rnd() * rnd() * 5.4;
        /* cool shadow under the bead, then the bead, then a crisp glint */
        const sh = bctx.createRadialGradient(x + r * 0.22, y + r * 0.3, r * 0.1, x + r * 0.22, y + r * 0.3, r * 1.15);
        sh.addColorStop(0, "rgba(6,16,24,0.34)");
        sh.addColorStop(1, "rgba(6,16,24,0)");
        bctx.fillStyle = sh;
        bctx.beginPath();
        bctx.ellipse(x + r * 0.22, y + r * 0.3, r * 1.15, r * 1.25, 0, 0, Math.PI * 2);
        bctx.fill();
        const stretch = 1.02 + rnd() * rnd() * 0.9;
        const g = bctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.08, x, y, r);
        g.addColorStop(0, "rgba(255,255,255,0.98)");
        g.addColorStop(0.3, "rgba(232,246,252,0.62)");
        g.addColorStop(0.7, "rgba(160,204,224,0.24)");
        g.addColorStop(1, "rgba(150,196,218,0)");
        bctx.fillStyle = g;
        bctx.beginPath();
        bctx.ellipse(x, y, r, r * stretch, 0, 0, Math.PI * 2);
        bctx.fill();
        if (r > 1.6) {
          bctx.fillStyle = "rgba(255,255,255,0.9)";
          bctx.beginPath();
          bctx.ellipse(x - r * 0.32, y - r * 0.38, r * 0.2, r * 0.14, -0.5, 0, Math.PI * 2);
          bctx.fill();
        }
      }
    }
    const beadsTex = new THREE.CanvasTexture(beadsCanvas);
    beadsTex.colorSpace = THREE.SRGBColorSpace;
    const beadsGeo = latheFrom(
      PROFILE_POINTS.map(([r, y]) => [r * 1.004, y]),
      96,
    );
    const beadsMat = new THREE.MeshBasicMaterial({
      map: beadsTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const beads = new THREE.Mesh(beadsGeo, beadsMat);
    beads.renderOrder = 3;
    model.add(beads);

    /* A few real drops that slide down the glass, slow and irregular. */
    const dropCanvas = document.createElement("canvas");
    dropCanvas.width = 64;
    dropCanvas.height = 96;
    const dctx = dropCanvas.getContext("2d");
    if (dctx) {
      const g = dctx.createRadialGradient(26, 34, 2, 32, 52, 30);
      g.addColorStop(0, "rgba(255,255,255,0.98)");
      g.addColorStop(0.32, "rgba(232,246,252,0.7)");
      g.addColorStop(0.75, "rgba(150,198,220,0.3)");
      g.addColorStop(1, "rgba(150,198,220,0)");
      dctx.fillStyle = g;
      dctx.beginPath();
      dctx.moveTo(32, 4);
      dctx.bezierCurveTo(46, 34, 58, 52, 54, 70);
      dctx.bezierCurveTo(50, 90, 14, 90, 10, 70);
      dctx.bezierCurveTo(6, 52, 20, 34, 32, 4);
      dctx.fill();
      dctx.fillStyle = "rgba(255,255,255,0.92)";
      dctx.beginPath();
      dctx.ellipse(24, 46, 6, 9, -0.4, 0, Math.PI * 2);
      dctx.fill();
    }
    const dropTex = new THREE.CanvasTexture(dropCanvas);
    dropTex.colorSpace = THREE.SRGBColorSpace;
    const dropGeo = new THREE.PlaneGeometry(0.085, 0.13);
    const slideSpecs = [
      { fx: -0.34, speed: 0.016, offset: 0.1 },
      { fx: 0.26, speed: 0.011, offset: 0.62 },
      { fx: 0.05, speed: 0.007, offset: 0.36 },
    ];
    const slideDrops = slideSpecs.map((spec) => {
      const mat = new THREE.MeshBasicMaterial({
        map: dropTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
      });
      const mesh = new THREE.Mesh(dropGeo, mat);
      mesh.renderOrder = 4;
      model.add(mesh);
      return { mesh, mat, ...spec };
    });

    /* Cap */
    const capGeo = latheFrom(CAP_POINTS, 64);
    const capMat = new THREE.MeshStandardMaterial({
      color: 0x4b5159,
      metalness: 1,
      roughness: 0.24,
      envMapIntensity: 1.5,
    });
    const cap = new THREE.Mesh(capGeo, capMat);
    model.add(cap);

    /* Ring at the base of the cap */
    const ringGeo = new THREE.TorusGeometry(0.244, 0.008, 12, 64);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x2c3136,
      metalness: 1,
      roughness: 0.4,
    });
    const capRing = new THREE.Mesh(ringGeo, ringMat);
    capRing.rotation.x = Math.PI / 2;
    capRing.position.y = 3.045;
    model.add(capRing);

    /* Engraved mountain emblem on the cap */
    const emblemCanvas = document.createElement("canvas");
    emblemCanvas.width = 256;
    emblemCanvas.height = 192;
    const emblemCtx = emblemCanvas.getContext("2d");
    if (emblemCtx) {
      emblemCtx.clearRect(0, 0, 256, 192);
      emblemCtx.strokeStyle = "rgba(214,222,228,0.9)";
      emblemCtx.translate(128, 106);
      emblemCtx.lineWidth = 9;
      emblemCtx.lineCap = "round";
      emblemCtx.lineJoin = "round";
      emblemCtx.beginPath();
      emblemCtx.moveTo(-60, 36);
      emblemCtx.lineTo(-14, -34);
      emblemCtx.lineTo(12, 4);
      emblemCtx.lineTo(30, -20);
      emblemCtx.lineTo(64, 36);
      emblemCtx.stroke();
    }
    const emblemTex = new THREE.CanvasTexture(emblemCanvas);
    emblemTex.colorSpace = THREE.SRGBColorSpace;
    const emblemMat = new THREE.MeshBasicMaterial({
      map: emblemTex,
      alphaTest: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    const emblem = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.1125), emblemMat);
    emblem.position.set(0, 3.165, 0.2595);
    model.add(emblem);

    model.position.y = BASE_Y;
    model.rotation.y = 0;

    /* Floor shadow and ripple */
    const shadowTex = radialTexture("rgba(2,8,14,0.72)", "rgba(2,8,14,0.3)", "rgba(2,8,14,0)");
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.3), shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, BASE_Y + 0.012, 0);
    scene.add(shadow);

    const rippleTex = radialTexture("rgba(199,221,229,0)", "rgba(199,221,229,0.05)", "rgba(199,221,229,0)");
    const rippleMat = new THREE.MeshBasicMaterial({
      map: rippleTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    });
    const ripple = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.1), rippleMat);
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.set(0, BASE_Y + 0.01, 0);
    scene.add(ripple);

    /* Redraw the label once the web fonts are ready. */
    let fontsAlive = true;
    if (typeof document !== "undefined" && "fonts" in document) {
      document.fonts.ready
        .then(() => {
          if (!fontsAlive) return;
          drawLabel(labelCanvas);
          labelTex.needsUpdate = true;
        })
        .catch(() => {});
    }

    /* Interaction and animation state */
    const state = {
      raf: 0,
      visible: false,
      dirty: true,
      scroll: 0,
      targetScroll: 0,
      dragOffset: 0,
      dragVel: 0,
      dragging: false,
      lastX: 0,
      view: "front",
      viewRot: 0,
      viewRotTarget: 0,
      scrollWeight: 1,
      scrollWeightTarget: 1,
      viewReset: false,
      light: "daylight",
      camPos: new THREE.Vector3(0, 0.06, 10.7),
      camLook: new THREE.Vector3(0, 0, 0),
      camPosT: new THREE.Vector3(0, 0.06, 10.7),
      camLookT: new THREE.Vector3(0, 0, 0),
    };

    const updateScrollTarget = () => {
      const rect = canvas.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const p = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height)));
      state.targetScroll = (p - 0.5) * Math.PI * 1.15;
      state.dirty = true;
    };

    const resize = () => {
      const w = Math.max(1, canvas.clientWidth);
      const h = Math.max(1, canvas.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      updateScrollTarget();
    };

    const applyView = (id: string) => {
      const cfg = VIEWS[id] ?? VIEWS.front;
      state.viewRotTarget = cfg.rot;
      state.scrollWeightTarget = id === "front" ? 1 : 0;
      state.camPosT.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      state.camLookT.set(cfg.look[0], cfg.look[1], cfg.look[2]);
      state.viewReset = true;
      state.dirty = true;
      if (reduced) state.dragOffset = 0;
    };

    const renderFrame = (time: number) => {
      const t = time / 1000;
      if (state.view !== viewRef.current) {
        state.view = viewRef.current;
        applyView(state.view);
      }
      if (state.light !== lightRef.current) {
        state.light = lightRef.current;
        applyLight(state.light);
        state.dirty = true;
      }
      if (!reduced) {
        if (!state.dragging) {
          state.dragOffset += state.dragVel;
          state.dragVel *= 0.93;
          if (state.viewReset) {
            state.dragOffset *= 0.9;
            if (Math.abs(state.dragOffset) < 0.002) {
              state.dragOffset = 0;
              state.viewReset = false;
            }
          }
        }
        state.scroll += (state.targetScroll - state.scroll) * 0.075;
        state.viewRot += (state.viewRotTarget - state.viewRot) * 0.07;
        state.scrollWeight += (state.scrollWeightTarget - state.scrollWeight) * 0.06;
        const front = state.view === "front";
        model.rotation.y =
          state.viewRot +
          state.dragOffset +
          state.scroll * state.scrollWeight +
          Math.sin(t * 0.32) * 0.055 * (front ? 1 : 0.3);
        model.rotation.z = Math.sin(t * 0.42) * 0.012;
        model.position.y = BASE_Y + Math.sin(t * 0.68) * 0.022 * (state.view === "cap" ? 0.3 : 1);
        waterMat.uniforms.uTime.value = t;
        /* sliding drops: fall, gather, slow down, repeat */
        slideDrops.forEach((d) => {
          const cycle = 1.5;
          const prog = ((t * d.speed + d.offset) % cycle) / cycle;
          const y = 1.95 - prog * 1.32;
          const r = radiusAt(y);
          const x = d.fx * r;
          const z = Math.sqrt(Math.max(0.0004, r * r - x * x)) + 0.012;
          d.mesh.position.set(x, y, z);
          d.mesh.rotation.y = Math.atan2(x, z);
          const fade = Math.sin(Math.min(1, prog * 1.15) * Math.PI);
          d.mesh.scale.set(0.8 + fade * 0.45, 0.85 + fade * 0.5 + (prog > 0.5 ? 0.25 : 0), 1);
          d.mat.opacity = 0.82 * fade;
        });
        state.camPos.lerp(state.camPosT, 0.06);
        state.camLook.lerp(state.camLookT, 0.06);
        camera.position.copy(state.camPos);
        camera.lookAt(state.camLook);
        const phase = (t * 0.22) % 1;
        ripple.scale.setScalar(0.85 + phase * 0.32);
        rippleMat.opacity = 0.5 * (1 - phase);
        /* breathing light on the label, very subtle */
        (labelMat as THREE.MeshBasicMaterial).opacity = 0.96 + Math.sin(t * 0.5) * 0.04;
      } else {
        const cfg = VIEWS[state.view] ?? VIEWS.front;
        model.rotation.y = cfg.rot + state.dragOffset;
        model.rotation.z = 0;
        model.position.y = BASE_Y;
        camera.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
        camera.lookAt(cfg.look[0], cfg.look[1], cfg.look[2]);
        if (!state.dirty) return;
      }
      state.dirty = false;
      renderer.render(scene, camera);
    };

    const tick = (time: number) => {
      state.raf = requestAnimationFrame(tick);
      renderFrame(time);
    };

    const start = () => {
      if (reduced || state.raf) return;
      state.raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      if (state.raf) cancelAnimationFrame(state.raf);
      state.raf = 0;
    };

    /* Reduced motion: no loop. Draw one still frame on demand (view change or drag). */
    const renderStatic = () => {
      if (state.view !== viewRef.current) {
        state.view = viewRef.current;
        applyView(state.view);
      }
      if (state.light !== lightRef.current) {
        state.light = lightRef.current;
        applyLight(state.light);
      }
      state.dirty = true;
      renderFrame(performance.now());
    };
    redrawRef.current = renderStatic;

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      state.dragging = true;
      state.lastX = event.clientX;
      state.dragVel = 0;
      state.dirty = true;
      canvas.classList.add("is-dragging");
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        /* ignore */
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!state.dragging) return;
      const dx = event.clientX - state.lastX;
      state.lastX = event.clientX;
      const delta = dx * 0.0085;
      state.dragOffset += delta;
      state.dragVel = delta;
      state.dirty = true;
      if (reduced) renderStatic();
    };

    const endDrag = (event: PointerEvent) => {
      if (!state.dragging) return;
      state.dragging = false;
      state.dragVel = Math.max(-0.14, Math.min(0.14, state.dragVel));
      canvas.classList.remove("is-dragging");
      try {
        canvas.releasePointerCapture(event.pointerId);
      } catch {
        /* ignore */
      }
      if (reduced) renderStatic();
    };

    const onScroll = () => updateScrollTarget();

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", resize);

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
          if (!state.visible) stop();
          else if (reduced) renderStatic();
          else start();
        },
        { rootMargin: "100px 0px" },
      );
      io.observe(canvas);
    } else {
      state.visible = true;
    }

    resize();
    state.view = viewRef.current;
    applyView(state.view);
    state.light = lightRef.current;
    applyLight(state.light);
    renderFrame(performance.now());
    canvas.classList.add("is-ready");
    onReady();
    start();

    return () => {
      fontsAlive = false;
      redrawRef.current = null;
      stop();
      io?.disconnect();
      ro?.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", endDrag);
      canvas.removeEventListener("pointercancel", endDrag);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      /* Geometry and materials are released by the traverse above; textures are not. */
      labelTex.dispose();
      emblemTex.dispose();
      shadowTex.dispose();
      rippleTex.dispose();
      beadsTex.dispose();
      dropTex.dispose();
      studioTex.dispose();
      envTexture?.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [reduced, onFail, onReady]);

  return <canvas ref={canvasRef} className="bottle-canvas" />;
}
