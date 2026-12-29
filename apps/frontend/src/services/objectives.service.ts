import { apiFetch } from "../hooks/useFetchStore";
import { useObjectivesStore, OBJECTIVE_TEMPLATES } from "../store/objectives.store";

import type {
  Objective,
  WeeklyPlan,
  WeeklySummary,
  MonthlyProgress,
} from "../features/objectives/types/objectives.types";

import {
  getWeekDates,
  getProgressPercentage,
} from "../features/objectives/utils/objectives.utils";

// =====================================================
// LECTURE DU STORE
// =====================================================

function getState() {
  return useObjectivesStore.getState();
}

// =====================================================
// RÉCUPÉRATION DES PLANIFICATIONS
// =====================================================

export function getAllPlans(): WeeklyPlan[] {
  return getState().plans;
}

export function getPlanByOffset(
  offset: number,
): WeeklyPlan | undefined {
  return getState().plans.find(
    (plan) => plan.weekOffset === offset,
  );
}

export function getMonthlyProgress(): MonthlyProgress[] {
  return getState().monthlyProgress;
}

// =====================================================
// VALIDATION DES OBJECTIFS
// =====================================================

export function validateObjectives(
  objectives: Objective[],
): boolean {
  if (objectives.length === 0) return false;

  const categories = new Set<string>();

  for (const objective of objectives) {
    if (!objective.id || !objective.title) return false;

    if (!Number.isFinite(objective.target)) return false;
    if (!Number.isFinite(objective.progress)) return false;

    if (objective.target <= 0 || objective.progress < 0) {
      return false;
    }

    if (categories.has(objective.category)) {
      return false;
    }

    categories.add(objective.category);
  }

  return true;
}

// =====================================================
// CALCUL DE PROGRESSION
// =====================================================

export function calculateCompletionRate(
  objectives: Objective[],
): number {
  if (objectives.length === 0) return 0;

  const total = objectives.reduce((sum, objective) => {
    return (
      sum +
      getProgressPercentage(
        objective.progress,
        objective.target,
      )
    );
  }, 0);

  return Math.round(total / objectives.length);
}

export function getCompletedObjectives(
  objectives: Objective[],
): number {
  return objectives.filter(
    (objective) =>
      objective.target > 0 &&
      objective.progress >= objective.target,
  ).length;
}

// =====================================================
// RÉSUMÉ HEBDOMADAIRE
// =====================================================

export function getWeeklySummary(
  objectives: Objective[],
): WeeklySummary {
  const transactions = objectives.find(
    (item) => item.category === "transactions",
  );

  const commissions = objectives.find(
    (item) => item.category === "commissions",
  );

  return {
    totalObjectives: objectives.length,

    completedObjectives: getCompletedObjectives(objectives),

    completionRate: calculateCompletionRate(objectives),

    totalTransactions: transactions?.progress ?? 0,

    targetTransactions: transactions?.target ?? 0,

    totalCommissions: commissions?.progress ?? 0,

    targetCommissions: commissions?.target ?? 0,
  };
}

// =====================================================
// HISTORIQUE
// =====================================================

export function getPlanningHistory() {
  const plans = getAllPlans();

  return Array.from({ length: 10 }, (_, index) => {
    const offset = index - 4;

    return {
      offset,
      ...getWeekDates(offset),
      plan: plans.find(
        (item) => item.weekOffset === offset,
      ),
    };
  });
}

// =====================================================
// STATISTIQUES GLOBALES
// =====================================================

export function getGlobalStatistics() {
  const monthlyProgress = getMonthlyProgress();

  if (monthlyProgress.length === 0) {
    return {
      monthlyAverage: 0,
      currentMonthProgress: 0,
      bestMonth: null,
      totalTransactions: 0,
      totalCommissions: 0,
    };
  }

  const monthlyAverage = Math.round(
    monthlyProgress.reduce(
      (total, month) => total + month.completionRate,
      0,
    ) / monthlyProgress.length,
  );

  const currentMonthProgress =
    monthlyProgress[monthlyProgress.length - 1].completionRate;

  const bestMonth = monthlyProgress.reduce(
    (best, month) =>
      month.completionRate > best.completionRate
        ? month
        : best,
  );

  return {
    monthlyAverage,
    currentMonthProgress,
    bestMonth,

    totalTransactions: monthlyProgress.reduce(
      (total, month) => total + month.transactions,
      0,
    ),

    totalCommissions: monthlyProgress.reduce(
      (total, month) => total + month.commissions,
      0,
    ),
  };
}

// =====================================================
// NOMBRE DE SEMAINES PLANIFIÉES
// =====================================================

export function getHistoryStatistics() {
  const history = getPlanningHistory();

  return {
    plannedCount: history.filter((week) => week.plan).length,

    unplannedCount: history.filter(
      (week) => !week.plan,
    ).length,
  };
}

// =====================================================
// CRÉATION DES OBJECTIFS INITIAUX D'UNE MODALE
// =====================================================

export function getDefaultObjectives(): Objective[] {
  return OBJECTIVE_TEMPLATES.map((template, index) => ({
    ...template,
    id: `new-objective-${index}`,
    progress: 0,
  }));
}

// =====================================================
// ENREGISTREMENT
// =====================================================

export async function saveWeeklyPlan(
  offset: number,
  objectives: Objective[],
): Promise<boolean> {
  const state = getState();

  // Une semaine commencée est verrouillée.
  if (offset <= 0) return false;

  if (!validateObjectives(objectives)) return false;

  const existing = getPlanByOffset(offset);

  const {startDate} = getWeekDates(offset);
  await apiFetch({path: existing ? `weekly-plans/${existing.id}` : 'weekly-plans', method: existing ? 'PATCH' : 'POST', body: {startDate, objectives: objectives.map(({category,target})=>({category,target}))}});
  await loadWeeklyPlans();
  state.setModalMode(null);
  return true;
}

export async function loadWeeklyPlans() {
  const result = await apiFetch<WeeklyPlan[]>({path: 'weekly-plans'});
  const monday = getWeekDates(0).startDate;
  const plans = result.data.map(p=>({...p, weekOffset: Math.round((Date.parse(p.startDate)-Date.parse(monday))/(7*86400000))}));
  const monthly: MonthlyProgress[] = Array.from({length: 12}, (_, i) => {
    const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() - (11-i));
    const key = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`;
    const weeks = plans.filter(p=>p.startDate.startsWith(key));
    return {label: date.toLocaleDateString('fr-FR',{month:'short'}), month: date.toLocaleDateString('fr-FR',{month:'long'}), year: date.getFullYear(),
      completionRate: weeks.length ? Math.round(weeks.reduce((n,p)=>n+calculateCompletionRate(p.objectives),0)/weeks.length) : 0,
      transactions: weeks.reduce((n,p)=>n+(p.objectives.find(o=>o.category==='transactions')?.progress??0),0),
      commissions: weeks.reduce((n,p)=>n+(p.objectives.find(o=>o.category==='commissions')?.progress??0),0)};
  });
  getState().replacePlans(plans, monthly);
}
