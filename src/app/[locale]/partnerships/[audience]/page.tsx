import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CONTACT, IMG, LOCALES, SITE_URL, type ImageKey, type Locale } from "@/config/site";
import { getDictionary, getExtras } from "@/i18n";
import PageHero from "@/components/PageHero";
import CtaBand from "@/components/CtaBand";
import { Lines, Reveal } from "@/components/Reveal";
import { Arrow } from "@/components/Icons";

type Props = { params: Promise<{ locale: Locale; audience: string }> };

const ENQUIRY_BY_AUDIENCE: Record<string, string> = {
  "water-distribution": "distribution",
  "hotel-hospitality": "hospitality",
  restaurant: "hospitality",
  retail: "distribution",
  "private-label": "private_label",
  "norwegian-sourcing": "sourcing",
};

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.flatMap((locale) =>
    getExtras(locale).b2b.audiences.map((audience) => ({ locale, audience: audience.id })),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, audience } = await params;
  const x = getExtras(locale);
  const item = x.b2b.audiences.find((a) => a.id === audience);
  if (!item) return {};
  const title = `${item.name} — ${item.role} | NORDVANTA`;
  const path = `/${locale}/partnerships/${item.id}/`;
  const languages: Record<string, string> = {
    "x-default": `${SITE_URL}/en/partnerships/${item.id}/`,
  };
  for (const code of LOCALES) {
    languages[code === "no" ? "nb" : code] = `${SITE_URL}/${code}/partnerships/${item.id}/`;
  }
  return {
    title,
    description: item.lead,
    alternates: { canonical: `${SITE_URL}${path}`, languages },
    openGraph: {
      type: "website",
      siteName: "NORDVANTA",
      title,
      description: item.lead,
      url: `${SITE_URL}${path}`,
      images: [{ url: `${SITE_URL}/opengraph-image`, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: item.lead,
      images: [`${SITE_URL}/opengraph-image`],
    },
  };
}

export default async function AudiencePage({ params }: Props) {
  const { locale, audience } = await params;
  const dict = getDictionary(locale);
  const x = getExtras(locale);
  const b = x.b2b;
  const item = b.audiences.find((a) => a.id === audience);
  if (!item) notFound();

  const other = b.audiences.filter((a) => a.id !== item.id);
  const enquiry = ENQUIRY_BY_AUDIENCE[item.id] ?? "general";
  const image = IMG[item.image as ImageKey] ?? IMG.village;

  return (
    <>
      <PageHero
        eyebrow={item.role}
        titleLines={item.heroTitleLines}
        lead={item.lead}
        image={image}
        alt=""
        index={item.index}
        scrollLabel={dict.common.scroll}
      >
        <div className="chips">
          <span className="chip chip-accent">{item.name}</span>
        </div>
      </PageHero>

      <section className="section theme-light theme-ivory audience-landing" aria-labelledby="audience-title">
        <div className="container">
          <div className="split-head">
            <div>
              <Reveal>
                <p className="eyebrow">{b.eyebrow}</p>
              </Reveal>
              <Lines as="h2" id="audience-title" className="h2" lines={[item.name]} />
            </div>
            <Reveal delay={140}>
              <p className="lead">{item.intro}</p>
            </Reveal>
          </div>

          <div className="audience-grid-2">
            <div className="audience-col">
              <Reveal>
                <p className="eyebrow">{b.landing.needsLabel}</p>
              </Reveal>
              <div className="audience-needs">
                {item.needs.map((need, i) => (
                  <Reveal key={need.title} delay={i * 70} className="audience-need">
                    <span className="audience-need-index">0{i + 1}</span>
                    <div>
                      <h3>{need.title}</h3>
                      <p>{need.text}</p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>

            <div className="audience-col">
              <Reveal>
                <p className="eyebrow">{b.landing.offerLabel}</p>
              </Reveal>
              <div className="audience-offers">
                {item.offer.map((offer, i) => (
                  <Reveal key={offer.title} delay={i * 70} className="audience-offer">
                    <span className="audience-offer-line" aria-hidden="true" />
                    <h3>{offer.title}</h3>
                    <p>{offer.text}</p>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>

          <Reveal delay={80}>
            <div className="audience-next">
              <div>
                <p className="eyebrow">{b.landing.processLabel}</p>
                <p className="body-copy">{b.landing.processText}</p>
                <div className="detail-row audience-direct">
                  <span className="detail-label">{b.landing.directLabel}</span>
                  <span className="detail-value">
                    {CONTACT.email ? (
                      <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
                    ) : (
                      <span className="detail-tbc">{dict.common.toBeConfirmed}</span>
                    )}
                  </span>
                </div>
              </div>
              <div className="audience-actions">
                <Link
                  className="btn btn-navy"
                  href={`/${locale}/partnerships/?enquiry=${enquiry}#enquiry`}
                >
                  {b.landing.cta}
                  <Arrow />
                </Link>
                <Link className="btn-link" href={`/${locale}/partnerships/`}>
                  {b.landing.back}
                  <Arrow />
                </Link>
              </div>
            </div>
          </Reveal>

          <Reveal>
            <p className="disclaimer">{b.landing.statusNote}</p>
          </Reveal>

          <nav className="audience-other" aria-label={b.audienceLabel}>
            {other.map((a) => (
              <Link key={a.id} href={`/${locale}/partnerships/${a.id}/`}>
                <span>{a.index}</span>
                {a.name}
              </Link>
            ))}
          </nav>
        </div>
      </section>

      <CtaBand locale={locale} dict={dict} image={IMG.workshop} alt={dict.imgAlt.workshop} />
    </>
  );
}
