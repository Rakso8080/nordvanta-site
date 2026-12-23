import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT, IMG, pathFor, type Locale } from "@/config/site";
import { getDictionary } from "@/i18n";
import { pageMetadata } from "@/lib/seo";
import PageHero from "@/components/PageHero";
import { Reveal } from "@/components/Reveal";
import { Arrow } from "@/components/Icons";

type Props = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, "legal", "legal");
}

export default async function LegalPage({ params }: Props) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  const l = dict.legal;

  const blocks = [
    { id: "status", data: l.status },
    { id: "privacy", data: l.privacy },
    { id: "cookies", data: l.cookies },
  ];

  const companyRows: { label: string; value: React.ReactNode; tbc?: boolean }[] = [
    { label: l.company.rows.name, value: "NORDVANTA" },
    { label: l.company.rows.country, value: dict.contact.details.countryValue },
    {
      label: l.company.rows.email,
      value: CONTACT.email ? (
        <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
      ) : (
        dict.common.toBeConfirmed
      ),
      tbc: !CONTACT.email,
    },
    {
      label: l.company.rows.location,
      value: CONTACT.location || dict.common.toBeConfirmed,
      tbc: !CONTACT.location,
    },
    { label: l.company.rows.org, value: dict.common.toBeConfirmed, tbc: true },
  ];

  return (
    <>
      <PageHero
        eyebrow={l.hero.eyebrow}
        titleLines={l.hero.titleLines}
        lead={l.hero.lead}
        image={IMG.forest}
        alt={dict.imgAlt.forest}
        index="06"
        scrollLabel={dict.common.scroll}
      />

      <section className="section theme-light theme-ivory">
        <div className="container">
          {blocks.map((block, b) => (
            <section
              key={block.id}
              id={block.id}
              className={`privacy-note legal-block ${b > 0 ? "legal-block-spaced" : ""}`.trim()}
              aria-labelledby={`${block.id}-title`}
            >
              <Reveal>
                <p className="eyebrow">{block.data.eyebrow}</p>
                <h2 id={`${block.id}-title`} className="privacy-title">
                  {block.data.title}
                </h2>
                <p className="privacy-lead">{block.data.lead}</p>
              </Reveal>
              <dl className="privacy-list">
                {block.data.items.map((item, i) => (
                  <Reveal key={item.label} delay={i * 60} className="privacy-item">
                    <dt>{item.label}</dt>
                    <dd>{item.text}</dd>
                  </Reveal>
                ))}
              </dl>
            </section>
          ))}

          <section
            id="company"
            className="privacy-note legal-block legal-block-spaced"
            aria-labelledby="company-title"
          >
            <Reveal>
              <p className="eyebrow">{l.company.eyebrow}</p>
              <h2 id="company-title" className="privacy-title">
                {l.company.title}
              </h2>
              <p className="privacy-lead">{l.company.lead}</p>
            </Reveal>
            <Reveal delay={80} className="contact-card">
              {companyRows.map((row) => (
                <div className="detail-row" key={row.label}>
                  <span className="detail-label">{row.label}</span>
                  <span className={`detail-value ${row.tbc ? "detail-tbc" : ""}`.trim()}>
                    {row.value}
                  </span>
                </div>
              ))}
              <p className="tbc-note">{l.company.tbcNote}</p>
            </Reveal>
          </section>

          <Reveal delay={120}>
            <p className="legal-back">
              <Link className="btn-link" href={pathFor(locale, "contact")}>
                {l.back}
                <Arrow />
              </Link>
            </p>
          </Reveal>
        </div>
      </section>
    </>
  );
}
