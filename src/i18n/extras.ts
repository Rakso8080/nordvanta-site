import type { Locale } from "@/config/site";
import type { Extras } from "./extras-en";
import extrasEn from "./extras-en";
import extrasNo from "./extras-no";
import extrasAr from "./extras-ar";

export type { Extras };

const extras: Record<Locale, Extras> = {
  en: extrasEn,
  no: extrasNo,
  ar: extrasAr,
};

export function getExtras(locale: Locale): Extras {
  return extras[locale];
}
