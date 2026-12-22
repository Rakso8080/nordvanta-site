"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import type { Locale } from "@/config/site";
import type { Dictionary, Extras } from "@/i18n";
import { useSound } from "./SoundProvider";
import { Arrow, CheckIcon } from "./Icons";
import { readPortfolio, writePortfolio } from "@/lib/portfolio";
import { track } from "@/lib/track";

type Props = {
  dict: Dictionary;
  extras: Extras;
  locale: Locale;
  defaultType?: string;
};

type ErrorKey = "interest" | "business" | "country" | "name" | "company" | "email" | "message";
type Status = "idle" | "submitting" | "success" | "error";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function presetFor(type: string): { interests?: string[]; businessType?: string } {
  switch (type) {
    case "water":
      return { interests: ["water"] };
    case "sourcing":
      return { interests: ["multiple"] };
    case "distribution":
      return { businessType: "distributor" };
    case "hospitality":
      return { businessType: "hotel" };
    case "private_label":
      return { businessType: "other" };
    case "supplier":
      return { businessType: "other" };
    default:
      return {};
  }
}

/**
 * "Request a Partnership" — a five-step request experience.
 * Step 1 interests · Step 2 business type · Step 3 market · Step 4 requirements
 * · Step 5 review and send. Sends one structured request to /api/enquiry.
 */
export default function PartnershipWizard({ dict, extras, locale, defaultType = "" }: Props) {
  const w = extras.wizard;
  const catalog = extras.catalog;
  const f = dict.form;
  const uid = useId();
  const { play } = useSound();
  const preset = useMemo(() => presetFor(defaultType), [defaultType]);

  const allItems = useMemo(() => {
    const map = new Map<string, { name: string; category: string; categoryId: string }>();
    catalog.categories.forEach((cat) =>
      cat.items.forEach((item) =>
        map.set(item.id, { name: item.name, category: cat.name, categoryId: cat.id }),
      ),
    );
    return map;
  }, [catalog.categories]);

  const [step, setStep] = useState(0);
  const [interests, setInterests] = useState<string[]>(preset.interests ?? []);
  const [businessType, setBusinessType] = useState(preset.businessType ?? "");
  const [country, setCountry] = useState("");
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [portfolio, setPortfolio] = useState<string[]>([]);
  const [errors, setErrors] = useState<Partial<Record<ErrorKey, string>>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [errorCode, setErrorCode] = useState("generic");

  const startedAt = useRef(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  /* Arriving from the catalogue: pre-select the matching product categories. */
  useEffect(() => {
    const ids = readPortfolio().filter((id) => allItems.has(id));
    setPortfolio(ids);
    const categories = Array.from(
      new Set(ids.map((id) => allItems.get(id)!.categoryId)),
    ).filter((id) => id === "water" || id === "food" || id === "design");
    if (ids.length === 0) return;
    const derived = categories.length === 1 ? categories : ["multiple"];
    setInterests((prev) => (prev.length > 0 ? prev : derived));
  }, [allItems]);

  /* Keep the step 1 / step 2 choice in sync when a link arrives with a preset. */
  useEffect(() => {
    if (preset.interests) setInterests((prev) => Array.from(new Set([...prev, ...preset.interests!])));
    if (preset.businessType) setBusinessType(preset.businessType);
  }, [preset]);

  const fieldId = (key: string) => `${uid}-${key}`;
  const interestOptions = w.interests;
  const businessOptions = w.businessTypes;
  const currentStep = w.steps[Math.min(step, w.steps.length - 1)] ?? w.steps[0];

  const clearError = (key: ErrorKey) =>
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });

  const toggleInterest = (value: string) => {
    setInterests((prev) => (prev.includes(value) ? prev.filter((x) => x !== value) : [...prev, value]));
    clearError("interest");
    play("tap");
  };

  const validateStep = (which: number): Partial<Record<ErrorKey, string>> => {
    const next: Partial<Record<ErrorKey, string>> = {};
    if (which === 0 && interests.length === 0) next.interest = w.errors.interest;
    if (which === 1 && !businessOptions.some((b) => b.value === businessType)) next.business = w.errors.business;
    if (which === 2 && !country) next.country = w.errors.country;
    if (which === 3) {
      if (name.trim().length < 2) next.name = w.errors.name;
      if (company.trim().length < 2) next.company = w.errors.company;
      if (!EMAIL_RE.test(email.trim())) next.email = w.errors.email;
      if (message.trim().length < 10) next.message = w.errors.message;
    }
    return next;
  };

  const focusFirstError = () => {
    window.setTimeout(() => {
      cardRef.current?.querySelector<HTMLElement>(".has-error input, .has-error select, .has-error textarea")?.focus();
    }, 50);
  };

  const goTo = (next: number) => {
    setStep(Math.max(0, Math.min(w.steps.length - 1, next)));
    track("wizard_step", { step: next + 1, locale });
    setErrors({});
    window.setTimeout(() => headingRef.current?.focus({ preventScroll: true }), 30);
  };

  const onNext = () => {
    const local = validateStep(step);
    if (Object.keys(local).length > 0) {
      setErrors(local);
      focusFirstError();
      return;
    }
    setErrors({});
    play("tap");
    goTo(step + 1);
  };

  const portfolioNames = portfolio
    .map((id) => allItems.get(id))
    .filter((x): x is { name: string; category: string; categoryId: string } => Boolean(x))
    .map((x) => `${x.category}: ${x.name}`);

  async function submit() {
    if (status === "submitting") return;
    const local = { ...validateStep(0), ...validateStep(1), ...validateStep(2), ...validateStep(3) };
    if (Object.keys(local).length > 0) {
      setErrors(local);
      setStep(0);
      focusFirstError();
      return;
    }
    setErrors({});
    setStatus("submitting");
    play("tap");
    try {
      const res = await fetch("/api/enquiry/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          request: "partnership",
          name,
          company,
          country,
          email,
          type: interests.length === 1 && interests[0] === "water" ? "water" : "sourcing",
          interests,
          businessType,
          markets: [country],
          portfolio: portfolioNames,
          message,
          locale,
          website,
          startedAt: startedAt.current,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; code?: string; fieldErrors?: Record<string, string> }
        | null;
      if (res.ok && data?.ok) {
        setStatus("success");
        play("success");
        track("enquiry_sent", { kind: "partnership", items: portfolio.length, locale });
        return;
      }
      if (res.status === 400 && data?.fieldErrors) {
        const mapped: Partial<Record<ErrorKey, string>> = {};
        const aliases: Record<string, ErrorKey> = {
          interests: "interest",
          businessType: "business",
          markets: "country",
          name: "name",
          company: "company",
          email: "email",
          message: "message",
        };
        Object.keys(data.fieldErrors).forEach((key) => {
          const target = aliases[key];
          if (target) mapped[target] = w.errors[target];
        });
        if (Object.keys(mapped).length > 0) {
          setErrors(mapped);
          setStatus("idle");
          setStep(mapped.interest || mapped.business || mapped.country ? 0 : 3);
          focusFirstError();
          return;
        }
      }
      setStatus("error");
      const code =
        data?.code === "rate_limited"
          ? "rateLimited"
          : data?.code === "not_configured"
            ? "notConfigured"
            : "generic";
      setErrorCode(code);
      track("enquiry_failed", { kind: "partnership", code, locale });
    } catch {
      setStatus("error");
      setErrorCode("generic");
      track("enquiry_failed", { kind: "partnership", code: "network", locale });
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < w.steps.length - 1) onNext();
    else void submit();
  }

  const reset = () => {
    setInterests([]);
    setBusinessType("");
    setCountry("");
    setName("");
    setCompany("");
    setEmail("");
    setMessage("");
    setWebsite("");
    setPortfolio([]);
    writePortfolio([]);
    setErrors({});
    setStatus("idle");
    setErrorCode("generic");
    setStep(0);
    startedAt.current = Date.now();
  };

  const errorMessage =
    errorCode === "rateLimited"
      ? f.error.rateLimited
      : errorCode === "notConfigured"
        ? f.error.notConfigured
        : f.error.generic;

  if (status === "success") {
    return (
      <div className="form-card wizard-card">
        <div className="form-success" role="status" aria-live="polite">
          <span className="form-success-mark" aria-hidden="true">
            <CheckIcon />
          </span>
          <h3>{w.successTitle}</h3>
          <p>{w.successText}</p>
          <button type="button" className="btn-link" onClick={reset}>
            {w.again}
            <Arrow />
          </button>
        </div>
      </div>
    );
  }

  const interestLabels = interests
    .map((value) => interestOptions.find((opt) => opt.value === value)?.label ?? value)
    .join(", ");
  const businessLabel = businessOptions.find((opt) => opt.value === businessType)?.label ?? businessType;
  const hasFieldErrors = Object.keys(errors).length > 0;
  const fieldClass = (key: ErrorKey) => `field ${errors[key] ? "has-error" : ""}`.trim();
  const describedBy = (key: ErrorKey) => (errors[key] ? `${fieldId(key)}-error` : undefined);
  const errorLine = (key: ErrorKey) =>
    errors[key] ? (
      <p className="field-error" id={`${fieldId(key)}-error`}>
        {errors[key]}
      </p>
    ) : null;

  return (
    <div className="form-card wizard-card" ref={cardRef}>
      <div className="wizard-progress">
        <p className="wizard-step-count" aria-hidden="true">
          {w.stepOf} {step + 1} {w.of} {w.steps.length}
        </p>
        <ol className="wizard-steps">
          {w.steps.map((item, i) => (
            <li
              key={item.id}
              className={`${i === step ? "is-current" : ""} ${i < step ? "is-done" : ""}`.trim()}
              aria-current={i === step ? "step" : undefined}
            >
              <span aria-hidden="true">{i < step ? "✓" : String(i + 1).padStart(2, "0")}</span>
              <em>{item.label}</em>
            </li>
          ))}
        </ol>
      </div>

      <form onSubmit={onSubmit} noValidate>
        {status === "error" ? (
          <div className="form-alert" role="alert">
            <strong>{f.error.title}</strong>
            {errorMessage}
          </div>
        ) : null}

        {hasFieldErrors && step !== 4 ? (
          <div className="form-alert" role="alert">
            {f.error.summary}
          </div>
        ) : null}

        <h3 className="wizard-title" ref={headingRef} tabIndex={-1}>
          {currentStep.title}
        </h3>
        <p className="wizard-hint">{currentStep.hint}</p>

        {step === 0 ? (
          <div className="wizard-options" role="group" aria-label={w.interestsLabel}>
            {interestOptions.map((opt) => {
              const on = interests.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  className={`wizard-option ${on ? "is-on" : ""}`.trim()}
                  aria-pressed={on}
                  onClick={() => toggleInterest(opt.value)}
                >
                  <span className="wizard-option-mark" aria-hidden="true">
                    {on ? <CheckIcon /> : null}
                  </span>
                  <span>
                    <strong>{opt.label}</strong>
                    <small>{opt.text}</small>
                  </span>
                </button>
              );
            })}
            {errors.interest ? (
              <p className="field-error wizard-error" role="alert">
                {errors.interest}
              </p>
            ) : null}
          </div>
        ) : null}

        {step === 1 ? (
          <div className="wizard-options wizard-options-2" role="group" aria-label={w.businessLabel}>
            {businessOptions.map((opt) => {
              const on = businessType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  className={`wizard-option ${on ? "is-on" : ""}`.trim()}
                  aria-pressed={on}
                  onClick={() => {
                    setBusinessType(opt.value);
                    clearError("business");
                    play("tap");
                  }}
                >
                  <span className="wizard-option-mark is-radio" aria-hidden="true" />
                  <span>
                    <strong>{opt.label}</strong>
                    <small>{opt.text}</small>
                  </span>
                </button>
              );
            })}
            {errors.business ? (
              <p className="field-error wizard-error" role="alert">
                {errors.business}
              </p>
            ) : null}
          </div>
        ) : null}

        {step === 2 ? (
          <div className="wizard-step-body">
            <div className={`${fieldClass("country")} wizard-field`}>
              <label htmlFor={fieldId("country")}>{w.marketLabel}</label>
              <select
                id={fieldId("country")}
                name="country"
                autoComplete="country-name"
                value={country}
                onChange={(e) => {
                  setCountry(e.target.value);
                  clearError("country");
                }}
                aria-invalid={errors.country ? true : undefined}
                aria-describedby={describedBy("country")}
                required
              >
                <option value="" disabled>
                  {f.countryPh}
                </option>
                {f.countries.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
                <option value="Other">{f.countryOther}</option>
              </select>
              {errorLine("country")}
            </div>
            <p className="wizard-aside">{w.steps[2].hint}</p>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="wizard-step-body">
            <div className="form-grid">
              <div className={fieldClass("name")}>
                <label htmlFor={fieldId("name")}>{w.nameLabel}</label>
                <input
                  id={fieldId("name")}
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder={w.namePh}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearError("name");
                  }}
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={describedBy("name")}
                  required
                />
                {errorLine("name")}
              </div>
              <div className={fieldClass("company")}>
                <label htmlFor={fieldId("company")}>{w.companyLabel}</label>
                <input
                  id={fieldId("company")}
                  name="company"
                  type="text"
                  autoComplete="organization"
                  placeholder={w.companyPh}
                  value={company}
                  onChange={(e) => {
                    setCompany(e.target.value);
                    clearError("company");
                  }}
                  aria-invalid={errors.company ? true : undefined}
                  aria-describedby={describedBy("company")}
                  required
                />
                {errorLine("company")}
              </div>
              <div className={`${fieldClass("email")} field-full`}>
                <label htmlFor={fieldId("email")}>{w.emailLabel}</label>
                <input
                  id={fieldId("email")}
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder={w.emailPh}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearError("email");
                  }}
                  aria-invalid={errors.email ? true : undefined}
                  aria-describedby={describedBy("email")}
                  required
                />
                {errorLine("email")}
              </div>
              <div className="field field-full wizard-portfolio">
                <span className="wizard-field-label">{w.portfolioLabel}</span>
                {portfolio.length === 0 ? (
                  <p className="wizard-portfolio-none">{w.portfolioNone}</p>
                ) : (
                  <ul className="wizard-portfolio-list">
                    {portfolio.map((id) => {
                      const item = allItems.get(id);
                      if (!item) return null;
                      return (
                        <li key={id}>
                          <small>{item.category}</small>
                          {item.name}
                          <button
                            type="button"
                            aria-label={`${extras.catalog.labels.remove}: ${item.name}`}
                            onClick={() => {
                              const next = portfolio.filter((x) => x !== id);
                              setPortfolio(next);
                              writePortfolio(next);
                            }}
                          >
                            ×
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
              <div className={`${fieldClass("message")} field-full`}>
                <label htmlFor={fieldId("message")}>{w.requirementsLabel}</label>
                <textarea
                  id={fieldId("message")}
                  name="message"
                  rows={5}
                  placeholder={w.requirementsPh}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    clearError("message");
                  }}
                  aria-invalid={errors.message ? true : undefined}
                  aria-describedby={describedBy("message")}
                  required
                />
                {errorLine("message")}
              </div>
            </div>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="wizard-step-body">
            <dl className="wizard-review">
              <div>
                <dt>{w.steps[0].label}</dt>
                <dd>
                  {interestLabels || w.reviewEmpty}
                  <button type="button" onClick={() => goTo(0)}>
                    {w.edit}
                  </button>
                </dd>
              </div>
              <div>
                <dt>{w.steps[1].label}</dt>
                <dd>
                  {businessLabel || w.reviewEmpty}
                  <button type="button" onClick={() => goTo(1)}>
                    {w.edit}
                  </button>
                </dd>
              </div>
              <div>
                <dt>{w.steps[2].label}</dt>
                <dd>
                  {country || w.reviewEmpty}
                  <button type="button" onClick={() => goTo(2)}>
                    {w.edit}
                  </button>
                </dd>
              </div>
              <div>
                <dt>{w.nameLabel}</dt>
                <dd>
                  {name}
                  {company ? ` · ${company}` : ""}
                  {email ? ` · ${email}` : ""}
                  <button type="button" onClick={() => goTo(3)}>
                    {w.edit}
                  </button>
                </dd>
              </div>
              <div>
                <dt>{w.portfolioLabel}</dt>
                <dd>
                  {portfolioNames.length > 0 ? portfolioNames.join(" · ") : w.portfolioNone}
                  <button type="button" onClick={() => goTo(3)}>
                    {w.edit}
                  </button>
                </dd>
              </div>
              <div>
                <dt>{w.requirementsLabel}</dt>
                <dd>
                  {message}
                  <button type="button" onClick={() => goTo(3)}>
                    {w.edit}
                  </button>
                </dd>
              </div>
            </dl>
            {hasFieldErrors ? (
              <div className="form-alert" role="alert">
                {f.error.summary}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="hp" aria-hidden="true">
          <label htmlFor={fieldId("website")}>{f.honeypot}</label>
          <input
            id={fieldId("website")}
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <div className="wizard-foot">
          <p className="form-privacy">
            {w.privacy}{" "}
            <Link href={`/${locale}/contact/#privacy`}>{f.privacyLink}</Link>
          </p>
          <div className="wizard-nav">
            {step > 0 ? (
              <button type="button" className="btn btn-ghost" onClick={() => goTo(step - 1)}>
                {w.back}
              </button>
            ) : null}
            <button type="submit" className="btn btn-navy" disabled={status === "submitting"}>
              {step === w.steps.length - 1
                ? status === "submitting"
                  ? w.submitting
                  : w.submit
                : w.next}
              <Arrow />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
