/**
 * Builds the one-page partner brief PDF from confirmed facts only.
 * Run: node scripts/gen-brief.mjs
 * Output: public/downloads/nordvanta-partner-brief.pdf
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const root = process.cwd();

function envValue(key, fallback) {
  const file = path.join(root, ".env.local");
  if (existsSync(file)) {
    for (const line of readFileSync(file, "utf8").split("\n")) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (match && match[1] === key) return match[2].replace(/^["']|["']$/g, "");
    }
  }
  return process.env[key] || fallback;
}

const site = envValue("NEXT_PUBLIC_SITE_URL", "https://www.nordvanta.no").replace(/\/$/, "");
const email = envValue("NEXT_PUBLIC_CONTACT_EMAIL", "");
const contactEmail = email || "To be confirmed";

const categories = [
  ["01", "Norwegian water", "Mountain water concept, hospitality formats, private label."],
  ["02", "Norwegian food", "Chocolate, confectionery, preserves, traditional specialties."],
  ["03", "Norwegian design", "Interiors, ceramics, glass, home accessories."],
  ["04", "Clothing & wool", "Knitwear, wool accessories, outdoor clothing."],
  ["05", "Culture & gifts", "Troll figures, souvenirs, premium gift collections."],
  ["06", "Outdoor & lifestyle", "Hiking equipment, outdoor accessories, lifestyle."],
];

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>NORDVANTA — Partner brief</title>
<style>
  @page { size: A4; margin: 14mm 15mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    background: #f7fafa;
    color: #101e2a;
    font-family: "Helvetica Neue", Arial, sans-serif;
    font-size: 9.6pt;
    line-height: 1.45;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .top {
    display: flex; align-items: flex-end; justify-content: space-between;
    border-bottom: 1px solid #c6ae83; padding-bottom: 6mm;
  }
  .wordmark { font-size: 15pt; letter-spacing: 0.34em; font-weight: 600; }
  .tag { font-size: 7.6pt; letter-spacing: 0.16em; text-transform: uppercase; color: #6b757a; }
  h1 {
    font-family: "Cormorant Garamond", Georgia, serif;
    font-size: 27pt; line-height: 1.1; font-weight: 500;
    margin: 8mm 0 3mm; letter-spacing: -0.01em;
  }
  .lead { font-size: 10.4pt; color: #34434c; max-width: 165mm; }
  .status {
    margin: 6mm 0 0; padding: 4mm 5mm;
    border-left: 2px solid #c6ae83; background: #ffffff;
    font-size: 8.8pt; color: #34434c;
  }
  .status strong { color: #101e2a; }
  h2 {
    margin: 8mm 0 3mm; font-size: 7.8pt; letter-spacing: 0.22em;
    text-transform: uppercase; color: #8a7346; font-weight: 600;
  }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm 8mm; }
  .cat { border-top: 1px solid rgba(16,30,42,0.14); padding-top: 2mm; }
  .cat .n { font-size: 7pt; color: #8a7346; letter-spacing: 0.12em; }
  .cat .name { font-weight: 600; font-size: 9.4pt; margin-top: 0.5mm; }
  .cat .text { color: #4d5c64; font-size: 8.4pt; }
  .steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5mm; }
  .step .n { font-size: 7pt; color: #8a7346; letter-spacing: 0.12em; }
  .step .t { font-weight: 600; margin-top: 1mm; }
  .step .x { color: #4d5c64; font-size: 8.4pt; }
  .contact {
    margin-top: 8mm; padding: 5mm 6mm; background: #101e2a; color: #f7fafa;
    display: grid; grid-template-columns: 1fr 1fr; gap: 2mm 8mm;
  }
  .contact .k { font-size: 7pt; letter-spacing: 0.18em; text-transform: uppercase; color: #c6ae83; }
  .contact .v { font-size: 9.6pt; }
  .foot { margin-top: 5mm; font-size: 7.4pt; color: #6b757a; line-height: 1.5; }
  .avoid { break-inside: avoid; }
</style>
</head>
<body>
  <div class="top">
    <div class="wordmark">NORDVANTA</div>
    <div class="tag">Partner brief · Concept stage</div>
  </div>

  <h1>Norwegian mountain water.<br>One export partner for Norway.</h1>
  <p class="lead">
    NORDVANTA is a Norwegian brand and export partner. Our flagship category is premium
    Norwegian mountain water, inspired by Jotunheimen. Around it, we connect international
    buyers with selected Norwegian products and suppliers.
  </p>

  <p class="status">
    <strong>Status:</strong> a concept in development. The water is a visualisation, not a product for sale.
    No water source, bottling facility, laboratory analysis, certification, price or availability is
    confirmed or claimed. The product categories show sourcing potential only, not a shop.
  </p>

  <h2>What we can source from Norway</h2>
  <div class="grid">
    ${categories
      .map(
        ([n, name, text]) =>
          `<div class="cat avoid"><div class="n">${n}</div><div class="name">${name}</div><div class="text">${text}</div></div>`,
      )
      .join("\n    ")}
  </div>

  <h2>Priority markets</h2>
  <p class="lead" style="font-size:9.4pt">
    The United Arab Emirates, Qatar and Saudi Arabia. We approach each market through dialogue
    with local partners. We do not claim active operations, distribution or shipping routes.
  </p>

  <h2>How a partnership starts</h2>
  <div class="steps">
    <div class="step avoid"><div class="n">01</div><div class="t">First contact</div><div class="x">You send a short request: market, channel, volumes and timeline.</div></div>
    <div class="step avoid"><div class="n">02</div><div class="t">A clear reply</div><div class="x">We reply by email with the questions we need, and the fit we see.</div></div>
    <div class="step avoid"><div class="n">03</div><div class="t">Agreed in writing</div><div class="x">Every next step, sample or term is confirmed in writing by both sides.</div></div>
  </div>

  <div class="contact avoid">
    <div><div class="k">Business email</div><div class="v">${contactEmail}</div></div>
    <div><div class="k">Website</div><div class="v">${site.replace(/^https?:\/\//, "")}</div></div>
    <div><div class="k">Country</div><div class="v">Norway</div></div>
    <div><div class="k">Languages</div><div class="v">English · Norwegian · Arabic</div></div>
  </div>

  <p class="foot">
    This brief is a concept document. It is not an offer for sale. The bottle is a design visualisation.
    Statements about origin, production, documentation and markets are published only after verification.
    NORDVANTA — Norwegian Origin. Global Appeal.
  </p>
</body>
</html>`;

const tmp = mkdtempSync(path.join(tmpdir(), "nv-brief-"));
const htmlPath = path.join(tmp, "brief.html");
writeFileSync(htmlPath, html, "utf8");

const outDir = path.join(root, "public", "downloads");
mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, "nordvanta-partner-brief.pdf");

const chrome =
  process.env.CHROME_PATH ||
  (existsSync("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    : null);

if (!chrome) {
  console.error("Chrome not found. Set CHROME_PATH to print the PDF.");
  process.exit(1);
}

execFileSync(
  chrome,
  [
    "--headless=new",
    "--disable-gpu",
    "--no-pdf-header-footer",
    "--no-sandbox",
    `--print-to-pdf=${outPath}`,
    `file://${htmlPath}`,
  ],
  { stdio: "inherit" },
);

console.log(`Wrote ${path.relative(root, outPath)}`);
