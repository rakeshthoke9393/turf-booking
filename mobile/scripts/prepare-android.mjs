// Puts our icon, colours and version number into the generated android/ project.
// Run after `npx cap add android`. BUILD_NUMBER must go up with every Play Store upload.
import { readFileSync, readdirSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { variant } from "../variants.mjs";

const v = variant();
const build = Number(process.env.BUILD_NUMBER || 1);
if (!Number.isInteger(build) || build < 1) throw new Error("BUILD_NUMBER must be a whole number, 1 or more");
const app = new URL("../android/app/", import.meta.url);
const res = new URL("src/main/res/", app);

function edit(file, pairs) {
  const url = new URL(file, app);
  let s = readFileSync(url, "utf8");
  for (const [from, to] of pairs) {
    if (!s.includes(from)) throw new Error(`${file}: "${from}" not found. Did the Capacitor template change?`);
    s = s.replace(from, to);
  }
  writeFileSync(url, s);
}
edit("build.gradle", [["versionCode 1", `versionCode ${build}`], ['versionName "1.0"', `versionName "1.0.${build}"`]]);
// No cloud backup: it would copy the login cookie.
edit("src/main/AndroidManifest.xml", [['android:allowBackup="true"', 'android:allowBackup="false"']]);

// Remove Capacitor's sample icon and splash pictures.
for (const dir of readdirSync(res)) {
  if (/^mipmap-/.test(dir)) rmSync(new URL(dir, res), { recursive: true });
  else if (/^drawable/.test(dir)) for (const f of readdirSync(new URL(dir + "/", res))) if (/^(splash|ic_launcher_)/.test(f)) rmSync(new URL(`${dir}/${f}`, res));
}
const write = (path, body) => {
  const url = new URL(path, res);
  mkdirSync(new URL(".", url), { recursive: true });
  writeFileSync(url, '<?xml version="1.0" encoding="utf-8"?>\n' + body + "\n");
};
const NS = 'xmlns:android="http://schemas.android.com/apk/res/android"';
write("values/ic_launcher_background.xml", `<resources><color name="ic_launcher_background">${v.color}</color></resources>`);
write("drawable/splash.xml", `<shape ${NS}><solid android:color="${v.color}" /></shape>`);
write("drawable/ic_launcher_foreground.xml", readFileSync(new URL("../icon/foreground.xml", import.meta.url), "utf8").trim());
for (const n of ["ic_launcher", "ic_launcher_round"])
  write(`mipmap-anydpi-v26/${n}.xml`, `<adaptive-icon ${NS}><background android:drawable="@color/ic_launcher_background" /><foreground android:drawable="@drawable/ic_launcher_foreground" /></adaptive-icon>`);
console.log("Prepared", v.appId, "build", build);
