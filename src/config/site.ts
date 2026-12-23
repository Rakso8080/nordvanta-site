/**
 * NORDVANTA site configuration.
 *
 * PLACEHOLDER values are intentionally empty. The UI shows "To be confirmed"
 * for any missing company detail. Never publish unconfirmed facts here.
 */

export const LOCALES = ["en", "no", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.nordvanta.no"
).replace(/\/$/, "");

/** Public contact details. Empty string = not yet confirmed. */
export const CONTACT = {
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "",
  location: process.env.NEXT_PUBLIC_CONTACT_LOCATION || "",
};

export const PAGES = [
  "",
  "water",
  "products",
  "partnerships",
  "about",
  "contact",
  "legal",
] as const;
export type PageKey = (typeof PAGES)[number];

export function pathFor(locale: Locale, page: PageKey): string {
  return page === "" ? `/${locale}/` : `/${locale}/${page}/`;
}

/** Image assets (generated for NORDVANTA, stored in /public/images). */
export const IMG = {
  hero: "/images/hero-norway.jpg",
  bottle: "/images/bottle-concept.jpg",
  fjord: "/images/norway-fjord.jpg",
  aurora: "/images/norway-aurora.jpg",
  forest: "/images/norway-forest.jpg",
  village: "/images/norway-village.jpg",
  craft: "/images/norway-craft.jpg",
  food: "/images/norway-food.jpg",
  design: "/images/cat-design.jpg",
  wool: "/images/cat-wool.jpg",
  chocolate: "/images/cat-food.jpg",
  heritage: "/images/cat-heritage.jpg",
  originals: "/images/cat-originals.jpg",
  workshop: "/images/curated-workshop.jpg",
} as const;

export type ImageKey = keyof typeof IMG;
