import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Cormorant_Garamond, Noto_Sans_Arabic, Schibsted_Grotesk } from "next/font/google";
import "../globals.css";
import "../sections.css";
import "../responsive.css";
import "../experience.css";
import "../inner.css";
import "../extras.css";
import { CONTACT, LOCALES, SITE_URL, type Locale } from "@/config/site";
import { getDictionary, LOCALE_DIR } from "@/i18n";
import { SoundProvider } from "@/components/SoundProvider";
import GlassPointer from "@/components/GlassPointer";
import Analytics from "@/components/Analytics";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const grotesk = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-grotesk",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const arabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-arabic",
  display: "swap",
});

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "NORDVANTA",
  title: "NORDVANTA — Norwegian Origin. Global Appeal.",
  description:
    "NORDVANTA is a Norwegian brand and export partner: premium Norwegian mountain water inspired by Jotunheimen, and exceptional Norwegian products for international markets.",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/images/icon-512.png", sizes: "512x512" }],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#101E2A",
  width: "device-width",
  initialScale: 1,
};

/* Search engines: only facts that are confirmed. No address, rating or award claims. */
const organizationData = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "NORDVANTA",
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/images/icon-512.png`,
  description:
    "NORDVANTA is a Norwegian brand and export partner: a premium Norwegian mountain water concept inspired by Jotunheimen, and a single route to Norwegian products for international markets.",
  address: { "@type": "PostalAddress", addressCountry: "NO" },
  ...(CONTACT.email ? { email: CONTACT.email } : {}),
};

function isSupported(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isSupported(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);

  return (
    <html
      lang={locale}
      dir={LOCALE_DIR[locale]}
      className={`${grotesk.variable} ${cormorant.variable} ${arabic.variable}`}
      suppressHydrationWarning
    >
      <body>
        <a className="skip-link" href="#main">
          {dict.nav.skip}
        </a>
        <SoundProvider>
          <GlassPointer />
          <Header locale={locale} dict={dict} />
          <main id="main">{children}</main>
                      <Footer locale={locale} dict={dict} />
        </SoundProvider>
        <Analytics />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationData) }}
        />
      </body>
    </html>
  );
}
