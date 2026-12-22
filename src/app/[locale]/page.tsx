import type { Metadata } from "next";
import Link from "next/link";
import { IMG, SITE_URL, pathFor, type Locale } from "@/config/site";
import { getDictionary, getExtras } from "@/i18n";
import { pageMetadata } from "@/lib/seo";
import Hero from "@/components/Hero";
import Bottle3D from "@/components/Bottle3D";
import ScrollStory from "@/components/ScrollStory";
import Globe from "@/components/Globe";
import OpeningScene from "@/components/OpeningScene";
import Droplet3D from "@/components/Droplet3D";
import SurfaceCanvas from "@/components/SurfaceCanvas";
import CtaBand from "@/components/CtaBand";
import { Lines, Reveal } from "@/components/Reveal";
import { MediaImage } from "@/components/Media";
import { Arrow } from "@/components/Icons";

type Props = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, "", "home");
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  const x = getExtras(locale);
  const h = dict.home;
  const hWater = h.water;
  const hDrop = h.drop;
  const hSurface = h.surface;

  const categoryMedia = [
    { src: IMG.bottle, alt: dict.imgAlt.bottle },
    { src: IMG.chocolate, alt: dict.imgAlt.chocolate },
    { src: IMG.design, alt: dict.imgAlt.design },
    { src: IMG.wool, alt: dict.imgAlt.wool },
    { src: IMG.heritage, alt: dict.imgAlt.heritage },
    { src: IMG.fjord, alt: dict.imgAlt.fjord },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "NORDVANTA",
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/icon.svg`,
    description: dict.meta.home.description,
    foundingLocation: { "@type": "Country", name: "Norway" },
    slogan: "Norwegian Origin. Global Appeal.",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <OpeningScene intro={dict.intro} />

      <Hero locale={locale} dict={dict} />

      {/* The idea: gateway to Norway */}
      <section className="section theme-light theme-ivory gateway-band" aria-labelledby="gateway-title">
        <div className="container">
          <Reveal>
            <p className="eyebrow">{x.gateway.eyebrow}</p>
          </Reveal>
          <Lines as="h2" id="gateway-title" className="h2 gateway-line" lines={[x.gateway.line]} />
          <Reveal delay={120}>
            <p className="lead gateway-text">{x.gateway.text}</p>
          </Reveal>
          <div className="gateway-items">
            {x.gateway.items.map((item, i) => (
              <Reveal key={item.title} delay={i * 80} className="gateway-item">
                <span className="gateway-index">0{i + 1}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </Reveal>
            ))}
          </div>
          <Reveal delay={120}>
            <p className="disclaimer">{x.gateway.note}</p>
          </Reveal>
        </div>
      </section>

      {/* Flagship water experience */}
      <section className="section theme-dark water-feature" id="flagship" aria-labelledby="flagship-title">
        <div className="container flagship-grid">
          <div className="flagship-copy">
            <Reveal>
              <p className="eyebrow">{hWater.eyebrow}</p>
            </Reveal>
            <Reveal delay={70}>
              <span className="badge">{hWater.badge}</span>
            </Reveal>
            <Lines as="h2" id="flagship-title" className="h2" lines={hWater.titleLines} delay={100} />
            <Reveal delay={160}>
              <p className="lead">{hWater.body}</p>
            </Reveal>

            <Reveal delay={220}>
              <div className="spec-list">
                <div className="spec-row">
                  <span>{hWater.originLabel}</span>
                  <strong>{hWater.originValue}</strong>
                </div>
                <div className="spec-row">
                  <span>{hWater.statusLabel}</span>
                  <strong>{hWater.statusValue}</strong>
                </div>
              </div>
            </Reveal>

            <div className="flagship-points">
              {hWater.points.map((point, i) => (
                <Reveal key={point.title} delay={i * 80} className="flagship-point">
                  <h3>{point.title}</h3>
                  <p>{point.text}</p>
                </Reveal>
              ))}
            </div>

            <Reveal delay={220}>
              <Link className="btn btn-champagne" href={pathFor(locale, "water")}>
                {hWater.cta}
                <Arrow />
              </Link>
            </Reveal>
          </div>

          <Reveal delay={120} className="flagship-stage">
            <Bottle3D
              alt={dict.imgAlt.bottle}
              labels={{
                hint: hWater.hint,
                loading: hWater.loading,
                fallback: hWater.fallback,
                conceptNote: hWater.conceptNote,
              }}
              views={dict.studio}
              lights={x.studioLights}
            />
          </Reveal>
        </div>
      </section>

      {/* The Drop — 3D water droplet */}
      <section className="section drop-section" id="drop" aria-labelledby="drop-title">
        <div className="container drop-grid">
          <div className="drop-copy">
            <Reveal>
              <p className="eyebrow">{hDrop.eyebrow}</p>
            </Reveal>
            <Lines as="h2" id="drop-title" className="h2" lines={hDrop.titleLines} />
            <Reveal delay={140}>
              <p className="lead">{hDrop.text}</p>
            </Reveal>
            <Reveal delay={190}>
              <p className="drop-note">{hDrop.note}</p>
            </Reveal>
            <Reveal delay={240}>
              <Link className="btn btn-champagne" href={pathFor(locale, "water")}>
                {hDrop.cta}
                <Arrow />
              </Link>
            </Reveal>
          </div>

          <Reveal delay={120} className="drop-visual">
            <Droplet3D
              ariaLabel={hDrop.fallback}
              labels={{ hint: hDrop.hint, loading: hDrop.loading, fallback: hDrop.fallback }}
            />
          </Reveal>
        </div>
      </section>

      {/* Mountain-to-water scroll story */}
      <ScrollStory story={dict.story} map={h.reach.map} />

      {/* Water surface: from water to the export mission */}
      <section className="section surface-section" aria-labelledby="surface-title">
        <SurfaceCanvas />
        <div className="container surface-inner">
          <div className="surface-quote">
            <Reveal>
              <p className="eyebrow">{hSurface.eyebrow}</p>
            </Reveal>
            <Lines as="h2" id="surface-title" className="h2" lines={hSurface.titleLines} />
            <Reveal delay={150}>
              <p className="surface-note">{hSurface.note}</p>
            </Reveal>
          </div>

          <div className="surface-bridge">
            <div className="surface-bridge-copy">
              <Reveal>
                <p className="surface-bridge-label">{hSurface.bridgeLabel}</p>
              </Reveal>
              <Reveal delay={100}>
                <p className="surface-bridge-text">{hSurface.bridgeText}</p>
              </Reveal>
            </div>
            <Reveal delay={160}>
              <Link className="btn btn-champagne" href={pathFor(locale, "partnerships")}>
                {hSurface.cta}
                <Arrow />
              </Link>
            </Reveal>
          </div>
        </div>
        <span className="surface-caption" aria-hidden="true">
          {hSurface.caption}
        </span>
      </section>

      {/* Export mission */}
      <section className="section theme-light theme-ivory" aria-labelledby="mission-title">
        <div className="container">
          <div className="split-head">
            <div>
              <Reveal>
                <p className="eyebrow">{h.mission.eyebrow}</p>
              </Reveal>
              <Lines as="h2" id="mission-title" className="h2" lines={h.mission.titleLines} />
            </div>
            <Reveal delay={140}>
              <p className="lead">{h.mission.lead}</p>
            </Reveal>
          </div>

          <Reveal delay={160}>
            <p className="body-copy mission-body">{h.mission.body}</p>
          </Reveal>

          <div className="service-grid">
            {h.mission.services.map((service, i) => (
              <Reveal key={service.index} delay={i * 80} className="service-card">
                <span className="service-index">{service.index}</span>
                <h3 className="service-title">{service.title}</h3>
                <p className="service-text">{service.text}</p>
              </Reveal>
            ))}
          </div>

          <Reveal delay={140}>
            <div className="actions-row">
              <Link className="btn btn-navy" href={pathFor(locale, "partnerships")}>
                {h.mission.cta}
                <Arrow />
              </Link>
              <Link className="btn-link" href={pathFor(locale, "products")}>
                {h.mission.ctaSecondary}
                <Arrow />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Product categories */}
      <section className="section theme-light theme-white" id="products" aria-labelledby="products-title">
        <div className="container">
          <div className="split-head">
            <div>
              <Reveal>
                <p className="eyebrow">{h.products.eyebrow}</p>
              </Reveal>
              <Lines as="h2" id="products-title" className="h2" lines={h.products.titleLines} />
            </div>
            <Reveal delay={140}>
              <p className="lead">{h.products.lead}</p>
            </Reveal>
          </div>

          <div className="cat-list">
            {h.products.categories.map((cat, i) => {
              const media = categoryMedia[i];
              return (
                <article
                  key={cat.id}
                  className={`cat-row ${i % 2 === 1 ? "is-reversed" : ""} ${cat.id === "water" ? "is-flagship" : ""}`.trim()}
                >
                  <div className="cat-media">
                    <Reveal>
                      <MediaImage
                        src={media.src}
                        alt={media.alt}
                        ratio={cat.id === "water" ? "3-4" : "4-3"}
                        sizes="(max-width: 980px) 100vw, 52vw"
                        zoom
                      />
                    </Reveal>
                  </div>
                  <div className="cat-copy">
                    <Reveal>
                      <p className="world-index">{cat.index}</p>
                    </Reveal>
                    <Reveal delay={60}>
                      <p className="world-tag">{cat.tag}</p>
                    </Reveal>
                    <Lines as="h3" className="world-name" lines={[cat.name]} delay={90} />
                    <Reveal delay={150}>
                      <p className="world-text">{cat.text}</p>
                    </Reveal>
                    <Reveal delay={210}>
                      <Link
                        className="btn-link"
                        href={`${pathFor(locale, "products")}#${cat.id}`}
                      >
                        {h.products.link}
                        <Arrow />
                      </Link>
                    </Reveal>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* From Norway to the world */}
      <section className="section theme-dark reach" aria-labelledby="reach-title">
        <div className="container">
          <div className="split-head">
            <div>
              <Reveal>
                <p className="eyebrow">{h.reach.eyebrow}</p>
              </Reveal>
              <Lines as="h2" id="reach-title" className="h2" lines={h.reach.titleLines} />
            </div>
            <Reveal delay={140}>
              <p className="lead">{h.reach.body}</p>
            </Reveal>
          </div>

          <div className="reach-grid">
            <div className="reach-copy">
              <Reveal>
                <p className="disclaimer">{h.reach.disclaimer}</p>
              </Reveal>
              <Reveal delay={100}>
                <Link className="btn btn-champagne" href={pathFor(locale, "partnerships")}>
                  {h.reach.cta}
                  <Arrow />
                </Link>
              </Reveal>
            </div>
            <Reveal delay={140} className="map-card theme-dark">
              <Globe map={h.reach.map} labels={x.globe} />
            </Reveal>
          </div>
        </div>
      </section>

      <CtaBand locale={locale} dict={dict} />
    </>
  );
}
