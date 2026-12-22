import { MAP, project } from "@/lib/worldDots";
import { PLACE_COORDS } from "@/lib/places";

type MapDict = {
  ariaLabel: string;
  legend: string;
  nodes: { id: string; name: string; role: string; text: string }[];
};

/** One path for every map dot: tiny round-capped strokes render as points. */
function dotsPath() {
  let d = "";
  for (const pair of MAP.dots.trim().split(/\s+/)) {
    const [x, y] = pair.split(",");
    d += `M${x} ${y}h.01`;
  }
  return d;
}

const DOTS = dotsPath();

const ORIGIN = project(...PLACE_COORDS.no);
const TARGETS = (["ae", "qa", "sa"] as const).map((id) => ({
  id,
  ...project(...PLACE_COORDS[id]),
}));

function arc(x: number, y: number) {
  const mx = (ORIGIN.x + x) / 2;
  const my = (ORIGIN.y + y) / 2;
  const dx = x - ORIGIN.x;
  const dy = y - ORIGIN.y;
  /* lift the control point perpendicular to the route, toward the top */
  const cx = mx - dy * 0.22;
  const cy = my - Math.abs(dx) * 0.2 - 40;
  return `M${ORIGIN.x.toFixed(1)} ${ORIGIN.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
}

/**
 * Stylised world dot map with routes from Norway to the Gulf.
 * The routes draw in from the story timeline (see ScrollStory).
 */
export default function StoryWorld({ map }: { map: MapDict }) {
  const name = (id: string) => map.nodes.find((n) => n.id === id)?.name ?? "";

  return (
    <figure className="sworld">
      <svg
        viewBox={`0 0 ${MAP.width} ${MAP.height}`}
        role="img"
        aria-label={map.ariaLabel}
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <radialGradient id="sw-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#c6ae83" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#c6ae83" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sw-glow-cool" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#c7dde5" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#c7dde5" stopOpacity="0" />
          </radialGradient>
        </defs>

        <path className="sworld-dots" d={DOTS} />

        {TARGETS.map((t) => (
          <path key={`arc-${t.id}`} className="sworld-arc" d={arc(t.x, t.y)} pathLength={100} />
        ))}

        <circle cx={ORIGIN.x} cy={ORIGIN.y} r="62" fill="url(#sw-glow)" />
        <circle className="sworld-pulse" cx={ORIGIN.x} cy={ORIGIN.y} r="10" />
        <circle className="sworld-node is-origin" cx={ORIGIN.x} cy={ORIGIN.y} r="5.5" />

        {TARGETS.map((t, i) => (
          <g key={t.id}>
            <circle cx={t.x} cy={t.y} r="40" fill="url(#sw-glow-cool)" />
            <circle
              className="sworld-pulse is-target"
              cx={t.x}
              cy={t.y}
              r="8"
              style={{ animationDelay: `${i * 0.5}s` }}
            />
            <circle className="sworld-node" cx={t.x} cy={t.y} r="4.4" />
          </g>
        ))}

        <text className="sworld-label is-origin" x={ORIGIN.x - 16} y={ORIGIN.y - 18} textAnchor="end">
          {name("no")}
        </text>
        <text className="sworld-label" x={TARGETS[0].x + 12} y={TARGETS[0].y - 20}>
          {name("ae")}
        </text>
        <text className="sworld-label" x={TARGETS[1].x - 12} y={TARGETS[1].y - 24} textAnchor="end">
          {name("qa")}
        </text>
        <text className="sworld-label" x={TARGETS[2].x - 12} y={TARGETS[2].y + 44} textAnchor="end">
          {name("sa")}
        </text>
      </svg>
      <figcaption>{map.legend}</figcaption>
    </figure>
  );
}
