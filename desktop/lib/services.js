// Everything the desktop app runs in the background: a private PostgreSQL, the
// engine (backend) and the screens (frontend). All listen on 127.0.0.1 only.
const { spawn } = require("node:child_process");
const crypto = require("node:crypto");
const fs = require("node:fs");
const net = require("node:net");
const path = require("node:path");
const { Client } = require("pg");

// Fixed: the screens are built with the engine's address baked in, and the
// browser keeps per-address data (held sales).
const PORTS = { api: 47811, web: 47812, db: 47813 };
const DB_NAME = "pos";

function createServices({ resourcesDir, userDir }) {
  const dirs = {
    postgres: path.join(resourcesDir, "postgres", "bin"),
    backend: path.join(resourcesDir, "backend"),
    web: path.join(resourcesDir, "web"),
    data: path.join(userDir, "database"),
    logs: path.join(userDir, "logs"),
  };
  const children = [];

  const pgBin = (name) => path.join(dirs.postgres, `${name}.exe`);
  const logPath = (name) => path.join(dirs.logs, `${name}.log`);
  const appendLog = (name) => fs.openSync(logPath(name), "a");

  /** Per-installation passwords, created on first run. */
  function loadSecrets() {
    const file = path.join(userDir, "secrets.json");
    if (!fs.existsSync(file)) {
      const secrets = { dbPassword: crypto.randomBytes(24).toString("hex"), jwtSecret: crypto.randomBytes(48).toString("hex") };
      fs.writeFileSync(file, JSON.stringify(secrets, null, 2), { mode: 0o600 });
    }
    return JSON.parse(fs.readFileSync(file, "utf8"));
  }

  /** Optional extras (photo storage, email) the shop owner may fill in. */
  function loadOptionalSettings() {
    const file = path.join(userDir, "settings.env");
    if (!fs.existsSync(file)) {
      fs.writeFileSync(
        file,
        [
          "# Optional settings. Remove the # to use a line, then restart the app.",
          "# Photo uploads (needs internet):",
          "# CLOUDINARY_CLOUD_NAME=",
          "# CLOUDINARY_API_KEY=",
          "# CLOUDINARY_API_SECRET=",
          "# Password reset emails (needs internet):",
          "# SMTP_HOST=",
          "# SMTP_PORT=587",
          "# SMTP_USER=",
          "# SMTP_PASS=",
          "# SMTP_FROM=",
          "",
        ].join("\r\n"),
      );
    }
    const allowed = /^(CLOUDINARY_|SMTP_)[A-Z_]+$/;
    const out = {};
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
      if (match && allowed.test(match[1]) && match[2]) out[match[1]] = match[2].replace(/^"(.*)"$/, "$1");
    }
    return out;
  }

  const secrets = () => loadSecrets();
  const databaseUrl = (name = DB_NAME) => `postgresql://postgres:${secrets().dbPassword}@127.0.0.1:${PORTS.db}/${name}`;

  /** Runs a program to completion. stdio never uses pipes: pg_ctl's server would keep them open. */
  function run(exe, args, { log = "database", env } = {}) {
    return new Promise((resolve, reject) => {
      const fd = appendLog(log);
      const child = spawn(exe, args, { stdio: ["ignore", fd, fd], windowsHide: true, env: env ?? process.env });
      child.on("error", reject);
      child.on("exit", (code) => {
        fs.closeSync(fd);
        resolve(code ?? 1);
      });
    });
  }

  async function runOrThrow(exe, args, options) {
    const code = await run(exe, args, options);
    if (code !== 0) throw new Error(`${path.basename(exe)} failed (code ${code}). See ${logPath(options?.log ?? "database")}`);
  }

  function assertPortFree(port) {
    return new Promise((resolve, reject) => {
      const probe = net.createServer();
      probe.once("error", () => reject(new Error(`Another program is using port ${port} on this computer. Close it and open the app again.`)));
      probe.listen(port, "127.0.0.1", () => probe.close(() => resolve()));
    });
  }

  const databaseIsRunning = async () => (await run(pgBin("pg_ctl"), ["status", "-D", dirs.data])) === 0;

  async function startDatabase() {
    if (!fs.existsSync(path.join(dirs.data, "PG_VERSION"))) {
      const passwordFile = path.join(userDir, "init-password.tmp");
      fs.writeFileSync(passwordFile, secrets().dbPassword);
      try {
        await runOrThrow(pgBin("initdb"), ["-D", dirs.data, "-U", "postgres", "--auth=scram-sha-256", `--pwfile=${passwordFile}`, "-E", "UTF8", "--locale=C"]);
      } finally {
        fs.rmSync(passwordFile, { force: true });
      }
    }
    // Still running if the app was killed last time: reuse it.
    if (await databaseIsRunning()) return;
    await assertPortFree(PORTS.db);
    await runOrThrow(pgBin("pg_ctl"), ["start", "-D", dirs.data, "-l", logPath("postgres"), "-w", "-t", "90", "-o", `-p ${PORTS.db} -c listen_addresses=127.0.0.1`]);
  }

  async function withClient(database, work) {
    const client = new Client({ connectionString: databaseUrl(database) });
    await client.connect();
    try {
      return await work(client);
    } finally {
      await client.end();
    }
  }

  /** Creates the database, applies new migrations, and adds the starter accounts once. */
  async function prepareDatabase() {
    await withClient("postgres", async (c) => {
      const found = await c.query("select 1 from pg_database where datname = $1", [DB_NAME]);
      if (found.rowCount === 0) await c.query(`create database ${DB_NAME}`);
    });

    const migrationsDir = path.join(dirs.backend, "migrations");
    const seeded = await withClient(DB_NAME, async (c) => {
      await c.query("create table if not exists desktop_migrations (name text primary key, applied_at timestamptz not null default now())");
      await c.query("create table if not exists desktop_meta (key text primary key, value text not null)");
      const applied = new Set((await c.query("select name from desktop_migrations")).rows.map((r) => r.name));
      const names = fs.readdirSync(migrationsDir).filter((n) => fs.existsSync(path.join(migrationsDir, n, "migration.sql"))).sort();
      for (const name of names) {
        if (applied.has(name)) continue;
        await c.query("begin");
        try {
          await c.query(fs.readFileSync(path.join(migrationsDir, name, "migration.sql"), "utf8"));
          await c.query("insert into desktop_migrations (name) values ($1)", [name]);
          await c.query("commit");
        } catch (error) {
          await c.query("rollback");
          throw new Error(`Database update "${name}" failed: ${error.message}`);
        }
      }
      return (await c.query("select 1 from desktop_meta where key = 'seeded'")).rowCount > 0;
    });

    if (seeded) return false;
    await runOrThrow(process.execPath, [path.join(dirs.backend, "dist", "desktop-seed.js")], { log: "setup", env: nodeEnv(engineEnv()) });
    await withClient(DB_NAME, (c) => c.query("insert into desktop_meta (key, value) values ('seeded', now()::text) on conflict (key) do nothing"));
    return true;
  }

  const engineEnv = () => ({
    ...loadOptionalSettings(),
    NODE_ENV: "production",
    DESKTOP_APP: "1",
    HOST: "127.0.0.1",
    PORT: String(PORTS.api),
    DATABASE_URL: databaseUrl(),
    DIRECT_DATABASE_URL: databaseUrl(),
    JWT_SECRET: secrets().jwtSecret,
    JWT_EXPIRES_IN: "1d",
    CORS_ORIGIN: `http://127.0.0.1:${PORTS.web}`,
    LOG_LEVEL: "info",
  });

  // Electron's own executable acts as Node for the two servers.
  const nodeEnv = (extra) => ({
    SystemRoot: process.env.SystemRoot,
    PATH: process.env.PATH,
    TEMP: process.env.TEMP,
    TMP: process.env.TMP,
    USERPROFILE: process.env.USERPROFILE,
    APPDATA: process.env.APPDATA,
    LOCALAPPDATA: process.env.LOCALAPPDATA,
    ...extra,
    ELECTRON_RUN_AS_NODE: "1",
  });

  function startServer(name, script, cwd, env) {
    const fd = appendLog(name);
    const child = spawn(process.execPath, [script], { cwd, env: nodeEnv(env), stdio: ["ignore", fd, fd], windowsHide: true });
    fs.closeSync(fd);
    child.exited = new Promise((resolve) => child.once("exit", resolve));
    children.push(child);
    return child;
  }

  async function waitFor(url, child, name) {
    const deadline = Date.now() + 90_000;
    while (Date.now() < deadline) {
      if (child.exitCode !== null) break;
      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
        if (response.ok) return;
      } catch {
        // not listening yet
      }
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    throw new Error(`The ${name} did not start. See ${logPath(name)}`);
  }

  async function startEngine() {
    await assertPortFree(PORTS.api);
    const child = startServer("engine", path.join(dirs.backend, "dist", "server.js"), dirs.backend, engineEnv());
    await waitFor(`http://127.0.0.1:${PORTS.api}/health/database`, child, "engine");
  }

  async function startScreens() {
    await assertPortFree(PORTS.web);
    const child = startServer("screens", path.join(dirs.web, "server.js"), dirs.web, {
      NODE_ENV: "production",
      HOSTNAME: "127.0.0.1",
      PORT: String(PORTS.web),
    });
    await waitFor(`http://127.0.0.1:${PORTS.web}/login`, child, "screens");
  }

  async function stopServers() {
    await Promise.all(
      children.splice(0).map((child) => {
        if (child.exitCode === null) child.kill();
        return child.exited;
      }),
    );
  }

  async function stopDatabase() {
    if (fs.existsSync(path.join(dirs.data, "PG_VERSION")) && (await databaseIsRunning())) {
      await run(pgBin("pg_ctl"), ["stop", "-D", dirs.data, "-m", "fast", "-w", "-t", "30"]);
    }
  }

  const pgEnv = () => ({ ...process.env, PGPASSWORD: secrets().dbPassword });
  const pgConnection = ["-h", "127.0.0.1", "-p", String(PORTS.db), "-U", "postgres"];

  async function backup(file) {
    await runOrThrow(pgBin("pg_dump"), [...pgConnection, "-F", "c", "-f", file, DB_NAME], { log: "backup", env: pgEnv() });
  }

  /**
   * Restores into a spare database first and swaps only if that succeeds, so a
   * bad file can't damage the current data. The replaced data is saved too.
   */
  async function restore(file) {
    const safetyDir = path.join(userDir, "backups");
    fs.mkdirSync(safetyDir, { recursive: true });
    const safety = path.join(safetyDir, `before-restore-${new Date().toISOString().replace(/[:.]/g, "-")}.posbackup`);
    await backup(safety);

    await withClient("postgres", async (c) => {
      await c.query("drop database if exists pos_restore with (force)");
      await c.query("create database pos_restore");
    });
    await runOrThrow(pgBin("pg_restore"), [...pgConnection, "--no-owner", "--exit-on-error", "-d", "pos_restore", file], { log: "backup", env: pgEnv() });
    await withClient("pos_restore", (c) => c.query("select 1 from desktop_migrations limit 1"));

    await stopServers();
    await withClient("postgres", async (c) => {
      await c.query(`drop database ${DB_NAME} with (force)`);
      await c.query(`alter database pos_restore rename to ${DB_NAME}`);
    });
    await prepareDatabase(); // an older backup may need newer updates
    await startEngine();
    await startScreens();
    return safety;
  }

  return {
    dirs,
    url: `http://127.0.0.1:${PORTS.web}`,
    async start(report) {
      fs.mkdirSync(dirs.logs, { recursive: true });
      report("Starting the database…");
      await startDatabase();
      report("Preparing your data…");
      const firstRun = await prepareDatabase();
      report("Starting the engine…");
      await startEngine();
      report("Opening the screens…");
      await startScreens();
      return { firstRun };
    },
    async stop() {
      await stopServers();
      await stopDatabase();
    },
    backup,
    restore,
  };
}

module.exports = { createServices, PORTS };
