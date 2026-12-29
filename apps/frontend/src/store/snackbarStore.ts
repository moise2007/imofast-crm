
import { create } from "zustand";



export type SnackBarType =
  | "success"
  | "error"
  | "warning"
  | "info";

export interface SnackBar {
  id: string;
  type: SnackBarType;
  duree: number;
  title: string;
  description?: string;
}

export interface SnackBarState {
  snacksBar: SnackBar[];
  top: boolean;

  add: (snackbar: Omit<SnackBar, "id">) => void;
  delete: (id: string) => void;
}


// Store Zustand
export const useSnackBarStore = create<SnackBarState>((set) => ({
  snacksBar: [],
  top: true,

  delete: (title) => {
    set((state) => ({
      snacksBar: state.snacksBar.filter(
        (snack) => snack.title !== title
      ),
    }));
  },

  add: ({ type, duree, title, description }) => {
    set((state) => ({
        snacksBar: [
        ...state.snacksBar,
        {
            id: crypto.randomUUID(),
            type,
            duree,
            title,
            description,
        },
        ],
    }));
    },
}));
