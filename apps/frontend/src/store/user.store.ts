
import { create } from "zustand";
import type { User } from "../types/user.types";

interface UserStore {
  // Utilisateur actuellement connecté
  currentUser: User | null;

  // État de chargement
  isLoading: boolean;

  // Enregistrer l'utilisateur actuel
  setCurrentUser: (user: User) => void;

  // Modifier certaines informations
  updateCurrentUser: (data: Partial<User>) => void;

  // Effacer l'utilisateur actuel
  clearCurrentUser: () => void;

  // Modifier l'état de chargement
  setLoading: (loading: boolean) => void;
}

export const useUserStore = create<UserStore>((set) => ({
  currentUser: null,

  isLoading: false,

  setCurrentUser: (user) =>
    set({
      currentUser: user,
    }),

  updateCurrentUser: (data) =>
    set((state) => ({
      currentUser: state.currentUser
        ? {
            ...state.currentUser,
            ...data,
          }
        : null,
    })),

  clearCurrentUser: () =>
    set({
      currentUser: null,
    }),

  setLoading: (loading) =>
    set({
      isLoading: loading,
    }),
}));
