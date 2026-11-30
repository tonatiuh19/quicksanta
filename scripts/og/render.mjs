// Regenerate public/og-image.png (1200×630 social share image) from scripts/og/og-image.html: `npm run og:image`.
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const icon = "data:image/png;base64," + readFileSync("public/icon-512.png").toString("base64");
const html = readFileSync("scripts/og/og-image.html", "utf8").replace("ICON", icon);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(html, { waitUntil: "networkidle" });
await p.screenshot({ path: "public/og-image.png" });
await b.close();
console.log("✅ public/og-image.png");
