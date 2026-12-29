import type { LucideIcon } from "lucide-react";

export type ObjectiveCategory =
  | "appels"
  | "prospects"
  | "bailleurs"
  | "agences"
  | "annonces"
  | "relances"
  | "rendezvous"
  | "qualification"
  | "transactions"
  | "commissions";

export interface Objective {
  id: string;
  category: ObjectiveCategory;
  title: string;
  description: string;
  target: number;
  progress: number;
  unit: string;
}

export interface WeeklyPlan {
  id: string;
  weekOffset: number;
  startDate: string;
  endDate: string;
  objectives: Objective[];
}

export interface MonthlyProgress {
  label: string;
  month: string;
  year: number;
  completionRate: number;
  transactions: number;
  commissions: number;
}

export interface ObjectiveTemplate {
  category: ObjectiveCategory;
  title: string;
  description: string;
  target: number;
  unit: string;
}

export interface CategoryConfig {
  icon: LucideIcon;
  color: string;
  background: string;
}

export type ModalMode = "create" | "edit" | null;

export interface WeekDates {
  startDate: string;
  endDate: string;
}

export interface WeeklySummary {
  totalObjectives: number;
  completedObjectives: number;
  completionRate: number;
  totalTransactions: number;
  totalCommissions: number;
  targetTransactions: number;
  targetCommissions: number;
}