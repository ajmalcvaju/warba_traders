/**
 * WARBA TRADERS — Full-Bleed Adaptive (Android 8+) + Legacy Android + iOS App Icon Generator
 * Uses local Playwright Chrome to rasterize the official WARBA chevron emblem cleanly at every DPI.
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

// Official WARBA TRADERS white architectural chevron mark (transparent background)
const warbaMarkSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none">
  <defs>
    <clipPath id="circle-clip">
      <circle cx="60" cy="60" r="54" />
    </clipPath>
  </defs>
  <g clip-path="url(#circle-clip)">
    <path d="M60 12L104 54V82L60 40L16 82V54L60 12Z" fill="#FFFFFF" />
    <path d="M60 60L100 99V106L60 67L20 106V99L60 60Z" fill="#FFFFFF" />
    <path d="M60 74L92 106V114H28V106L60 74Z" fill="#FFFFFF" />
  </g>
</svg>`;

/**
 * Full-bleed icon (for iOS AppIcon, Play Store 1024px, and legacy Android ic_launcher.png).
 * Deep WARBA maroon fills 100% edge-to-edge with zero white box border.
 */
function buildFullBleedHtml(size) {
  const emblemPx = Math.round(size * 0.78);
  return `<!DOCTYPE html>
<html>
<head>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body {
    width: ${size}px;
    height: ${size}px;
    overflow: hidden;
    background: radial-gradient(circle at 30% 20%, #991826 0%, #7B131E 58%, #520912 100%);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .wrap {
    width: ${emblemPx}px;
    height: ${emblemPx}px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .wrap svg {
    width: 100%;
    height: 100%;
  }
</style>
</head>
<body>
  <div class="wrap">${warbaMarkSvg}</div>
</body>
</html>`;
}

/**
 * Android 8+ Adaptive Icon foreground layer (108dp canvas, transparent background).
 * Places the white WARBA chevron inside the 66% Android safe zone (~60% visual fill)
 * so it looks bold & centered on circles, squircles, and rounded squares without clipping.
 */
function buildAdaptiveForegroundHtml(size) {
  const emblemPx = Math.round(size * 0.56);
  return `<!DOCTYPE html>
<html>
<head>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body {
    width: ${size}px;
    height: ${size}px;
    overflow: hidden;
    background: transparent;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .wrap {
    width: ${emblemPx}px;
    height: ${emblemPx}px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .wrap svg {
    width: 100%;
    height: 100%;
  }
</style>
</head>
<body>
  <div class="wrap">${warbaMarkSvg}</div>
</body>
</html>`;
}

// 1. Write Android 8+ Adaptive Icon XMLs
const resRoot = path.resolve("apps/mobile/android/app/src/main/res");
fs.mkdirSync(path.join(resRoot, "mipmap-anydpi-v26"), { recursive: true });
fs.mkdirSync(path.join(resRoot, "drawable"), { recursive: true });

fs.writeFileSync(
  path.join(resRoot, "drawable", "ic_launcher_background.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <gradient
        android:type="linear"
        android:angle="315"
        android:startColor="#991826"
        android:centerColor="#7B131E"
        android:endColor="#520912" />
</shape>
`,
  "utf8"
);

fs.writeFileSync(
  path.join(resRoot, "mipmap-anydpi-v26", "ic_launcher.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
`,
  "utf8"
);

const androidLegacyTargets = [
  { file: "apps/mobile/android/app/src/main/res/mipmap-mdpi/ic_launcher.png", size: 48 },
  { file: "apps/mobile/android/app/src/main/res/mipmap-hdpi/ic_launcher.png", size: 72 },
  { file: "apps/mobile/android/app/src/main/res/mipmap-xhdpi/ic_launcher.png", size: 96 },
  { file: "apps/mobile/android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png", size: 144 },
  { file: "apps/mobile/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png", size: 192 },
  { file: "apps/mobile/assets/icon/warba_app_icon_1024.png", size: 1024 },
];

const androidAdaptiveForegroundTargets = [
  { file: "apps/mobile/android/app/src/main/res/mipmap-mdpi/ic_launcher_foreground.png", size: 108 },
  { file: "apps/mobile/android/app/src/main/res/mipmap-hdpi/ic_launcher_foreground.png", size: 162 },
  { file: "apps/mobile/android/app/src/main/res/mipmap-xhdpi/ic_launcher_foreground.png", size: 216 },
  { file: "apps/mobile/android/app/src/main/res/mipmap-xxhdpi/ic_launcher_foreground.png", size: 324 },
  { file: "apps/mobile/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png", size: 432 },
];

const iosIconDir = path.resolve("apps/mobile/ios/Runner/Assets.xcassets/AppIcon.appiconset");
const iosContents = JSON.parse(fs.readFileSync(path.join(iosIconDir, "Contents.json"), "utf8"));
const iosTargets = [];
for (const img of iosContents.images || []) {
  if (!img.filename || !img.size || !img.scale) continue;
  const base = parseFloat(String(img.size).split("x")[0]);
  const scale = parseFloat(String(img.scale).replace("x", ""));
  const px = Math.round(base * scale);
  iosTargets.push({ file: path.join(iosIconDir, img.filename), size: px });
}

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage();

for (const target of [...androidLegacyTargets, ...iosTargets]) {
  const absPath = path.resolve(target.file);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  await page.setViewportSize({ width: target.size, height: target.size });
  await page.setContent(buildFullBleedHtml(target.size));
  await page.screenshot({ path: absPath, type: "png" });
}

for (const target of androidAdaptiveForegroundTargets) {
  const absPath = path.resolve(target.file);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  await page.setViewportSize({ width: target.size, height: target.size });
  await page.setContent(buildAdaptiveForegroundHtml(target.size));
  await page.screenshot({ path: absPath, type: "png", omitBackground: true });
}

await browser.close();
console.log(
  `SUCCESS: Generated Android Adaptive Icon XMLs + ${androidAdaptiveForegroundTargets.length} foreground PNGs + ${androidLegacyTargets.length} legacy/store full-bleed PNGs + ${iosTargets.length} iOS full-bleed PNGs.`
);
