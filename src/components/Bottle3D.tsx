"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { IMG } from "@/config/site";
import { useSound } from "./SoundProvider";

const BottleScene = dynamic(() => import("./BottleScene"), { ssr: false });

export type Bottle3DLabels = {
  hint: string;
  loading: string;
  fallback: string;
  conceptNote: string;
};

export type BottleViewsDict = {
  label: string;
  views: { id: string; label: string }[];
};

type Bottle3DProps = {
  labels: Bottle3DLabels;
  alt: string;
  /** Studio controls: front, side, back, cap. */
  views?: BottleViewsDict;
  /** Studio lighting presets: daylight, gallery, midnight. */
  lights?: {
    label: string;
    presets: { id: string; label: string }[];
  };
};

/**
 * Premium 3D concept bottle.
 * - Three.js is loaded only when the section approaches the viewport.
 * - WebGL2 missing or scene failure -> the concept photograph is shown.
 * - Pauses rendering when off-screen; respects prefers-reduced-motion.
 * - Optional studio controls move the camera to preset views.
 */
export default function Bottle3D({ labels, alt, views, lights }: Bottle3DProps) {
  const wrapRef = useRef<HTMLElement>(null);
  const [mount, setMount] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [view, setView] = useState("front");
  const [light, setLight] = useState("daylight");
  const { play } = useSound();

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    try {
      setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch {
      setReduced(false);
    }

    let supported = false;
    try {
      const test = document.createElement("canvas");
      supported = Boolean(test.getContext("webgl2"));
    } catch {
      supported = false;
    }
    if (!supported) {
      setFailed(true);
      return;
    }

    if (!("IntersectionObserver" in window)) {
      setMount(true);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setMount(true);
          io.disconnect();
        }
      },
      { rootMargin: "160px 0px" },
    );
    io.observe(wrap);
    return () => io.disconnect();
  }, []);

  const handleReady = useCallback(() => setReady(true), []);
  const handleFail = useCallback(() => setFailed(true), []);

  return (
    <figure
      ref={wrapRef}
      className={`bottle3d ${ready && !failed ? "is-ready" : ""}`.trim()}
    >
      <div className="bottle3d-poster" aria-hidden="true">
        <Image
          src={IMG.bottle}
          alt=""
          fill
          sizes="(max-width: 980px) 92vw, 44vw"
          className="bottle3d-poster-img"
        />
      </div>

      {mount && !failed ? (
        <div className="bottle3d-canvas-wrap" role="img" aria-label={alt}>
          <BottleScene
            reduced={reduced}
            onReady={handleReady}
            onFail={handleFail}
            view={view}
            light={light}
          />
        </div>
      ) : null}

      {failed ? (
        <div className="bottle3d-static" role="img" aria-label={alt} />
      ) : null}

      {mount && !ready && !failed ? (
        <span className="bottle3d-loading" role="status">
          {labels.loading}
        </span>
      ) : null}

      {ready && !failed ? (
        <span className="bottle3d-hint" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path
              d="M4 12a8 8 0 0 1 13.7-5.6M20 12a8 8 0 0 1-13.7 5.6"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            <path
              d="M17.9 3.2v3.5h-3.5M6.1 20.8v-3.5h3.5"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {labels.hint}
        </span>
      ) : null}

      {views && ready && !failed ? (
        <div className="bottle3d-views" role="group" aria-label={views.label}>
          {views.views.map((item) => (
            <button
              key={item.id}
              type="button"
              className="bottle-view-btn"
              aria-pressed={view === item.id}
              onClick={() => {
                setView(item.id);
                play("tap");
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}

      {lights && ready && !failed ? (
        <div className="bottle3d-views bottle3d-lights" role="group" aria-label={lights.label}>
          {lights.presets.map((item) => (
            <button
              key={item.id}
              type="button"
              className="bottle-view-btn"
              aria-pressed={light === item.id}
              onClick={() => {
                setLight(item.id);
                play("tap");
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}

      <figcaption className="bottle3d-note">
        {failed ? labels.fallback : labels.conceptNote}
      </figcaption>
    </figure>
  );
}
