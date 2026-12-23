import type { Metadata } from "next";
import { CONTACT, IMG, type Locale } from "@/config/site";
import { getDictionary } from "@/i18n";
import { pageMetadata } from "@/lib/seo";
import PageHero from "@/components/PageHero";
import EnquiryForm from "@/components/EnquiryForm";
import { Lines, Reveal } from "@/components/Reveal";

type Props = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, "contact", "contact");
}

export default async function ContactPage({ params }: Props) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  const c = dict.contact;
  const d = c.details;

  const rows: { label: string; value: React.ReactNode; tbc?: boolean }[] = [
    { label: d.company, value: d.companyValue },
    { label: d.country, value: d.countryValue },
    {
      label: d.email,
      value: CONTACT.email ? (
        <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
      ) : (
        dict.common.toBeConfirmed
      ),
      tbc: !CONTACT.email,
    },
    {
      label: d.location,
      value: CONTACT.location || dict.common.toBeConfirmed,
      tbc: !CONTACT.location,
    },
    { label: d.org, value: dict.common.toBeConfirmed, tbc: true },
  ];

  return (
    <>
      <PageHero
        eyebrow={c.hero.eyebrow}
        titleLines={c.hero.titleLines}
        lead={c.hero.lead}
        image={IMG.hero}
        alt={dict.imgAlt.hero}
        index="05"
        scrollLabel={dict.common.scroll}
      />

      <section className="section theme-light theme-ivory">
        <div className="container">
          <div className="contact-grid">
            <div>
              <Reveal className="contact-card">
                <h2 className="contact-card-name">{d.title}</h2>
                <p className="contact-sub">{d.subtitle}</p>
                {rows.map((row) => (
                  <div className="detail-row" key={row.label}>
                    <span className="detail-label">{row.label}</span>
                    <span className={`detail-value ${row.tbc ? "detail-tbc" : ""}`.trim()}>
                      {row.value}
                    </span>
                  </div>
                ))}
                <p className="tbc-note">{d.tbcNote}</p>
              </Reveal>
            </div>

            <Reveal delay={120}>
              <EnquiryForm
                dict={dict}
                locale={locale}
                heading={c.form.title}
                subheading={c.form.lead}
              />
            </Reveal>
          </div>

          <div className="follow-block">
            <Reveal>
              <p className="eyebrow">{c.follow.title}</p>
            </Reveal>
            <Reveal delay={100}>
              <p className="body-copy">{c.follow.note}</p>
            </Reveal>
          </div>

          <section id="faq" className="faq-note" aria-labelledby="faq-title">
            <Reveal>
              <p className="eyebrow">{dict.faq.eyebrow}</p>
              <Lines as="h2" id="faq-title" className="h2" lines={dict.faq.titleLines} />
              <p className="privacy-lead">{dict.faq.lead}</p>
            </Reveal>
            <dl className="faq-list">
              {dict.faq.items.map((item, i) => (
                <Reveal key={item.q} delay={i * 50} className="faq-item">
                  <dt>{item.q}</dt>
                  <dd>{item.a}</dd>
                </Reveal>
              ))}
            </dl>
          </section>

          <section id="privacy" className="privacy-note" aria-labelledby="privacy-title">
            <Reveal>
              <p className="eyebrow">{c.privacy.eyebrow}</p>
              <h2 id="privacy-title" className="privacy-title">
                {c.privacy.title}
              </h2>
              <p className="privacy-lead">{c.privacy.lead}</p>
            </Reveal>
            <dl className="privacy-list">
              {c.privacy.items.map((item, i) => (
                <Reveal key={item.label} delay={i * 70} className="privacy-item">
                  <dt>{item.label}</dt>
                  <dd>{item.text}</dd>
                </Reveal>
              ))}
            </dl>
          </section>
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: dict.faq.items.map((item) => ({
              "@type": "Question",
              name: item.q,
              acceptedAnswer: { "@type": "Answer", text: item.a },
            })),
          }),
        }}
      />
    </>
  );
}
