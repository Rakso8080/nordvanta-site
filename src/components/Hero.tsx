"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, type CSSProperties } from "react";
import { IMG, pathFor, type Locale } from "@/config/site";
import type { Dictionary } from "@/i18n";
import { useSound } from "./SoundProvider";
import { Arrow } from "./Icons";
import HeroSnow from "./HeroSnow";

export default function Hero({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const h = dict.home.hero;
  const { play } = useSound();
  const heroRef = useRef<HTMLElement>(null);

  /* Lightweight scroll parallax: sets one CSS variable, no layout reads in CSS. */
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
      const vh = window.innerHeight || 1;
      const p = Math.max(0, Math.min(1, window.scrollY / vh));
      root.style.setProperty("--hp", p.toFixed(4));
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
    <section className="hero-x" ref={heroRef} aria-labelledby="hero-title">
      <div className="hero-x-bg" aria-hidden="true">
        <Image src={IMG.hero} alt="" fill priority sizes="100vw" className="hero-x-bg-img" />
      </div>
      <div className="hero-x-veil" aria-hidden="true" />

      <div className="hero-x-bottle" aria-hidden="true">
        <Image
          src={IMG.bottle}
          alt=""
          fill
          priority
          sizes="(max-width: 900px) 74vw, 44vw"
          className="hero-x-bottle-img"
        />
        <span className="hero-x-bottle-tag">{h.bottleTag}</span>
      </div>
      <span className="hero-x-sheen" aria-hidden="true" />

      <div className="hero-x-mist" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>

      <HeroSnow />

      <div className="container hero-x-content">
        <p className="eyebrow hero-eyebrow">{h.eyebrow}</p>

        <h1 className="hero-title" id="hero-title">
          {h.titleLines.map((line, i) => (
            <span
              key={i}
              className={`hero-line ${i === h.titleLines.length - 1 ? "accent" : ""}`.trim()}
            >
              <span style={{ "--i": i } as CSSProperties}>{line}</span>
            </span>
          ))}
        </h1>

        <p className="hero-lead">{h.lead}</p>

        <div className="hero-actions">
          <Link
            href={pathFor(locale, "water")}
            className="btn btn-champagne"
            onClick={() => play("tap")}
          >
            {h.ctaPrimary}
            <Arrow />
          </Link>
          <Link
            href={pathFor(locale, "partnerships")}
            className="btn btn-ghost"
            onClick={() => play("tap")}
          >
            {h.ctaSecondary}
          </Link>
        </div>

        <div className="hero-foot">
          <div className="hero-meta">
            {h.meta.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
          <a className="hero-scroll" href="#flagship" onClick={() => play("tap")}>
            <span className="scroll-line" aria-hidden="true" />
            <span>{h.scroll}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
