import { NextResponse, type NextRequest } from "next/server";

const LOCALES = ["en", "no", "ar"];

/** Old page names from earlier site versions. */
const LEGACY: Record<string, string> = {
  collections: "products",
  norway: "water",
};

/**
 * Routes without a locale prefix are sent to /en/.
 * Root "/" goes straight to the default language.
 * Old page names are redirected to the new structure, keeping the locale.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/en/";
    return NextResponse.redirect(url);
  }

  const localeMatch = pathname.match(/^\/(en|no|ar)(?=\/|$)/);
  const hasLocale = LOCALES.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );
  const rest = hasLocale ? pathname.replace(/^\/(en|no|ar)/, "") || "/" : pathname;
  const first = rest.split("/").filter(Boolean)[0];

  if (first && LEGACY[first]) {
    const url = request.nextUrl.clone();
    const target = `/${first === "norway" ? "water" : LEGACY[first]}/`;
    url.pathname = `${hasLocale ? localeMatch?.[0] ?? "/en" : "/en"}${target}`;
    return NextResponse.redirect(url);
  }

  if (!hasLocale) {
    const url = request.nextUrl.clone();
    url.pathname = `/en${pathname.endsWith("/") ? pathname : `${pathname}/`}`;
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|images|opengraph-image|twitter-image|favicon.ico|icon.svg|robots.txt|sitemap.xml|.*\\.[a-zA-Z0-9]+$).*)",
  ],
};
