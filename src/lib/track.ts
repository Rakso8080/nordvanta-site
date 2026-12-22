/**
 * Sends a small analytics event when an analytics tool is on the page.
 * Does nothing when no tool is installed, so calls are always safe.
 */

type Props = Record<string, string | number | boolean>;

type AnalyticsWindow = {
  plausible?: (event: string, options?: { props?: Props }) => void;
  umami?: { track?: (event: string, data?: Props) => void };
  gtag?: (...args: unknown[]) => void;
};

export function track(event: string, props: Props = {}) {
  if (typeof window === "undefined") return;
  const w = window as unknown as AnalyticsWindow;
  try {
    w.plausible?.(event, { props });
    w.umami?.track?.(event, props);
    w.gtag?.("event", event, props);
  } catch {
    /* Analytics must never break the page. */
  }
}
