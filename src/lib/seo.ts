import type { Metadata } from "next";
import { LOCALES, SITE_URL, pathFor, type Locale, type PageKey } from "@/config/site";
import { getDictionary } from "@/i18n";

type MetaKey = "home" | "water" | "products" | "partnerships" | "about" | "contact" | "legal";

const OG_LOCALES: Record<Locale, string> = {
  en: "en_GB",
  no: "nb_NO",
  ar: "ar_AR",
};

/** Builds canonical, hreflang, Open Graph and Twitter metadata per page and language. */
export function pageMetadata(locale: Locale, page: PageKey, metaKey: MetaKey): Metadata {
  const dict = getDictionary(locale);
  const meta = dict.meta[metaKey];
  const canonical = `${SITE_URL}${pathFor(locale, page)}`;
  const image = `${SITE_URL}/images/og.png`;

  const languages: Record<string, string> = {
    "x-default": `${SITE_URL}${pathFor("en", page)}`,
  };
  for (const code of LOCALES) {
    languages[code === "no" ? "nb" : code] = `${SITE_URL}${pathFor(code, page)}`;
  }

  return {
    title: meta.title,
    description: meta.description,
    alternates: { canonical, languages },
    openGraph: {
      type: "website",
      siteName: "NORDVANTA",
      title: meta.title,
      description: meta.description,
      url: canonical,
      locale: OG_LOCALES[locale],
      images: [{ url: image, width: 1200, height: 630, alt: meta.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.description,
      images: [image],
    },
  };
}
