
import { create } from "zustand";

// -----------------------------------------
// TYPES
// -----------------------------------------

export type UserRole = "bailleur" | "locataire";

interface LoadingState {
  isLoading: boolean;
  count: number;
  percentage: number | null;
  text: string;
  messageIndex: number;
  role: UserRole;

  setRole: (role: UserRole) => void;
  show: () => void;
  hidden: () => void;
  setText: (text: string) => void;
  setPercentage: (value: number | null) => void;
  rotateMessage: () => void;
}

// -----------------------------------------
// MESSAGES DE CHARGEMENT
// -----------------------------------------

const LOADING_MESSAGES: Record<UserRole, string[]> = {
  bailleur: [
    "Chargement de votre espace bailleur…",
    "Récupération de vos biens…",
    "Mise à jour de vos annonces…",
    "Synchronisation des messages…",
    "Préparation de votre tableau de bord…",
    "Presque prêt, un instant…",
  ],

  locataire: [
    "Chargement de votre espace locataire…",
    "Récupération de votre profil…",
    "Mise à jour de vos candidatures…",
    "Synchronisation des notifications…",
    "Préparation de votre tableau de bord…",
    "Presque prêt, un instant…",
  ],
};

// -----------------------------------------
// CONFIGURATION PAR DÉFAUT
// -----------------------------------------

const DEFAULT_ROLE: UserRole = "bailleur";

// -----------------------------------------
// STORE ZUSTAND
// -----------------------------------------

export const useLoadingStore = create<LoadingState>((set, get) => ({
  isLoading: false,
  count: 0,
  percentage: null,
  text: LOADING_MESSAGES[DEFAULT_ROLE][0],
  messageIndex: 0,
  role: DEFAULT_ROLE,

  // Changer le rôle
  setRole: (role) => {
    set({
      role,
      messageIndex: 0,
      text: LOADING_MESSAGES[role][0],
    });
  },

  // Afficher le chargement
  show: () => {
    set((state) => ({
      count: state.count + 1,
      isLoading: true,
    }));
  },

  // Masquer le chargement
  hidden: () => {
    set((state) => {
      const nextCount = Math.max(0, state.count - 1);

      return {
        count: nextCount,
        isLoading: nextCount > 0,
      };
    });
  },

  // Modifier le texte
  setText: (text) => {
    set({ text });
  },

  // Modifier le pourcentage
  setPercentage: (value) => {
    set({ percentage: value });
  },

  // Faire défiler les messages
  rotateMessage: () => {
    const { role, messageIndex } = get();

    const messages =
      LOADING_MESSAGES[role] ??
      LOADING_MESSAGES[DEFAULT_ROLE];

    const next = (messageIndex + 1) % messages.length;

    set({
      messageIndex: next,
      text: messages[next],
    });
  },
}));
