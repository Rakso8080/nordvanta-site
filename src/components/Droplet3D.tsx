"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";

const DropScene = dynamic(() => import("./DropScene"), { ssr: false });

type Droplet3DProps = {
  labels: { hint: string; loading: string; fallback: string };
  ariaLabel: string;
};

/**
 * Framed 3D water droplet.
 * - Three.js loads only when the figure nears the viewport.
 * - No WebGL2 -> a CSS-drawn droplet stays visible.
 * - Reduced motion -> one still frame, no animation loop.
 */
export default function Droplet3D({ labels, ariaLabel }: Droplet3DProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [mount, setMount] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reduced, setReduced] = useState(false);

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
      supported = Boolean(document.createElement("canvas").getContext("webgl2"));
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
      { rootMargin: "380px 0px" },
    );
    io.observe(wrap);
    return () => io.disconnect();
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => setFailed(true), []);

  return (
    <figure ref={wrapRef} className={`droplet ${ready && !failed ? "is-ready" : ""}`.trim()}>
      <div
        className="droplet-fallback"
        role="img"
        aria-label={ariaLabel}
        aria-hidden={ready && !failed ? true : undefined}
      >
        <span className="droplet-orb" />
        <span className="droplet-caustic" />
      </div>

      {mount && !failed ? (
        <div className="droplet-canvas-wrap" role="img" aria-label={ariaLabel}>
          <DropScene reduced={reduced} onReady={onReady} onFail={onFail} />
        </div>
      ) : null}

      {mount && !ready && !failed ? (
        <span className="droplet-loading" role="status">
          {labels.loading}
        </span>
      ) : null}

      {failed ? <figcaption className="droplet-note">{labels.fallback}</figcaption> : null}

      {!failed && !reduced ? (
        <span className="droplet-hint" aria-hidden="true">
          {labels.hint}
        </span>
      ) : null}
    </figure>
  );
}
