// Writes www/config.js for one app variant. Run before `npx cap sync`.
// APP_VARIANT: "customer" (default) or "admin". APP_URL: the website, e.g. https://turf-booking.vercel.app (optional).
import { writeFileSync } from "node:fs";
import { variant } from "../variants.mjs";
const v = variant();
writeFileSync(new URL("../www/config.js", import.meta.url),
  `window.APP_CONFIG = ${JSON.stringify({ name: v.appName, url: v.url, path: v.path })};\n`);
console.log("Configured", v.appName, v.url || "(website asked on first open)");
