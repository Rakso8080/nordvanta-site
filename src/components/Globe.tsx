"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MAP } from "@/lib/worldDots";
import { PLACE_COORDS } from "@/lib/places";
import type { Dictionary, Extras } from "@/i18n";
import { useSound } from "./SoundProvider";
import MarketMap from "./MarketMap";

type MapDict = Dictionary["home"]["reach"]["map"];
type GlobeLabels = Extras["globe"];

const DEG = Math.PI / 180;
const COS40 = Math.cos(40 * DEG);
const X_SCALE = 10 * COS40;
const ROUTE_IDS = ["ae", "qa", "sa"] as const;

type Vec = { x: number; y: number; z: number };

function unit(lon: number, lat: number): Vec {
  const lo = lon * DEG;
  const la = lat * DEG;
  return { x: Math.cos(la) * Math.cos(lo), y: Math.sin(la), z: Math.cos(la) * Math.sin(lo) };
}

/** Angles that bring a place to the centre of the visible globe. */
function anglesFor(lon: number, lat: number) {
  const p = unit(lon, lat);
  const z1 = Math.sqrt(p.y * p.y + p.z * p.z);
  return { px: Math.atan2(p.y, p.z), py: Math.atan2(-p.x, z1) };
}

function rotate(p: Vec, px: number, py: number): Vec {
  const cp = Math.cos(px);
  const sp = Math.sin(px);
  const y1 = p.y * cp - p.z * sp;
  const z1 = p.y * sp + p.z * cp;
  const cy = Math.cos(py);
  const sy = Math.sin(py);
  return { x: p.x * cy + z1 * sy, y: y1, z: -p.x * sy + z1 * cy };
}

function slerp(a: Vec, b: Vec, t: number): Vec {
  const dot = Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z));
  const omega = Math.acos(dot);
  if (omega < 1e-5) return a;
  const s = Math.sin(omega);
  const wa = Math.sin((1 - t) * omega) / s;
  const wb = Math.sin(t * omega) / s;
  return { x: a.x * wa + b.x * wb, y: a.y * wa + b.y * wb, z: a.z * wa + b.z * wb };
}

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

/** Scroll progress -> camera segment (Norway, UAE, Qatar, Saudi Arabia). */
const SEGMENTS = [
  { id: "no", from: 0.0, to: 0.12 },
  { id: "ae", from: 0.12, to: 0.42 },
  { id: "qa", from: 0.42, to: 0.68 },
  { id: "sa", from: 0.68, to: 1.0 },
] as const;

/** Scroll progress at which each market route, marker and panel appear. */
const MARKET_REVEAL = { ae: 0.36, qa: 0.62, sa: 0.86 } as const;

/** The market the panel shows: the last route that has appeared. */
function nodeForProgress(p: number) {
  if (p > MARKET_REVEAL.sa) return "sa";
  if (p > MARKET_REVEAL.qa) return "qa";
  return p > MARKET_REVEAL.ae ? "ae" : "no";
}

/**
 * "FROM NORWAY. TO THE WORLD." — an interactive globe.
 * A lightweight orthographic canvas globe (no WebGL) shows the dot-matrix land,
 * glowing routes and market markers. Scroll moves the camera from Norway to
 * the UAE, Qatar and Saudi Arabia. Drag or select a marker to explore.
 * Falls back to the flat MarketMap when canvas is not available.
 */
export default function Globe({ map, labels }: { map: MapDict; labels: GlobeLabels }) {
  const shellRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markerEls = useRef<Record<string, HTMLButtonElement | null>>({});
  const selectRef = useRef<((id: string) => void) | null>(null);
  const { play } = useSound();
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [selectedId, setSelectedId] = useState("no");

  const nodes = useMemo(() => map.nodes, [map.nodes]);
  const markerNodes = useMemo(() => nodes.filter((node) => PLACE_COORDS[node.id]), [nodes]);

  useEffect(() => {
    try {
      setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch {
      setReduced(false);
    }
  }, []);

  useEffect(() => {
    const shell = shellRef.current;
    const canvas = canvasRef.current;
    if (!shell || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setFailed(true);
      return;
    }

    /* Dot-matrix land as unit vectors (lon/lat from the generated map). */
    const dotVecs: Vec[] = MAP.dots.split(" ").map((pair) => {
      const [x, y] = pair.split(",").map(Number);
      const lon = MAP.bounds.lon0 + x / X_SCALE;
      const lat = MAP.bounds.lat1 - y / 10;
      return unit(lon, lat);
    });

    /* Graticule lines for a technical, elegant globe. */
    const graticule: Vec[][] = [];
    for (let lon = -180; lon < 180; lon += 30) {
      const line: Vec[] = [];
      for (let lat = -78; lat <= 78; lat += 4) line.push(unit(lon, lat));
      graticule.push(line);
    }
    for (let lat = -60; lat <= 60; lat += 30) {
      const line: Vec[] = [];
      for (let lon = -180; lon <= 180; lon += 5) line.push(unit(lon, lat));
      graticule.push(line);
    }

    const originVec = unit(...PLACE_COORDS.no);
    const routes = ROUTE_IDS.map((id) => {
      const pts: Vec[] = [];
      const target = unit(...PLACE_COORDS[id]);
      const count = 46;
      for (let i = 0; i <= count; i += 1) {
        const t = i / count;
        const n = slerp(originVec, target, t);
        const lift = 1.006 + 0.11 * Math.sin(Math.PI * t);
        pts.push({ x: n.x * lift, y: n.y * lift, z: n.z * lift });
      }
      return { id, pts, count };
    });

    const markerPositions = markerNodes.flatMap((node) => {
      const coords = PLACE_COORDS[node.id];
      return coords ? [{ id: node.id, vec: unit(coords[0], coords[1]) }] : [];
    });

    let pxNow = 0;
    let pyNow = 0;
    let pxTarget = 0;
    let pyTarget = 0;
    let manual = false;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let progress = 0;
    let lastScrollP = 0;
    let derived = "no";
    let visible = false;
    let raf = 0;
    let w = 1;
    let h = 1;
    let cssW = 1;
    let cssH = 1;

    const start = anglesFor(...PLACE_COORDS.no);
    pxNow = start.px;
    pyNow = start.py;
    pxTarget = start.px;
    pyTarget = start.py;
    if (reduced) {
      const mid = anglesFor(32, 42);
      pxNow = pxTarget = mid.px;
      pyNow = pyTarget = mid.py;
      manual = true;
    }

    const reduce = Boolean(reduced);

    const targetForProgress = (p: number) => {
      let segIdx = 0;
      for (let i = 0; i < SEGMENTS.length; i += 1) {
        if (p >= SEGMENTS[i].from) segIdx = i;
      }
      const seg = SEGMENTS[segIdx];
      const current = anglesFor(...PLACE_COORDS[seg.id]);
      if (segIdx === 0) return current;
      const prev = anglesFor(...PLACE_COORDS[SEGMENTS[segIdx - 1].id]);
      const local = clamp01((p - seg.from) / (seg.to - seg.from));
      const eased = local * local * (3 - 2 * local);
      return {
        px: prev.px + (current.px - prev.px) * eased,
        py: prev.py + (current.py - prev.py) * eased,
      };
    };

    const draw = (time: number) => {
      const cx = cssW / 2;
      const cy = cssH / 2;
      const R = Math.min(cssW, cssH) * 0.41;
      ctx.setTransform(w / cssW, 0, 0, h / cssH, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      /* atmosphere */
      const glow = ctx.createRadialGradient(cx, cy, R * 0.82, cx, cy, R * 1.42);
      glow.addColorStop(0, "rgba(150, 200, 225, 0.2)");
      glow.addColorStop(0.45, "rgba(120, 175, 205, 0.08)");
      glow.addColorStop(1, "rgba(120, 175, 205, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.42, 0, Math.PI * 2);
      ctx.fill();

      /* sphere */
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();
      const sphere = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.32, R * 0.08, cx, cy, R * 1.28);
      sphere.addColorStop(0, "#25465c");
      sphere.addColorStop(0.42, "#16354a");
      sphere.addColorStop(1, "#091620");
      ctx.fillStyle = sphere;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      const shade = ctx.createLinearGradient(cx + R * 0.1, cy - R, cx + R, cy + R);
      shade.addColorStop(0, "rgba(5, 13, 20, 0)");
      shade.addColorStop(1, "rgba(5, 13, 20, 0.55)");
      ctx.fillStyle = shade;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      /* graticule */
      ctx.strokeStyle = "rgba(199, 221, 229, 0.085)";
      ctx.lineWidth = 0.7;
      for (const line of graticule) {
        let started = false;
        ctx.beginPath();
        for (const vec of line) {
          const r = rotate(vec, pxNow, pyNow);
          if (r.z > 0.02) {
            const x = cx + r.x * R;
            const y = cy - r.y * R;
            if (started) ctx.lineTo(x, y);
            else {
              ctx.moveTo(x, y);
              started = true;
            }
          } else {
            started = false;
          }
        }
        ctx.stroke();
      }

      /* land dots */
      ctx.fillStyle = "#c7dde5";
      for (const vec of dotVecs) {
        const r = rotate(vec, pxNow, pyNow);
        if (r.z <= 0.015) continue;
        const x = cx + r.x * R;
        const y = cy - r.y * R;
        const rad = Math.max(0.65, R * 0.0052 * (0.55 + r.z * 0.65));
        ctx.globalAlpha = 0.22 + r.z * 0.62;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      /* glowing routes, revealed by scroll or fully shown when selecting */
      routes.forEach((route, i) => {
        const reveal = manual
          ? 1
          : i === 0
            ? clamp01((progress - 0.12) / 0.3)
            : i === 1
              ? clamp01((progress - 0.42) / 0.26)
              : clamp01((progress - 0.68) / 0.32);
        if (reveal <= 0) return;

        const upto = Math.max(1, Math.floor(reveal * route.count));
        const project = (vec: Vec) => {
          const r = rotate(vec, pxNow, pyNow);
          return { x: cx + r.x * R, y: cy - r.y * R, z: r.z };
        };

        /* soft base line over the whole route so the path is readable */
        if (reveal > 0.05) {
          ctx.strokeStyle = "rgba(198, 174, 131, 0.22)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          let pen = false;
          route.pts.forEach((vec, idx) => {
            if (idx > upto) return;
            const p = project(vec);
            if (p.z > 0.03) {
              if (pen) ctx.lineTo(p.x, p.y);
              else {
                ctx.moveTo(p.x, p.y);
                pen = true;
              }
            } else {
              pen = false;
            }
          });
          ctx.stroke();
        }

        ctx.save();
        ctx.shadowColor = "rgba(198, 174, 131, 0.85)";
        ctx.shadowBlur = 9;
        ctx.strokeStyle = "rgba(230, 205, 160, 0.92)";
        ctx.lineWidth = 1.7;
        ctx.lineCap = "round";
        ctx.beginPath();
        let pen = false;
        for (let idx = 0; idx <= upto; idx += 1) {
          const p = project(route.pts[idx]);
          if (p.z > 0.03) {
            if (pen) ctx.lineTo(p.x, p.y);
            else {
              ctx.moveTo(p.x, p.y);
              pen = true;
            }
          } else {
            pen = false;
          }
        }
        ctx.stroke();
        ctx.restore();

        /* travelling light pulse */
        const pulseIdx = Math.min(route.count, Math.round((((time / 2600 + i * 0.37) % 1) * reveal) * route.count));
        const pulse = project(route.pts[pulseIdx]);
        if (pulse.z > 0.04) {
          ctx.save();
          ctx.shadowColor = "rgba(255, 236, 200, 0.95)";
          ctx.shadowBlur = 14;
          ctx.fillStyle = "rgba(255, 244, 220, 0.95)";
          ctx.beginPath();
          ctx.arc(pulse.x, pulse.y, 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });
      ctx.restore();

      /* rim highlight */
      ctx.strokeStyle = "rgba(199, 221, 229, 0.34)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      /* marker buttons follow the globe */
      markerPositions.forEach(({ id, vec }) => {
        const el = markerEls.current[id];
        if (!el) return;
        const r = rotate(vec, pxNow, pyNow);
        const x = cx + r.x * R;
        const y = cy - r.y * R;
        const front = r.z > 0.05;
        const show = front && (manual || reduced || revealFor(id, progress) > 0.02);
        el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        el.style.opacity = show ? "1" : "0";
        el.style.pointerEvents = show ? "auto" : "none";
      });
    };

    const revealFor = (id: string, p: number) => {
      const at = MARKET_REVEAL[id as keyof typeof MARKET_REVEAL];
      return at === undefined || p > at ? 1 : 0;
    };

    const resize = () => {
      cssW = Math.max(1, shell.clientWidth);
      /* stage is square or 4:3 via CSS; use the canvas box */
      cssH = Math.max(1, canvas.clientHeight || canvas.clientWidth);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      w = Math.round(cssW * dpr);
      h = Math.round(cssH * dpr);
      canvas.width = w;
      canvas.height = h;
      draw(performance.now());
    };

    const tick = (time: number) => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      if (!manual) {
        const t = targetForProgress(progress);
        pxTarget = t.px;
        pyTarget = t.py;
      }
      if (!dragging) {
        pxNow += (pxTarget - pxNow) * 0.075;
        pyNow += (pyTarget - pyNow) * 0.075;
      }
      draw(time);
    };

    const onScroll = () => {
      const rect = shell.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const p = clamp01((vh * 0.85 - rect.top) / (rect.height + vh * 0.55));
      progress = p;
      if (Math.abs(p - lastScrollP) > 0.03) {
        lastScrollP = p;
        manual = false;
      }
      const next = reduced ? derived : nodeForProgress(p);
      if (next !== derived) {
        derived = next;
        if (!manual) setSelectedId(next);
      }
      if (reduced) draw(performance.now());
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      dragging = true;
      manual = true;
      lastX = event.clientX;
      lastY = event.clientY;
      canvas.classList.add("is-dragging");
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        /* ignore */
      }
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      pyNow += dx * 0.006;
      pxNow = Math.max(-1.15, Math.min(1.15, pxNow + dy * 0.005));
      pxTarget = pxNow;
      pyTarget = pyNow;
      if (reduced) draw(performance.now());
    };
    const endDrag = (event: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      canvas.classList.remove("is-dragging");
      try {
        canvas.releasePointerCapture(event.pointerId);
      } catch {
        /* ignore */
      }
      if (reduced) draw(performance.now());
    };

    const selectPlace = (id: string) => {
      const coords = PLACE_COORDS[id];
      if (coords) {
        const t = anglesFor(coords[0], coords[1]);
        pxTarget = t.px;
        pyTarget = t.py;
        manual = true;
        if (reduced) {
          pxNow = t.px;
          pyNow = t.py;
          draw(performance.now());
        }
      }
    };
    selectRef.current = selectPlace;

    let ro: ResizeObserver | null = null;
    if ("ResizeObserver" in window) {
      ro = new ResizeObserver(resize);
      ro.observe(shell);
    }

    let io: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(
        (entries) => {
          visible = entries[0]?.isIntersecting ?? true;
          if (visible && !reduced) {
            lastScrollP = -1;
            onScroll();
          }
        },
        { rootMargin: "120px 0px" },
      );
      io.observe(shell);
    } else {
      visible = true;
    }

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", resize);

    resize();
    onScroll();
    canvas.classList.add("is-ready");
    setReady(true);

    if (!reduced) raf = requestAnimationFrame(tick);
    else {
      visible = true;
      draw(performance.now());
    }

    return () => {
      if (raf) cancelAnimationFrame(raf);
      io?.disconnect();
      ro?.disconnect();
      selectRef.current = null;
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", endDrag);
      canvas.removeEventListener("pointercancel", endDrag);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
    };
  }, [reduced, markerNodes]);

  const select = useCallback(
    (id: string) => {
      setSelectedId(id);
      selectRef.current?.(id);
      play("tap");
    },
    [play],
  );

  if (failed) return <MarketMap map={map} />;

  const selected = nodes.find((node) => node.id === selectedId) ?? nodes[0];
  const LABEL_CLASS: Record<string, string> = {
    no: "is-left",
    jotunheimen: "is-top",
    ae: "is-right",
    qa: "is-top",
  };

  return (
    <div className="map-shell globe-shell" ref={shellRef}>
      <div className="globe-stage">
        <canvas ref={canvasRef} className="globe-canvas" role="img" aria-label={labels.label} />
        {!ready ? (
          <span className="globe-loading" role="status">
            {labels.loading}
          </span>
        ) : null}
        {markerNodes.map((node) => {
          const isOrigin = node.id === "no" || node.id === "jotunheimen";
          return (
            <button
              key={node.id}
              type="button"
              ref={(el) => {
                markerEls.current[node.id] = el;
              }}
              className={`globe-marker ${isOrigin ? "is-origin" : "is-market"} ${
                node.id === selectedId ? "is-selected" : ""
              }`.trim()}
              aria-pressed={node.id === selectedId}
              aria-label={`${node.name} — ${node.role}`}
              onClick={() => select(node.id)}
            >
              <span className="globe-marker-dot" aria-hidden="true" />
              <span className={`globe-marker-label ${LABEL_CLASS[node.id] ?? ""}`.trim()}>{node.name}</span>
            </button>
          );
        })}
        <span className="globe-route-badge" aria-hidden="true">
          {labels.routeLabel}
        </span>
        <span className="globe-hint" aria-hidden="true">
          {labels.hint}
        </span>
      </div>

      <div className="map-panel" aria-live="polite">
        <div>
          <p className="map-panel-role">{selected.role}</p>
          <p className="map-panel-name">{selected.name}</p>
        </div>
        <p className="map-panel-text">{selected.text}</p>
      </div>

      <div className="map-legend" role="group" aria-label={map.selectLabel}>
        {nodes.map((node) => (
          <button
            key={node.id}
            type="button"
            className="map-pill"
            aria-pressed={node.id === selectedId}
            onClick={() => select(node.id)}
          >
            {node.name}
          </button>
        ))}
      </div>
    </div>
  );
}
