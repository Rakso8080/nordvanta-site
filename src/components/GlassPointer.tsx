"use client";

import { useEffect } from "react";

const SELECTOR =
  ".btn, .header-inner, .form-card, .map-card, .globe-shell, .catalog-card, .catalog-tray, .wizard-card, .collection-card, .bottle3d-views, .lang-switch, .glass-light";

/**
 * Liquid pointer:
 * 1. One passive pointer listener gives every glass surface and button a light
 *    that follows the pointer (CSS variables --mx / --my).
 * 2. A soft glass ring follows the pointer with a short lag, like light through
 *    water. Both are off on touch and with reduced motion.
 */
export default function GlassPointer() {
  useEffect(() => {
    let reduce = false;
    let fine = true;
    try {
      reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    } catch {
      reduce = false;
      fine = true;
    }
    if (reduce || !fine) return;

    let raf = 0;
    let last: PointerEvent | null = null;

    const cursor = document.createElement("div");
    cursor.className = "glass-cursor";
    cursor.setAttribute("aria-hidden", "true");
    document.body.appendChild(cursor);

    let tx = -200;
    let ty = -200;
    let cx = -200;
    let cy = -200;
    let smooth = false;
    let cursorRaf = 0;
    let shown = false;

    const follow = () => {
      cursorRaf = 0;
      cx += (tx - cx) * 0.16;
      cy += (ty - cy) * 0.16;
      cursor.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%)`;
      if (Math.abs(tx - cx) > 0.4 || Math.abs(ty - cy) > 0.4) {
        cursorRaf = requestAnimationFrame(follow);
      }
    };

    const apply = () => {
      raf = 0;
      const ev = last;
      if (!ev) return;
      const el = (ev.target as Element | null)?.closest?.(SELECTOR) as HTMLElement | null;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      el.style.setProperty("--mx", `${(((ev.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${(((ev.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`);
    };

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerType === "touch") return;
      last = ev;
      if (!raf) raf = requestAnimationFrame(apply);

      tx = ev.clientX;
      ty = ev.clientY;
      if (!shown) {
        shown = true;
        cx = tx;
        cy = ty;
        cursor.classList.add("is-visible");
        cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
      }
      if (!smooth) {
        smooth = true;
        cursorRaf = requestAnimationFrame(follow);
      }
    };

    const onDown = () => cursor.classList.add("is-down");
    const onUp = () => cursor.classList.remove("is-down");
    const onLeave = () => {
      shown = false;
      cursor.classList.remove("is-visible");
    };
    const onEnter = () => {
      shown = true;
      cursor.classList.add("is-visible");
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("pointerenter", onEnter);

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("pointerenter", onEnter);
      if (raf) cancelAnimationFrame(raf);
      if (cursorRaf) cancelAnimationFrame(cursorRaf);
      cursor.remove();
    };
  }, []);

  return null;
}
