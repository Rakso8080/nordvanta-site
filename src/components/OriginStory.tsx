"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { IMG, type ImageKey } from "@/config/site";
import type { Extras } from "@/i18n";
import { Lines, Reveal } from "./Reveal";

type Origin = Extras["origin"];

/**
 * "THE ORIGIN" — a documentary chapter scroll.
 * Layout is readable without JavaScript and with reduced motion: each chapter
 * shows its own image. With motion allowed, one sticky frame follows the
 * active chapter and the images crossfade.
 */
export default function OriginStory({ origin }: { origin: Origin }) {
  const [reduced, setReduced] = useState(false);
  const [compact, setCompact] = useState(false);
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLOListElement>(null);
  /* Reduced motion and small screens use the calm chapter list with inline images. */
  const isStatic = reduced || compact;

  useEffect(() => {
    let mq: MediaQueryList | null = null;
    let mqSize: MediaQueryList | null = null;
    try {
      mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mqSize = window.matchMedia("(max-width: 980px)");
    } catch {
      mq = null;
      mqSize = null;
    }
    const decide = () => {
      setReduced(Boolean(mq?.matches));
      setCompact(Boolean(mqSize?.matches));
    };
    decide();
    mq?.addEventListener?.("change", decide);
    mqSize?.addEventListener?.("change", decide);
    return () => {
      mq?.removeEventListener?.("change", decide);
      mqSize?.removeEventListener?.("change", decide);
    };
  }, []);

  useEffect(() => {
    if (isStatic) return;
    const root = listRef.current;
    if (!root || !("IntersectionObserver" in window)) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-origin-chapter]"));
    if (!items.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const index = Number((entry.target as HTMLElement).dataset.originChapter);
          if (!Number.isNaN(index)) setActive(index);
        });
      },
      { rootMargin: "-42% 0px -46% 0px", threshold: 0 },
    );
    items.forEach((item) => io.observe(item));
    return () => io.disconnect();
  }, [isStatic]);

  const chapters = origin.chapters;
  const current = chapters[Math.min(active, chapters.length - 1)] ?? chapters[0];

  return (
    <section className="section theme-dark origin-section" id="origin" aria-labelledby="origin-title">
      <div className="container">
        <div className="origin-head">
          <Reveal>
            <p className="eyebrow">{origin.eyebrow}</p>
          </Reveal>
          <Lines as="h2" id="origin-title" className="h2 origin-title" lines={origin.titleLines} />
          <Reveal delay={140}>
            <p className="lead origin-lead">{origin.lead}</p>
          </Reveal>
        </div>

        <div className={`origin-story ${isStatic ? "is-static" : ""}`.trim()}>
          {!isStatic ? (
            <div className="origin-frame-wrap">
              <div className="origin-frame" aria-hidden="true">
                {chapters.map((chapter, i) => (
                  <div
                    key={chapter.index}
                    className={`origin-frame-img ${i === active ? "is-active" : ""}`.trim()}
                  >
                    <Image
                      src={IMG[chapter.img as ImageKey] ?? IMG.fjord}
                      alt=""
                      fill
                      sizes="(max-width: 980px) 100vw, 46vw"
                    />
                  </div>
                ))}
                <div className="origin-frame-shade" />
                <div className="origin-frame-meta">
                  <span className="origin-frame-count">
                    {String(active + 1).padStart(2, "0")} / {String(chapters.length).padStart(2, "0")}
                  </span>
                  <span className="origin-frame-caption">{current.caption}</span>
                  <span className="origin-frame-progress">
                    <i style={{ width: `${((active + 1) / chapters.length) * 100}%` }} />
                  </span>
                </div>
              </div>
            </div>
          ) : null}

          <ol className="origin-chapters" ref={listRef}>
            {chapters.map((chapter, i) => (
              <li
                key={chapter.index}
                className={`origin-chapter ${i === active && !isStatic ? "is-active" : ""}`.trim()}
                data-origin-chapter={i}
              >
                {isStatic ? (
                  <div className="origin-chapter-media">
                    <Image
                      src={IMG[chapter.img as ImageKey] ?? IMG.fjord}
                      alt={chapter.caption}
                      fill
                      sizes="(max-width: 980px) 100vw, 50vw"
                    />
                  </div>
                ) : null}
                <p className="origin-kicker">
                  <span>{chapter.index}</span> {chapter.kicker}
                </p>
                <h3 className="origin-chapter-title">{chapter.title}</h3>
                <p className="origin-chapter-text">{chapter.text}</p>
                {isStatic ? <p className="origin-chapter-caption">{chapter.caption}</p> : null}
              </li>
            ))}
          </ol>
        </div>
        <p className="origin-hint" aria-hidden="true">
          {origin.hint}
        </p>

        <div className="origin-docs" aria-labelledby="origin-docs-title">
          <div className="origin-docs-head">
            <Reveal>
              <p className="eyebrow">{origin.docs.eyebrow}</p>
            </Reveal>
            <Lines
              as="h3"
              id="origin-docs-title"
              className="h3 origin-docs-title"
              lines={origin.docs.titleLines}
            />
            <Reveal delay={100}>
              <p className="body-copy">{origin.docs.lead}</p>
            </Reveal>
          </div>
          <ul className="origin-docs-list">
            {origin.docs.items.map((item, i) => (
              <Reveal as="li" key={item.label} delay={i * 50} className="origin-doc">
                <div className="origin-doc-top">
                  <h4>{item.label}</h4>
                  <span className="origin-doc-status">{origin.docs.status}</span>
                </div>
                <p>{item.text}</p>
              </Reveal>
            ))}
          </ul>
          <Reveal>
            <p className="disclaimer origin-docs-note">{origin.docs.note}</p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
