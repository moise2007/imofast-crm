
import { ipcMain } from "electron";
import { activityRepository } from "../database/repositories/activity.repository.js";

export const registerActivityHandlers = () => {
  ipcMain.handle(
    "activities:updateLastActivity",
    (_event, idPublic: string) => {
      if (!idPublic || typeof idPublic !== "string") {
        throw new Error("Identifiant utilisateur invalide.");
      }

      return activityRepository.updateLastActivity(idPublic);
    }
  );


  ipcMain.handle(
      "activities:deleteAll",
      () => {
          return activityRepository.deleteAll();
      }
  );


  ipcMain.handle(
    "activities:getLastActivity",
    (_event, idPublic: string) => {
      if (!idPublic || typeof idPublic !== "string") {
        throw new Error("Identifiant utilisateur invalide.");
      }

      return activityRepository.getLastActivity(idPublic);
    }
  );

  ipcMain.handle(
    "activities:deleteActivity",
    (_event, idPublic: string) => {
      if (!idPublic || typeof idPublic !== "string") {
        throw new Error("Identifiant utilisateur invalide.");
      }

      const result = activityRepository.deleteActivity(idPublic);

      return result.changes > 0;
    }
  );
};
