"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { CONTACT, type Locale } from "@/config/site";
import type { Dictionary } from "@/i18n";
import { track } from "@/lib/track";
import { useSound } from "./SoundProvider";
import { Arrow, CheckIcon } from "./Icons";

type FieldName = "name" | "company" | "country" | "email" | "type" | "message";

type Values = Record<FieldName, string> & {
  products: string;
  quantities: string;
  website: string;
};

const EMPTY: Values = {
  name: "",
  company: "",
  country: "",
  email: "",
  type: "",
  products: "",
  quantities: "",
  message: "",
  website: "",
};

const FIELD_ORDER: FieldName[] = ["name", "company", "country", "email", "type", "message"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type EnquiryFormProps = {
  dict: Dictionary;
  locale: Locale;
  defaultType?: string;
  heading?: string;
  subheading?: string;
};

export default function EnquiryForm({
  dict,
  locale,
  defaultType = "",
  heading,
  subheading,
}: EnquiryFormProps) {
  const f = dict.form;
  const uid = useId();
  const { play } = useSound();
  const [values, setValues] = useState<Values>({ ...EMPTY, type: defaultType });
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorCode, setErrorCode] = useState<string>("generic");
  const startedAt = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  /* Keep the enquiry type in sync when a link arrives with a preselected type. */
  useEffect(() => {
    if (defaultType) setValues((prev) => ({ ...prev, type: defaultType }));
  }, [defaultType]);

  const fieldId = (name: string) => `${uid}-${name}`;

  const setField = (name: keyof Values, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => {
      if (!(name in prev)) return prev;
      const next = { ...prev };
      delete next[name as FieldName];
      return next;
    });
  };

  const validate = (v: Values) => {
    const next: Partial<Record<FieldName, string>> = {};
    if (v.name.trim().length < 2) next.name = f.errors.name;
    if (v.company.trim().length < 2) next.company = f.errors.company;
    if (!v.country) next.country = f.errors.country;
    if (!EMAIL_RE.test(v.email.trim())) next.email = f.errors.email;
    if (!v.type) next.type = f.errors.type;
    if (v.message.trim().length < 10) next.message = f.errors.message;
    return next;
  };

  const focusFirstError = () => {
    window.setTimeout(() => {
      formRef.current
        ?.querySelector<HTMLElement>(".has-error input, .has-error select, .has-error textarea")
        ?.focus();
    }, 60);
  };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return;

    const localErrors = validate(values);
    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors);
      setStatus("idle");
      setErrorCode("validation");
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
        body: JSON.stringify({ ...values, locale, startedAt: startedAt.current }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; code?: string; fieldErrors?: Record<string, string> }
        | null;

      if (res.ok && data?.ok) {
        setStatus("success");
        play("success");
        track("enquiry_sent", { kind: "enquiry", type: values.type, locale });
        return;
      }

      if (res.status === 400 && data?.fieldErrors) {
        const mapped: Partial<Record<FieldName, string>> = {};
        for (const key of FIELD_ORDER) {
          const code = data.fieldErrors[key];
          if (code) {
            mapped[key] = (f.errors as Record<string, string>)[code] ?? f.errors.message;
          }
        }
        setErrors(mapped);
        setStatus("idle");
        setErrorCode("validation");
        focusFirstError();
        return;
      }

      setStatus("error");
      const code =
        data?.code === "rate_limited"
          ? "rateLimited"
          : data?.code === "not_configured"
            ? "notConfigured"
            : "generic";
      setErrorCode(code);
      track("enquiry_failed", { kind: "enquiry", code, locale });
    } catch {
      setStatus("error");
      setErrorCode("generic");
      track("enquiry_failed", { kind: "enquiry", code: "network", locale });
    }
  }

  const reset = () => {
    setValues({ ...EMPTY, type: defaultType });
    setErrors({});
    setErrorCode("generic");
    setStatus("idle");
    startedAt.current = Date.now();
  };

  const errorMessage =
    errorCode === "rateLimited"
      ? f.error.rateLimited
      : errorCode === "notConfigured"
        ? f.error.notConfigured
        : f.error.generic;

  const hasFieldErrors = Object.keys(errors).length > 0;

  if (status === "success") {
    return (
      <div className="form-card">
        <div className="form-success" role="status" aria-live="polite">
          <span className="form-success-mark" aria-hidden="true">
            <CheckIcon />
          </span>
          <h3>{f.success.title}</h3>
          <p>{f.success.text}</p>
          <button type="button" className="btn-link" onClick={reset}>
            {f.success.again}
            <Arrow />
          </button>
        </div>
      </div>
    );
  }

  const fieldClass = (name: FieldName) => `field ${errors[name] ? "has-error" : ""}`.trim();
  const describedBy = (name: FieldName) => (errors[name] ? `${fieldId(name)}-error` : undefined);

  return (
    <div className="form-card">
      {heading ? <h3 className="form-heading">{heading}</h3> : null}
      {subheading ? <p className="form-sub">{subheading}</p> : null}

      <form ref={formRef} onSubmit={onSubmit} noValidate>
        {status === "error" ? (
          <div className="form-alert" role="alert">
            <strong>{f.error.title}</strong>
            {errorMessage}
            {CONTACT.email ? (
              <p className="form-alert-direct">
                <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
              </p>
            ) : null}
          </div>
        ) : null}

        {errorCode === "validation" && hasFieldErrors ? (
          <div className="form-alert" role="alert">
            {f.error.summary}
          </div>
        ) : null}

        <div className="form-grid">
          <div className={fieldClass("name")}>
            <label htmlFor={fieldId("name")}>{f.name}</label>
            <input
              id={fieldId("name")}
              name="name"
              type="text"
              autoComplete="name"
              placeholder={f.namePh}
              value={values.name}
              onChange={(e) => setField("name", e.target.value)}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={describedBy("name")}
              required
            />
            {errors.name ? (
              <p className="field-error" id={`${fieldId("name")}-error`}>
                {errors.name}
              </p>
            ) : null}
          </div>

          <div className={fieldClass("company")}>
            <label htmlFor={fieldId("company")}>{f.company}</label>
            <input
              id={fieldId("company")}
              name="company"
              type="text"
              autoComplete="organization"
              placeholder={f.companyPh}
              value={values.company}
              onChange={(e) => setField("company", e.target.value)}
              aria-invalid={errors.company ? true : undefined}
              aria-describedby={describedBy("company")}
              required
            />
            {errors.company ? (
              <p className="field-error" id={`${fieldId("company")}-error`}>
                {errors.company}
              </p>
            ) : null}
          </div>

          <div className={fieldClass("country")}>
            <label htmlFor={fieldId("country")}>{f.country}</label>
            <select
              id={fieldId("country")}
              name="country"
              autoComplete="country-name"
              value={values.country}
              onChange={(e) => setField("country", e.target.value)}
              aria-invalid={errors.country ? true : undefined}
              aria-describedby={describedBy("country")}
              required
            >
              <option value="" disabled>
                {f.countryPh}
              </option>
              {f.countries.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
              <option value="Other">{f.countryOther}</option>
            </select>
            {errors.country ? (
              <p className="field-error" id={`${fieldId("country")}-error`}>
                {errors.country}
              </p>
            ) : null}
          </div>

          <div className={fieldClass("email")}>
            <label htmlFor={fieldId("email")}>{f.email}</label>
            <input
              id={fieldId("email")}
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder={f.emailPh}
              value={values.email}
              onChange={(e) => setField("email", e.target.value)}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={describedBy("email")}
              required
            />
            {errors.email ? (
              <p className="field-error" id={`${fieldId("email")}-error`}>
                {errors.email}
              </p>
            ) : null}
          </div>

          <div className={`${fieldClass("type")} field-full`}>
            <label htmlFor={fieldId("type")}>{f.type}</label>
            <select
              id={fieldId("type")}
              name="type"
              value={values.type}
              onChange={(e) => setField("type", e.target.value)}
              aria-invalid={errors.type ? true : undefined}
              aria-describedby={describedBy("type")}
              required
            >
              <option value="" disabled>
                {f.typePh}
              </option>
              {f.types.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {errors.type ? (
              <p className="field-error" id={`${fieldId("type")}-error`}>
                {errors.type}
              </p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor={fieldId("products")}>{f.products}</label>
            <input
              id={fieldId("products")}
              name="products"
              type="text"
              maxLength={300}
              placeholder={f.productsPh}
              value={values.products}
              onChange={(e) => setField("products", e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor={fieldId("quantities")}>{f.quantities}</label>
            <input
              id={fieldId("quantities")}
              name="quantities"
              type="text"
              maxLength={300}
              placeholder={f.quantitiesPh}
              value={values.quantities}
              onChange={(e) => setField("quantities", e.target.value)}
            />
          </div>

          <div className={`${fieldClass("message")} field-full`}>
            <label htmlFor={fieldId("message")}>{f.message}</label>
            <textarea
              id={fieldId("message")}
              name="message"
              rows={5}
              placeholder={f.messagePh}
              value={values.message}
              onChange={(e) => setField("message", e.target.value)}
              aria-invalid={errors.message ? true : undefined}
              aria-describedby={describedBy("message")}
              required
            />
            {errors.message ? (
              <p className="field-error" id={`${fieldId("message")}-error`}>
                {errors.message}
              </p>
            ) : null}
          </div>

          <div className="hp" aria-hidden="true">
            <label htmlFor={fieldId("website")}>{f.honeypot}</label>
            <input
              id={fieldId("website")}
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={values.website}
              onChange={(e) => setField("website", e.target.value)}
            />
          </div>
        </div>

        <div className="form-foot">
          <p className="form-privacy">
            {f.privacy}{" "}
            <Link href={`/${locale}/contact/#privacy`}>{f.privacyLink}</Link>
          </p>
          <p className="form-direct">
            {f.preferEmail}{" "}
            {CONTACT.email ? (
              <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
            ) : (
              <span className="detail-tbc">{dict.common.toBeConfirmed}</span>
            )}
          </p>
          <button type="submit" className="btn btn-navy" disabled={status === "submitting"}>
            {status === "submitting" ? f.submitting : f.submit}
            <Arrow />
          </button>
        </div>
      </form>
    </div>
  );
}
