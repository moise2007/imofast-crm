import { ipcMain } from "electron";

import type {
  ActivityStatus,
  CreateActivityInput,
  CreateCallInput,
} from "../models/prospect-details.model.js";
import type { ProspectDetailsService } from "../services/prospect-details.service.js";

export function registerProspectDetailsHandlers(
  service: ProspectDetailsService
): void {
  ipcMain.handle("prospect-details:get", (_event, id: string) => {
    return service.getDetails(id);
  });

  ipcMain.handle(
    "prospect-details:create-call",
    (_event, input: CreateCallInput) => service.createCall(input)
  );

  ipcMain.handle("prospect-details:delete-call", (_event, id: string) => {
    return service.deleteCall(id);
  });

  ipcMain.handle(
    "prospect-details:create-activity",
    (_event, input: CreateActivityInput) => service.createActivity(input)
  );

  ipcMain.handle(
    "prospect-details:update-activity-status",
    (_event, id: string, status: ActivityStatus) =>
      service.updateActivityStatus(id, status)
  );

  ipcMain.handle("prospect-details:delete-activity", (_event, id: string) => {
    return service.deleteActivity(id);
  });
}