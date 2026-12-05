// Builds the promotional videos from the real desktop app.
//   node make-video.js                 record everything and build both videos
//   node make-video.js --reuse         keep the recordings, rebuild cards/videos
//   node make-video.js --only=tall     one format only (wide | tall)
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright-core");
const { startDemo } = require("./lib/demo");
const { openStage } = require("./lib/record");
const { wide, tall, signIn } = require("./lib/scenes");
const graphics = require("./lib/graphics");
const { scene, join, totalLength } = require("./lib/compose");
const { writeMusic } = require("./lib/music");

const config = JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf8"));
const WORK = path.join(__dirname, "work");
const OUT = path.join(__dirname, "output");
const reuse = process.argv.includes("--reuse");
const only = process.argv.find((a) => a.startsWith("--only="))?.split("=")[1];

const FORMATS = {
  wide: {
    canvas: [1920, 1080],
    box: { x: 160, y: 150, w: 1600, h: 900, r: 22 },
    // 1440 wide: the checkout screen needs the room to fit its two columns.
    stage: { width: 1440, height: 810, scale: 1600 / 1440, touch: false },
    scenes: wide,
    output: "MobileShopPOS_YouTube_Facebook_16x9_1920x1080.mp4",
    timeline: [
      { card: "hook", seconds: 4.2 },
      { card: "intro", seconds: 3.6 },
      { record: "dashboard", limit: 7.5, zoom: 1.02, focus: [0.25, 0.35], headlines: [["Your whole shop at a glance", "Sales, stock, payments and repairs on one screen", 0, 1]] },
      { record: "sale", limit: 15, zoom: 1.02, focus: [0.25, 0.35], headlines: [["Sell in seconds", "Every phone is tracked by its own IMEI number", 0, 0.5], ["Split payments made easy", "Cash and card on the same bill", 0.5, 1]] },
      { record: "invoice", limit: 4, zoomFrom: 1.55, zoom: 1.85, focus: [0.5, 0.08], headlines: [["Professional invoices", "Ready to print the moment you sell", 0, 1]] },
      { record: "inventory", limit: 6, zoom: 1.02, focus: [0.25, 0.35], headlines: [["Never lose track of stock", "See what is running low before it runs out", 0, 1]] },
      { record: "repairs", limit: 7, zoom: 1.02, focus: [0.25, 0.35], headlines: [["Repairs and warranties, organised", "Follow every job from received to delivered", 0, 1]] },
      { record: "reports", limit: 7, zoom: 1.02, focus: [0.25, 0.35], headlines: [["Know your numbers", "Sales and profit reports you can export", 0, 1]] },
      { card: "features", seconds: 6 },
      { card: "outro", seconds: 8 },
    ],
  },
  tall: {
    canvas: [1080, 1920],
    box: { x: 60, y: 430, w: 960, h: 1218, r: 36 },
    stage: { width: 640, height: 812, scale: 1.5, touch: true },
    scenes: tall,
    output: "MobileShopPOS_Reels_TikTok_Shorts_9x16_1080x1920.mp4",
    timeline: [
      { card: "hook", seconds: 3.8 },
      { card: "intro", seconds: 2.8 },
      { record: "dashboard", limit: 5, zoom: 1.04, focus: [0.5, 0.3], headlines: [["Your shop at a glance", "Sales, stock and repairs in one place", 0, 1]] },
      { record: "sale", limit: 10, zoom: 1.28, focus: [0, 0.62], headlines: [["Sell in seconds", "Every phone tracked by IMEI", 0, 0.55], ["Take payment, done", "The total is worked out for you", 0.55, 1]] },
      { record: "invoice", limit: 3.4, zoomFrom: 1.08, zoom: 1.22, focus: [0.5, 0.04], headlines: [["Invoice ready", "Print it the moment you sell", 0, 1]] },
      { record: "inventory", limit: 5, zoom: 1.06, focus: [0.4, 0.3], headlines: [["Low stock?", "Spot it before you run out", 0, 1]] },
      { record: "repairs", limit: 4, zoom: 1.06, focus: [0.4, 0.3], headlines: [["Repairs organised", "Know what is ready for pickup", 0, 1]] },
      { card: "features", seconds: 5 },
      { card: "outro", seconds: 7 },
    ],
  },
};

async function recordFormats(names) {
  const demo = await startDemo(path.join(WORK, "demo-data"));
  try {
    for (const name of names) {
      const format = FORMATS[name];
      const stage = await openStage(format.stage);
      try {
        await signIn(stage);
        const clips = {};
        for (const step of format.timeline.filter((s) => s.record)) {
          const definition = format.scenes[step.record];
          console.log(`[${name}] recording ${step.record}`);
          await definition.prepare(stage);
          if (step.record === "dashboard") await stage.page.screenshot({ path: path.join(WORK, `${name}-dashboard.png`) });
          clips[step.record] = await stage.record(path.join(WORK, `${name}-${step.record}.mp4`), () => definition.play(stage));
          await definition.after?.(stage);
          console.log(`    ${clips[step.record].seconds.toFixed(1)}s`);
        }
        fs.writeFileSync(path.join(WORK, `${name}-clips.json`), JSON.stringify(clips, null, 2));
      } finally {
        await stage.browser.close();
      }
    }
  } finally {
    await demo.close();
  }
}

async function build(name, browser) {
  const format = FORMATS[name];
  const isTall = name === "tall";
  const [width, height] = format.canvas;
  const clips = JSON.parse(fs.readFileSync(path.join(WORK, `${name}-clips.json`), "utf8"));
  const dir = path.join(WORK, `${name}-parts`);
  fs.mkdirSync(dir, { recursive: true });

  const backdrop = await graphics.still(browser, graphics.backdrop(config, isTall, format.box), width, height, path.join(dir, "backdrop.png"));
  const mask = await graphics.still(browser, graphics.cornerMask(format.box), format.box.w, format.box.h, path.join(dir, "mask.png"));
  const cards = graphics.cards(config, isTall);

  const parts = [];
  for (const [index, step] of format.timeline.entries()) {
    const file = path.join(dir, `${String(index).padStart(2, "0")}-${step.card ?? step.record}.mp4`);
    console.log(`[${name}] ${step.card ? "card" : "scene"} ${step.card ?? step.record}`);
    if (step.card) {
      parts.push(await graphics.animate(browser, cards[step.card], width, height, step.seconds, file));
      continue;
    }
    const headlines = [];
    for (const [n, [title, sub, from, to]] of step.headlines.entries()) {
      const png = await graphics.still(browser, graphics.headline(config, isTall, title, sub), width, height, path.join(dir, `${step.record}-${n}.png`), true);
      headlines.push({ file: png, from, to });
    }
    parts.push(scene({ clip: clips[step.record], backdrop, mask, box: format.box, canvas: format.canvas, limit: step.limit, focus: step.focus, zoom: step.zoom, zoomFrom: step.zoomFrom, headlines, file }));
  }

  const music = writeMusic(path.join(dir, "music.wav"), totalLength(parts) + 1);
  console.log(`[${name}] joining`);
  const seconds = join(parts, music, path.join(OUT, format.output));

  const shot = fs.readFileSync(path.join(WORK, "wide-dashboard.png")).toString("base64");
  await graphics.still(browser, graphics.thumbnail(config, shot, isTall), isTall ? 1080 : 1280, isTall ? 1920 : 720, path.join(OUT, isTall ? "cover_reels_tiktok_1080x1920.png" : "thumbnail_youtube_1280x720.png"));
  console.log(`[${name}] done: ${format.output} (${seconds.toFixed(1)}s)`);
}

(async () => {
  fs.mkdirSync(WORK, { recursive: true });
  fs.mkdirSync(OUT, { recursive: true });
  const names = only ? [only] : ["wide", "tall"];
  if (!reuse) await recordFormats(names);
  const browser = await chromium.launch({ channel: "msedge", headless: true, args: ["--force-color-profile=srgb"] });
  try {
    for (const name of names) await build(name, browser);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
