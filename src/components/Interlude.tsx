import Image from "next/image";
import { Lines, Reveal } from "./Reveal";

type InterludeProps = {
  eyebrow: string;
  titleLines: string[];
  body: string;
  image: string;
  alt: string;
};

/** Full-bleed image moment between sections, with one clear statement. */
export default function Interlude({ eyebrow, titleLines, body, image, alt }: InterludeProps) {
  return (
    <section className="interlude" aria-labelledby="interlude-title">
      <div className="interlude-bg">
        <Image src={image} alt={alt} fill sizes="100vw" />
      </div>
      <div className="container interlude-content">
        <Reveal>
          <p className="eyebrow">{eyebrow}</p>
        </Reveal>
        <Lines as="h2" id="interlude-title" className="h2" lines={titleLines} delay={90} />
        <Reveal delay={170}>
          <p className="interlude-text">{body}</p>
        </Reveal>
      </div>
    </section>
  );
}
