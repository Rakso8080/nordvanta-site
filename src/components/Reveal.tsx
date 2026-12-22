"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from "react";

function motionAllowed() {
  if (typeof window === "undefined") return false;
  if (!("IntersectionObserver" in window)) return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function useRevealed<T extends HTMLElement>(threshold = 0.12) {
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!motionAllowed()) {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return { ref, visible };
}

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: ElementType;
  id?: string;
};

/** Fade + rise when the element enters the viewport. */
export function Reveal({ children, className = "", delay = 0, as: Tag = "div", id }: RevealProps) {
  const { ref, visible } = useRevealed<HTMLElement>();
  return (
    <Tag
      id={id}
      ref={ref}
      className={`reveal ${visible ? "is-visible" : ""} ${className}`.trim()}
      style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}

type LinesProps = {
  lines: string[];
  className?: string;
  as?: ElementType;
  delay?: number;
  id?: string;
};

/** Heading whose lines rise out of a mask, one after another. */
export function Lines({ lines, className = "", as: Tag = "h2", delay = 0, id }: LinesProps) {
  const { ref, visible } = useRevealed<HTMLElement>(0.2);
  return (
    <Tag
      id={id}
      ref={ref}
      className={`lines ${visible ? "is-visible" : ""} ${className}`.trim()}
      style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
    >
      {lines.map((line, i) => (
        <span className="line-mask" key={i}>
          <span style={{ "--i": i } as CSSProperties}>{line}</span>
        </span>
      ))}
    </Tag>
  );
}

type ParallaxProps = {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  speed?: number;
  priority?: boolean;
};

/** Image with a subtle scroll parallax. Disabled for reduced motion. */
export function Parallax({
  src,
  alt,
  className = "",
  sizes = "100vw",
  speed = 0.07,
  priority = false,
}: ParallaxProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const inner = innerRef.current;
    if (!wrap || !inner) return;
    if (!motionAllowed()) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = wrap.getBoundingClientRect();
      const vh = window.innerHeight;
      if (rect.bottom < -120 || rect.top > vh + 120) return;
      const progress = (rect.top + rect.height / 2 - vh / 2) / (vh / 2 + rect.height / 2);
      const offset = -progress * speed * rect.height;
      inner.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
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
  }, [speed]);

  return (
    <div ref={wrapRef} className={`parallax ${className}`.trim()}>
      <div ref={innerRef} className="parallax-inner">
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} />
      </div>
    </div>
  );
}
