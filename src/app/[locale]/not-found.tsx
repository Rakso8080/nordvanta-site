"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties } from "react";
import type { Locale } from "@/config/site";
import { getDictionary } from "@/i18n";
import { Arrow } from "@/components/Icons";

export default function LocaleNotFound() {
  const pathname = usePathname() || "/en/";
  const match = pathname.match(/^\/(en|no|ar)(?:\/|$)/);
  const locale = (match ? match[1] : "en") as Locale;
  const dict = getDictionary(locale);
  const nf = dict.notFound;

  return (
    <section className="notfound">
      <div className="notfound-inner">
        <p className="eyebrow">{nf.eyebrow}</p>
        <h1 className="h2">
          {nf.titleLines.map((line, i) => (
            <span className="hero-line" key={i}>
              <span style={{ "--i": i } as CSSProperties}>{line}</span>
            </span>
          ))}
        </h1>
        <p className="lead">{nf.body}</p>
        <Link href={`/${locale}/`} className="btn btn-primary">
          {nf.cta}
          <Arrow />
        </Link>
      </div>
    </section>
  );
}
