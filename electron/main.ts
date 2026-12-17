import { app, BrowserWindow, ipcMain, safeStorage } from "electron";
import path from "node:path";
import fs from "node:fs";

const configPath = () => path.join(app.getPath("userData"), "app-config.json");
function readConfig() {
  try {
    const raw = JSON.parse(fs.readFileSync(configPath(), "utf8"));
    if (raw.secret && safeStorage.isEncryptionAvailable()) {
      raw.secret = safeStorage.decryptString(Buffer.from(raw.secret, "base64"));
    }
    return raw;
  } catch { return {}; }
}
function saveConfig(config: { supabaseUrl?: string; publishableKey?: string }) {
  const data: Record<string, string> = { supabaseUrl: config.supabaseUrl || "", secret: "" };
  if (config.publishableKey && safeStorage.isEncryptionAvailable()) {
    data.secret = safeStorage.encryptString(config.publishableKey).toString("base64");
  } else {
    data.secret = config.publishableKey || "";
  }
  fs.mkdirSync(path.dirname(configPath()), { recursive: true });
  fs.writeFileSync(configPath(), JSON.stringify(data), { mode: 0o600 });
  return { ok: true };
}
ipcMain.handle("config:read", () => {
  const c = readConfig();
  return { supabaseUrl: c.supabaseUrl || "", publishableKey: c.secret || "" };
});
ipcMain.handle("config:save", (_event, c) => saveConfig(c));

function createWindow() {
  const win = new BrowserWindow({
    width: 1440, height: 920, minWidth: 1000, minHeight: 680,
    title: "AI APP STUDIO",
    backgroundColor: "#0b1020",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  if (app.isPackaged) win.loadFile(path.join(__dirname, "../dist/index.html"));
  else win.loadURL("http://127.0.0.1:5173");
}
app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
