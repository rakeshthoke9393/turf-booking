// Read by the GitHub workflow, which writes capacitor.config.json from it.
import { writeFileSync } from "node:fs";
import { variant } from "./variants.mjs";
const v = variant();
// A release build opens only its own website. Test builds without APP_URL may open any vercel.app site.
const hosts = [v.url ? new URL(v.url).host : "*.vercel.app"];
const config = {
  appId: v.appId,
  appName: v.appName,
  webDir: "www",
  // The app starts on a small local page that opens the website.
  // Links to other sites (WhatsApp, Maps, UPI apps) open outside the app.
  server: { androidScheme: "https", allowNavigation: hosts, errorPath: "error.html" },
  android: { backgroundColor: "#15803d" },
  plugins: { SystemBars: { style: "LIGHT" } }, // dark clock and icons, because the pages are light
};
writeFileSync(new URL("./capacitor.config.json", import.meta.url), JSON.stringify(config, null, 2) + "\n");
console.log(JSON.stringify(config));
