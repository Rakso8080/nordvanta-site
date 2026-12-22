"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { IMG } from "@/config/site";
import { LogoMark } from "./Icons";

type IntroDict = { tagline: string; skip: string };

const KEY = "nv-intro-seen";

/**
 * Opening scene: a short, soundless cinematic curtain on the first visit of a session.
 * - Never autoplays sound.
 * - Skipped completely with prefers-reduced-motion or on repeat visits.
 * - Any click, key, wheel or touch dismisses it at once.
 */
export default function OpeningScene({ intro }: { intro: IntroDict }) {
  const [state, setState] = useState<"hidden" | "playing" | "leaving">("hidden");
  const timers = useRef<number[]>([]);
  const skipRef = useRef<HTMLButtonElement>(null);

  const dismiss = useCallback(() => {
    setState((prev) => {
      if (prev !== "playing") return prev;
      try {
        sessionStorage.setItem(KEY, "1");
      } catch {
        /* private mode: the scene simply plays again next load */
      }
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [window.setTimeout(() => setState("hidden"), 900)];
      return "leaving";
    });
  }, []);

  useEffect(() => {
    let reduced = false;
    let seen = false;
    try {
      reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      seen = sessionStorage.getItem(KEY) === "1";
    } catch {
      reduced = false;
    }
    if (reduced || seen) return;

    setState("playing");
    const scrollY = window.scrollY;
    timers.current.push(window.setTimeout(dismiss, 4000));

    const root = document.documentElement;
    root.classList.add("intro-lock");

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Enter" || event.key === " ") dismiss();
    };
    const onWheel = () => dismiss();
    const onTouch = () => dismiss();

    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });

    return () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      root.classList.remove("intro-lock");
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouch);
      if (window.scrollY !== scrollY) window.scrollTo(0, scrollY);
    };
  }, [dismiss]);

  /* Keep keyboard focus on the Skip button while the curtain is up. */
  useEffect(() => {
    if (state !== "playing") return;
    skipRef.current?.focus({ preventScroll: true });
    const onTab = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      event.preventDefault();
      skipRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", onTab);
    return () => window.removeEventListener("keydown", onTab);
  }, [state]);

  if (state === "hidden") return null;

  return (
    <div
      className={`intro ${state === "leaving" ? "is-leaving" : ""}`.trim()}
      role="dialog"
      aria-modal="true"
      aria-label="NORDVANTA"
      onClick={dismiss}
    >
      <div className="intro-scene" aria-hidden="true">
        <Image src={IMG.hero} alt="" fill priority sizes="100vw" className="intro-img" />
        <div className="intro-mist" />
        <div className="intro-veil" />
      </div>

      <div className="intro-brand">
        <span className="intro-mark" aria-hidden="true">
          <LogoMark />
        </span>
        <span className="intro-name">NORDVANTA</span>
        <span className="intro-rule" aria-hidden="true" />
        <span className="intro-tag">{intro.tagline}</span>
      </div>

      <div className="intro-progress" aria-hidden="true">
        <i />
      </div>

      <button ref={skipRef} type="button" className="intro-skip" onClick={dismiss}>
        {intro.skip}
      </button>
    </div>
  );
}
