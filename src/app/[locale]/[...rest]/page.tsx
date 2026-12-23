import { notFound } from "next/navigation";

/**
 * Unknown paths inside a language go to the localized 404 page
 * (src/app/[locale]/not-found.tsx), so people keep the header, the
 * navigation and the right language and text direction.
 */
export default function CatchAll() {
  notFound();
}
