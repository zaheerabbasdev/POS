const { app, BrowserWindow, Menu, dialog, shell } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { createServices } = require("./lib/services");

// Lets tests (or a second shop on one PC) keep their data somewhere else.
if (process.env.POS_DATA_DIR) app.setPath("userData", path.resolve(process.env.POS_DATA_DIR));

let mainWindow = null;
let splash = null;
let services = null;
let stopping = false;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const window = mainWindow ?? splash;
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.focus();
  });
  app.whenReady().then(start);
}

function showSplash() {
  splash = new BrowserWindow({ width: 460, height: 300, frame: false, resizable: false, show: true, backgroundColor: "#0C263F" });
  return splash.loadFile(path.join(__dirname, "splash.html"));
}

const report = (message) => {
  splash?.webContents.executeJavaScript(`document.getElementById("status").textContent = ${JSON.stringify(message)}`).catch(() => {});
};

async function start() {
  await showSplash();
  const userDir = app.getPath("userData");
  fs.mkdirSync(userDir, { recursive: true });
  services = createServices({ resourcesDir: app.isPackaged ? process.resourcesPath : path.join(__dirname, "stage"), userDir });

  try {
    const { firstRun } = await services.start(report);
    await openMainWindow();
    if (firstRun) {
      await dialog.showMessageBox(mainWindow, {
        type: "info",
        title: "Welcome",
        message: "Your shop is ready.",
        detail: "Sign in with:\n\nUsername:  admin\nPassword:  Admin@12345\n\nPlease change this password after signing in (click your name at the top right).",
      });
    }
  } catch (error) {
    dialog.showErrorBox("Mobile Shop POS could not start", `${error.message}\n\nLogs are in:\n${services.dirs.logs}`);
    app.quit();
  }
}

async function openMainWindow() {
  mainWindow = new BrowserWindow({ width: 1440, height: 900, minWidth: 1024, minHeight: 640, show: false, backgroundColor: "#F4F8FB", title: "Mobile Shop POS" });

  const isOurs = (url) => url.startsWith(services.url);
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    // Printable invoices and receipts open in their own window.
    if (isOurs(url)) return { action: "allow", overrideBrowserWindowOptions: { width: 900, height: 1000, autoHideMenuBar: false } };
    if (/^https?:/.test(url)) void shell.openExternal(url);
    return { action: "deny" };
  });
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (!isOurs(url)) event.preventDefault();
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
    app.quit();
  });

  Menu.setApplicationMenu(buildMenu());
  await mainWindow.loadURL(services.url);
  mainWindow.maximize();
  mainWindow.show();
  splash?.destroy();
  splash = null;
}

const today = () => new Date().toISOString().slice(0, 10);
const BACKUP_FILTERS = [{ name: "POS backup", extensions: ["posbackup"] }];

async function backUp() {
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: "Back up shop data",
    defaultPath: path.join(app.getPath("documents"), `shop-backup-${today()}.posbackup`),
    filters: BACKUP_FILTERS,
  });
  if (canceled || !filePath) return;
  try {
    await services.backup(filePath);
    await dialog.showMessageBox(mainWindow, { type: "info", message: "Backup saved.", detail: `${filePath}\n\nKeep a copy on a USB drive or another computer.` });
  } catch (error) {
    dialog.showErrorBox("Backup failed", error.message);
  }
}

async function restoreBackup() {
  const picked = await dialog.showOpenDialog(mainWindow, { title: "Restore shop data", properties: ["openFile"], filters: BACKUP_FILTERS });
  if (picked.canceled) return;
  const confirm = await dialog.showMessageBox(mainWindow, {
    type: "warning",
    message: "Replace all current shop data with this backup?",
    detail: "Everything entered after the backup was made will disappear from the app. A copy of the current data is saved first.",
    buttons: ["Cancel", "Replace my data"],
    defaultId: 0,
    cancelId: 0,
  });
  if (confirm.response !== 1) return;
  try {
    const safety = await services.restore(picked.filePaths[0]);
    await mainWindow.loadURL(services.url);
    await dialog.showMessageBox(mainWindow, { type: "info", message: "Backup restored.", detail: `The previous data was saved to:\n${safety}` });
  } catch (error) {
    dialog.showErrorBox("Restore failed", `${error.message}\n\nIf the screens stop responding, close the app and open it again.`);
  }
}

function buildMenu() {
  return Menu.buildFromTemplate([
    {
      label: "File",
      submenu: [
        { label: "Print…", accelerator: "CmdOrCtrl+P", click: (_item, window) => window?.webContents.print() },
        { type: "separator" },
        { label: "Back up data…", click: backUp },
        { label: "Restore from backup…", click: restoreBackup },
        { label: "Open data folder", click: () => void shell.openPath(app.getPath("userData")) },
        { type: "separator" },
        { role: "quit", label: "Exit" },
      ],
    },
    { label: "Edit", submenu: [{ role: "undo" }, { role: "redo" }, { type: "separator" }, { role: "cut" }, { role: "copy" }, { role: "paste" }, { role: "selectAll" }] },
    { label: "View", submenu: [{ role: "reload" }, { type: "separator" }, { role: "zoomIn" }, { role: "zoomOut" }, { role: "resetZoom" }, { type: "separator" }, { role: "togglefullscreen" }] },
    {
      label: "Help",
      submenu: [
        { label: "Open log folder", click: () => void shell.openPath(services.dirs.logs) },
        { label: "About", click: () => void dialog.showMessageBox(mainWindow, { message: "Mobile Shop POS", detail: `Version ${app.getVersion()}` }) },
      ],
    },
  ]);
}

app.on("window-all-closed", () => app.quit());

// Stop the servers and the database cleanly before the app exits.
app.on("before-quit", (event) => {
  if (stopping || !services) return;
  event.preventDefault();
  stopping = true;
  services.stop().finally(() => app.exit(0));
});
