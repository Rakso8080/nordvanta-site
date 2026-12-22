"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import { pathFor, type Locale } from "@/config/site";
import { LOCALE_OPTIONS, switchLocalePath, type Dictionary } from "@/i18n";
import { useSound } from "./SoundProvider";
import { Arrow, CloseIcon, LogoMark, MenuIcon } from "./Icons";

function normalize(path: string) {
  return path.replace(/\/+$/, "") || "/";
}

function LangSwitch({
  locale,
  dict,
  className = "",
}: {
  locale: Locale;
  dict: Dictionary;
  className?: string;
}) {
  const pathname = usePathname() || `/${locale}/`;
  const { play } = useSound();
  return (
    <div className={`lang-switch ${className}`.trim()} role="group" aria-label={dict.nav.language}>
      {LOCALE_OPTIONS.map((option) => (
        <Link
          key={option.code}
          href={switchLocalePath(pathname, option.code)}
          lang={option.code}
          hrefLang={option.code}
          className="lang-option"
          aria-current={option.code === locale ? "true" : undefined}
          aria-label={`${dict.nav.switchTo} ${option.name}`}
          onClick={() => play("switch")}
        >
          <span className="lang-full">{option.name}</span>
          <span className="lang-short" aria-hidden="true">
            {option.short}
          </span>
        </Link>
      ))}
    </div>
  );
}

export default function Header({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const pathname = normalize(usePathname() || `/${locale}/`);
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const { enabled, toggle, play } = useSound();

  const links = [
    { href: pathFor(locale, "water"), label: dict.nav.water },
    { href: pathFor(locale, "products"), label: dict.nav.products },
    { href: pathFor(locale, "partnerships"), label: dict.nav.partnerships },
    { href: pathFor(locale, "about"), label: dict.nav.about },
  ];
  const homeHref = pathFor(locale, "");
  const contactHref = pathFor(locale, "contact");

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.documentElement.classList.toggle("no-scroll", open);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.classList.remove("no-scroll");
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isActive = (href: string) => {
    const target = normalize(href);
    if (target === pathname) return true;
    return target !== normalize(homeHref) && pathname.startsWith(`${target}/`);
  };

  const toggleMenu = () => {
    const next = !open;
    setOpen(next);
    play(next ? "open" : "close");
  };

  return (
    <>
      <header className={`site-header ${solid || open ? "is-solid" : ""}`.trim()}>
        <div className="container header-inner">
          <Link
            href={homeHref}
            className="logo"
            aria-label={`NORDVANTA — ${dict.nav.home}`}
            onClick={() => play("tap")}
          >
            <LogoMark />
            <span>NORDVANTA</span>
          </Link>

          <nav className="nav-desktop" aria-label={dict.nav.menu}>
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="nav-link"
                aria-current={isActive(link.href) ? "page" : undefined}
                onClick={() => play("tap")}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="header-actions">
            <LangSwitch locale={locale} dict={dict} className="lang-switch-desktop" />
            <button
              type="button"
              className="icon-btn sound-toggle"
              aria-pressed={enabled}
              aria-label={enabled ? dict.nav.soundOn : dict.nav.soundOff}
              title={enabled ? dict.nav.soundOn : dict.nav.soundOff}
              onClick={toggle}
            >
              <span className="sound-bars" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="sound-label">{dict.nav.soundLabel}</span>
            </button>
            <Link href={contactHref} className="btn btn-champagne header-cta" onClick={() => play("tap")}>
              {dict.nav.enquire}
              <Arrow />
            </Link>
            <button
              type="button"
              className="icon-btn menu-toggle"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? dict.nav.closeMenu : dict.nav.openMenu}
              onClick={toggleMenu}
            >
              {open ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>
      </header>

      <div
        id="mobile-menu"
        className={`mobile-menu ${open ? "is-open" : ""}`.trim()}
        aria-hidden={!open}
        inert={!open}
      >
        <nav className="mobile-nav" aria-label={dict.nav.menu}>
          <Link
            href={homeHref}
            className="mobile-link"
            style={{ "--i": 0 } as CSSProperties}
            aria-current={pathname === normalize(homeHref) ? "page" : undefined}
            onClick={() => play("tap")}
          >
            {dict.nav.home}
            <small>00</small>
          </Link>
          {[...links, { href: contactHref, label: dict.nav.contact }].map((link, i) => (
            <Link
              key={link.href}
              href={link.href}
              className="mobile-link"
              style={{ "--i": i + 1 } as CSSProperties}
              aria-current={isActive(link.href) ? "page" : undefined}
              onClick={() => play("tap")}
            >
              {link.label}
              <small>{String(i + 1).padStart(2, "0")}</small>
            </Link>
          ))}
        </nav>

        <div className="mobile-foot">
          <div className="mobile-langs" role="group" aria-label={dict.nav.language}>
            {LOCALE_OPTIONS.map((option) => (
              <Link
                key={option.code}
                href={switchLocalePath(pathname, option.code)}
                lang={option.code}
                hrefLang={option.code}
                className="lang-option"
                aria-current={option.code === locale ? "true" : undefined}
                aria-label={`${dict.nav.switchTo} ${option.name}`}
                onClick={() => play("switch")}
              >
                {option.name}
              </Link>
            ))}
          </div>
          <Link href={contactHref} className="btn btn-champagne" onClick={() => play("tap")}>
            {dict.common.startConversation}
            <Arrow />
          </Link>
        </div>
      </div>
    </>
  );
}
