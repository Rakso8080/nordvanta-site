"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";

type PageHeroProps = {
  eyebrow: string;
  titleLines: string[];
  lead: string;
  image?: string;
  alt?: string;
  /** Chapter number shown at the top edge, for example "02". */
  index?: string;
  /** Short label for the scroll cue. */
  scrollLabel?: string;
  children?: React.ReactNode;
};

/** Dark opening section for inner pages. Shares the hero line animation and adds a soft scroll parallax. */
export default function PageHero({
  eyebrow,
  titleLines,
  lead,
  image,
  alt = "",
  index,
  scrollLabel,
  children,
}: PageHeroProps) {
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = heroRef.current;
    if (!root) return;
    let reduced = false;
    try {
      reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      reduced = false;
    }
    if (reduced) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = root.getBoundingClientRect();
      const h = root.offsetHeight || 1;
      const p = Math.max(0, Math.min(1, -rect.top / h));
      root.style.setProperty("--php", p.toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section className="page-hero" ref={heroRef}>
      {image ? (
        <div className="page-hero-media">
          <Image src={image} alt={alt} fill priority sizes="100vw" />
        </div>
      ) : null}
      <div className="page-hero-mist" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="page-hero-shade" aria-hidden="true" />
      <div className="container page-hero-content">
        <div className="page-hero-top">
          <p className="eyebrow">{eyebrow}</p>
          {index ? (
            <span className="page-hero-index" aria-hidden="true">
              {index}
            </span>
          ) : null}
        </div>
        <h1 className="h2">
          {titleLines.map((line, i) => (
            <span className="hero-line" key={i}>
              <span style={{ "--i": i } as CSSProperties}>{line}</span>
            </span>
          ))}
        </h1>
        <p className="lead">{lead}</p>
        {children}
        {scrollLabel ? (
          <span className="hero-scroll page-hero-cue" aria-hidden="true">
            <span className="scroll-line" />
            <span>{scrollLabel}</span>
          </span>
        ) : null}
      </div>
    </section>
  );
}
