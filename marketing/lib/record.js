// Records what the browser actually draws (Chrome screencast) and a visible
// mouse pointer, then turns the frames into a constant 30 fps clip.
const { chromium } = require("playwright-core");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const ARROW =
  "<svg width='30' height='34' viewBox='0 0 15 17'><path d='M1 1l0 13.2 3.6-3.4 2.4 5.4 2.6-1.1-2.4-5.3 5 0z' fill='#fff' stroke='#091d32' stroke-width='1.1' stroke-linejoin='round'/></svg>";

function pointerScript({ touch, arrow }) {
  const mount = () => {
    if (!document.body || document.getElementById("__pointer")) return;
    const pointer = document.createElement("div");
    pointer.id = "__pointer";
    pointer.style.cssText = "position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;";
    if (touch) pointer.style.cssText += "width:34px;height:34px;margin:-17px;border-radius:50%;background:rgba(21,148,144,.35);border:2px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,.35);";
    else pointer.innerHTML = arrow;
    document.body.appendChild(pointer);
    const place = (x, y) => {
      pointer.style.transform = `translate(${x}px,${y}px)`;
      sessionStorage.setItem("__p", `${x},${y}`);
    };
    const [x, y] = (sessionStorage.getItem("__p") || "600,420").split(",").map(Number);
    place(x, y);
    addEventListener("mousemove", (e) => place(e.clientX, e.clientY), true);
    addEventListener("mousedown", (e) => {
      const ring = document.createElement("div");
      ring.style.cssText = `position:fixed;left:${e.clientX - 24}px;top:${e.clientY - 24}px;width:48px;height:48px;border-radius:50%;border:3px solid #1dd9d3;z-index:2147483646;pointer-events:none;`;
      document.body.appendChild(ring);
      ring.animate([{ transform: "scale(.3)", opacity: 1 }, { transform: "scale(1.35)", opacity: 0 }], { duration: 520, easing: "ease-out" }).onfinish = () => ring.remove();
    }, true);
  };
  new MutationObserver(mount).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener("DOMContentLoaded", mount);
}

async function openStage({ width, height, scale, touch }) {
  const browser = await chromium.launch({ channel: "msedge", headless: true, args: [`--force-device-scale-factor=${scale}`, "--force-color-profile=srgb", "--hide-scrollbars"] });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, locale: "en-US" });
  await context.addInitScript(pointerScript, { touch, arrow: ARROW });
  const page = await context.newPage();
  page.setDefaultTimeout(60000);

  let at = { x: width * 0.55, y: height * 0.6 };
  const wait = (ms) => page.waitForTimeout(ms);

  /** Glides the pointer the way a hand would. */
  async function glide(x, y, ms = 550) {
    const from = { ...at };
    const start = Date.now();
    for (;;) {
      const k = Math.min(1, (Date.now() - start) / ms);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      await page.mouse.move(from.x + (x - from.x) * e, from.y + (y - from.y) * e);
      if (k >= 1) break;
      await wait(12);
    }
    at = { x, y };
  }
  async function point(locator, ms) {
    await locator.waitFor();
    await locator.scrollIntoViewIfNeeded();
    const box = await locator.boundingBox();
    await glide(box.x + Math.min(box.width / 2, 220), box.y + box.height / 2, ms);
  }
  async function click(locator, { ms, after = 350 } = {}) {
    await point(locator, ms);
    await wait(120);
    await page.mouse.down();
    await wait(70);
    await page.mouse.up();
    await wait(after);
  }
  const type = async (text, delay = 65) => {
    await page.keyboard.type(text, { delay });
    await wait(250);
  };
  /** Smoothly scrolls the app's content area (or the page). */
  const scroll = (to, ms = 1400) =>
    page.evaluate(
      ([to, ms]) =>
        new Promise((done) => {
          const el = document.querySelector("main") ?? document.scrollingElement;
          const from = el.scrollTop;
          const target = Math.min(to, el.scrollHeight - el.clientHeight);
          const start = performance.now();
          (function step(now) {
            const k = Math.min(1, (now - start) / ms);
            el.scrollTop = from + (target - from) * (0.5 - Math.cos(Math.PI * k) / 2);
            if (k < 1) requestAnimationFrame(step);
            else done();
          })(start);
        }),
      [to, ms],
    );

  /** Runs `actions` while capturing, and writes the result to `file`. */
  async function record(file, actions) {
    const session = await context.newCDPSession(page);
    const frames = [];
    session.on("Page.screencastFrame", (event) => {
      frames.push({ t: event.metadata.timestamp, data: event.data });
      session.send("Page.screencastFrameAck", { sessionId: event.sessionId }).catch(() => {});
    });
    await session.send("Page.startScreencast", { format: "jpeg", quality: 96, maxWidth: 4000, maxHeight: 4000 });
    await page.mouse.move(at.x + 1, at.y);
    await actions();
    await wait(300);
    const end = Date.now() / 1000;
    await session.send("Page.stopScreencast");
    await session.detach();

    const dir = file.replace(/\.mp4$/, "-frames");
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const lines = [];
    frames.forEach((frame, i) => {
      const name = path.join(dir, `${String(i).padStart(5, "0")}.jpg`);
      fs.writeFileSync(name, Buffer.from(frame.data, "base64"));
      const next = frames[i + 1]?.t ?? Math.max(end, frame.t + 0.1);
      lines.push(`file '${name.replace(/\\/g, "/")}'`, `duration ${Math.max(0.001, next - frame.t).toFixed(4)}`);
    });
    lines.push(lines[lines.length - 2]);
    const list = path.join(dir, "list.txt");
    fs.writeFileSync(list, lines.join("\n"));
    const seconds = Math.max(end, frames.at(-1).t) - frames[0].t;
    const w = Math.round((width * scale) / 2) * 2;
    const h = Math.round((height * scale) / 2) * 2;
    execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-vf", `scale=${w}:${h}:flags=lanczos,fps=30,format=yuv420p`, "-t", seconds.toFixed(3), "-c:v", "libx264", "-preset", "fast", "-crf", "14", file]);
    fs.rmSync(dir, { recursive: true, force: true });
    return { file, seconds };
  }

  return { browser, context, page, wait, glide, point, click, type, scroll, record };
}

module.exports = { openStage };
