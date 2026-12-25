// Build script: src/* -> deployable artifacts at the repo root (GitHub Pages serves root).
// Usage: node scripts/build.mjs [--bump]
// --bump increments the cache-busting version used by index.html (?v=N) and service-worker.js (CACHE).
import { readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";

const bump = process.argv.includes("--bump");

const indexSrc = readFileSync("src/index.html", "utf8");
const swSrc = readFileSync("src/service-worker.js", "utf8");

// Optional cache-busting bump: align index.html ?v=N and service-worker CACHE.
let indexOut = indexSrc;
let swOut = swSrc;
if (bump) {
  const vMatch = indexOut.match(/\?v=(\d+)/);
  const cMatch = swOut.match(/schedule-maker-v(\d+)/);
  const next = Math.max(vMatch ? +vMatch[1] : 0, cMatch ? +cMatch[1] : 0) + 1;
  indexOut = indexOut.replace(/styles\.min\.css\?v=\d+/, `styles.min.css?v=${next}`)
                     .replace(/app\.min\.js\?v=\d+/, `app.min.js?v=${next}`);
  swOut = swOut.replace(/schedule-maker-v\d+/, `schedule-maker-v${next}`);
  // Persist the bump to source too so later builds and bumps stay in lockstep.
  writeFileSync("src/index.html", indexOut);
  writeFileSync("src/service-worker.js", swOut);
  console.log(`Cache version -> v${next}`);
}

// Minify JS and CSS
execSync("npx terser src/app.js --compress --mangle --output app.min.js", { stdio: "inherit" });
execSync("npx clean-css-cli -o styles.min.css src/styles.css", { stdio: "inherit" });

// Copy HTML + service worker to root
writeFileSync("index.html", indexOut);
writeFileSync("service-worker.js", swOut);

console.log("Build complete: index.html, app.min.js, styles.min.css, service-worker.js");
