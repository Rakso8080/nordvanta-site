"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { IMG, type ImageKey } from "@/config/site";
import type { Dictionary } from "@/i18n";
import { Lines, Reveal } from "./Reveal";
import StoryWorld from "./StoryWorld";

const STEP_IMAGES: (ImageKey | null)[] = ["hero", "forest", "fjord", "bottle", null, null];

/** Scene kinds by position: four images, the philosophy gradient, the world map. */
const STEP_KINDS = ["image", "image", "image", "image", "brand", "world"] as const;

const stepKind = (i: number): "image" | "brand" | "world" =>
  STEP_KINDS[i % STEP_KINDS.length];

type StoryDict = Dictionary["story"];
type MapDict = Dictionary["home"]["reach"]["map"];

/**
 * Mountain-to-water scroll story.
 * Without JavaScript or with reduced motion, the story renders as a calm
 * editorial chapter list. With motion allowed it becomes a pinned cinematic
 * sequence driven by GSAP ScrollTrigger.
 */
export default function ScrollStory({ story, map }: { story: StoryDict; map: MapDict }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [enhanced, setEnhanced] = useState(false);

  useEffect(() => {
    let mq: MediaQueryList | null = null;
    try {
      mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    } catch {
      mq = null;
    }
    const decide = () => setEnhanced(!mq?.matches);
    decide();
    mq?.addEventListener?.("change", decide);
    return () => mq?.removeEventListener?.("change", decide);
  }, []);

  useEffect(() => {
    if (!enhanced) return;
    const root = rootRef.current;
    if (!root) return;

    let cancelled = false;
    let cleanup: (() => void) | null = null;

    const boot = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const ctx = gsap.context(() => {
        const slides = gsap.utils.toArray<HTMLElement>(".story-slide", root);
        const copies = gsap.utils.toArray<HTMLElement>(".story-copy", root);
        const dots = gsap.utils.toArray<HTMLElement>("[data-dot]", root);
        const arcs = gsap.utils.toArray<SVGPathElement>(".sworld-arc", root);
        const brand = root.querySelector<HTMLElement>("[data-brand]");
        const progress = root.querySelector<HTMLElement>("[data-progress]");
        const count = root.querySelector<HTMLElement>("[data-count]");
        const n = copies.length;
        if (!n) return;

        gsap.set(slides, {
          autoAlpha: 0,
          scale: 1.12,
          clipPath: "inset(9% 7% 9% 7% round 28px)",
        });
        gsap.set(copies, { autoAlpha: 0, y: 34, filter: "blur(8px)" });
        gsap.set(dots, { opacity: 0.38 });
        if (arcs.length) gsap.set(arcs, { strokeDashoffset: 100 });
        if (brand) gsap.set(brand, { autoAlpha: 0, y: 22, filter: "blur(6px)" });

        const tl = gsap.timeline({ defaults: { ease: "none" } });

        if (progress) {
          tl.fromTo(progress, { scaleX: 0 }, { scaleX: 1, duration: n, ease: "none" }, 0);
        }

        copies.forEach((_, i) => {
          const slide = slides[Math.min(i, slides.length - 1)];
          if (i === 0) {
            gsap.set(slide, {
              autoAlpha: 1,
              scale: 1.08,
              clipPath: "inset(0% 0% 0% 0% round 0px)",
            });
            gsap.set(copies[0], { autoAlpha: 1, y: 0, filter: "blur(0px)" });
            tl.to(slide, { scale: 1.0, duration: 1.2, ease: "none" }, 0);
            tl.to(
              copies[0],
              { autoAlpha: 0, y: -24, filter: "blur(8px)", duration: 0.22, ease: "power1.in" },
              0.78,
            );
            tl.set(dots[0], { opacity: 1 }, 0);
          } else {
            tl.to(dots[i - 1], { opacity: 0.38, duration: 0.2 }, i - 0.2);
            tl.to(dots[i], { opacity: 1, duration: 0.2 }, i - 0.1);
            /* Each scene opens like a pane of glass: the frame widens while the
               picture settles. Softer than a plain fade and fully scroll-linked. */
            tl.fromTo(
              slide,
              { autoAlpha: 0, scale: 1.1, clipPath: "inset(10% 7% 10% 7% round 32px)" },
              {
                autoAlpha: 1,
                scale: 1.06,
                clipPath: "inset(0% 0% 0% 0% round 0px)",
                duration: 0.5,
                ease: "power2.out",
              },
              i - 0.16,
            );
            tl.to(slide, { scale: 1.0, duration: 1.05, ease: "none" }, i + 0.24);
            tl.to(slides[Math.min(i - 1, slides.length - 1)], { autoAlpha: 0, duration: 0.34, ease: "power1.in" }, i - 0.16);
            tl.fromTo(
              copies[i],
              { autoAlpha: 0, y: 34, filter: "blur(10px)" },
              { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 0.4, ease: "power2.out" },
              i - 0.02,
            );
            if (i < n - 1) {
              tl.to(
                copies[i],
                { autoAlpha: 0, y: -24, filter: "blur(8px)", duration: 0.22, ease: "power1.in" },
                i + 0.78,
              );
            }
          }
        });

        if (brand) {
          tl.to(
            brand,
            { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 0.4, ease: "power2.out" },
            n - 0.72,
          );
        }

        /* Draw the routes as the world scene arrives, inside the story length. */
        if (arcs.length) {
          tl.to(
            arcs,
            { strokeDashoffset: 0, duration: 0.65, stagger: 0.12, ease: "power1.inOut" },
            n - 1.05,
          );
        }

        const setCount = () => {
          if (!count) return;
          const idx = Math.min(n - 1, Math.max(0, Math.floor(tl.progress() * n + 0.0001)));
          count.textContent = String(idx + 1).padStart(2, "0");
        };

        const getDistance = () => {
          const mobile = window.innerWidth <= 680;
          return window.innerHeight * (n - 1) * (mobile ? 0.82 : 0.95) + window.innerHeight * 0.35;
        };

        ScrollTrigger.create({
          trigger: root,
          start: "top top",
          end: () => `+=${getDistance()}`,
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          scrub: 0.6,
          animation: tl,
          invalidateOnRefresh: true,
          onUpdate: setCount,
          onRefresh: setCount,
        });

        setCount();
      }, rootRef);

      cleanup = () => ctx.revert();
    };

    const fail = () => {
      /* if GSAP fails to load, fall back to the static list */
      if (!cancelled) setEnhanced(false);
    };

    /* Load GSAP and ScrollTrigger only when the story nears the viewport. */
    let io: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(
        (entries) => {
          if (!entries[0]?.isIntersecting) return;
          io?.disconnect();
          io = null;
          void boot().catch(fail);
        },
        { rootMargin: "600px 0px" },
      );
      io.observe(root);
    } else {
      void boot().catch(fail);
    }

    return () => {
      cancelled = true;
      io?.disconnect();
      cleanup?.();
    };
  }, [enhanced]);

  /* ---------- Static / reduced-motion version ---------- */
  if (!enhanced) {
    return (
      <section className="section story-static theme-dark" aria-labelledby="story-title">
        <div className="container">
          <Reveal>
            <p className="eyebrow">{story.eyebrow}</p>
          </Reveal>
          <Lines as="h2" id="story-title" className="h2" lines={story.titleLines} />
          <div className="story-chapters">
            {story.steps.map((step, i) => {
              const key = STEP_IMAGES[i % STEP_IMAGES.length];
              const kind = stepKind(i);
              return (
                <article className="story-chapter" key={step.index}>
                  <div className="story-chapter-media">
                    {kind === "image" && key ? (
                      <div className="media ratio-16-9">
                        <Image
                          src={IMG[key]}
                          alt=""
                          fill
                          sizes="(max-width: 980px) 100vw, 60vw"
                        />
                      </div>
                    ) : null}
                    {kind === "brand" ? (
                      <div className="story-chapter-brand" aria-hidden="true">
                        NORDVANTA
                      </div>
                    ) : null}
                    {kind === "world" ? (
                      <div className="media ratio-16-9 story-world-media">
                        <StoryWorld map={map} />
                      </div>
                    ) : null}
                  </div>
                  <div className="story-chapter-copy">
                    <p className="story-kicker">
                      {step.index} — {step.kicker}
                    </p>
                    <h3 className="story-chapter-title">{step.title}</h3>
                    <p className="body-copy">{step.text}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  /* ---------- Cinematic pinned version ---------- */
  return (
    <section ref={rootRef} className="story-pin" aria-label={story.eyebrow}>
      <div className="story-stage">
        <div className="story-bg" aria-hidden="true">
          {story.steps.map((step, i) => {
            const key = STEP_IMAGES[i % STEP_IMAGES.length];
            const kind = stepKind(i);
            return (
              <div className={`story-slide is-${kind}`} key={step.index}>
                {kind === "image" && key ? (
                  <Image src={IMG[key]} alt="" fill sizes="100vw" />
                ) : null}
                {kind === "world" ? <StoryWorld map={map} /> : null}
              </div>
            );
          })}
          <div className="story-shade" />
        </div>

        <div className="container story-ui">
          <div className="story-top">
            <p className="eyebrow">{story.eyebrow}</p>
            <p className="story-count" aria-hidden="true">
              <span data-count>01</span> / {String(story.steps.length).padStart(2, "0")}
            </p>
          </div>

          <div className="story-copies">
            {story.steps.map((step) => (
              <div className="story-copy" key={step.index}>
                <p className="story-kicker">
                  {step.index} — {step.kicker}
                </p>
                <h2 className="story-title">{step.title}</h2>
                <p className="story-text">{step.text}</p>
              </div>
            ))}
          </div>

          <div className="story-brand" data-brand>
            <span className="story-brand-name">NORDVANTA</span>
            <span className="story-brand-rule" aria-hidden="true" />
          </div>

          <div className="story-rail" aria-hidden="true">
            <div className="story-dots">
              {story.steps.map((step) => (
                <span data-dot key={step.index}>
                  {step.index}
                </span>
              ))}
            </div>
            <div className="story-progress">
              <i data-progress />
            </div>
            <p className="story-hint">{story.hint}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
