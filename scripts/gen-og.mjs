// Builds the static share image (public/images/og.png, 1200x630) with sharp.
// Run: node scripts/gen-og.mjs
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#16354A"/>
      <stop offset="60%" stop-color="#101E2A"/>
      <stop offset="100%" stop-color="#0B1720"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect x="80" y="80" width="56" height="2" fill="#C6AE83"/>
  <text x="156" y="90" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="22" letter-spacing="8" fill="#C7DDE5">NORWEGIAN ORIGIN</text>
  <text x="78" y="352" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="104" font-weight="600" letter-spacing="14" fill="#F7FAFA">NORDVANTA</text>
  <text x="80" y="412" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="40" letter-spacing="1" fill="#C7DDE5">Norwegian Origin. Global Appeal.</text>
  <text x="80" y="558" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="21" letter-spacing="3" fill="#9FB6C2">WATER · FOOD · DESIGN · WOOL</text>
  <text x="1120" y="558" text-anchor="end" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="21" letter-spacing="3" fill="#C6AE83">CONCEPT IN DEVELOPMENT</text>
</svg>`;

await mkdir("public/images", { recursive: true });
await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile("public/images/og.png");
console.log("wrote public/images/og.png");
