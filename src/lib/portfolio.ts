/** Shared storage for the "Build Your Norwegian Product Portfolio" selection. */
export const PORTFOLIO_KEY = "nv-portfolio-v1";

export function readPortfolio(): string[] {
  try {
    const raw = window.localStorage.getItem(PORTFOLIO_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === "string").slice(0, 60);
  } catch {
    return [];
  }
}

export function writePortfolio(ids: string[]) {
  try {
    window.localStorage.setItem(PORTFOLIO_KEY, JSON.stringify(ids));
  } catch {
    /* private mode: the selection lives only in this page view */
  }
}

export function portfolioHref(locale: string): string {
  return `/${locale}/partnerships/#enquiry`;
}
