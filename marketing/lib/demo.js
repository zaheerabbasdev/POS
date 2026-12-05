// Starts the real desktop app on a throwaway data folder and fills it with
// sample data, so the videos never touch real shop records.
const { _electron } = require("playwright-core");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const EXE = path.resolve(__dirname, "../../desktop/release/win-unpacked/Mobile Shop POS.exe");
const WEB = "http://127.0.0.1:47812";
const API = "http://127.0.0.1:47811/api/v1";
const LOGIN = { username: "admin", password: "Admin@12345" };

async function api(cookie, method, url, body) {
  const response = await fetch(API + url, {
    method,
    headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`${method} ${url} -> ${response.status} ${json.message}`);
  return { data: json.data, cookie: response.headers.get("set-cookie")?.split(";")[0] };
}

/** Nicer names for what appears on screen. */
async function polish() {
  const { cookie } = await api(null, "POST", "/auth/login", LOGIN);
  const me = (await api(cookie, "GET", "/auth/me")).data;
  await api(cookie, "PATCH", `/users/${me.id}`, { name: "Ahmed Khan" }).catch((e) => console.log("name:", e.message));
  const platform = (await api(null, "POST", "/auth/login", { username: "platformadmin", password: "Platform@12345" })).cookie;
  const plans = (await api(platform, "GET", "/admin/subscription-plans?limit=50")).data;
  const legacy = (Array.isArray(plans) ? plans : plans.data).find((p) => p.name === "Legacy Access");
  if (legacy) await api(platform, "PATCH", `/admin/subscription-plans/${legacy.id}`, { name: "Business Plan" });
}

async function startDemo(dataDir) {
  if (!fs.existsSync(EXE)) throw new Error("Build the desktop app first: cd desktop && npm run pack");
  fs.rmSync(dataDir, { recursive: true, force: true });
  const app = await _electron.launch({ executablePath: EXE, env: { ...process.env, POS_DATA_DIR: dataDir }, timeout: 90000 });
  await app.evaluate(({ dialog, BrowserWindow }) => {
    dialog.showMessageBox = async () => ({ response: 0 });
    for (const w of BrowserWindow.getAllWindows()) w.minimize();
  });
  const deadline = Date.now() + 240000;
  for (;;) {
    const ready = await fetch(`${WEB}/login`).then((r) => r.ok, () => false);
    if (ready) break;
    if (Date.now() > deadline) throw new Error("The desktop app did not start.");
    await new Promise((r) => setTimeout(r, 1000));
  }
  await new Promise((r) => setTimeout(r, 3000));
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().forEach((w) => w.minimize()));
  execFileSync(process.execPath, [path.join(__dirname, "demo-data.mjs")], { env: { ...process.env, BE: API }, stdio: "inherit" });
  await polish();
  return { app, close: () => app.close() };
}

module.exports = { startDemo, WEB, API, LOGIN };
