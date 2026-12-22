"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { IMG, type ImageKey, type Locale } from "@/config/site";
import type { Extras } from "@/i18n";
import { Arrow, CheckIcon } from "./Icons";
import { Lines, Reveal } from "./Reveal";
import { portfolioHref, readPortfolio, writePortfolio } from "@/lib/portfolio";

type Catalog = Extras["catalog"];
type CatalogItem = Catalog["categories"][number]["items"][number] & { categoryName: string };

export default function CatalogExplorer({ catalog, locale }: { catalog: Catalog; locale: Locale }) {
  const c = catalog;
  const router = useRouter();
  const [category, setCategory] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);
  const label = c.labels;

  const allItems = useMemo<CatalogItem[]>(
    () =>
      c.categories.flatMap((cat) => cat.items.map((item) => ({ ...item, categoryName: cat.name }))),
    [c.categories],
  );

  const byId = useMemo(() => {
    const map = new Map<string, CatalogItem>();
    allItems.forEach((item) => map.set(item.id, item));
    return map;
  }, [allItems]);

  useEffect(() => {
    setSelected(readPortfolio().filter((id) => byId.has(id)));
  }, [byId]);

  const visibleCategories = category === "all" ? c.categories : c.categories.filter((cat) => cat.id === category);

  const commit = (ids: string[]) => {
    setSelected(ids);
    writePortfolio(ids);
  };

  const toggle = (id: string) => {
    commit(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  };

  const requestOne = (id: string) => {
    const next = selected.includes(id) ? selected : [...selected, id];
    commit(next);
    router.push(portfolioHref(locale));
  };

  const selectedItems = selected.map((id) => byId.get(id)).filter((x): x is CatalogItem => Boolean(x));

  return (
    <section className="section theme-light theme-white catalog-section" id="catalogue" aria-labelledby="catalog-title">
      <div className="container">
        <div className="split-head">
          <div>
            <Reveal>
              <p className="eyebrow">{c.eyebrow}</p>
            </Reveal>
            <Lines as="h2" id="catalog-title" className="h2" lines={c.titleLines} />
          </div>
          <Reveal delay={140}>
            <p className="lead">{c.lead}</p>
          </Reveal>
        </div>
        <Reveal>
          <p className="collection-note">{c.note}</p>
        </Reveal>

        <div className="catalog-filters" role="group" aria-label={label.categoriesLabel}>
          <button
            type="button"
            className="catalog-filter"
            aria-pressed={category === "all"}
            onClick={() => setCategory("all")}
          >
            {label.all}
          </button>
          {c.categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className="catalog-filter"
              aria-pressed={category === cat.id}
              onClick={() => setCategory(cat.id)}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="catalog-layout">
          <div className="catalog-main">
            {visibleCategories.map((cat) => (
              <section key={cat.id} id={`catalog-${cat.id}`} className="catalog-category" aria-labelledby={`catalog-${cat.id}-title`}>
                <div className="catalog-category-head">
                  <h3 id={`catalog-${cat.id}-title`} className="catalog-category-name">
                    {cat.name}
                  </h3>
                  <p className="catalog-category-tag">{cat.tagline}</p>
                </div>
                <div className="catalog-grid">
                  {cat.items.map((item) => {
                    const isSelected = selected.includes(item.id);
                    return (
                      <article
                        key={item.id}
                        className={`catalog-card ${isSelected ? "is-selected" : ""}`.trim()}
                        id={`catalog-item-${item.id}`}
                      >
                        <div className="catalog-media">
                          <Image
                            src={IMG[cat.img as ImageKey] ?? IMG.bottle}
                            alt=""
                            fill
                            sizes="(max-width: 680px) 92vw, (max-width: 1100px) 45vw, 28vw"
                            className="catalog-img"
                          />
                          <span className="catalog-cat-pill">{cat.name}</span>
                        </div>
                        <div className="catalog-card-body">
                          <h4 className="catalog-item-name">{item.name}</h4>
                          <p className="catalog-item-desc">{item.desc}</p>
                          <p className="catalog-meta">
                            <span>{label.variants}</span>
                            {item.variants}
                          </p>
                          <p className="catalog-meta">
                            <span>{label.origin}</span>
                            <em>{item.origin || label.originPending}</em>
                          </p>
                          <div className="catalog-actions">
                            <button
                              type="button"
                              className={`catalog-toggle ${isSelected ? "is-on" : ""}`.trim()}
                              aria-pressed={isSelected}
                              onClick={() => toggle(item.id)}
                            >
                              {isSelected ? <CheckIcon /> : null}
                              {isSelected ? label.added : label.add}
                            </button>
                            <button
                              type="button"
                              className="catalog-quote"
                              title={label.quoteHint}
                              onClick={() => requestOne(item.id)}
                            >
                              {label.request}
                              <Arrow />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          <aside className="catalog-tray" aria-label={label.trayLabel}>
            <p className="catalog-tray-label">{label.trayLabel}</p>
            <p className="catalog-tray-count" aria-live="polite">
              <strong>{selectedItems.length}</strong> {label.trayCount}
            </p>
            {selectedItems.length === 0 ? (
              <p className="catalog-tray-empty">{label.trayEmpty}</p>
            ) : (
              <ul className="catalog-tray-list">
                {selectedItems.map((item) => (
                  <li key={item.id}>
                    <span>
                      <small>{item.categoryName}</small>
                      {item.name}
                    </span>
                    <button
                      type="button"
                      aria-label={`${label.remove}: ${item.name}`}
                      onClick={() => toggle(item.id)}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="catalog-tray-actions">
              {selectedItems.length > 0 ? (
                <Link className="btn btn-navy" href={portfolioHref(locale)}>
                  {label.send}
                  <Arrow />
                </Link>
              ) : (
                <span className="btn btn-navy is-disabled" aria-disabled="true">
                  {label.send}
                  <Arrow />
                </span>
              )}
              {selectedItems.length > 0 ? (
                <button type="button" className="catalog-clear" onClick={() => commit([])}>
                  {label.clear}
                </button>
              ) : null}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
