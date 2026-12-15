// Read by the GitHub workflow, which writes capacitor.config.json from it.
import { writeFileSync } from "node:fs";
import { variant } from "./variants.mjs";
const v = variant();
const hosts = ["*.vercel.app"];
if (v.url) hosts.push(new URL(v.url).host);
const config = {
  appId: v.appId,
  appName: v.appName,
  webDir: "www",
  // The app starts on a small local page that opens the website.
  // Links to other sites (WhatsApp, Maps, UPI apps) open outside the app.
  server: { androidScheme: "https", allowNavigation: hosts, errorPath: "error.html" },
  android: { backgroundColor: "#15803d" },
};
writeFileSync(new URL("./capacitor.config.json", import.meta.url), JSON.stringify(config, null, 2) + "\n");
console.log(JSON.stringify(config));
