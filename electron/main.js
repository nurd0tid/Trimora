// electron/main.js
const { app, BrowserWindow, Menu, ipcMain, nativeImage, dialog } = require("electron");
const path = require("path");
const fs = require("fs/promises");

let win;

// --- utils ---
const isDev = !app.isPackaged;
const devUrl = () => process.env.NEXT_DEV_SERVER_URL || "http://localhost:3000";
const prodUrl = () => `file://${path.join(__dirname, "../out/index.html")}`;
const appUrl = () => (isDev ? devUrl() : prodUrl());

async function ensureDir(p) {
  try {
    await fs.mkdir(p, { recursive: true });
  } catch {}
}

function stamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

async function getStore() {
  const root = path.join(app.getPath("userData"), "projects");
  const itemsDir = path.join(root, "items"); // file tiap project
  await ensureDir(root);
  await ensureDir(itemsDir);
  const index = path.join(root, "index.json"); // daftar project
  const active = path.join(root, "active.json"); // {id}
  const last = path.join(root, "last.json"); // cache untuk editor load cepat
  // init index
  try {
    await fs.access(index);
  } catch {
    await fs.writeFile(index, JSON.stringify({ version: 1, items: [] }, null, 2), "utf8");
  }
  return { root, itemsDir, index, active, last };
}

function summarizeDuration(d) {
  try {
    const clips = d?.clips || [];
    return clips.reduce((mx, c) => Math.max(mx, (c.start || 0) + (c.dur || 0)), 0);
  } catch {
    return 0;
  }
}

// --- IPC ---
function registerIpc() {
  // window
  ipcMain.on("window:minimize", () => win?.minimize());
  ipcMain.on("window:toggleMaximize", () => {
    if (!win) return;
    win.isMaximized() ? win.unmaximize() : win.maximize();
  });
  ipcMain.on("window:close", async () => {
    try {
      await win?.webContents.executeJavaScript("window.__requestProjectSave?.()").catch(() => {});
    } finally {
      win?.destroy();
    }
  });
  ipcMain.handle("window:isMaximized", () => win?.isMaximized() ?? false);
  ipcMain.on("window:maximize", () => {
    if (win && !win.isMaximized()) win.maximize();
  });
  ipcMain.on("window:unmaximize", () => {
    if (win && win.isMaximized()) win.unmaximize();
  });

  // dialogs
  ipcMain.handle("dialog:openFiles", async () => {
    const res = await dialog.showOpenDialog(win, {
      properties: ["openFile", "multiSelections"],
      filters: [{ name: "Media", extensions: ["mp4", "mov", "mkv", "webm", "mp3", "wav", "m4a", "aac", "png", "jpg", "jpeg", "gif", "webp"] }],
    });
    return res.canceled ? [] : res.filePaths;
  });

  // project store
  ipcMain.handle("project:new", async (_ev, name) => {
    const { itemsDir, index, active, last } = await getStore();
    const id = `${stamp()}-${Math.floor(Math.random() * 0xffff)
      .toString(16)
      .padStart(4, "0")}`;
    const data = { version: 1, projectId: id, name: name || id, media: [], clips: [], overlays: [], playhead: 0 };
    await fs.writeFile(path.join(itemsDir, `${id}.json`), JSON.stringify(data, null, 2), "utf8");
    const idx = JSON.parse(await fs.readFile(index, "utf8"));
    idx.items.unshift({ id, name: data.name, updatedAt: Date.now(), duration: 0 });
    // keep last 500
    idx.items = idx.items.slice(0, 500);
    await fs.writeFile(index, JSON.stringify(idx, null, 2), "utf8");
    await fs.writeFile(active, JSON.stringify({ id }, null, 2), "utf8");
    await fs.writeFile(last, JSON.stringify(data, null, 2), "utf8");
    return { id };
  });

  ipcMain.handle("project:save", async (_ev, data) => {
    const { itemsDir, index, active, last } = await getStore();
    const act = JSON.parse(await fs.readFile(active, "utf8").catch(() => "{}")) || {};
    const id = data?.projectId || act.id;
    if (!id) return false;
    // tulis file utama project
    const file = path.join(itemsDir, `${id}.json`);
    await fs.writeFile(file, JSON.stringify({ ...(data || {}), projectId: id }, null, 2), "utf8");
    // update index
    try {
      const idx = JSON.parse(await fs.readFile(index, "utf8"));
      const dur = summarizeDuration(data || {});
      const name = data?.name || id;
      const row = idx.items.find((x) => x.id === id);
      if (row) {
        row.name = name;
        row.duration = dur;
        row.updatedAt = Date.now();
      } else {
        idx.items.unshift({ id, name, updatedAt: Date.now(), duration: dur });
      }
      await fs.writeFile(index, JSON.stringify(idx, null, 2), "utf8");
    } catch {}
    // cache last
    await fs.writeFile(last, JSON.stringify({ ...(data || {}), projectId: id }, null, 2), "utf8");
    return true;
  });

  ipcMain.handle("project:load", async () => {
    const { last } = await getStore();
    try {
      return JSON.parse(await fs.readFile(last, "utf8"));
    } catch {
      return null;
    }
  });

  ipcMain.handle("project:list", async () => {
    const { index } = await getStore();
    try {
      const idx = JSON.parse(await fs.readFile(index, "utf8"));
      // urut terbaru
      return [...idx.items].sort((a, b) => b.updatedAt - a.updatedAt);
    } catch {
      return [];
    }
  });

  ipcMain.handle("project:open", async (_ev, id) => {
    const { itemsDir, active, last } = await getStore();
    try {
      const data = JSON.parse(await fs.readFile(path.join(itemsDir, `${id}.json`), "utf8"));
      await fs.writeFile(active, JSON.stringify({ id }, null, 2), "utf8");
      await fs.writeFile(last, JSON.stringify(data, null, 2), "utf8");
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle("project:delete", async (_ev, id) => {
    const { itemsDir, index, active, last } = await getStore();
    try {
      // hapus dari index
      const idx = JSON.parse(await fs.readFile(index, "utf8"));
      idx.items = idx.items.filter((x) => x.id !== id);
      await fs.writeFile(index, JSON.stringify(idx, null, 2), "utf8");
      // hapus file project
      await fs.rm(path.join(itemsDir, `${id}.json`), { force: true });
      // jika yang aktif dihapus, kosongkan active/last
      const act = JSON.parse(await fs.readFile(active, "utf8").catch(() => "{}")) || {};
      if (act.id === id) {
        await fs.writeFile(active, JSON.stringify({}, null, 2), "utf8");
        await fs.writeFile(last, JSON.stringify({ version: 1, media: [], clips: [], overlays: [], playhead: 0 }, null, 2), "utf8");
      }
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle("project:paths", async () => {
    const s = await getStore();
    return { root: s.root, last: s.last };
  });

  // window state helpers
  ipcMain.handle("window:getState", () => ({ isMaximized: win.isMaximized(), bounds: win.getNormalBounds() }));
  ipcMain.handle("window:maximize", () => {
    if (!win.isMaximized()) win.maximize();
  });
  ipcMain.handle("window:unmaximize", () => {
    if (win.isMaximized()) win.unmaximize();
  });
  ipcMain.handle("window:setBounds", (_ev, b) => {
    try {
      if (win.isMaximized()) win.unmaximize();
      if (typeof b.x === "number" && typeof b.y === "number") win.setBounds({ x: b.x, y: b.y, width: b.width, height: b.height });
      else win.setSize(b.width, b.height);
    } catch {}
  });
}

// --- window ---
function createWindow() {
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1427,
    height: 953,
    minWidth: 1200,
    minHeight: 800,
    useContentSize: true,
    backgroundColor: "#0D1217",
    frame: false,
    titleBarStyle: "hidden",
    show: false,
    icon: nativeImage.createFromPath(path.join(__dirname, "icon.png")),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: false,
    },
  });
  win.loadURL(appUrl()).catch(() => {});
  win.once("ready-to-show", () => win.show());
  win.on("maximize", () => win.webContents.send("window:maximize-changed", true));
  win.on("unmaximize", () => win.webContents.send("window:maximize-changed", false));
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
}

// --- single instance ---
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.whenReady().then(() => {
    createWindow();
    registerIpc();
  });
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
      registerIpc();
    }
  });
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
