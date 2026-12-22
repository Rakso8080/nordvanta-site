import type { Metadata } from "next";
import Link from "next/link";
import { IMG, pathFor, type ImageKey, type Locale } from "@/config/site";
import { getDictionary, getExtras } from "@/i18n";
import { pageMetadata } from "@/lib/seo";
import PageHero from "@/components/PageHero";
import Bottle3D from "@/components/Bottle3D";
import ProductCollection from "@/components/ProductCollection";
import CatalogExplorer from "@/components/CatalogExplorer";
import CtaBand from "@/components/CtaBand";
import { Lines, Reveal } from "@/components/Reveal";
import { MediaImage } from "@/components/Media";
import { Arrow } from "@/components/Icons";

type Props = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, "products", "products");
}

const GROUP_MEDIA: { key: ImageKey; alt: keyof typeof import("@/i18n/en").default.imgAlt }[] = [
  { key: "bottle", alt: "bottle" },
  { key: "chocolate", alt: "chocolate" },
  { key: "design", alt: "design" },
  { key: "wool", alt: "wool" },
  { key: "heritage", alt: "heritage" },
  { key: "fjord", alt: "fjord" },
];

export default async function ProductsPage({ params }: Props) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  const x = getExtras(locale);
  const c = dict.products;
  const w = dict.water;

  return (
    <>
      <PageHero
        eyebrow={c.hero.eyebrow}
        titleLines={c.hero.titleLines}
        lead={c.hero.lead}
        image={IMG.design}
        alt={dict.imgAlt.design}
        index="02"
        scrollLabel={dict.common.scroll}
      />

      {/* Product identity: NORDVANTA Signature, Reserve and Hospitality */}
      <ProductCollection collection={x.collection} />

      {/* Interactive catalogue: Build Your Norwegian Product Portfolio */}
      <CatalogExplorer catalog={x.catalog} locale={locale} />

      <section className="section theme-light theme-ivory">
        <div className="container">
          <Reveal>
            <p className="collection-note" style={{ marginTop: 0 }}>
              {c.note}
            </p>
          </Reveal>

          <nav className="collections-nav" aria-label={c.navLabel}>
            {c.groups.map((group) => (
              <a key={group.id} href={`#${group.id}`}>
                <span>{group.index}</span> {group.name}
              </a>
            ))}
          </nav>

          {c.groups.map((group, gi) => {
            const media = GROUP_MEDIA[gi];
            const enquiry = group.id === "water" ? "water" : "sourcing";
            return (
              <section
                key={group.id}
                id={group.id}
                className={`product-group ${group.flagship ? "is-flagship" : ""}`.trim()}
                aria-labelledby={`${group.id}-title`}
              >
                <span className="group-watermark" aria-hidden="true">
                  {group.index}
                </span>

                <div className="group-head">
                  <div>
                    <Reveal>
                      <p className="index-mark">{group.index}</p>
                    </Reveal>
                    <Reveal>
                      <span className="badge">{group.status}</span>
                    </Reveal>
                    <Lines as="h2" id={`${group.id}-title`} className="h2" lines={[group.name]} />
                    <Reveal delay={80}>
                      <p className="group-tagline">{group.tagline}</p>
                    </Reveal>
                  </div>

                  <div className="group-side">
                    <Reveal delay={120}>
                      <p className="body-copy">{group.intro}</p>
                    </Reveal>
                    <Reveal delay={170}>
                      <p className="sourcing-note">
                        <span className="sourcing-label">{c.labels.sourcing}</span>
                        {group.sourcing}
                      </p>
                    </Reveal>
                  </div>
                </div>

                {group.flagship ? (
                  <div className="group-flagship">
                    <Reveal delay={120} className="flagship-stage group-flagship-media">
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
                    <div className="examples examples-stack">
                      {group.examples.map((example, i) => (
                        <Reveal key={example.name} delay={i * 80} className="example">
                          <span className="example-index">0{i + 1}</span>
                          <h3 className="example-title">{example.name}</h3>
                          <p className="example-text">{example.description}</p>
                        </Reveal>
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    <Reveal>
                      <MediaImage
                        src={IMG[media.key]}
                        alt={dict.imgAlt[media.alt]}
                        ratio="16-9"
                        sizes="(max-width: 1440px) 100vw, 1440px"
                        zoom
                      />
                    </Reveal>

                    <div className="examples">
                      {group.examples.map((example, i) => (
                        <Reveal key={example.name} delay={i * 80} className="example">
                          <span className="example-index">0{i + 1}</span>
                          <h3 className="example-title">{example.name}</h3>
                          <p className="example-text">{example.description}</p>
                        </Reveal>
                      ))}
                    </div>
                  </>
                )}

                <Reveal delay={80}>
                  <Link
                    className="btn btn-navy"
                    href={`${pathFor(locale, "partnerships")}?enquiry=${enquiry}#enquiry`}
                  >
                    {group.cta}
                    <Arrow />
                  </Link>
                </Reveal>
              </section>
            );
          })}
        </div>
      </section>

      <CtaBand
        locale={locale}
        dict={dict}
        image={IMG.workshop}
        alt={dict.imgAlt.workshop}
        eyebrow={c.cta.eyebrow}
        titleLines={[c.cta.title]}
        body={c.cta.body}
        button={c.cta.button}
        href={`${pathFor(locale, "partnerships")}?enquiry=sourcing#enquiry`}
      />
    </>
  );
}
