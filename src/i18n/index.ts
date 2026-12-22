import type { Locale } from "@/config/site";
import en, { type Dictionary } from "./en";
import no from "./no";
import ar from "./ar";
import { getExtras } from "./extras";

export type { Dictionary };
export type { Extras } from "./extras";
export { getExtras };

const dictionaries: Record<Locale, Dictionary> = { en, no, ar };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export function isLocale(value: string): value is Locale {
  return value === "en" || value === "no" || value === "ar";
}

export const LOCALE_DIR: Record<Locale, "ltr" | "rtl"> = {
  en: "ltr",
  no: "ltr",
  ar: "rtl",
};

export const LOCALE_OPTIONS: { code: Locale; name: string; short: string }[] = [
  { code: "en", name: "English", short: "EN" },
  { code: "no", name: "Norsk", short: "NO" },
  { code: "ar", name: "العربية", short: "AR" },
];

/** Map a pathname from one locale prefix to another, keeping the page. */
export function switchLocalePath(pathname: string, target: Locale): string {
  const rest = pathname.replace(/^\/(en|no|ar)(?=\/|$)/, "");
  const clean = rest.startsWith("/") ? rest : `/${rest}`;
  return `/${target}${clean === "/" ? "/" : clean.endsWith("/") ? clean : `${clean}/`}`;
}
