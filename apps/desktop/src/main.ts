import "dotenv/config";

import { app, BrowserWindow, ipcMain, safeStorage } from "electron";
import { DesktopRuntime } from "./runtime/desktop-runtime.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { registerWindowHandlers } from "./ipc/window.ipc.js";

// BACKEND
let runtime: DesktopRuntime;
// --------------------------------------------------
// PATHS
// --------------------------------------------------

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Logo ImoFast (copie de apps/frontend/src/assets/logo.png dans assets/)
// En dev : apps/desktop/assets/logo.png — en package : extraResources/logo.png
const iconPath = app.isPackaged
  ? path.join(process.resourcesPath, "assets", "logo.png")
  : path.join(__dirname, "..", "assets", "logo.png");

// --------------------------------------------------
// STATE
// --------------------------------------------------

let backendReady = false;

// --------------------------------------------------
// WINDOW
// --------------------------------------------------

const createWindow = (): void => {
  const mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    title: "ImoFast CRM",
    icon: iconPath,
    backgroundColor: "#ffffff",

    // Barre de titre systeme (native) retiree sur toutes les plateformes.
    // La barre personnalisee custom cote frontend (TitleBar.tsx) est conservee.
    frame: false,
    autoHideMenuBar: true,

    webPreferences: {
      preload: path.join(__dirname, "preload.mjs"),

      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  // PRELOAD ERRORS
  mainWindow.webContents.on("preload-error", (_event, preloadPath, error) => {
    console.error("ERREUR PRELOAD :", preloadPath, error);
  });

  // FRONTEND URL
  const frontendUrl = process.env.VITE_DEV_SERVER_URL;

  console.log("Frontend URL :", frontendUrl);

  // REACT LOADED
  mainWindow.webContents.on("did-finish-load", () => {
    console.log("React chargé avec succès.");
  });

  // FRONTEND LOADING ERRORS
  mainWindow.webContents.on(
    "did-fail-load",
    (_event, errorCode, errorDescription, validatedURL) => {
      console.error("Erreur de chargement React :", {
        errorCode,
        errorDescription,
        validatedURL,
      });
    },
  );

  // RENDERER CONSOLE
  mainWindow.webContents.on("console-message", (_event, ...args) => {
    console.log("Console Renderer :", ...args);
  });

  // RENDERER CRASH
  mainWindow.webContents.on("render-process-gone", (_event, details) => {
    console.error("Renderer arrêté :", details);
  });

  // LOAD FRONTEND
  if (frontendUrl) {
    void mainWindow.loadURL(frontendUrl);
  } else {
    const frontendPath = path.resolve(
      __dirname,
      "../../frontend/dist/index.html",
    );

    console.log("Frontend local :", frontendPath);

    void mainWindow.loadFile(frontendPath);
  }

  // DEVTOOLS
  if (!app.isPackaged) {
    mainWindow.webContents.openDevTools();
  }
};

// --------------------------------------------------
// APPLICATION INITIALIZATION
// --------------------------------------------------

const hasInstanceLock = app.requestSingleInstanceLock();
if (!hasInstanceLock) app.quit();
app.on("second-instance", () => {
  const window = BrowserWindow.getAllWindows()[0];
  if (window?.isMinimized()) window.restore();
  window?.focus();
});

if (hasInstanceLock)
  app.whenReady().then(async () => {
    try {
      console.log("Démarrage d'ImoFast CRM...");

      runtime = new DesktopRuntime(
        app.getPath("userData"),
        safeStorage.isEncryptionAvailable()
          ? {
              encrypt: (value) => safeStorage.encryptString(value),
              decrypt: (value) => safeStorage.decryptString(value),
            }
          : undefined,
      );
      registerWindowHandlers();
      const actions: Record<string, (...args: any[]) => unknown> = {
        bootstrap: () => runtime.bootstrap(),
        info: () => runtime.info(),
        tokens: () => runtime.tokens(),
        accept: (pair, lock) => runtime.accept(pair, lock),
        invalidate: () => runtime.invalidate(),
        checkCode: (code) => runtime.checkCode(code),
        rejectCode: () => runtime.rejectCode(),
        unlock: (code, proof) => runtime.unlock(code, proof),
        logout: () => runtime.logout(),
        request: (options) => runtime.request(options),
        outbox: () => runtime.outbox(),
        acknowledge: (id) => runtime.acknowledge(id),
        conflict: (id, message) => runtime.conflict(id, message),
        applySnapshot: (tables) => runtime.applySnapshot(tables),
        syncStatus: () => runtime.syncStatus(),
        discardConflict: (id) => runtime.discardConflict(id),
        retryConflict: (id, tables) => runtime.retryConflict(id, tables),
        syncFailure: (message) => runtime.syncFailure(message),
      };
      for (const [action, handle] of Object.entries(actions))
        ipcMain.handle(`client:${action}`, async (event, ...args) => {
          if (event.senderFrame !== event.sender.mainFrame)
            throw new Error("Fenêtre non autorisée");
          try {
            return { value: await handle(...args) };
          } catch (error) {
            return {
              error:
                error instanceof Error ? error.message : "Opération impossible",
            };
          }
        });
      backendReady = true;

      // 5. CREATE WINDOW
      createWindow();

      console.log("ImoFast CRM démarré avec succès.");
    } catch (error) {
      console.error("Impossible de démarrer ImoFast CRM :", error);

      await runtime?.close();

      app.quit();
    }
  });

// --------------------------------------------------
// APPLICATION EVENTS
// --------------------------------------------------

app.on("activate", () => {
  // macOS : recréer la fenêtre si elle a été fermée
  if (backendReady && BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

let closing = false;
app.on("before-quit", (event) => {
  if (runtime && !closing) {
    event.preventDefault();
    closing = true;
    backendReady = false;
    void runtime.close().finally(() => app.quit());
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
