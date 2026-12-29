import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import prospectService from "../../../services/prospect.service";

import type {
  Prospect,
  ProspectListItem,
  CreateProspectInput,
  UpdateProspectInput,
  ProspectFilters,
  PaginatedProspects,
  ProspectStatistics,
  ProspectPriority,
  ProspectStatus,
  ProspectType,
} from "../../../types/prospects";

// -----------------------------------------
// Types du hook
// -----------------------------------------

export type ProspectTypeFilter = "all" | ProspectType;
export type ProspectStatusFilter = "all" | ProspectStatus;

interface UseProspectsOptions {
  initialPage?: number;
  pageSize?: number;
}

const SEARCH_DEBOUNCE_MS = 300;

const EMPTY_STATISTICS: ProspectStatistics = {
  totalProspects: 0,
  totalBailleurs: 0,
  totalAgences: 0,
  totalBiens: 0,
  nouveaux: 0,
  enCours: 0,
  reticents: 0,
  conclus: 0,
  tauxConversion: 0,
};

// -----------------------------------------
// Hook
// -----------------------------------------

export function useProspects(options: UseProspectsOptions = {}) {
  const { initialPage = 1, pageSize = 10 } = options;

  // ---------------------------------------
  // États des données
  // ---------------------------------------

  const [prospects, setProspects] = useState<ProspectListItem[]>([]);

  const [statistics, setStatistics] =
    useState<ProspectStatistics>(EMPTY_STATISTICS);

  const [pagination, setPagination] = useState<
    PaginatedProspects["pagination"] | null
  >(null);

  // ---------------------------------------
  // États de l'interface
  // ---------------------------------------

  const [search, setSearchState] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [typeFilter, setTypeFilterState] = useState<ProspectTypeFilter>("all");

  const [statusFilter, setStatusFilterState] =
    useState<ProspectStatusFilter>("all");

  const [page, setPage] = useState(initialPage);

  // ---------------------------------------
  // États système
  // ---------------------------------------

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Permet d'ignorer les réponses obsolètes
  const requestIdRef = useRef(0);

  // ---------------------------------------
  // Recherche (avec debounce)
  // ---------------------------------------

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [search]);

  const setSearch = useCallback((value: string) => {
    setSearchState(value);
    setPage(1);
  }, []);

  const setTypeFilter = useCallback((value: ProspectTypeFilter) => {
    setTypeFilterState(value);
    setPage(1);
  }, []);

  const setStatusFilter = useCallback((value: ProspectStatusFilter) => {
    setStatusFilterState(value);
    setPage(1);
  }, []);

  // ---------------------------------------
  // Filtres (mémorisés pour éviter la boucle infinie)
  // ---------------------------------------

  const filters = useMemo<ProspectFilters>(
    () => ({
      search: debouncedSearch || undefined,
      type: typeFilter,
      statut: statusFilter,
      page,
      limit: pageSize,
      sortBy: "createdAt",
      sortOrder: "desc",
    }),
    [debouncedSearch, typeFilter, statusFilter, page, pageSize],
  );

  // ---------------------------------------
  // Chargement des données
  // ---------------------------------------

  const fetchData = useCallback(
    async (showLoader = true): Promise<void> => {
      const requestId = ++requestIdRef.current;

      if (showLoader) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }

      setError(null);

      try {
        const [result, overview] = await Promise.all([
          prospectService.getPaginated(filters),
          prospectService.getOverviewStatistics(),
        ]);

        if (requestId !== requestIdRef.current) return;

        if (page > Math.max(1, result.pagination.totalPages)) {
          setPage(Math.max(1, result.pagination.totalPages));
          return;
        }
        setProspects(result.data);
        setPagination(result.pagination);
        setStatistics(overview);
      } catch (err) {
        if (requestId !== requestIdRef.current) return;

        setError(
          err instanceof Error
            ? err.message
            : "Impossible de récupérer les prospects.",
        );
      } finally {
        if (requestId === requestIdRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [filters, page],
  );

  // Chargement automatique à chaque changement de filtre / page
  useEffect(() => {
    void fetchData(true);
    return () => {
      requestIdRef.current++;
    };
  }, [fetchData]);

  // ---------------------------------------
  // Actualisation manuelle
  // ---------------------------------------

  useEffect(() => {
    const reload = () => {void fetchData(false);};
    window.addEventListener('imofast:synced', reload);
    return () => window.removeEventListener('imofast:synced', reload);
  }, [fetchData]);

  const refresh = useCallback(async () => {
    await fetchData(false);
  }, [fetchData]);

  // ---------------------------------------
  // Création
  // ---------------------------------------

  const createProspect = useCallback(
    async (input: CreateProspectInput): Promise<Prospect> => {
      const created = await prospectService.create(input);

      if (page !== 1) {
        // Le changement de page déclenche déjà le rechargement
        setPage(1);
      } else {
        await refresh();
      }

      return created;
    },
    [page, refresh],
  );

  // ---------------------------------------
  // Modification
  // ---------------------------------------

  const updateProspect = useCallback(
    async (id: string, input: UpdateProspectInput): Promise<Prospect> => {
      const updated = await prospectService.update(id, input);
      await refresh();
      return updated;
    },
    [refresh],
  );

  const changeStatus = useCallback(
    async (id: string, statut: ProspectStatus): Promise<Prospect> => {
      const updated = await prospectService.updateStatus(id, statut);
      await refresh();
      return updated;
    },
    [refresh],
  );

  const changePriority = useCallback(
    async (id: string, priorite: ProspectPriority): Promise<Prospect> => {
      const updated = await prospectService.updatePriority(id, priorite);
      await refresh();
      return updated;
    },
    [refresh],
  );

  // ---------------------------------------
  // Suppression
  // ---------------------------------------

  const deleteProspect = useCallback(
    async (id: string): Promise<boolean> => {
      const deleted = await prospectService.delete(id);

      if (deleted) {
        await refresh();
      }

      return deleted;
    },
    [refresh],
  );

  // ---------------------------------------
  // Pagination
  // ---------------------------------------

  const nextPage = useCallback(() => {
    setPage((current) => {
      if (!pagination || current >= pagination.totalPages) {
        return current;
      }

      return current + 1;
    });
  }, [pagination]);

  const previousPage = useCallback(() => {
    setPage((current) => Math.max(1, current - 1));
  }, []);

  const goToPage = useCallback(
    (target: number) => {
      if (target < 1) return;

      if (pagination && target > pagination.totalPages) {
        return;
      }

      setPage(target);
    },
    [pagination],
  );

  // ---------------------------------------
  // Réinitialisation
  // ---------------------------------------

  const resetFilters = useCallback(() => {
    setSearchState("");
    setDebouncedSearch("");
    setTypeFilterState("all");
    setStatusFilterState("all");
    setPage(1);
  }, []);

  // ---------------------------------------
  // Retour du hook
  // ---------------------------------------

  return {
    prospects,
    statistics,

    pagination,
    page,

    search,
    setSearch,

    typeFilter,
    setTypeFilter,

    statusFilter,
    setStatusFilter,

    isLoading,
    isRefreshing,
    error,

    refresh,

    createProspect,
    updateProspect,
    changeStatus,
    changePriority,
    deleteProspect,

    nextPage,
    previousPage,
    goToPage,

    resetFilters,
  };
}
