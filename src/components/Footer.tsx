import Link from "next/link";
import { CONTACT, PAGES, pathFor, type Locale, type PageKey } from "@/config/site";
import { LOCALE_OPTIONS, type Dictionary } from "@/i18n";
import { Reveal } from "./Reveal";

const LABEL: Record<PageKey, keyof Dictionary["nav"]> = {
  "": "home",
  water: "water",
  products: "products",
  partnerships: "partnerships",
  about: "about",
  contact: "contact",
  legal: "legal",
};

export default function Footer({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer theme-dark">
      <div className="container">
        <Reveal>
          <p className="footer-statement">
            {dict.footer.statementLine1} <span className="serif">{dict.footer.statementLine2}</span>
          </p>
        </Reveal>

        <div className="footer-grid">
          <div className="footer-col">
            <h2 className="footer-title">{dict.footer.company}</h2>
            <p>{dict.footer.companyText}</p>
            <p style={{ marginTop: "1rem" }}>{dict.footer.placeholderNote}</p>
          </div>

          <div className="footer-col">
            <h2 className="footer-title">{dict.footer.explore}</h2>
            <ul className="footer-links">
              {PAGES.map((page) => (
                <li key={page || "home"}>
                  <Link href={pathFor(locale, page)}>{dict.nav[LABEL[page]]}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h2 className="footer-title">{dict.footer.contact}</h2>
            <div className="footer-contact-row">
              <span className="footer-contact-label">{dict.footer.email}</span>
              {CONTACT.email ? (
                <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
              ) : (
                <span>{dict.common.toBeConfirmed}</span>
              )}
            </div>
            <div className="footer-contact-row">
              <span className="footer-contact-label">{dict.footer.location}</span>
              <span>{CONTACT.location || dict.common.toBeConfirmed}</span>
            </div>
          </div>

          <div className="footer-col">
            <h2 className="footer-title">{dict.footer.language}</h2>
            <ul className="footer-links">
              {LOCALE_OPTIONS.map((option) => (
                <li key={option.code}>
                  <Link
                    href={pathFor(option.code, "")}
                    lang={option.code}
                    hrefLang={option.code}
                    aria-current={option.code === locale ? "true" : undefined}
                  >
                    {option.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {year} NORDVANTA. {dict.footer.rights}
          </span>
          <span>{dict.footer.origin}</span>
        </div>
      </div>
      <div className="footer-watermark" aria-hidden="true">
        NORDVANTA
      </div>
    </footer>
  );
}
