import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export const runtime = "nodejs";

const ENQUIRY_TYPES = [
  "water",
  "sourcing",
  "distribution",
  "hospitality",
  "private_label",
  "supplier",
  "general",
];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* Simple in-memory rate limit: 5 enquiries per IP per 10 minutes. */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function isRateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

function fail(code: string, status: number, fieldErrors?: Record<string, string>) {
  return NextResponse.json({ ok: false, code, fieldErrors }, { status });
}

type Mail = { to: string; replyTo?: string; subject: string; text: string; html: string };

/** Sends one email through Resend or SMTP. Returns false when delivery failed. */
async function deliver(mail: Mail): Promise<boolean> {
  try {
    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (resendKey) {
      const from = process.env.ENQUIRY_FROM_EMAIL?.trim() || "NORDVANTA <onboarding@resend.dev>";
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [mail.to],
          reply_to: mail.replyTo,
          subject: mail.subject,
          text: mail.text,
          html: mail.html,
        }),
      });
      if (!response.ok) {
        console.error("Enquiry form: Resend error", response.status, await response.text().catch(() => ""));
        return false;
      }
      return true;
    }

    const smtpHost = process.env.SMTP_HOST?.trim();
    if (smtpHost) {
      const port = Number(process.env.SMTP_PORT || 587);
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port,
        secure: process.env.SMTP_SECURE === "true" || port === 465,
        auth: process.env.SMTP_USER
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || "" }
          : undefined,
      });
      await transporter.sendMail({
        from:
          process.env.ENQUIRY_FROM_EMAIL?.trim() ||
          process.env.SMTP_USER ||
          "NORDVANTA <noreply@localhost>",
        to: mail.to,
        replyTo: mail.replyTo,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
      });
      return true;
    }

    console.error("Enquiry form: no email service configured (set RESEND_API_KEY or SMTP_HOST).");
    return false;
  } catch (error) {
    console.error("Enquiry form: delivery failed", error);
    return false;
  }
}

/** Plain confirmation copy sent to the person who filled in the form. */
function autoReply(name: string, message: string): { text: string; html: string } {
  const text = [
    `Hello ${name},`,
    "",
    "We received your request at NORDVANTA. Our team will read it and reply to this address.",
    "",
    "Your message:",
    message,
    "",
    "This is an automatic confirmation. Reply to this email if you want to add something.",
    "",
    "NORDVANTA — Norwegian Origin. Global Appeal.",
  ].join("\n");

  const html = `
    <p>Hello ${escapeHtml(name)},</p>
    <p>We received your request at NORDVANTA. Our team will read it and reply to this address.</p>
    <p><strong>Your message:</strong><br>${escapeHtml(message).replace(/\n/g, "<br>")}</p>
    <p>This is an automatic confirmation. Reply to this email if you want to add something.</p>
    <p>NORDVANTA — Norwegian Origin. Global Appeal.</p>
  `;

  return { text, html };
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return fail("bad_request", 400);
  }

  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const name = text(body.name);
  const company = text(body.company);
  const country = text(body.country);
  const email = text(body.email);
  const type = text(body.type);
  const products = text(body.products);
  const quantities = text(body.quantities);
  const message = text(body.message);
  const locale = text(body.locale);
  const honeypot = text(body.website);
  const startedAt = typeof body.startedAt === "number" ? body.startedAt : 0;
  const kind = text(body.request) === "partnership" ? "partnership" : "enquiry";
  const list = (value: unknown, maxItems: number, maxLen: number) =>
    Array.isArray(value)
      ? value
          .filter((x): x is string => typeof x === "string")
          .map((x) => x.trim())
          .filter(Boolean)
          .slice(0, maxItems)
          .map((x) => x.slice(0, maxLen))
      : [];
  const interests = list(body.interests, 6, 40);
  const businessType = text(body.businessType).slice(0, 60);
  const markets = list(body.markets, 8, 80);
  const portfolio = list(body.portfolio, 40, 160);

  /* Spam protection: hidden honeypot field and minimum form fill time. */
  if (honeypot) return fail("spam", 400);
  const elapsed = Date.now() - startedAt;
  if (!startedAt || elapsed < 1500 || elapsed > 24 * 60 * 60 * 1000) return fail("spam", 400);

  /* Server-side validation. Returns field keys; the client shows them in the user's language. */
  const fieldErrors: Record<string, string> = {};
  if (name.length < 2 || name.length > 120) fieldErrors.name = "name";
  if (company.length < 2 || company.length > 160) fieldErrors.company = "company";
  if (country.length < 2 || country.length > 80) fieldErrors.country = "country";
  if (email.length > 254 || !EMAIL_RE.test(email)) fieldErrors.email = "email";
  if (!ENQUIRY_TYPES.includes(type)) fieldErrors.type = "type";
  if (message.length < 10 || message.length > 5000) fieldErrors.message = "message";
  if (kind === "partnership") {
    if (interests.length === 0) fieldErrors.interests = "interests";
    if (!businessType) fieldErrors.businessType = "businessType";
    if (markets.length === 0) fieldErrors.markets = "markets";
  } else {
    if (products.length > 300) fieldErrors.products = "products";
    if (quantities.length > 300) fieldErrors.quantities = "quantities";
  }
  if (Object.keys(fieldErrors).length > 0) return fail("validation", 400, fieldErrors);

  const ip =
    (request.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  if (isRateLimited(ip)) return fail("rate_limited", 429);

  const to = process.env.ENQUIRY_TO_EMAIL?.trim();
  if (!to) {
    console.error("Enquiry form: ENQUIRY_TO_EMAIL is not set.");
    return fail("not_configured", 503);
  }

  const isPartnership = kind === "partnership";
  const subject = isPartnership
    ? `NORDVANTA partnership request — ${businessType} — ${company}`
    : `NORDVANTA enquiry — ${type} — ${company}`;
  const plain = isPartnership
    ? [
        "New NORDVANTA partnership request",
        "",
        "CONTACT",
        `Name: ${name}`,
        `Company: ${company}`,
        `Country: ${country}`,
        `Business email: ${email}`,
        `Language: ${locale || "en"}`,
        "",
        "INTEREST",
        `Product categories: ${interests.join(", ") || "—"}`,
        `Business type: ${businessType || "—"}`,
        `Market: ${markets.join(", ") || country}`,
        `Selected products: ${portfolio.length ? portfolio.join("; ") : "—"}`,
        `Enquiry type: ${type}`,
        "",
        "REQUIREMENTS",
        message,
      ].join("\n")
    : [
        `Name: ${name}`,
        `Company: ${company}`,
        `Country: ${country}`,
        `Business email: ${email}`,
        `Type of partnership: ${type}`,
        `Products of interest: ${products || "—"}`,
        `Estimated quantities: ${quantities || "—"}`,
        `Language: ${locale || "en"}`,
        "",
        "Additional information:",
        message,
      ].join("\n");

  const html = isPartnership
    ? `
    <h2>New NORDVANTA partnership request</h2>
    <h3>Contact</h3>
    <p>
      <strong>Name:</strong> ${escapeHtml(name)}<br>
      <strong>Company:</strong> ${escapeHtml(company)}<br>
      <strong>Country:</strong> ${escapeHtml(country)}<br>
      <strong>Business email:</strong> ${escapeHtml(email)}<br>
      <strong>Language:</strong> ${escapeHtml(locale || "en")}
    </p>
    <h3>Interest</h3>
    <p>
      <strong>Product categories:</strong> ${escapeHtml(interests.join(", ") || "—")}<br>
      <strong>Business type:</strong> ${escapeHtml(businessType || "—")}<br>
      <strong>Market:</strong> ${escapeHtml(markets.join(", ") || country)}<br>
      <strong>Selected products:</strong> ${escapeHtml(portfolio.length ? portfolio.join("; ") : "—")}<br>
      <strong>Enquiry type:</strong> ${escapeHtml(type)}
    </p>
    <h3>Requirements</h3>
    <p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>
  `
    : `
    <h2>New NORDVANTA business enquiry</h2>
    <p>
      <strong>Name:</strong> ${escapeHtml(name)}<br>
      <strong>Company:</strong> ${escapeHtml(company)}<br>
      <strong>Country:</strong> ${escapeHtml(country)}<br>
      <strong>Business email:</strong> ${escapeHtml(email)}<br>
      <strong>Type of partnership:</strong> ${escapeHtml(type)}<br>
      <strong>Products of interest:</strong> ${escapeHtml(products || "—")}<br>
      <strong>Estimated quantities:</strong> ${escapeHtml(quantities || "—")}<br>
      <strong>Language:</strong> ${escapeHtml(locale || "en")}
    </p>
    <p><strong>Additional information:</strong></p>
    <p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>
  `;

  if (!(await deliver({ to, replyTo: email, subject, text: plain, html }))) {
    return process.env.RESEND_API_KEY || process.env.SMTP_HOST
      ? fail("delivery_failed", 502)
      : fail("not_configured", 503);
  }

  /* A short confirmation for the sender. Best effort: the team mail is what matters. */
  if (process.env.ENQUIRY_AUTOREPLY !== "off") {
    const copy = autoReply(name, message);
    await deliver({
      to: email,
      replyTo: to,
      subject: "NORDVANTA — we received your request",
      text: copy.text,
      html: copy.html,
    });
  }

  return NextResponse.json({ ok: true });
}
