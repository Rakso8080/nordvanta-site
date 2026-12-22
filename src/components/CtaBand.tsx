import Image from "next/image";
import Link from "next/link";
import { IMG, pathFor, type Locale } from "@/config/site";
import type { Dictionary } from "@/i18n";
import { Lines, Reveal } from "./Reveal";
import { Arrow } from "./Icons";

type CtaBandProps = {
  locale: Locale;
  dict: Dictionary;
  image?: string;
  alt?: string;
  href?: string;
  button?: string;
  titleLines?: string[];
  body?: string;
  eyebrow?: string;
};

export default function CtaBand({
  locale,
  dict,
  image = IMG.hero,
  alt,
  href,
  button,
  titleLines,
  body,
  eyebrow,
}: CtaBandProps) {
  const c = dict.home.cta;
  return (
    <section className="cta-band">
      <div className="cta-bg">
        <Image src={image} alt={alt ?? dict.imgAlt.hero} fill sizes="100vw" />
      </div>
      <div className="container cta-content">
        <Reveal>
          <p className="eyebrow">{eyebrow ?? c.eyebrow}</p>
        </Reveal>
        <Lines as="h2" className="h2" lines={titleLines ?? c.titleLines} delay={90} />
        <Reveal delay={200}>
          <p className="lead">{body ?? c.body}</p>
        </Reveal>
        <Reveal delay={300}>
          <Link href={href ?? pathFor(locale, "partnerships")} className="btn btn-champagne">
            {button ?? c.button}
            <Arrow />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
