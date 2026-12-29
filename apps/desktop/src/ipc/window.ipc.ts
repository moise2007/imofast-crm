import { app, BrowserWindow, ipcMain } from "electron";

function getWindow(event: Electron.IpcMainInvokeEvent): BrowserWindow | undefined {
  return (
    BrowserWindow.fromWebContents(event.sender) ??
    BrowserWindow.getFocusedWindow() ??
    BrowserWindow.getAllWindows()[0]
  );
}

export function registerWindowHandlers() {
  ipcMain.handle("window:minimize", (event) => {
    getWindow(event)?.minimize();
  });

  ipcMain.handle("window:toggle-maximize", (event) => {
    const window = getWindow(event);
    if (!window) return false;

    if (window.isMaximized()) {
      window.unmaximize();
    } else {
      window.maximize();
    }

    return window.isMaximized();
  });

  ipcMain.handle("window:close", (event) => {
    getWindow(event)?.close();
  });

  ipcMain.handle("window:is-maximized", (event) => {
    return getWindow(event)?.isMaximized() ?? false;
  });

  app.on("browser-window-created", (_event, window) => {
    const sendMaximizedState = () => {
      if (!window.isDestroyed()) {
        window.webContents.send(
          "window:maximized-changed",
          window.isMaximized()
        );
      }
    };

    window.on("maximize", sendMaximizedState);
    window.on("unmaximize", sendMaximizedState);
  });
}
