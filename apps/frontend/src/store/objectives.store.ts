import { create } from "zustand";

import type {
  MonthlyProgress,
  ObjectiveTemplate,
  WeeklyPlan,
} from "../features/objectives/types/objectives.types";



// =====================================================
// TEMPLATES INITIAUX
// =====================================================

export const OBJECTIVE_TEMPLATES: ObjectiveTemplate[] = [
  {
    category: "appels",
    title: "Passer des appels",
    description: "Contacter les bailleurs et agences immobilières.",
    target: 100,
    unit: "appels",
  },
  {
    category: "prospects",
    title: "Acquérir de nouveaux prospects",
    description: "Identifier de nouveaux contacts qualifiés.",
    target: 25,
    unit: "prospects",
  },
  {
    category: "bailleurs",
    title: "Convertir des bailleurs",
    description: "Amener de nouveaux bailleurs à rejoindre ImoFast.",
    target: 15,
    unit: "bailleurs",
  },
  {
    category: "agences",
    title: "Convertir des agences",
    description: "Obtenir de nouvelles agences partenaires.",
    target: 3,
    unit: "agences",
  },
  {
    category: "annonces",
    title: "Obtenir des annonces",
    description: "Faire publier de nouveaux logements sur ImoFast.",
    target: 30,
    unit: "annonces",
  },
  {
    category: "relances",
    title: "Effectuer des relances",
    description: "Relancer les prospects qui n'ont pas encore répondu.",
    target: 40,
    unit: "relances",
  },
  {
    category: "rendezvous",
    title: "Organiser des rendez-vous",
    description: "Programmer des rencontres commerciales.",
    target: 10,
    unit: "rendez-vous",
  },
  {
    category: "qualification",
    title: "Qualifier les prospects",
    description: "Vérifier les informations des contacts.",
    target: 20,
    unit: "prospects qualifiés",
  },
  {
    category: "transactions",
    title: "Réaliser des transactions",
    description: "Suivre les transactions immobilières obtenues.",
    target: 15,
    unit: "transactions",
  },
  {
    category: "commissions",
    title: "Obtenir des commissions",
    description: "Suivre les revenus issus des commissions.",
    target: 100000,
    unit: "FCFA",
  },
];

// =====================================================
// DONNÉES INITIALES
// =====================================================

interface ObjectivesState {
  plans: WeeklyPlan[];
  replacePlans: (plans: WeeklyPlan[], monthly: MonthlyProgress[]) => void;
  monthlyProgress: MonthlyProgress[];

  selectedOffset: number;
  modalMode: "create" | "edit" | null;

  setSelectedOffset: (offset: number) => void;
  setModalMode: (mode: "create" | "edit" | null) => void;

  savePlan: (plan: WeeklyPlan) => void;
}

export const useObjectivesStore = create<ObjectivesState>()((set) => ({
  plans: [],
  replacePlans: (plans, monthlyProgress) => set({plans, monthlyProgress}),

  monthlyProgress: [],

  selectedOffset: 0,

  modalMode: null,

  setSelectedOffset: (offset) => {
    set({ selectedOffset: offset });
  },

  setModalMode: (mode) => {
    set({ modalMode: mode });
  },

  savePlan: (plan) => {
    set((state) => {
      const existingIndex = state.plans.findIndex(
        (item) => item.weekOffset === plan.weekOffset,
      );

      const plans =
        existingIndex >= 0
          ? state.plans.map((item) =>
              item.weekOffset === plan.weekOffset ? plan : item,
            )
          : [...state.plans, plan];

      return {
        plans: [...plans].sort(
          (a, b) => a.weekOffset - b.weekOffset,
        ),
      };
    });
  },
}));