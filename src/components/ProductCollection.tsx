import type { Extras } from "@/i18n";
import { Lines, Reveal } from "./Reveal";

/**
 * Product identity: the NORDVANTA bottle family.
 * All items are preliminary concepts. The bottle drawings are simple
 * illustrations, not production drawings.
 */
function BottleFigure({ tone, uid }: { tone: string; uid: string }) {
  const dark = tone === "navy";
  return (
    <svg
      className={`collection-bottle ${dark ? "is-reserve" : ""}`.trim()}
      viewBox="0 0 120 320"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`glass-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="rgba(199,221,229,0.05)" />
          <stop offset="0.22" stopColor="rgba(236,248,252,0.5)" />
          <stop offset="0.5" stopColor="rgba(255,255,255,0.1)" />
          <stop offset="0.82" stopColor="rgba(199,221,229,0.26)" />
          <stop offset="1" stopColor="rgba(199,221,229,0.04)" />
        </linearGradient>
        <linearGradient id={`cap-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#262e36" />
          <stop offset="0.35" stopColor={dark ? "#c6ae83" : "#8d979f"} />
          <stop offset="0.62" stopColor="#3a444d" />
          <stop offset="1" stopColor="#1b2229" />
        </linearGradient>
      </defs>

      {/* glass body: standard base, tall shoulder */}
      <path
        d="M48 26h24v30c0 16 18 28 22 52 5 30 4 122 2 176-1 10-6 14-16 14H40c-10 0-15-4-16-14-2-54-3-146 2-176 4-24 22-36 22-52V26Z"
        fill={`url(#glass-${uid})`}
        stroke="rgba(240,250,252,0.5)"
        strokeWidth="1.4"
      />
      {/* water line */}
      <path
        d="M35 116c8-5 15-5 23-2s17 3 27-1c5 28 4 110 2 160-1 8-5 11-13 11H46c-8 0-12-3-13-11-2-50-2-129 2-157Z"
        fill={dark ? "rgba(22,53,74,0.55)" : "rgba(199,221,229,0.22)"}
      />
      {/* shoulder accent */}
      <path d="M37 108c12 8 34 8 46 0" fill="none" stroke="#c6ae83" strokeWidth="2.4" opacity="0.9" />
      {/* cap */}
      <rect x="47" y="4" width="26" height="24" rx="2.5" fill={`url(#cap-${uid})`} />
      <path d="M47 9h26" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
      {/* label */}
      <rect
        x="33"
        y="150"
        width="54"
        height="92"
        rx="1.5"
        fill={dark ? "#101e2a" : "#f7fafa"}
        opacity="0.94"
      />
      {dark ? (
        <rect x="33" y="150" width="54" height="92" rx="1.5" fill="none" stroke="#c6ae83" strokeWidth="1.2" />
      ) : null}
      <text
        x="60"
        y="187"
        textAnchor="middle"
        fontFamily="Georgia, 'Times New Roman', serif"
        fontSize="9.5"
        letterSpacing="1.1"
        fill={dark ? "#f5f2ea" : "#101e2a"}
      >
        NORDVANTA
      </text>
      <line x1="45" y1="196" x2="75" y2="196" stroke="#c6ae83" strokeWidth="0.9" />
      <text
        x="60"
        y="212"
        textAnchor="middle"
        fontFamily="Georgia, 'Times New Roman', serif"
        fontSize="8"
        fontStyle="italic"
        fill={dark ? "#c7dde5" : "#16354a"}
      >
        {dark ? "Reserve" : "Norwegian Mountain Water"}
      </text>
      <text
        x="60"
        y="230"
        textAnchor="middle"
        fontFamily="Georgia, 'Times New Roman', serif"
        fontSize="6.5"
        letterSpacing="0.8"
        fill={dark ? "rgba(245,242,234,0.65)" : "rgba(16,30,42,0.55)"}
      >
        NORWAY
      </text>
      {/* glass highlight */}
      <path d="M39 60c-4 12-9 24-9 44" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M43 292h34" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export default function ProductCollection({ collection }: { collection: Extras["collection"] }) {
  const c = collection;
  return (
    <section className="section theme-light theme-ivory collection" aria-labelledby="collection-title">
      <div className="container">
        <div className="split-head">
          <div>
            <Reveal>
              <p className="eyebrow">{c.eyebrow}</p>
            </Reveal>
            <Lines as="h2" id="collection-title" className="h2" lines={c.titleLines} />
          </div>
          <Reveal delay={140}>
            <p className="lead">{c.lead}</p>
          </Reveal>
        </div>

        <Reveal delay={80}>
          <p className="collection-note">{c.note}</p>
        </Reveal>

        <div className="collection-grid">
          {c.products.map((product, i) => (
            <Reveal key={product.id} delay={i * 80} className="collection-card">
              <div className="collection-figure">
                <BottleFigure tone={product.tone} uid={product.id} />
              </div>
              <div className="collection-body">
                <p className="collection-role">{product.role}</p>
                <h3 className="collection-name">{product.name}</h3>
                <dl className="collection-specs">
                  <div>
                    <dt>{c.labels.volume}</dt>
                    <dd>{product.volume}</dd>
                  </div>
                  <div>
                    <dt>{c.labels.format}</dt>
                    <dd>{product.format}</dd>
                  </div>
                </dl>
                <p className="collection-text">{product.text}</p>
                <span className="collection-status">{c.statusValue}</span>
              </div>
            </Reveal>
          ))}
        </div>

        <div className="collection-design">
          <Reveal className="collection-design-copy">
            <p className="eyebrow">{c.design.eyebrow}</p>
            <h3 className="h3">{c.design.title}</h3>
            <p className="body-copy">{c.design.text}</p>
            <p className="disclaimer">{c.design.note}</p>
          </Reveal>
          <div className="collection-design-points">
            {c.design.points.map((point, i) => (
              <Reveal key={point.title} delay={i * 70} className="collection-design-point">
                <span>{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h4>{point.title}</h4>
                  <p>{point.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
