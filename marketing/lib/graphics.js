// Backgrounds, headlines, title cards and thumbnails, drawn as HTML.
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");

const font = fs.readFileSync(path.resolve(__dirname, "../../frontend/app/fonts/plus-jakarta-sans-latin.woff2")).toString("base64");

const BASE = `
@font-face{font-family:Jakarta;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:200 800}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:100%;height:100%;overflow:hidden;font-family:Jakarta,'Segoe UI',sans-serif;color:#fff;-webkit-font-smoothing:antialiased}
.bg{position:absolute;inset:0;background:radial-gradient(ellipse 80% 55% at 92% -5%,rgba(22,166,161,.62),transparent 62%),radial-gradient(ellipse 70% 50% at -5% 105%,rgba(37,99,235,.34),transparent 62%),linear-gradient(135deg,#071727,#0c263f 48%,#123b63)}
.dots{position:absolute;inset:0;opacity:.32;background-image:radial-gradient(rgba(255,255,255,.2) 1.4px,transparent 1.4px);background-size:30px 30px}
.teal{color:#6ff0ea}
.mark{display:flex;align-items:center;justify-content:center;border-radius:24%;background:linear-gradient(135deg,#1bb0ab,#0e6a67);box-shadow:0 24px 50px -18px rgba(0,0,0,.65),inset 0 0 0 2px rgba(255,255,255,.2)}
`;

const phoneIcon = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2.8"/><path d="M12 18h.01" stroke-width="2.6"/></svg>`;
const mark = (size) => `<div class="mark" style="width:${size}px;height:${size}px">${phoneIcon(size * 0.58)}</div>`;

const ICONS = {
  offline: '<path d="M4 5h16v11H4z"/><path d="M2 20h20"/><path d="m9 10 2 2 4-4"/>',
  backup: '<path d="M12 3v11"/><path d="m8 10 4 4 4-4"/><path d="M4 16v4h16v-4"/>',
  staff: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6"/><path d="M16 5.2a3.4 3.4 0 0 1 0 6"/><path d="M18 14.4c2 .8 3 2.8 3 5.6"/>',
  money: '<rect x="3" y="6" width="18" height="13" rx="2"/><circle cx="12" cy="12.5" r="3"/><path d="M6 3h12"/>',
  imei: '<rect x="6" y="2.5" width="12" height="19" rx="2.4"/><path d="M9 7v5M11 7v5M13.5 7v5M15 7v5M12 18h.01"/>',
  chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-5M12.5 16V8M17 16v-8"/>',
};
const icon = (name, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;

// Contact icons: a chat bubble with a handset for WhatsApp, a globe for the website.
const CHAT = '<path d="M3 21l1.7-4.6A8.6 8.6 0 1 1 8 19.4z"/><path d="M8.8 8.6c.2-.5.5-.5.8-.5h.5l.8 1.9-.6.8c.7 1.4 1.7 2.4 3.2 3.1l.7-.8 1.9.9c0 .9-.7 1.7-1.6 1.8-2.6.2-6.2-3.4-5.7-7.2z" fill="#fff" stroke="none"/>';
const GLOBE = '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.600 2.600 15.400 0 18M12 3c-2.6 2.6-2.6 15.4 0 18"/>';
const glyph = (paths, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;

/** WhatsApp numbers and website for the closing card. */
function contactBlock(config, tall) {
  const size = tall ? 46 : 38;
  const row = (colour, paths, text) =>
    `<div style="display:flex;align-items:center;gap:20px;padding:${tall ? "20px 38px" : "16px 30px"};border-radius:22px;background:rgba(255,255,255,.09);box-shadow:inset 0 0 0 2px rgba(255,255,255,.15)">
       <div style="display:flex;align-items:center;justify-content:center;width:${size + 22}px;height:${size + 22}px;border-radius:50%;background:${colour}">${glyph(paths, size)}</div>
       <div style="font-size:${size}px;font-weight:800;letter-spacing:.5px;white-space:nowrap">${text}</div></div>`;
  const numbers = (config.whatsapp ?? []).map((n) => row("#1faf55", CHAT, n));
  const site = config.website ? row("linear-gradient(135deg,#1bb0ab,#0e6a67)", GLOBE, config.website) : "";
  return `<div data-in="1.2" style="display:flex;flex-direction:column;align-items:center;gap:${tall ? 20 : 18}px;margin-top:${tall ? 10 : 0}px">
    <div style="font-size:${tall ? 32 : 25}px;font-weight:700;color:#8df0ed;letter-spacing:3px;text-transform:uppercase">WhatsApp</div>
    <div style="display:flex;flex-direction:${tall ? "column" : "row"};gap:${tall ? 20 : 24}px">${numbers.join("")}</div>
    ${site}</div>`;
}

const html = (body, css = "") => `<!doctype html><html><head><meta charset="utf-8"><style>${BASE}${css}</style></head><body>${body}</body></html>`;

/** Elements with data-in="seconds" rise and fade in when the card's clock passes it. */
const CLOCK = `<script>
window.seek=(t)=>{
  for(const el of document.querySelectorAll('[data-in]')){
    const k=Math.max(0,Math.min(1,(t-+el.dataset.in)/0.6)), e=1-Math.pow(1-k,3);
    el.style.opacity=e;
    el.style.transform='translateY('+(46*(1-e))+'px) scale('+(el.dataset.pop?0.7+0.3*e:1)+')';
  }
  const glow=document.querySelector('.drift'); if(glow) glow.style.transform='scale('+(1+t*0.02)+')';
  const line=document.querySelector('.line'); if(line) line.style.width=Math.max(0,Math.min(1,(t-1.1)/0.7))*100+'%';
};
window.seek(0);
</script>`;

const center = "position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center";

function cards(config, tall) {
  const u = tall ? 1 : 1;
  const back = `<div class="bg drift"></div><div class="dots"></div>`;
  return {
    hook: html(
      `${back}<div style="${center};padding:0 ${tall ? 70 : 160}px;gap:${tall ? 54 : 34}px">
        <div data-in="0.15" style="font-size:${tall ? 92 : 94}px;font-weight:800;line-height:1.14;letter-spacing:-2px">Running a <span class="teal">mobile shop?</span></div>
        <div style="display:flex;flex-direction:${tall ? "column" : "row"};gap:${tall ? 26 : 22}px;align-items:center">
          ${["Which IMEI was sold?", "What is running out?", "Whose repair is ready?"]
            .map((q, i) => `<div data-in="${0.9 + i * 0.42}" data-pop="1" style="font-size:${tall ? 48 : 34}px;font-weight:700;padding:${tall ? "26px 46px" : "20px 34px"};border-radius:999px;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 2px rgba(255,255,255,.16)">${q}</div>`)
            .join("")}
        </div>
      </div>${CLOCK}`,
    ),
    intro: html(
      `${back}<div style="${center};gap:${28 * u}px;padding:0 60px">
        <div data-in="0.05" data-pop="1">${mark(tall ? 220 : 180)}</div>
        <div data-in="0.35" style="font-size:${tall ? 96 : 112}px;font-weight:800;letter-spacing:-3px;line-height:1.1">${config.product.replace(/ POS$/, ' <span class="teal">POS</span>')}</div>
        <div data-in="0.65" style="font-size:${tall ? 46 : 42}px;font-weight:500;color:#cfe3f4;max-width:${tall ? 860 : 1300}px;line-height:1.35">${config.description}</div>
        <div style="width:${tall ? 460 : 520}px;height:7px;display:flex;justify-content:center"><div class="line" style="height:7px;border-radius:9px;background:linear-gradient(90deg,#159490,#6ff0ea)"></div></div>
      </div>${CLOCK}`,
    ),
    features: html(
      `${back}<div style="${center};padding:0 ${tall ? 64 : 120}px;gap:${tall ? 56 : 54}px">
        <div data-in="0.1" style="font-size:${tall ? 80 : 74}px;font-weight:800;letter-spacing:-1.5px;line-height:1.15">Everything your shop <span class="teal">needs</span></div>
        <div style="display:grid;grid-template-columns:repeat(${tall ? 1 : 3},1fr);gap:${tall ? 24 : 30}px;width:100%;max-width:1620px">
          ${[
            ["offline", "Works offline", "Desktop app for your Windows PC"],
            ["backup", "Backup & restore", "Keep a safe copy of your data"],
            ["imei", "IMEI tracking", "Every phone has its own record"],
            ["staff", "Staff logins", "Choose what each person can do"],
            ["money", "Cash & expenses", "Drawer, customers and suppliers"],
            ["chart", "Reports", "Export to PDF, Excel or CSV"],
          ]
            .map(
              ([i, title, text], n) => `<div data-in="${0.45 + n * 0.2}" style="display:flex;align-items:center;gap:26px;text-align:left;padding:${tall ? "28px 32px" : "36px 34px"};border-radius:30px;background:rgba(255,255,255,.09);box-shadow:inset 0 0 0 2px rgba(255,255,255,.13)">
              <div class="mark" style="width:92px;height:92px;flex:none">${icon(i, 50)}</div>
              <div><div style="font-size:${tall ? 42 : 34}px;font-weight:800">${title}</div><div style="font-size:${tall ? 29 : 23}px;color:#bcd6ec;font-weight:500;margin-top:6px;line-height:1.35">${text}</div></div></div>`,
            )
            .join("")}
        </div>
      </div>${CLOCK}`,
    ),
    outro: html(
      `${back}<div style="${center};gap:${tall ? 36 : 24}px;padding:0 70px">
        <div data-in="0.05" data-pop="1">${mark(tall ? 160 : 104)}</div>
        <div data-in="0.3" style="font-size:${tall ? 82 : 70}px;font-weight:800;letter-spacing:-2px;line-height:1.16;max-width:${tall ? 940 : 1600}px">Run your mobile shop,${tall ? "<br>" : " "}<span class="teal">made simple.</span></div>
        <div data-in="0.6" style="font-size:${tall ? 42 : 32}px;font-weight:700;color:#cfe3f4">${config.product}</div>
        <div data-in="0.85" data-pop="1" style="font-size:${tall ? 48 : 38}px;font-weight:800;padding:${tall ? "30px 62px" : "22px 54px"};border-radius:24px;background:linear-gradient(135deg,#1bb0ab,#0e6a67);box-shadow:0 30px 55px -22px rgba(0,0,0,.75),inset 0 0 0 2px rgba(255,255,255,.22)">${config.callToAction}</div>
        ${contactBlock(config, tall)}
      </div>${CLOCK}`,
    ),
  };
}

/** Frame behind the recorded screen. */
function backdrop(config, tall, box) {
  const footer = tall
    ? `<div style="position:absolute;left:0;right:0;top:${box.y + box.h + 56}px;display:flex;justify-content:center;align-items:center;gap:20px">${mark(66)}<div><div style="font-size:38px;font-weight:800;line-height:1.2">${config.product}</div><div style="font-size:27px;font-weight:700;color:#8df0ed">${config.website ?? ""}</div></div></div>`
    : "";
  return html(
    `<div class="bg"></div><div class="dots"></div>
     <div style="position:absolute;left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px;border-radius:${box.r}px;box-shadow:0 40px 90px -25px rgba(0,0,0,.75),0 0 0 3px rgba(255,255,255,.16);background:#0c263f"></div>
     <div style="position:absolute;right:${tall ? 24 : 22}px;bottom:${tall ? 18 : 4}px;font-size:${tall ? 20 : 15}px;color:rgba(255,255,255,.45)">Sample data shown</div>${footer}`,
  );
}

function headline(config, tall, title, sub) {
  const body = tall
    ? `<div style="position:absolute;left:50px;right:50px;top:96px;height:300px;display:flex;flex-direction:column;justify-content:center;text-align:center;gap:20px">
         <div style="font-size:70px;font-weight:800;letter-spacing:-1.5px;line-height:1.13">${title}</div>
         <div style="font-size:35px;font-weight:600;color:#8df0ed;line-height:1.35">${sub}</div></div>`
    : `<div style="position:absolute;left:160px;right:160px;top:0;height:150px;display:flex;align-items:center;justify-content:space-between;gap:40px">
         <div style="display:flex;align-items:center;gap:24px"><div style="width:9px;height:74px;border-radius:9px;background:linear-gradient(#6ff0ea,#0e6a67)"></div>
         <div><div style="font-size:48px;font-weight:800;letter-spacing:-1px;line-height:1.15">${title}</div><div style="font-size:25px;font-weight:600;color:#8df0ed;margin-top:4px">${sub}</div></div></div>
         <div style="display:flex;align-items:center;gap:14px;flex:none">${mark(54)}<div><div style="font-size:25px;font-weight:800;line-height:1.2">${config.product}</div><div style="font-size:19px;font-weight:700;color:#8df0ed">${config.website ?? ""}</div></div></div></div>`;
  return html(body, "html,body{background:transparent}");
}

const cornerMask = (box) => html(`<div style="width:${box.w}px;height:${box.h}px;border-radius:${box.r}px;background:#fff"></div>`, "html,body{background:#000}");

function thumbnail(config, shot, tall) {
  return html(
    `<div class="bg"></div><div class="dots"></div>
     <img src="data:image/png;base64,${shot}" style="position:absolute;${tall ? "left:60px;top:900px;width:1180px;transform:rotate(-5deg)" : "left:660px;top:190px;width:860px;transform:rotate(-4deg)"};border-radius:22px;box-shadow:0 40px 80px -20px rgba(0,0,0,.75),0 0 0 4px rgba(255,255,255,.25)">
     <div style="position:absolute;inset:0;background:${tall ? "linear-gradient(180deg,rgba(7,23,39,.15),transparent 45%)" : "linear-gradient(90deg,#071727 30%,rgba(7,23,39,.75) 46%,transparent 68%)"}"></div>
     <div style="position:absolute;${tall ? "left:70px;right:70px;top:150px;text-align:center;align-items:center" : "left:56px;top:70px;width:640px"};display:flex;flex-direction:column;gap:${tall ? 34 : 22}px">
       <div style="display:flex;align-items:center;gap:18px">${mark(tall ? 96 : 66)}<div style="font-size:${tall ? 46 : 31}px;font-weight:800">${config.product}</div></div>
       <div style="font-size:${tall ? 108 : 78}px;font-weight:800;line-height:1.08;letter-spacing:-3px">Manage your <span class="teal">mobile shop</span> the smart way</div>
       <div style="font-size:${tall ? 40 : 28}px;font-weight:700;padding:${tall ? "22px 40px" : "16px 28px"};border-radius:18px;align-self:${tall ? "center" : "flex-start"};background:linear-gradient(135deg,#1bb0ab,#0e6a67)">Sales · Stock · IMEI · Repairs</div>
       <div style="font-size:${tall ? 40 : 27}px;font-weight:800;color:#fff">${config.website ?? ""}</div>
     </div>
     ${tall ? `<div style="position:absolute;left:0;right:0;bottom:150px;text-align:center;font-size:44px;font-weight:800;text-shadow:0 4px 18px rgba(0,0,0,.8)">WhatsApp ${(config.whatsapp ?? [])[0] ?? ""}</div>` : ""}`,
  );
}

/** Renders a still to PNG. */
async function still(browser, markup, width, height, file, transparent = false) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(markup, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: file, omitBackground: transparent });
  await page.close();
  return file;
}

/** Renders an animated card frame by frame straight into the encoder. */
async function animate(browser, markup, width, height, seconds, file) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(markup, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const encoder = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", "30", "-i", "-", "-vf", "scale=in_range=full:out_range=limited,format=yuv420p", "-color_range", "tv", "-c:v", "libx264", "-preset", "fast", "-crf", "15", "-video_track_timescale", "30000", file], { stdio: ["pipe", "inherit", "inherit"] });
  const done = new Promise((resolve, reject) => encoder.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg ${code}`)))));
  const frames = Math.round(seconds * 30);
  for (let i = 0; i < frames; i++) {
    await page.evaluate((t) => window.seek(t), i / 30);
    const image = await page.screenshot({ type: "jpeg", quality: 96 });
    if (!encoder.stdin.write(image)) await new Promise((r) => encoder.stdin.once("drain", r));
  }
  encoder.stdin.end();
  await done;
  await page.close();
  return { file, seconds: frames / 30 };
}

module.exports = { cards, backdrop, headline, cornerMask, thumbnail, still, animate };
