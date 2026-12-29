
import {
  ProspectPriority,
  ProspectSource,
  ProspectStatus,
  ProspectType,
} from "./prospect.enums.js";
import type { ProspectListItem } from "./prospect.model.js";

export interface ProspectFilters {
  search?: string;

  type?: ProspectType | "all";
  statut?: ProspectStatus | "all";
  priorite?: ProspectPriority | "all";
  source?: ProspectSource | "all";

  pays?: string;
  region?: string;
  ville?: string;
  quartier?: string;

  assignedToId?: string;

  dateDebut?: string;
  dateFin?: string;

  page?: number;
  limit?: number;

  sortBy?: ProspectSortField;
  sortOrder?: "asc" | "desc";
}

export type ProspectSortField =
  | "nom"
  | "createdAt"
  | "priorite"
  | "statut"
  | "nombreBiens";

/**
 * Résultat paginé d'une recherche.
 */
export interface PaginatedProspects {
  data: ProspectListItem[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}
