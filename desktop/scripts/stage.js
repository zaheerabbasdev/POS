// Collects everything the desktop app ships into desktop/stage:
//   backend/  compiled engine + its production packages + database migrations
//   web/      self-contained build of the screens
//   postgres/ the PostgreSQL programs, copied from this computer's install
// Run from desktop/:  node scripts/stage.js   (or `npm run dist` for the installer)
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { PORTS } = require("../lib/services");

const root = path.resolve(__dirname, "..", "..");
const backend = path.join(root, "backend");
const frontend = path.join(root, "frontend");
const stage = path.join(root, "desktop", "stage");
const postgres = process.env.PG_DIR || "C:/Program Files/PostgreSQL/18";

const step = (message) => console.log(`\n== ${message}`);
const copy = (from, to, options = {}) => fs.cpSync(from, to, { recursive: true, ...options });
const node = (script, args, cwd, env) => execFileSync(process.execPath, [script, ...args], { cwd, stdio: "inherit", env: { ...process.env, ...env } });

fs.rmSync(stage, { recursive: true, force: true });

step("Compiling the engine");
const out = path.join(stage, "backend");
node(path.join(backend, "node_modules/typescript/bin/tsc"), ["-p", "tsconfig.json", "--outDir", path.join(out, "dist"), "--declaration", "false", "--declarationMap", "false", "--sourceMap", "false"], backend);
const esbuild = require(path.join(backend, "node_modules/esbuild"));
esbuild.buildSync({
  entryPoints: [path.join(backend, "prisma/seed.ts")],
  outfile: path.join(out, "dist/desktop-seed.js"),
  bundle: true,
  platform: "node",
  format: "esm",
  packages: "external",
});
copy(path.join(backend, "prisma/migrations"), path.join(out, "migrations"));
const manifest = JSON.parse(fs.readFileSync(path.join(backend, "package.json"), "utf8"));
fs.writeFileSync(path.join(out, "package.json"), JSON.stringify({ name: manifest.name, version: manifest.version, type: "module" }, null, 2));

step("Copying the engine's packages");
// Only what the engine needs at run time, taken from the already installed copies.
const modules = path.join(backend, "node_modules");
const seen = new Set();
function resolvePackage(name, fromDir) {
  for (let dir = fromDir; dir.startsWith(backend); dir = path.dirname(dir)) {
    const candidate = path.join(dir, "node_modules", name);
    if (fs.existsSync(path.join(candidate, "package.json"))) return candidate;
  }
  return null;
}
function include(name, fromDir, optional) {
  const dir = resolvePackage(name, fromDir);
  if (!dir) {
    if (optional) return;
    throw new Error(`Missing package ${name} (needed by ${fromDir}). Run npm install in backend/.`);
  }
  if (seen.has(dir)) return;
  seen.add(dir);
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
  for (const dep of Object.keys(pkg.dependencies ?? {})) include(dep, dir, dep in (pkg.optionalDependencies ?? {}));
  for (const dep of Object.keys(pkg.optionalDependencies ?? {})) include(dep, dir, true);
  for (const dep of Object.keys(pkg.peerDependencies ?? {})) {
    if (!pkg.peerDependenciesMeta?.[dep]?.optional) include(dep, dir, true);
  }
}
for (const name of Object.keys(manifest.dependencies)) include(name, backend, false);
for (const dir of seen) {
  const nested = path.join(dir, "node_modules");
  copy(dir, path.join(out, "node_modules", path.relative(modules, dir)), { filter: (src) => src !== nested });
}
console.log(`${seen.size} packages`);

step("Building the screens");
node(path.join(frontend, "node_modules/next/dist/bin/next"), ["build"], frontend, {
  DESKTOP_BUILD: "1",
  NEXT_PUBLIC_API_URL: `http://127.0.0.1:${PORTS.api}`,
});
const web = path.join(stage, "web");
copy(path.join(frontend, ".next/standalone"), web);
copy(path.join(frontend, ".next/static"), path.join(web, ".next/static"));
if (fs.existsSync(path.join(frontend, "public"))) copy(path.join(frontend, "public"), path.join(web, "public"));

step("Copying PostgreSQL");
if (!fs.existsSync(path.join(postgres, "bin/postgres.exe"))) throw new Error(`PostgreSQL not found in ${postgres}. Set PG_DIR to its folder.`);
for (const folder of ["bin", "lib", "share"]) copy(path.join(postgres, folder), path.join(stage, "postgres", folder));
for (const licence of ["server_license.txt", "commandlinetools_3rd_party_licenses.txt"]) {
  if (fs.existsSync(path.join(postgres, licence))) copy(path.join(postgres, licence), path.join(stage, "postgres", licence));
}
// The Visual C++ runtime, so the database also starts on a PC that lacks it.
for (const dll of ["vcruntime140.dll", "vcruntime140_1.dll", "msvcp140.dll"]) {
  const source = path.join(process.env.SystemRoot ?? "C:/Windows", "System32", dll);
  if (fs.existsSync(source)) copy(source, path.join(stage, "postgres/bin", dll));
}

step("Checking no private settings were collected");
const leaked = fs.readdirSync(stage, { recursive: true }).map(String).filter((f) => /(^|[\\/])\.env(\.[\w.]+)?$/.test(f) && !f.includes("node_modules"));
for (const file of leaked) fs.rmSync(path.join(stage, file));
console.log(leaked.length ? `removed: ${leaked.join(", ")}` : "none found");
console.log("\nStage ready.");
