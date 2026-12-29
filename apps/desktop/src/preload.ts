import { contextBridge, ipcRenderer } from "electron";

async function invoke(action: string, ...args: unknown[]) {
  const result = await ipcRenderer.invoke(`client:${action}`, ...args);
  if (result.error) throw new Error(result.error);
  return result.value;
}
contextBridge.exposeInMainWorld("desktop", {
  client: {
    bootstrap: () => invoke("bootstrap"),
    info: () => invoke("info"),
    tokens: () => invoke("tokens"),
    accept: (pair: unknown, lock = false) => invoke("accept", pair, lock),
    invalidate: () => invoke("invalidate"),
    checkCode: (code: string) => invoke("checkCode", code),
    rejectCode: () => invoke("rejectCode"),
    unlock: (code: string, proof?: unknown) => invoke("unlock", code, proof),
    logout: () => invoke("logout"),
    request: (options: unknown) => invoke("request", options),
    outbox: () => invoke("outbox"),
    acknowledge: (id: string) => invoke("acknowledge", id),
    conflict: (id: string, message: string) => invoke("conflict", id, message),
    applySnapshot: (tables: unknown) => invoke("applySnapshot", tables),
    syncStatus: () => invoke("syncStatus"),
    discardConflict: (id: string) => invoke("discardConflict", id),
    retryConflict: (id: string, tables: unknown) =>
      invoke("retryConflict", id, tables),
    syncFailure: (message: string) => invoke("syncFailure", message),
  },
  platform: process.platform,
  appName: "ImoFast CRM",

  window: {
    minimize: () => ipcRenderer.invoke("window:minimize"),
    toggleMaximize: () => ipcRenderer.invoke("window:toggle-maximize"),
    close: () => ipcRenderer.invoke("window:close"),
    isMaximized: () => ipcRenderer.invoke("window:is-maximized"),
    onMaximizeChange: (callback: (isMaximized: boolean) => void) => {
      const handler = (_event: unknown, isMaximized: boolean) =>
        callback(isMaximized);
      ipcRenderer.on("window:maximized-changed", handler);
      return () => {
        ipcRenderer.removeListener("window:maximized-changed", handler);
      };
    },
  },
});
