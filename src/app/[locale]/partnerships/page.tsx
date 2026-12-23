import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT, IMG, pathFor, type Locale } from "@/config/site";
import { getDictionary, getExtras } from "@/i18n";
import { pageMetadata } from "@/lib/seo";
import PageHero from "@/components/PageHero";
import PartnershipWizard from "@/components/PartnershipWizard";
import Interlude from "@/components/Interlude";
import { Lines, Reveal } from "@/components/Reveal";
import { Arrow } from "@/components/Icons";

type Props = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{ enquiry?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, "partnerships", "partnerships");
}

const ENQUIRY_BY_BLOCK: Record<string, string> = {
  buyers: "sourcing",
  producers: "supplier",
  development: "private_label",
};

export default async function PartnershipsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { enquiry } = await searchParams;
  const dict = getDictionary(locale);
  const x = getExtras(locale);
  const p = dict.partnerships;
  const b = x.b2b;
  const initialType = dict.form.types.some((t) => t.value === enquiry) ? enquiry! : "";

  return (
    <>
      <PageHero
        eyebrow={p.hero.eyebrow}
        titleLines={p.hero.titleLines}
        lead={p.hero.lead}
        image={IMG.village}
        alt={dict.imgAlt.village}
        index="03"
        scrollLabel={dict.common.scroll}
      >
        <div className="chips">
          {p.audience.items.map((item) => (
            <span className="chip" key={item}>
              {item}
            </span>
          ))}
        </div>
      </PageHero>

      {/* Partner with NORDVANTA — six business landing pages */}
      <section className="section theme-light theme-white partner-areas" aria-labelledby="partner-areas-title">
        <div className="container">
          <div className="split-head">
            <div>
              <Reveal>
                <p className="eyebrow">{b.eyebrow}</p>
              </Reveal>
              <Lines as="h2" id="partner-areas-title" className="h2" lines={b.titleLines} />
            </div>
            <Reveal delay={140}>
              <p className="lead">{b.lead}</p>
            </Reveal>
          </div>

          <div className="partner-area-grid">
            {b.audiences.map((area, i) => (
              <Reveal key={area.id} delay={i * 60} className="partner-area-card">
                <div className="partner-area-top">
                  <span className="partner-area-index">{area.index}</span>
                  <span className="partner-area-role">{area.role}</span>
                </div>
                <h3 className="partner-area-name">{area.name}</h3>
                <p className="partner-area-text">{area.tagline}</p>
                <Link className="btn-link" href={`${pathFor(locale, "partnerships")}${area.id}/`}>
                  {b.cardCta}
                  <Arrow />
                </Link>
              </Reveal>
            ))}
          </div>

          <Reveal delay={100}>
            <p className="disclaimer">{b.note}</p>
          </Reveal>
        </div>
      </section>

      {/* Services */}
      <section className="section theme-light theme-ivory" aria-labelledby="services-title">
        <div className="container">
          <div className="split-head">
            <div>
              <Reveal>
                <p className="eyebrow">{p.services.eyebrow}</p>
              </Reveal>
              <Lines as="h2" id="services-title" className="h2" lines={p.services.titleLines} />
            </div>
            <Reveal delay={140}>
              <p className="lead">{p.services.lead}</p>
            </Reveal>
          </div>

          <div className="service-grid service-grid-wide">
            {p.services.items.map((item, i) => (
              <Reveal key={item.index} delay={i * 70} className="service-card service-card-bordered">
                <span className="service-index">{item.index}</span>
                <h3 className="service-title">{item.title}</h3>
                <p className="service-text">{item.text}</p>
                <span className="service-note">{item.note}</span>
              </Reveal>
            ))}
          </div>

          <Reveal delay={120}>
            <p className="disclaimer">{p.services.note}</p>
          </Reveal>
        </div>
      </section>

      {/* Partner blocks */}
      <section className="section theme-light theme-white">
        <div className="container">
          {p.blocks.map((block) => (
            <section
              key={block.id}
              id={block.id}
              className="partner-block"
              aria-labelledby={`${block.id}-title`}
            >
              <div className="partner-rail">
                <Reveal>
                  <p className="index-mark">{block.index}</p>
                </Reveal>
                <Reveal delay={60}>
                  <p className="eyebrow">{block.eyebrow}</p>
                </Reveal>
                <Lines
                  as="h2"
                  id={`${block.id}-title`}
                  className="world-name"
                  lines={[block.title]}
                  delay={90}
                />
              </div>

              <div className="partner-body">
                {block.body.map((text, i) => (
                  <Reveal key={i} delay={i * 80}>
                    <p className="body-copy">{text}</p>
                  </Reveal>
                ))}

                <div className="partner-points">
                  {block.points.map((point, i) => (
                    <Reveal key={point.title} delay={i * 80}>
                      <h3 className="own-point-title">{point.title}</h3>
                      <p className="own-point-text">{point.text}</p>
                    </Reveal>
                  ))}
                </div>

                <Reveal delay={160}>
                  <Link
                    href={`${pathFor(locale, "partnerships")}?enquiry=${ENQUIRY_BY_BLOCK[block.id] ?? "general"}#enquiry`}
                    className="btn btn-navy"
                  >
                    {block.cta}
                    <Arrow />
                  </Link>
                </Reveal>
              </div>
            </section>
          ))}
        </div>
      </section>

      {/* Beyond water */}
      <Interlude
        eyebrow={dict.home.surface.eyebrow}
        titleLines={[dict.home.surface.bridgeLabel]}
        body={dict.home.surface.bridgeText}
        image={IMG.fjord}
        alt={dict.imgAlt.fjord}
      />

      {/* Process timeline — how to work with us */}
      <section className="section theme-navy" aria-labelledby="process-title">
        <div className="container">
          <div className="split-head">
            <div>
              <Reveal>
                <p className="eyebrow">{x.timeline.eyebrow}</p>
              </Reveal>
              <Lines
                as="h2"
                id="process-title"
                className="h2"
                lines={x.timeline.titleLines}
              />
            </div>
            <Reveal delay={140}>
              <p className="timeline-lead">{x.timeline.lead}</p>
            </Reveal>
          </div>

          <ol className="timeline">
            {x.timeline.steps.map((step, i) => (
              <li key={step.num} className="timeline-step">
                <Reveal delay={i * 70}>
                  <span className="timeline-dot" aria-hidden="true" />
                  <span className="timeline-num">{step.num}</span>
                  <h3 className="timeline-title">{step.title}</h3>
                  <p className="timeline-text">{step.text}</p>
                </Reveal>
              </li>
            ))}
          </ol>

          <Reveal delay={120}>
            <p className="timeline-note">{x.timeline.note}</p>
            <Link className="timeline-cta" href="#enquiry">
              {x.timeline.cta}
              <Arrow />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Enquiry form */}
      <section className="section theme-light theme-ivory" id="enquiry">
        <div className="container">
          <div className="contact-grid">
            <div>
              <Reveal>
                <p className="eyebrow">{x.wizard.eyebrow}</p>
              </Reveal>
              <Lines as="h2" className="h2" lines={x.wizard.titleLines} />
              <Reveal delay={120}>
                <p className="body-copy" style={{ marginTop: "1.4rem" }}>
                  {x.wizard.lead}
                </p>
              </Reveal>
              <Reveal delay={180}>
                <div className="detail-row" style={{ marginTop: "2.2rem" }}>
                  <span className="detail-label">{x.wizard.directLabel}</span>
                  <span className="detail-value">
                    {CONTACT.email ? (
                      <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
                    ) : (
                      <span className="detail-tbc">{dict.common.toBeConfirmed}</span>
                    )}
                  </span>
                </div>
              </Reveal>
              <Reveal delay={200}>
                <div className="downloads">
                  <a className="btn-link" href="/downloads/nordvanta-partner-brief.pdf" download>
                    {p.downloads.brief}
                    <Arrow />
                  </a>
                  <a className="btn-link" href="/downloads/nordvanta-brand-assets.zip" download>
                    {p.downloads.assets}
                    <Arrow />
                  </a>
                </div>
                <p className="downloads-note">{p.downloads.note}</p>
              </Reveal>
            </div>
            <Reveal delay={100}>
              <PartnershipWizard dict={dict} extras={x} locale={locale} defaultType={initialType} />
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
