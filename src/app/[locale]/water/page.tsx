import type { Metadata } from "next";
import Link from "next/link";
import { IMG, pathFor, type Locale } from "@/config/site";
import { getDictionary, getExtras } from "@/i18n";
import { pageMetadata } from "@/lib/seo";
import PageHero from "@/components/PageHero";
import Bottle3D from "@/components/Bottle3D";
import SurfaceCanvas from "@/components/SurfaceCanvas";
import OriginStory from "@/components/OriginStory";
import { Lines, Parallax, Reveal } from "@/components/Reveal";
import { MediaImage } from "@/components/Media";
import { Arrow } from "@/components/Icons";

type Props = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, "water", "water");
}

export default async function WaterPage({ params }: Props) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  const x = getExtras(locale);
  const w = dict.water;

  return (
    <>
      <PageHero
        eyebrow={w.hero.eyebrow}
        titleLines={w.hero.titleLines}
        lead={w.hero.lead}
        image={IMG.fjord}
        alt={dict.imgAlt.fjord}
        index="01"
        scrollLabel={dict.common.scroll}
      >
        <div className="chips">
          <span className="chip chip-accent">{w.hero.badge}</span>
        </div>
      </PageHero>

      {/* Concept showcase */}
      <section className="section theme-dark water-showcase" aria-labelledby="water-concept-title">
        <div className="container flagship-grid">
          <div className="flagship-copy">
            <Reveal>
              <p className="eyebrow">{w.showcase.eyebrow}</p>
            </Reveal>
            <Lines as="h2" id="water-concept-title" className="h2" lines={w.showcase.titleLines} />
            {w.showcase.body.map((text, i) => (
              <Reveal key={i} delay={90 + i * 90}>
                <p className="body-copy" style={{ marginTop: "1.4rem" }}>
                  {text}
                </p>
              </Reveal>
            ))}

            <Reveal delay={180}>
              <div className="spec-list">
                {w.showcase.details.map((detail) => (
                  <div className="spec-row" key={detail.label}>
                    <span>{detail.label}</span>
                    <strong>{detail.value}</strong>
                  </div>
                ))}
              </div>
            </Reveal>

            <Reveal delay={220}>
              <p className="concept-note">{w.showcase.conceptNote}</p>
            </Reveal>
          </div>

          <Reveal delay={120} className="flagship-stage">
            <Bottle3D
              alt={dict.imgAlt.bottle}
              labels={{
                hint: w.showcase.hint,
                loading: w.showcase.loading,
                fallback: w.showcase.fallback,
                conceptNote: w.showcase.conceptNote,
              }}
              views={dict.studio}
              lights={x.studioLights}
            />
          </Reveal>
        </div>
      </section>

      {/* THE ORIGIN — documentary chapter scroll */}
      <OriginStory origin={x.origin} />

      {/* A moment of water */}
      <section className="water-moment" aria-labelledby="water-moment-title">
        <SurfaceCanvas />
        <div className="container water-moment-inner">
          <Reveal>
            <p className="eyebrow">{w.moment.eyebrow}</p>
          </Reveal>
          <Lines as="h2" id="water-moment-title" className="h2" lines={w.moment.titleLines} delay={80} />
          <Reveal delay={170}>
            <p className="water-moment-text">{w.moment.body}</p>
          </Reveal>
          <Reveal delay={230}>
            <p className="water-moment-note">{w.moment.note}</p>
          </Reveal>
          <span className="water-moment-rule" aria-hidden="true" />
        </div>
        <span className="surface-caption" aria-hidden="true">
          {w.moment.caption}
        </span>
      </section>

      {/* Intended origin */}
      <section className="section theme-light theme-ivory" aria-labelledby="water-origin-title">
        <div className="container">
          <div className="editorial">
            <div className="editorial-copy">
              <Reveal>
                <p className="eyebrow">{w.origin.eyebrow}</p>
              </Reveal>
              <Lines as="h2" id="water-origin-title" className="h2" lines={w.origin.titleLines} />
              {w.origin.body.map((text, i) => (
                <Reveal key={i} delay={i * 90}>
                  <p className="body-copy">{text}</p>
                </Reveal>
              ))}
              <Reveal delay={140}>
                <div className="facts">
                  {w.origin.facts.map((fact) => (
                    <div key={fact.label} className="fact">
                      <p className="fact-label">{fact.label}</p>
                      <p className="fact-value">{fact.value}</p>
                    </div>
                  ))}
                </div>
              </Reveal>
              <Reveal delay={180}>
                <p className="disclaimer">{w.origin.note}</p>
              </Reveal>
            </div>
            <div className="editorial-media">
              <Reveal>
                <Parallax
                  src={IMG.fjord}
                  alt={dict.imgAlt.fjord}
                  className="ratio-4-5"
                  sizes="(max-width: 980px) 100vw, 45vw"
                />
              </Reveal>
              <p className="caption">{w.origin.imageCaption}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Sourcing & development vision */}
      <section className="section theme-light theme-white" aria-labelledby="water-vision-title">
        <div className="container">
          <div className="split-head">
            <div>
              <Reveal>
                <p className="eyebrow">{w.vision.eyebrow}</p>
              </Reveal>
              <Lines as="h2" id="water-vision-title" className="h2" lines={w.vision.titleLines} />
            </div>
            <Reveal delay={140}>
              {w.vision.body.map((text, i) => (
                <p className="body-copy" key={i}>
                  {text}
                </p>
              ))}
            </Reveal>
          </div>

          <div className="vision-grid">
            {w.vision.points.map((point, i) => (
              <Reveal key={point.title} delay={i * 80} className="vision-card">
                <span className="vision-index">0{i + 1}</span>
                <h3 className="vision-title">{point.title}</h3>
                <p className="vision-text">{point.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Water partnerships */}
      <section className="section theme-navy water-partners" aria-labelledby="water-partners-title">
        <div className="container">
          <div className="split-head">
            <div>
              <Reveal>
                <p className="eyebrow">{w.partners.eyebrow}</p>
              </Reveal>
              <Lines
                as="h2"
                id="water-partners-title"
                className="h2"
                lines={w.partners.titleLines}
              />
            </div>
            <Reveal delay={140}>
              <p className="lead">{w.partners.body}</p>
            </Reveal>
          </div>

          <div className="audience-grid">
            {w.partners.audiences.map((item, i) => (
              <Reveal key={item.title} delay={i * 80} className="audience-card">
                <h3 className="audience-title">{item.title}</h3>
                <p className="audience-text">{item.text}</p>
              </Reveal>
            ))}
          </div>

          <Reveal delay={160}>
            <div className="actions-row">
              <Link
                className="btn btn-champagne"
                href={`${pathFor(locale, "partnerships")}?enquiry=water#enquiry`}
              >
                {w.partners.cta}
                <Arrow />
              </Link>
              <Link className="btn-link" href={`${pathFor(locale, "products")}#water`}>
                {w.partners.ctaSecondary}
                <Arrow />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
