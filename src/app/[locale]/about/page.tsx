import type { Metadata } from "next";
import Link from "next/link";
import { IMG, pathFor, type Locale } from "@/config/site";
import { getDictionary, getExtras } from "@/i18n";
import { pageMetadata } from "@/lib/seo";
import PageHero from "@/components/PageHero";
import CtaBand from "@/components/CtaBand";
import MarketMap from "@/components/MarketMap";
import QualityOrigin from "@/components/QualityOrigin";
import { Lines, Parallax, Reveal } from "@/components/Reveal";
import { MediaImage } from "@/components/Media";
import { Arrow } from "@/components/Icons";

type Props = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, "about", "about");
}

export default async function AboutPage({ params }: Props) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  const x = getExtras(locale);
  const a = dict.about;

  return (
    <>
      <PageHero
        eyebrow={a.hero.eyebrow}
        titleLines={a.hero.titleLines}
        lead={a.hero.lead}
        image={IMG.aurora}
        alt={dict.imgAlt.aurora}
        index="04"
        scrollLabel={dict.common.scroll}
      />

      {/* Who we are */}
      <section className="section theme-light theme-ivory">
        <div className="container">
          <div className="editorial">
            <div className="editorial-copy">
              <Reveal>
                <p className="eyebrow">{a.intro.eyebrow}</p>
              </Reveal>
              <Lines as="h2" className="h2" lines={a.intro.titleLines} />
              {a.intro.body.map((text, i) => (
                <Reveal key={i} delay={i * 90}>
                  <p className="body-copy">{text}</p>
                </Reveal>
              ))}
            </div>
            <div className="editorial-media">
              <Reveal>
                <MediaImage
                  src={IMG.fjord}
                  alt={dict.imgAlt.fjord}
                  ratio="4-5"
                  sizes="(max-width: 980px) 100vw, 45vw"
                />
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="section theme-dark">
        <div className="container">
          <div className="split-head">
            <div>
              <Reveal>
                <p className="eyebrow">{a.mission.eyebrow}</p>
              </Reveal>
              <Lines as="h2" className="h2" lines={a.mission.titleLines} />
            </div>
            <Reveal delay={140}>
              {a.mission.body.map((text, i) => (
                <p className="body-copy" key={i}>
                  {text}
                </p>
              ))}
            </Reveal>
          </div>
          <div className="pillars pillars-3">
            {a.mission.points.map((point, i) => (
              <Reveal key={point.title} delay={i * 90} className="pillar">
                <span className="pillar-index">0{i + 1}</span>
                <h3 className="pillar-title">{point.title}</h3>
                <p className="pillar-text">{point.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Norwegian foundation */}
      <section className="section theme-light theme-ivory">
        <div className="container">
          <div className="editorial is-reversed">
            <div className="editorial-copy">
              <Reveal>
                <p className="eyebrow">{a.foundation.eyebrow}</p>
              </Reveal>
              <Lines as="h2" className="h2" lines={a.foundation.titleLines} />
              {a.foundation.body.map((text, i) => (
                <Reveal key={i} delay={i * 90}>
                  <p className="body-copy">{text}</p>
                </Reveal>
              ))}
              <Reveal delay={180}>
                <div className="facts">
                  {a.foundation.facts.map((fact) => (
                    <div key={fact.label} className="fact">
                      <p className="fact-label">{fact.label}</p>
                      <p className="fact-value">{fact.value}</p>
                    </div>
                  ))}
                </div>
              </Reveal>
            </div>
            <div className="editorial-media">
              <Reveal>
                <Parallax
                  src={IMG.craft}
                  alt={dict.imgAlt.craft}
                  className="ratio-4-5"
                  sizes="(max-width: 980px) 100vw, 45vw"
                />
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* Approach */}
      <section className="section theme-light theme-white">
        <div className="container">
          <div className="editorial">
            <div className="editorial-copy">
              <Reveal>
                <p className="eyebrow">{a.approach.eyebrow}</p>
              </Reveal>
              <Lines as="h2" className="h2" lines={a.approach.titleLines} />
              <div className="points">
                {a.approach.points.map((point, i) => (
                  <Reveal key={point.title} delay={i * 90} className="point">
                    <span className="point-index">0{i + 1}</span>
                    <div>
                      <h3 className="point-title">{point.title}</h3>
                      <p className="point-text">{point.text}</p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
            <div className="editorial-media">
              <Reveal>
                <MediaImage
                  src={IMG.design}
                  alt={dict.imgAlt.design}
                  ratio="4-5"
                  sizes="(max-width: 980px) 100vw, 45vw"
                />
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* Water ambition */}
      <section className="section theme-navy">
        <div className="container">
          <div className="editorial is-reversed">
            <div className="editorial-copy">
              <Reveal>
                <span className="badge">{a.water.badge}</span>
              </Reveal>
              <Reveal>
                <p className="eyebrow">{a.water.eyebrow}</p>
              </Reveal>
              <Lines as="h2" className="h2" lines={a.water.titleLines} />
              {a.water.body.map((text, i) => (
                <Reveal key={i} delay={i * 90}>
                  <p className="body-copy">{text}</p>
                </Reveal>
              ))}
              <Reveal delay={180}>
                <Link className="btn btn-champagne" href={pathFor(locale, "water")}>
                  {a.water.cta}
                  <Arrow />
                </Link>
              </Reveal>
            </div>
            <div className="editorial-media">
              <Reveal>
                <MediaImage
                  src={IMG.bottle}
                  alt={dict.imgAlt.bottle}
                  ratio="3-4"
                  sizes="(max-width: 980px) 100vw, 45vw"
                />
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* QUALITY & ORIGIN — documentation, published only when verified */}
      <QualityOrigin quality={x.quality} />

      {/* International outlook */}
      <section className="section theme-dark">
        <div className="container">
          <div className="editorial">
            <div className="editorial-copy">
              <Reveal>
                <p className="eyebrow">{a.international.eyebrow}</p>
              </Reveal>
              <Lines as="h2" className="h2" lines={a.international.titleLines} />
              {a.international.body.map((text, i) => (
                <Reveal key={i} delay={i * 90}>
                  <p className="body-copy">{text}</p>
                </Reveal>
              ))}
              <Reveal delay={180}>
                <Link className="btn btn-champagne" href={pathFor(locale, "partnerships")}>
                  {a.international.cta}
                  <Arrow />
                </Link>
              </Reveal>
            </div>
            <div className="editorial-media">
              <Reveal delay={120} className="map-card theme-dark about-map-card">
                <MarketMap map={dict.home.reach.map} />
              </Reveal>
              <Reveal delay={160}>
                <p className="disclaimer about-map-note">{dict.home.reach.disclaimer}</p>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      <CtaBand locale={locale} dict={dict} image={IMG.workshop} alt={dict.imgAlt.workshop} />
    </>
  );
}
