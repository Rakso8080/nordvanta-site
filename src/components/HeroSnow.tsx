"use client";

import { useEffect, useRef } from "react";

type Flake = {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  a: number;
  phase: number;
};

/**
 * Very light snow drift over the hero. Canvas 2D, no dependency.
 * - Off with prefers-reduced-motion.
 * - Pauses when the hero is off-screen or the tab is hidden.
 */
export default function HeroSnow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let reduced = false;
    try {
      reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      reduced = false;
    }
    if (reduced) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let flakes: Flake[] = [];
    let raf = 0;
    let last = 0;
    let onScreen = true;
    let alive = true;

    const seed = () => {
      const mobile = w < 700;
      const count = Math.round(Math.min(mobile ? 34 : 74, (w * h) / 26000));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.6 + Math.random() * 1.9,
        vx: 0.08 + Math.random() * 0.3,
        vy: 0.14 + Math.random() * 0.42,
        a: 0.18 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
      }));
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };

    const draw = (dt: number, t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.x += f.vx * dt * 60;
        f.y += f.vy * dt * 60;
        f.x += Math.sin(t * 0.0004 + f.phase) * 0.16 * dt;
        if (f.y > h + 6) {
          f.y = -6;
          f.x = Math.random() * w;
        }
        if (f.x > w + 6) f.x = -6;
        const twinkle = 0.72 + Math.sin(t * 0.0012 + f.phase) * 0.28;
        ctx.beginPath();
        ctx.fillStyle = `rgba(226, 240, 247, ${(f.a * twinkle).toFixed(3)})`;
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (time: number) => {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      if (!onScreen || document.hidden) {
        last = time;
        return;
      }
      const dt = Math.min(0.05, (time - last) / 1000 || 0.016);
      last = time;
      draw(dt, time);
    };

    let io: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(
        (entries) => {
          onScreen = entries[0]?.isIntersecting ?? true;
        },
        { rootMargin: "40px 0px" },
      );
      io.observe(canvas);
    }

    const ro = "ResizeObserver" in window ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    resize();
    draw(0.016, 0);
    raf = requestAnimationFrame(loop);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io?.disconnect();
      ro?.disconnect();
    };
  }, []);

  return <canvas ref={ref} className="hero-snow" aria-hidden="true" />;
}
