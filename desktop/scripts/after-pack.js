// Copies the staged servers into the packaged app. Done by hand because
// electron-builder's own file rules drop node_modules folders.
const fs = require("node:fs");
const path = require("node:path");

exports.default = async function afterPack(context) {
  const stage = path.join(__dirname, "..", "stage");
  const resources = path.join(context.appOutDir, "resources");
  for (const folder of ["backend", "web", "postgres"]) {
    fs.cpSync(path.join(stage, folder), path.join(resources, folder), { recursive: true });
  }
};
