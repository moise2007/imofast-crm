import { useLegacyProspectsImport } from "../hooks/useLegacyProspectsImport";
import { useState } from "react";
import {
  Users,
  UserRound,
  Building2,
  Home,
  Search,
  Plus,
  RefreshCw,
  MapPin,
  Phone,
  Mail,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  AlertCircle,
  ArrowUpRight,
  LoaderCircle,
  X,
} from "lucide-react";

import {
  useProspects,
  type ProspectStatusFilter,
  type ProspectTypeFilter,
} from "../hooks/useProspects";
import CreateProspectModal from "./CreateProspectDialog";

import {
  ProspectPriority,
  ProspectStatus,
  ProspectType,
} from "../../../types/prospects";
import type { ProspectListItem } from "../../../types/prospects";
import { useNavigate } from "react-router-dom";

// ------------------------------------------------------
// CONFIGURATION
// ------------------------------------------------------

const STATUS_CONFIG: Record<
  ProspectStatus,
  { label: string; className: string }
> = {
  [ProspectStatus.NEW]: {
    label: "Nouveau",
    className:
      "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400",
  },
  [ProspectStatus.IN_PROGRESS]: {
    label: "En cours",
    className:
      "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  },
  [ProspectStatus.RELUCTANT]: {
    label: "Réticent",
    className:
      "bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400",
  },
  [ProspectStatus.CONVERTED]: {
    label: "Conclu",
    className:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  },
};

const PRIORITY_CONFIG: Record<
  ProspectPriority,
  { label: string; className: string }
> = {
  [ProspectPriority.LOW]: {
    label: "Faible",
    className: "text-slate-500",
  },
  [ProspectPriority.MEDIUM]: {
    label: "Moyenne",
    className: "text-blue-600 dark:text-blue-400",
  },
  [ProspectPriority.HIGH]: {
    label: "Élevée",
    className: "text-orange-600 dark:text-orange-400",
  },
  [ProspectPriority.URGENT]: {
    label: "Urgente",
    className: "text-red-600 dark:text-red-400",
  },
};

const TYPE_LABELS: Record<ProspectType, string> = {
  [ProspectType.INDIVIDUAL]: "Particulier",
  [ProspectType.AGENCY]: "Agence immobilière",
  [ProspectType.LANDLORD]: "Bailleur",
  [ProspectType.INVESTOR]: "Investisseur",
  [ProspectType.BUSINESS]: "Entreprise",
  [ProspectType.OTHER]: "Autre",
};

// ------------------------------------------------------
// HELPERS
// ------------------------------------------------------

function formatDate(date: string | null): string {
  if (!date) return "Non renseigné";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Non renseigné";
  }

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsedDate);
}

function getDisplayName(
  prospect: Pick<ProspectListItem, "nom" | "prenom" | "nomAgence" | "type">,
): string {
  if (prospect.type === ProspectType.AGENCY && prospect.nomAgence?.trim()) {
    return prospect.nomAgence;
  }

  return (
    `${prospect.prenom} ${prospect.nom}`.trim() ||
    prospect.nomAgence ||
    "Prospect"
  );
}

// ------------------------------------------------------
// STATISTIC CARD
// ------------------------------------------------------

type StatCardProps = {
  label: string;
  value: number | string;
  description: string;
  icon: React.ReactNode;
  iconClassName: string;
};

function StatCard({
  label,
  value,
  description,
  icon,
  iconClassName,
}: StatCardProps) {
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-surface p-5 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-text-secondary">{label}</p>

          <p className="mt-3 text-2xl font-bold tracking-tight text-text-primary">
            {value}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconClassName}`}
        >
          {icon}
        </div>
      </div>

      <p className="mt-3 text-xs text-text-secondary">{description}</p>
    </div>
  );
}

// ------------------------------------------------------
// STATUS BADGE
// ------------------------------------------------------

function StatusBadge({ status }: { status: ProspectStatus }) {
  const config = STATUS_CONFIG[status];

  if (!config) return null;

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${config.className}`}
    >
      {config.label}
    </span>
  );
}

// ------------------------------------------------------
// PRIORITY
// ------------------------------------------------------

function PriorityLabel({ priority }: { priority: ProspectPriority }) {
  const config = PRIORITY_CONFIG[priority];

  if (!config) return null;

  return (
    <span className={`text-xs font-semibold ${config.className}`}>
      {config.label}
    </span>
  );
}

// ------------------------------------------------------
// PROSPECT ROW
// ------------------------------------------------------

type ProspectRowProps = {
  prospect: ProspectListItem;
  onClick?: () => void;
};

function ProspectRow({ prospect, onClick }: ProspectRowProps) {
  const displayName = getDisplayName(prospect);

  return (
    <tr
      onClick={onClick}
      className="group cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-primary/5"
    >
      <td className="px-5 py-4">
        <div className="flex min-w-47.5 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {displayName.charAt(0).toUpperCase() || "P"}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-text-primary">
              {displayName}
            </p>

            <p className="mt-1 text-xs text-text-secondary">
              {TYPE_LABELS[prospect.type]}
            </p>
          </div>
        </div>
      </td>

      <td className="px-5 py-4">
        <div className="flex items-center gap-2 text-sm text-text-primary">
          <Phone size={14} className="shrink-0 text-text-secondary" />
          <span className="whitespace-nowrap">{prospect.telephone}</span>
        </div>

        {prospect.email && (
          <div className="mt-1 flex items-center gap-2 text-xs text-text-secondary">
            <Mail size={13} className="shrink-0" />
            <span className="max-w-42.5 truncate">{prospect.email}</span>
          </div>
        )}
      </td>

      <td className="px-5 py-4">
        <div className="flex items-center gap-1.5 text-sm text-text-secondary">
          <MapPin size={14} className="shrink-0" />
          <span className="whitespace-nowrap">
            {[prospect.quartier, prospect.ville].filter(Boolean).join(", ") ||
              "Non renseigné"}
          </span>
        </div>
      </td>

      <td className="px-5 py-4">
        <StatusBadge status={prospect.statut} />
      </td>

      <td className="px-5 py-4">
        <PriorityLabel priority={prospect.priorite} />
      </td>

      <td className="px-5 py-4">
        <div className="flex items-center gap-1.5 text-sm text-text-secondary">
          <Home size={14} />
          <span>{prospect.nombreBiens}</span>
        </div>
      </td>

      <td className="px-5 py-4">
        <div className="flex items-center gap-1.5 whitespace-nowrap text-xs text-text-secondary">
          <CalendarDays size={13} />
          {formatDate(prospect.dernierContact)}
        </div>
      </td>

      <td className="px-5 py-4 text-right">
        <ArrowUpRight
          size={17}
          className="ml-auto text-text-secondary transition-colors group-hover:text-primary"
        />
      </td>
    </tr>
  );
}

// ------------------------------------------------------
// EMPTY STATE
// ------------------------------------------------------

function EmptyState({
  hasFilters,
  onReset,
  onCreate,
}: {
  hasFilters: boolean;
  onReset: () => void;
  onCreate: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Users size={30} />
      </div>

      <h3 className="text-base font-semibold text-text-primary">
        {hasFilters ? "Aucun résultat trouvé" : "Aucun prospect pour le moment"}
      </h3>

      <p className="mt-2 max-w-sm text-sm leading-6 text-text-secondary">
        {hasFilters
          ? "Aucun prospect ne correspond aux critères de recherche sélectionnés."
          : "Commence par ajouter ton premier prospect pour suivre tes opportunités commerciales."}
      </p>

      {hasFilters ? (
        <button
          onClick={onReset}
          className="mt-5 inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-text-primary transition-colors hover:bg-surface"
        >
          <X size={15} />
          Réinitialiser les filtres
        </button>
      ) : (
        <button
          onClick={onCreate}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white transition-colors hover:opacity-90"
        >
          <Plus size={16} />
          Ajouter un prospect
        </button>
      )}
    </div>
  );
}

// ------------------------------------------------------
// MAIN PAGE
// ------------------------------------------------------

export default function ProspectsPage() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const {
    prospects,
    statistics,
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
    pagination,
    goToPage,
    resetFilters,
  } = useProspects();

  const legacyImport = useLegacyProspectsImport(refresh);

  const navigate = useNavigate();

  const hasFilters =
    search.trim() !== "" || typeFilter !== "all" || statusFilter !== "all";

  const handleResetFilters = () => {
    resetFilters();
  };

  const handleCloseCreateModal = () => {
    setIsCreateModalOpen(false);
    void refresh();
  };

  return (
    <div className="min-h-full space-y-6 p-4 md:p-6 xl:p-8">
      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              Prospects
            </h1>

            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              {statistics.totalProspects}
            </span>
          </div>

          <p className="mt-1.5 text-sm text-text-secondary">
            Centralise tes contacts et suis tes opportunités commerciales.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => void refresh()}
            disabled={isLoading || isRefreshing}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3.5 text-sm font-medium text-text-primary transition-colors hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={isLoading || isRefreshing ? "animate-spin" : ""}
            />
            Actualiser
          </button>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-colors hover:opacity-90"
          >
            <Plus size={17} />
            Nouveau prospect
          </button>
        </div>
      </div>

      {/* STATISTICS */}

      {legacyImport.pending > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 text-sm text-text-title">
          <p>
            {legacyImport.pending} élément(s) de l’ancienne base à importer
            (prospects et historique).
          </p>
          <button
            type="button"
            disabled={legacyImport.busy}
            onClick={() => void legacyImport.importLegacy()}
            className="rounded-lg bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50"
          >
            {legacyImport.busy
              ? "Import en cours…"
              : "Importer l’ancienne base"}
          </button>
        </div>
      )}
      {legacyImport.error && (
        <p
          role="alert"
          className="rounded-xl border border-error/20 p-4 text-sm text-error"
        >
          {legacyImport.error}
        </p>
      )}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total prospects"
          value={statistics.totalProspects}
          description="Ensemble de tes contacts enregistrés"
          icon={<Users size={21} />}
          iconClassName="bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400"
        />

        <StatCard
          label="Bailleurs"
          value={statistics.totalBailleurs}
          description="Propriétaires et bailleurs identifiés"
          icon={<UserRound size={21} />}
          iconClassName="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
        />

        <StatCard
          label="Agences"
          value={statistics.totalAgences}
          description="Agences immobilières prospectées"
          icon={<Building2 size={21} />}
          iconClassName="bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400"
        />

        <StatCard
          label="Biens identifiés"
          value={statistics.totalBiens}
          description="Biens associés aux prospects"
          icon={<Home size={21} />}
          iconClassName="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
        />
      </section>

      {/* CONVERSION SUMMARY */}

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-text-secondary">
            Taux de conversion
          </p>

          <p className="mt-1 text-2xl font-bold text-text-primary">
            {statistics.tauxConversion.toFixed(1)}%
          </p>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-primary/10 sm:max-w-xs">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{
              width: `${Math.min(
                100,
                Math.max(0, statistics.tauxConversion),
              )}%`,
            }}
          />
        </div>

        <div className="text-xs text-text-secondary">
          {statistics.conclus} prospect(s) conclu(s)
        </div>
      </div>

      {/* TABLE CONTAINER */}

      <section className="overflow-hidden rounded-2xl border border-border bg-surface">
        {/* TABLE HEADER */}

        <div className="flex flex-col gap-4 border-b border-border p-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h2 className="text-base font-semibold text-text-primary">
              Liste des prospects
            </h2>

            <p className="mt-1 text-xs text-text-secondary">
              Consulte et retrouve facilement tes contacts.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            {/* SEARCH */}

            <div className="relative min-w-0 sm:w-64">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
              />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Rechercher un prospect..."
                className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm text-text-primary outline-none transition-colors placeholder:text-text-secondary focus:border-primary"
              />
            </div>

            {/* TYPE FILTER */}

            <select
              value={typeFilter}
              onChange={(event) =>
                setTypeFilter(event.target.value as ProspectTypeFilter)
              }
              className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary"
            >
              <option value="all">Tous les types</option>
              <option value={ProspectType.LANDLORD}>Bailleurs</option>
              <option value={ProspectType.AGENCY}>Agences</option>
              <option value={ProspectType.INDIVIDUAL}>Particuliers</option>
              <option value={ProspectType.INVESTOR}>Investisseurs</option>
              <option value={ProspectType.BUSINESS}>Entreprises</option>
              <option value={ProspectType.OTHER}>Autres</option>
            </select>

            {/* STATUS FILTER */}

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as ProspectStatusFilter)
              }
              className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary"
            >
              <option value="all">Tous les statuts</option>
              <option value={ProspectStatus.NEW}>Nouveaux</option>
              <option value={ProspectStatus.IN_PROGRESS}>En cours</option>
              <option value={ProspectStatus.RELUCTANT}>Réticents</option>
              <option value={ProspectStatus.CONVERTED}>Conclus</option>
            </select>
          </div>
        </div>

        {/* ACTIVE FILTERS */}

        {hasFilters && (
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">
            <SlidersHorizontal size={14} className="text-text-secondary" />

            <span className="text-xs text-text-secondary">Filtres actifs</span>

            {search.trim() !== "" && (
              <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs text-primary">
                Recherche : {search}
              </span>
            )}

            {typeFilter !== "all" && (
              <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs text-primary">
                {TYPE_LABELS[typeFilter]}
              </span>
            )}

            {statusFilter !== "all" && (
              <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs text-primary">
                {STATUS_CONFIG[statusFilter].label}
              </span>
            )}

            <button
              onClick={handleResetFilters}
              className="ml-auto text-xs font-medium text-primary hover:underline"
            >
              Tout effacer
            </button>
          </div>
        )}

        {/* ERROR */}

        {error && (
          <div className="m-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">
                Impossible de charger les prospects
              </p>

              <p className="mt-1 text-xs leading-5">{error}</p>
            </div>

            <button
              onClick={() => void refresh()}
              className="shrink-0 text-xs font-semibold underline"
            >
              Réessayer
            </button>
          </div>
        )}

        {/* TABLE */}

        <div className="relative min-h-70">
          {isLoading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-surface/70 backdrop-blur-[2px]">
              <div className="flex items-center gap-2 text-sm text-text-secondary">
                <LoaderCircle size={18} className="animate-spin text-primary" />
                Chargement des prospects...
              </div>
            </div>
          )}

          {!isLoading && prospects.length === 0 ? (
            <EmptyState
              hasFilters={hasFilters}
              onReset={handleResetFilters}
              onCreate={() => setIsCreateModalOpen(true)}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-262.5 border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-background/60">
                    <th className="px-5 py-3.5 text-xs font-semibold text-text-secondary">
                      Prospect
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold text-text-secondary">
                      Coordonnées
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold text-text-secondary">
                      Localisation
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold text-text-secondary">
                      Statut
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold text-text-secondary">
                      Priorité
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold text-text-secondary">
                      Biens
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold text-text-secondary">
                      Dernier contact
                    </th>
                    <th className="px-5 py-3.5" />
                  </tr>
                </thead>

                <tbody>
                  {prospects.map((prospect) => (
                    <ProspectRow
                      key={prospect.id}
                      prospect={prospect}
                      onClick={() => navigate(`/prospects/${prospect.id}`)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* PAGINATION */}

        {!isLoading && prospects.length > 0 && pagination && (
          <div className="flex flex-col gap-3 border-t border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-text-secondary">
              Page {pagination.page} sur {Math.max(1, pagination.totalPages)}
              {" · "}
              {pagination.totalItems} prospect(s)
            </p>

            <div className="flex items-center gap-2">
              <button
                onClick={() => goToPage(pagination.page - 1)}
                disabled={!pagination.hasPreviousPage}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-text-primary transition-colors hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Page précédente"
              >
                <ChevronLeft size={17} />
              </button>

              <span className="min-w-8 text-center text-sm font-medium text-text-primary">
                {pagination.page}
              </span>

              <button
                onClick={() => goToPage(pagination.page + 1)}
                disabled={!pagination.hasNextPage}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-text-primary transition-colors hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Page suivante"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* CREATE MODAL */}

      <CreateProspectModal
        open={isCreateModalOpen}
        onClose={handleCloseCreateModal}
      />
    </div>
  );
}
