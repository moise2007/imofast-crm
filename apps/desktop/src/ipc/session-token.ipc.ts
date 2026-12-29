import { ipcMain } from "electron";
import { sessionTokenRepository } from "../database/repositories/session-token.repository.js";

export function registerSessionTokenHandlers() {

  ipcMain.handle("sessionToken:getLastSession", () => {
    return sessionTokenRepository.getLastSession();
  });

  ipcMain.handle("sessionToken:clear", () => {
    sessionTokenRepository.clear();
    return true;
  });

  ipcMain.handle(
    "sessionToken:create",
    (_event, accessToken: string, refreshToken: string) => {
      return sessionTokenRepository.create(accessToken, refreshToken);
    }
  );

  ipcMain.handle(
    "sessionToken:updateAccessToken",
    (_event, accessToken: string) => {
      return sessionTokenRepository.updateAccessToken(accessToken);
    }
  );

  ipcMain.handle(
    "sessionToken:updateRefreshToken",
    (_event, refreshToken: string) => {
      return sessionTokenRepository.updateRefreshToken(refreshToken);
    }
  );
}