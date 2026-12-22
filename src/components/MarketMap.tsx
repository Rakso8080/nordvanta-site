"use client";

import { useEffect, useMemo, useState } from "react";
import { MAP, project } from "@/lib/worldDots";
import { PLACE_COORDS } from "@/lib/places";
import type { Dictionary } from "@/i18n";
import { useSound } from "./SoundProvider";

type MapDict = Dictionary["home"]["reach"]["map"];

const MARKET_IDS = ["ae", "qa", "sa"] as const;

const LABEL_CLASS: Record<string, string> = {
  no: "is-left",
  jotunheimen: "is-top",
  ae: "is-right",
  qa: "is-top",
};

function distance(ax: number, ay: number, bx: number, by: number) {
  return Math.hypot(ax - bx, ay - by);
}

export default function MarketMap({ map }: { map: MapDict }) {
  const [active, setActive] = useState("jotunheimen");
  const [drawn, setDrawn] = useState(false);
  const { play } = useSound();

  useEffect(() => {
    const t = window.setTimeout(() => setDrawn(true), 250);
    return () => window.clearTimeout(t);
  }, []);

  const dots = useMemo(
    () =>
      MAP.dots.split(" ").map((pair) => {
        const [x, y] = pair.split(",").map(Number);
        return { x, y };
      }),
    [],
  );

  const positions = useMemo(() => {
    const out: Record<string, { x: number; y: number }> = {};
    for (const [id, [lon, lat]] of Object.entries(PLACE_COORDS)) out[id] = project(lon, lat);
    return out;
  }, []);

  const origin = positions.no;

  const arcs = useMemo(
    () =>
      MARKET_IDS.map((id, i) => {
        const target = positions[id];
        const dx = target.x - origin.x;
        const dy = target.y - origin.y;
        const mx = (origin.x + target.x) / 2;
        const my = (origin.y + target.y) / 2;
        const cx = mx + dy * 0.2;
        const cy = my - dx * 0.2;
        return {
          id,
          d: `M ${origin.x} ${origin.y} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${target.x} ${target.y}`,
          delay: 0.2 + i * 0.18,
        };
      }),
    [origin, positions],
  );

  const markerNodes = map.nodes.filter((node) => PLACE_COORDS[node.id]);
  const selected = map.nodes.find((node) => node.id === active) ?? map.nodes[0];

  const select = (id: string) => {
    setActive(id);
    play("tap");
  };

  const dotClass = (x: number, y: number) => {
    if (distance(x, y, origin.x, origin.y) < 15) return "is-origin";
    for (const id of MARKET_IDS) {
      if (distance(x, y, positions[id].x, positions[id].y) < 15) return "is-market";
    }
    return "";
  };

  return (
    <div className="map-shell">
      <div className="map-stage">
        <svg
          className="map-svg"
          viewBox={`0 0 ${MAP.width} ${MAP.height}`}
          role="img"
          aria-label={map.ariaLabel}
        >
          <g>
            {dots.map((dot, i) => (
              <circle
                key={i}
                className={`map-dot ${dotClass(dot.x, dot.y)}`.trim()}
                cx={dot.x}
                cy={dot.y}
                r={2.15}
              />
            ))}
          </g>
          <g>
            {arcs.map((arc) => (
              <path
                key={arc.id}
                className={`map-arc ${drawn ? "is-active" : ""}`.trim()}
                d={arc.d}
                style={{ transitionDelay: `${arc.delay}s` }}
              />
            ))}
          </g>
        </svg>

        {markerNodes.map((node) => {
          const pos = positions[node.id];
          const left = (pos.x / MAP.width) * 100;
          const top = (pos.y / MAP.height) * 100;
          const isJotun = node.id === "jotunheimen";
          const content = (
            <>
              <span className={`map-node-dot ${isJotun ? "is-jotun" : ""}`.trim()} aria-hidden="true" />
              <span className={`map-node-label ${LABEL_CLASS[node.id] ?? ""}`.trim()}>
                {node.name}
              </span>
            </>
          );
          if (isJotun) {
            return (
              <button
                key={node.id}
                type="button"
                className="map-node is-marker"
                style={{ left: `${left}%`, top: `${top}%` }}
                aria-pressed={active === node.id}
                aria-label={`${node.name} — ${node.role}`}
                onClick={() => select(node.id)}
              >
                {content}
              </button>
            );
          }
          return (
            <button
              key={node.id}
              type="button"
              className="map-node"
              style={{ left: `${left}%`, top: `${top}%` }}
              aria-pressed={active === node.id}
              aria-label={`${node.name} — ${node.role}`}
              onClick={() => select(node.id)}
            >
              {content}
            </button>
          );
        })}
      </div>

      <div className="map-panel" aria-live="polite">
        <div>
          <p className="map-panel-role">{selected.role}</p>
          <p className="map-panel-name">{selected.name}</p>
        </div>
        <p className="map-panel-text">{selected.text}</p>
      </div>

      <div className="map-legend" role="group" aria-label={map.selectLabel}>
        {map.nodes.map((node) => (
          <button
            key={node.id}
            type="button"
            className="map-pill"
            aria-pressed={active === node.id}
            onClick={() => select(node.id)}
          >
            {node.name}
          </button>
        ))}
      </div>
    </div>
  );
}
