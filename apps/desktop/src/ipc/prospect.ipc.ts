
import { ipcMain } from "electron";

import type {
  CreateProspectInput,
  UpdateProspectInput,
  ProspectFilters,
  ProspectPeriod,
} from "../models/index.js";
import { ProspectService } from "../services/prospect.service.js";


export function registerProspectHandlers(prospectService: ProspectService): void {

  ipcMain.handle("prospect:create", (_event, input: CreateProspectInput) => {
    return prospectService.create(input);
  });

  ipcMain.handle("prospect:get-all", () => {
    return prospectService.getAll();
  });

  ipcMain.handle("prospect:get-by-id", (_event, id: string) => {
    return prospectService.getById(id);
  });

  ipcMain.handle(
    "prospect:get-paginated",
    (_event, filters: ProspectFilters) => {
      return prospectService.getPaginated(filters);
    }
  );

  ipcMain.handle(
    "prospect:update",
    (_event, id: string, input: UpdateProspectInput) => {
      return prospectService.update(id, input);
    }
  );

  ipcMain.handle(
    "prospect:update-status",
    (_event, id: string, statut: Parameters<
      typeof prospectService.updateStatus
    >[1]) => {
      return prospectService.updateStatus(id, statut);
    }
  );

  ipcMain.handle(
    "prospect:update-priority",
    (_event, id: string, priorite: Parameters<
      typeof prospectService.updatePriority
    >[1]) => {
      return prospectService.updatePriority(id, priorite);
    }
  );

  ipcMain.handle("prospect:delete", (_event, id: string) => {
    return prospectService.delete(id);
  });

  ipcMain.handle(
    "prospect:statistics:overview",
    () => prospectService.getOverviewStatistics()
  );

  ipcMain.handle(
    "prospect:statistics:dashboard",
    (
      _event,
      period: ProspectPeriod,
      startDate?: string,
      endDate?: string
    ) => {
      return prospectService.getDashboardStatistics(
        period,
        startDate,
        endDate
      );
    }
  );
}
