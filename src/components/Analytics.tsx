import Script from "next/script";

const SRC = process.env.NEXT_PUBLIC_ANALYTICS_SRC;
const DOMAIN = process.env.NEXT_PUBLIC_ANALYTICS_DOMAIN;

/** Loads the analytics script only when a script URL is configured. */
export default function Analytics() {
  if (!SRC) return null;
  return <Script src={SRC} data-domain={DOMAIN} strategy="afterInteractive" />;
}
