import { contextBridge, ipcRenderer } from "electron";
contextBridge.exposeInMainWorld("desktop", {
  readConfig: () => ipcRenderer.invoke("config:read"),
  saveConfig: (config: {supabaseUrl: string; publishableKey: string}) => ipcRenderer.invoke("config:save", config)
});
