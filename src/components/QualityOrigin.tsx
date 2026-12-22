import type { Extras } from "@/i18n";
import { Lines, Reveal } from "./Reveal";

/** QUALITY & ORIGIN — an honest documentation checklist. No logos, no claims. */
export default function QualityOrigin({ quality }: { quality: Extras["quality"] }) {
  const q = quality;
  return (
    <section className="section theme-light theme-ivory quality-section" aria-labelledby="quality-title">
      <div className="container">
        <div className="split-head">
          <div>
            <Reveal>
              <p className="eyebrow">{q.eyebrow}</p>
            </Reveal>
            <Lines as="h2" id="quality-title" className="h2" lines={q.titleLines} />
          </div>
          <Reveal delay={140}>
            <p className="lead">{q.lead}</p>
          </Reveal>
        </div>

        <ul className="quality-grid">
          {q.items.map((item, i) => (
            <Reveal as="li" key={item.label} delay={i * 55} className="quality-card">
              <span className="quality-status">{q.status}</span>
              <h3 className="quality-label">{item.label}</h3>
              <p className="quality-text">{item.text}</p>
            </Reveal>
          ))}
        </ul>

        <Reveal>
          <p className="disclaimer quality-note">{q.note}</p>
        </Reveal>
      </div>
    </section>
  );
}
