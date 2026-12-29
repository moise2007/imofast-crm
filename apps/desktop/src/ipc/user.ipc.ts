import { ipcMain } from "electron";
import { userRepository } from "../database/repositories/user.repository.js";

export function registerUserHandlers(): void {
  ipcMain.handle("users:save", (_event, input) => {
    return userRepository.save(input);
  });

  ipcMain.handle("users:get", (_event, id: string) => {
    return userRepository.get();
  });

  ipcMain.handle("users:delete", (_event, id: string) => {
    return userRepository.delete();
  });

ipcMain.handle( "users:updateApproval", (_event, idPublic: string, isApproved: boolean) => {
    return userRepository.updateApproval( idPublic, isApproved );
  }
);

}