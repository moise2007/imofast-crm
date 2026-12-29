import { create } from "zustand";
import type { User } from "../types/user.types";

export type SessionUser = User;

interface SessionState {
  ready: boolean;
  unlocked: boolean;
  pinMode: string;
  updateLock: (unlocked: boolean, pinMode?: string) => void;
  markReady: () => void;
  token: string | null;
  refreshToken: string | null;
  user: User | null;

  set: (token: string, refreshToken: string, user: User) => void;

  setTokens: (token: string, refreshToken: string) => void;

  clear: () => void;
}

let sessionGeneration = 0;

export function getSessionGeneration() {
  return sessionGeneration;
}

export function increaseSessionGeneration() {
  sessionGeneration += 1;
}

export const useSession = create<SessionState>((set) => ({
  ready: false,
  unlocked: false,
  pinMode: "verify",
  updateLock: (unlocked, pinMode = "verify") => set({ unlocked, pinMode }),
  markReady: () => set({ ready: true }),
  token: null,
  refreshToken: null,
  user: null,

  set: (token, refreshToken, user) => {
    increaseSessionGeneration();
    set({ token, refreshToken, user, unlocked: false, ready: true });
  },

  setTokens: (token, refreshToken) => {
    set({ token, refreshToken });
    increaseSessionGeneration();
  },

  clear: () => {
    increaseSessionGeneration();
    set({
      token: null,
      refreshToken: null,
      user: null,
      ready: true,
      unlocked: false,
    });
  },
}));
