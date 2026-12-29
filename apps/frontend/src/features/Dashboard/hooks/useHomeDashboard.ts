
export interface DashboardStat {
  label: string;
  value: number;
  variation: number;
  description: string;
}

export interface CallsChartData {
  day: string;
  calls: number;
  successful: number;
}

export interface ProspectStatusData {
  name: string;
  value: number;
  color: string;
}

export interface DashboardActivity {
  id: string;
  title: string;
  description: string;
  date: string;
  type: "prospect" | "call" | "appointment" | "commission";
}

export interface DashboardObjective {
  label: string;
  current: number;
  target: number;
  unit: string;
}

export function useHomeDashboard() {

  // -----------------------------------------
  // INDICATEURS PRINCIPAUX
  // -----------------------------------------

  const stats: DashboardStat[] = [
    {
      label: "Prospects",
      value: 128,
      variation: 12,
      description: "vs période précédente",
    },
    {
      label: "Appels effectués",
      value: 86,
      variation: 8,
      description: "vs période précédente",
    },
    {
      label: "Rendez-vous",
      value: 14,
      variation: 5,
      description: "vs période précédente",
    },
    {
      label: "Commissions récupérées",
      value: 450000,
      variation: 15,
      description: "vs période précédente",
    },
  ];

  // -----------------------------------------
  // ÉVOLUTION DES APPELS
  // -----------------------------------------

  const callsChart: CallsChartData[] = [
    { day: "Lun", calls: 12, successful: 8 },
    { day: "Mar", calls: 18, successful: 12 },
    { day: "Mer", calls: 10, successful: 6 },
    { day: "Jeu", calls: 15, successful: 11 },
    { day: "Ven", calls: 20, successful: 14 },
    { day: "Sam", calls: 8, successful: 5 },
    { day: "Dim", calls: 3, successful: 2 },
  ];

  // -----------------------------------------
  // RÉPARTITION DES PROSPECTS
  // -----------------------------------------

  const prospectsChart: ProspectStatusData[] = [
    {
      name: "Nouveaux",
      value: 45,
      color: "var(--color-primary)",
    },
    {
      name: "En cours",
      value: 38,
      color: "var(--color-success)",
    },
    {
      name: "Réticents",
      value: 25,
      color: "var(--color-warning)",
    },
    {
      name: "Conclus",
      value: 20,
      color: "var(--color-info)",
    },
  ];

  // -----------------------------------------
  // OBJECTIFS HEBDOMADAIRES
  // -----------------------------------------

  const objectives: DashboardObjective[] = [
    {
      label: "Bailleurs contactés",
      current: 32,
      target: 50,
      unit: "bailleurs",
    },
    {
      label: "Bailleurs inscrits",
      current: 14,
      target: 20,
      unit: "inscriptions",
    },
    {
      label: "Annonces publiées",
      current: 6,
      target: 10,
      unit: "annonces",
    },
  ];

  // -----------------------------------------
  // ACTIVITÉS RÉCENTES
  // -----------------------------------------

  const recentActivities: DashboardActivity[] = [
    {
      id: "1",
      title: "Nouveau prospect ajouté",
      description: "Un nouveau bailleur a été enregistré.",
      date: "Aujourd'hui, 09:30",
      type: "prospect",
    },
    {
      id: "2",
      title: "Appel effectué",
      description: "Suivi téléphonique d'un propriétaire.",
      date: "Aujourd'hui, 10:15",
      type: "call",
    },
    {
      id: "3",
      title: "Rendez-vous planifié",
      description: "Visite avec un propriétaire.",
      date: "Aujourd'hui, 11:00",
      type: "appointment",
    },
    {
      id: "4",
      title: "Commission récupérée",
      description: "Une commission a été enregistrée.",
      date: "Aujourd'hui, 14:20",
      type: "commission",
    },
  ];

  return {
    stats,
    callsChart,
    prospectsChart,
    objectives,
    recentActivities,
  };
}
