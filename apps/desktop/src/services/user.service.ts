import type { User, CreateUserInput } from "../types/user.js";

export const userService = {
  async get(): Promise<User> {
    return window.desktop.users.get();
  },

  async save(input: CreateUserInput): Promise<User> {
    return window.desktop.users.save(input);
  },

  async delete(): Promise<boolean> {
    return window.desktop.users.delete();
  }
};