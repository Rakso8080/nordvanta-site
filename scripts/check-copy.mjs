import { build } from "esbuild";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const dir = mkdtempSync(path.join(tmpdir(), "nv-copy-"));
const out = path.join(dir, "i18n.mjs");
await build({ entryPoints: ["src/i18n/index.ts"], bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "silent" });
const mod = await import(out);
const dicts = { en: mod.getDictionary("en"), no: mod.getDictionary("no"), ar: mod.getDictionary("ar") };
function paths(obj, prefix = "") {
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    const p = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) out.push(...paths(v, p));
    else out.push(p);
  }
  return out;
}
const base = new Set(paths(dicts.en));
const get = (o, p) => p.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
for (const loc of ["en", "no", "ar"]) {
  const set = new Set(paths(dicts[loc]));
  const missing = [...base].filter((p) => !set.has(p));
  console.log(loc, "keys:", set.size, "missing:", missing.length, "extra:", [...set].filter((p) => !base.has(p)).length);
  if (missing.length) console.log("  missing:", missing.slice(0, 20).join(", "));
}
const same = [...base].filter((p) => {
  const v = get(dicts.en, p);
  return typeof v === "string" && dicts.no && get(dicts.no, p) === v && get(dicts.en, p).length > 3;
});
console.log("EN strings identical in NO:", same.length);
console.log(same.slice(0, 25).join("\n"));
const sameAr = [...base].filter((p) => typeof get(dicts.en, p) === "string" && get(dicts.ar, p) === get(dicts.en, p) && get(dicts.en, p).length > 3);
console.log("EN strings identical in AR:", sameAr.length);
console.log(sameAr.slice(0, 25).join("\n"));
