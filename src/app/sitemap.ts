import type { MetadataRoute } from "next";
import { LOCALES, PAGES, SITE_URL, pathFor, type Locale } from "@/config/site";
import { getExtras } from "@/i18n";

const HREFLANG: Record<Locale, string> = { en: "en", no: "nb", ar: "ar" };

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const entries: MetadataRoute.Sitemap = [];

  for (const page of PAGES) {
    const languages: Record<string, string> = {
      "x-default": `${SITE_URL}${pathFor("en", page)}`,
    };
    for (const code of LOCALES) {
      languages[HREFLANG[code]] = `${SITE_URL}${pathFor(code, page)}`;
    }

    for (const locale of LOCALES) {
      entries.push({
        url: `${SITE_URL}${pathFor(locale, page)}`,
        lastModified,
        changeFrequency: page === "" ? "weekly" : "monthly",
        priority: page === "" ? 1 : 0.8,
        alternates: { languages },
      });
    }
  }

  /* B2B landing pages: /{locale}/partnerships/{audience}/ */
  const audiences = getExtras("en").b2b.audiences.map((a) => a.id);
  for (const id of audiences) {
    const languages: Record<string, string> = {
      "x-default": `${SITE_URL}/en/partnerships/${id}/`,
    };
    for (const code of LOCALES) {
      languages[HREFLANG[code]] = `${SITE_URL}/${code}/partnerships/${id}/`;
    }
    for (const locale of LOCALES) {
      entries.push({
        url: `${SITE_URL}/${locale}/partnerships/${id}/`,
        lastModified,
        changeFrequency: "monthly",
        priority: 0.7,
        alternates: { languages },
      });
    }
  }

  return entries;
}
