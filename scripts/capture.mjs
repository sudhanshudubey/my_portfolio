// Visual checks for the ASCII wallpaper. Start the dev server (npm run dev), then:
//   npm run capture            normal page, one PNG every 2s for 32s (scene order, overlay, headline colour)
//   npm run capture -- stills  frozen frames via ?scene=&t= (wide / snap / hold / transition per scene)
//   npm run capture -- stills 3:1.35 3:1.5   only these scene:time pairs
// Env: CAPTURE_URL (default http://localhost:5173/my_portfolio/), PW_CHANNEL (default "chrome"), PW_SOFTWARE_GL=1
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "captures");
const base = process.env.CAPTURE_URL || "http://localhost:5173/my_portfolio/";
const mode = process.argv[2] === "stills" ? "stills" : "timeline";

const args = ["--autoplay-policy=no-user-gesture-required", "--ignore-gpu-blocklist"];
if (process.env.PW_SOFTWARE_GL) args.push("--use-angle=swiftshader", "--enable-unsafe-swiftshader");
let browser;
try {
  browser = await chromium.launch({ channel: process.env.PW_CHANNEL || "chrome", args });
} catch {
  browser = await chromium.launch({ args });
}
// dark colour scheme on purpose: the headline must stay light in dark mode too
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, colorScheme: "dark" });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await mkdir(outDir, { recursive: true });

const probe = () =>
  page.evaluate(() => {
    const canvases = [...document.querySelectorAll("canvas")].filter((c) => c.dataset.engine);
    const c = canvases[0];
    const cs = getComputedStyle(c);
    const title = document.querySelector("#welcome h1 .letter");
    return {
      canvases: canvases.length,
      zIndex: cs.zIndex,
      position: cs.position,
      overlay: cs.position === "fixed" || Number(cs.zIndex) > 0,
      scene: c.dataset.scene,
      clip: c.dataset.clip,
      paused: c.dataset.paused,
      headline: title ? getComputedStyle(title).color : null,
      dark: document.documentElement.classList.contains("dark"),
    };
  });

const log = [];
if (mode === "timeline") {
  await page.goto(base, { waitUntil: "networkidle" });
  await page.waitForFunction(() => document.querySelector("canvas[data-ready='1']"), null, { timeout: 120000 });
  const t0 = Date.now();
  for (let i = 0; i <= 16; i++) {
    const due = t0 + i * 2000;
    await page.waitForTimeout(Math.max(0, due - Date.now()));
    const name = `live-${String(i * 2).padStart(2, "0")}s.png`;
    await page.screenshot({ path: path.join(outDir, name) });
    const p = await probe();
    log.push({ file: name, ...p });
    console.log(name, JSON.stringify(p));
  }
} else {
  // optional list: npm run capture -- stills 3:1.35 3:1.5 1:1.62
  const custom = process.argv.slice(3).map((x) => x.split(":").map(Number)).map(([s, t]) => [s, t, "frame"]);
  const shots = custom.length ? custom : [
    [1, 0.8, "wide"], [1, 1.62, "snap"], [1, 3.2, "hold"], [1, 5.7, "transition"],
    ...[2, 3, 4, 5].flatMap((s) => [[s, 0.8, "wide"], [s, 3.2, "hold"]]),
  ];
  for (const [scene, t, label] of shots) {
    await page.goto(`${base}?scene=${scene}&t=${t}`, { waitUntil: "networkidle" });
    await page.waitForFunction(() => document.querySelector("canvas[data-ready='1']"), null, { timeout: 120000 });
    await page.waitForTimeout(300);
    const name = `scene${scene}-t${t}-${label}.png`;
    await page.screenshot({ path: path.join(outDir, name) });
    log.push({ file: name, ...(await probe()) });
    console.log("saved", name);
  }
}
await writeFile(path.join(outDir, `${mode}.json`), JSON.stringify(log, null, 2));
await browser.close();
if (errors.length) console.log("page errors:\n" + [...new Set(errors)].join("\n"));
