
import {
  ProspectPriority,
  ProspectSource,
  ProspectStatus,
  ProspectType,
} from "./prospect.enums.js";

/**
 * Statistiques générales des prospects.
 */
export interface ProspectStatistics {
  totalProspects: number;

  totalBailleurs: number;
  totalAgences: number;

  totalBiens: number;

  nouveaux: number;
  enCours: number;
  reticents: number;
  conclus: number;

  tauxConversion: number;
}


/**
 * Une ligne de répartition statistique.
 */
export interface ProspectDistributionItem<T extends string> {
  label: T;
  count: number;
  percentage: number;
}

/**
 * Répartition par statut.
 */
export type ProspectStatusStatistics =
  ProspectDistributionItem<ProspectStatus>;

/**
 * Répartition par type.
 */
export type ProspectTypeStatistics =
  ProspectDistributionItem<ProspectType>;

/**
 * Répartition par priorité.
 */
export type ProspectPriorityStatistics =
  ProspectDistributionItem<ProspectPriority>;

/**
 * Répartition par source.
 */
export type ProspectSourceStatistics =
  ProspectDistributionItem<ProspectSource>;




export type ProspectPeriod =
  | "day"
  | "week"
  | "month"
  | "year";

export interface ProspectTrendPoint {
  period: string;
  label: string;

  total: number;

  nouveaux: number;
  enCours: number;
  reticents: number;
  conclus: number;
}

export interface ProspectTrendStatistics {
  period: ProspectPeriod;
  startDate: string;
  endDate: string;
  points: ProspectTrendPoint[];
}




export interface ProspectLocationStatistics {
  pays: string;
  region: string;
  ville: string;

  totalProspects: number;
  totalBailleurs: number;
  totalAgences: number;
  totalBiens: number;
}



export interface ProspectCommercialStatistics {
  commercialId: string;
  commercialName: string;

  totalProspects: number;
  nouveaux: number;
  enCours: number;
  reticents: number;
  conclus: number;

  totalBiens: number;
  tauxConversion: number;
}



export interface ProspectDashboardStatistics {
  overview: ProspectStatistics;

  byStatus: ProspectStatusStatistics[];
  byType: ProspectTypeStatistics[];
  byPriority: ProspectPriorityStatistics[];
  bySource: ProspectSourceStatistics[];

  trend: ProspectTrendStatistics;

  byLocation: ProspectLocationStatistics[];

  byCommercial: ProspectCommercialStatistics[];

  generatedAt: string;
}

