import { apiFetch } from "../hooks/useFetchStore";
import type {
  Prospect,
  CreateProspectInput,
  UpdateProspectInput,
  ProspectFilters,
  PaginatedProspects,
  ProspectStatistics,
  ProspectDashboardStatistics,
  ProspectPeriod,
  ProspectStatus,
  ProspectPriority,
  ProspectPropertyType,
} from "../types/prospects";
import type {
  ServerProspect,
  ServerProspectStatus,
} from "./prospect-api.types";

export const toServerStatus: Record<ProspectStatus, ServerProspectStatus> = {
  nouveau: "new",
  en_cours: "in_progress",
  reticent: "reluctant",
  conclu: "closed",
};
export const fromServerStatus: Record<ServerProspectStatus, ProspectStatus> = {
  new: "nouveau",
  in_progress: "en_cours",
  reluctant: "reticent",
  closed: "conclu",
};
const propertyToServer: Record<ProspectPropertyType, string> = {
  logement: "housing",
  bureau: "office",
  boutique: "shop",
  terrain: "land",
  autre: "other",
};
export function toFrontendProspect(p: ServerProspect): Prospect {
  return {
    id: p.id,
    nom: p.lastName,
    prenom: p.firstName,
    nomAgence: p.agencyName ?? null,
    sexe: p.gender ?? null,
    age: p.age ?? null,
    history: p.history ?? [],
    telephone: p.phone,
    telephoneSecondaire: p.secondaryPhone ?? null,
    email: p.email || null,
    pays: p.country ?? "",
    region: p.region ?? "",
    ville: p.city ?? "",
    quartier: p.neighborhood || null,
    adresse: p.address || null,
    source: p.source ?? "other",
    type: p.type,
    priorite: p.priority ?? "medium",
    statut: fromServerStatus[p.status],
    besoin: p.notes || null,
    nombreBiens: p.propertyCount,
    typesBiens: [
      ...new Set(
        p.propertyTypes.map((type): ProspectPropertyType =>
          type === "office"
            ? "bureau"
            : type === "shop"
              ? "boutique"
              : type === "land"
                ? "terrain"
                : type === "other"
                  ? "autre"
                  : "logement",
        ),
      ),
    ],
    dernierContact: p.lastContactAt,
    prochainContact: p.nextContactAt,
    createdById: p.createdById ?? null,
    assignedToId: p.assignedUserId,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}
function toBody(input: UpdateProspectInput): Record<string, unknown> {
  const fields = {
    nom: "lastName",
    prenom: "firstName",
    nomAgence: "agencyName",
    telephone: "phone",
    telephoneSecondaire: "secondaryPhone",
    email: "email",
    pays: "country",
    region: "region",
    ville: "city",
    quartier: "neighborhood",
    adresse: "address",
    source: "source",
    type: "type",
    priorite: "priority",
    besoin: "notes",
    nombreBiens: "propertyCount",
    assignedToId: "assignedUserId",
    sexe: "gender",
    age: "age",
  } as const;
  const body: Record<string, unknown> = {};
  for (const key of Object.keys(fields) as (keyof typeof fields)[])
    if (input[key] !== undefined) {
      const value = input[key];
      body[fields[key]] =
        value === null && ["quartier", "adresse", "besoin"].includes(key)
          ? ""
          : value;
    }
  if (input.statut !== undefined) body.status = toServerStatus[input.statut];
  if (input.typesBiens !== undefined)
    body.propertyTypes = input.typesBiens.map((type) => propertyToServer[type]);
  return body;
}
class ProspectService {
  async getLegacyImportStatus() {
    return (
      await apiFetch<{ available: boolean; pending: number }>({
        path: "prospects/legacy-import",
      })
    ).data;
  }
  importLegacy() {
    return apiFetch<{ prospects: number; calls: number; activities: number }>({
      path: "prospects/legacy-import",
      method: "POST",
    });
  }
  async getAll(): Promise<Prospect[]> {
    const all: Prospect[] = [];
    let page = 1;
    while (true) {
      const result = await apiFetch<ServerProspect[]>({
        path: `prospects?limit=100&page=${page}`,
      });
      all.push(...result.data.map(toFrontendProspect));
      if (!result.meta || page >= result.meta.totalPages) return all;
      page++;
    }
  }
  async getById(id: string): Promise<Prospect> {
    return toFrontendProspect(
      (
        await apiFetch<ServerProspect>({
          path: `prospects/${encodeURIComponent(id)}`,
        })
      ).data,
    );
  }
  async getPaginated(
    filters: ProspectFilters = {},
  ): Promise<PaginatedProspects> {
    const query = new URLSearchParams();
    const mapping = {
      search: "search",
      type: "type",
      priorite: "priority",
      source: "source",
      pays: "country",
      region: "region",
      ville: "city",
      quartier: "neighborhood",
      assignedToId: "assignedUserId",
      dateDebut: "dateFrom",
      dateFin: "dateTo",
      page: "page",
      limit: "limit",
      sortOrder: "sortOrder",
    } as const;
    for (const key of Object.keys(mapping) as (keyof typeof mapping)[])
      if (
        filters[key] !== undefined &&
        filters[key] !== "" &&
        filters[key] !== "all"
      )
        query.set(mapping[key], String(filters[key]));
    if (filters.statut && filters.statut !== "all")
      query.set("status", toServerStatus[filters.statut]);
    if (filters.sortBy)
      query.set(
        "sortBy",
        {
          nom: "lastName",
          createdAt: "createdAt",
          priorite: "priority",
          statut: "status",
          nombreBiens: "propertyCount",
        }[filters.sortBy],
      );
    const result = await apiFetch<ServerProspect[]>({
      path: `prospects?${query}`,
    });
    const meta = result.meta;
    if (!meta) throw new Error("Pagination du serveur manquante.");
    return {
      data: result.data.map(toFrontendProspect),
      pagination: {
        page: meta.page,
        limit: meta.limit,
        totalItems: meta.total,
        totalPages: meta.totalPages,
        hasNextPage: meta.page < meta.totalPages,
        hasPreviousPage: meta.page > 1,
      },
    };
  }
  async create(input: CreateProspectInput): Promise<Prospect> {
    return toFrontendProspect(
      (
        await apiFetch<ServerProspect>({
          path: "prospects",
          method: "POST",
          body: toBody(input),
        })
      ).data,
    );
  }
  async update(id: string, input: UpdateProspectInput): Promise<Prospect> {
    return toFrontendProspect(
      (
        await apiFetch<ServerProspect>({
          path: `prospects/${encodeURIComponent(id)}`,
          method: "PATCH",
          body: toBody(input),
        })
      ).data,
    );
  }
  async updateStatus(id: string, status: ProspectStatus): Promise<Prospect> {
    return toFrontendProspect(
      (
        await apiFetch<ServerProspect>({
          path: `prospects/${encodeURIComponent(id)}/status`,
          method: "PATCH",
          body: { status: toServerStatus[status] },
        })
      ).data,
    );
  }
  async updatePriority(
    id: string,
    priority: ProspectPriority,
  ): Promise<Prospect> {
    return this.update(id, { priorite: priority });
  }
  async delete(id: string): Promise<boolean> {
    await apiFetch({
      path: `prospects/${encodeURIComponent(id)}`,
      method: "DELETE",
    });
    return true;
  }
  async getOverviewStatistics(): Promise<ProspectStatistics> {
    const { data } = await apiFetch<{
      total: number;
      byType: Record<string, number>;
      byStatus: Record<ServerProspectStatus, number>;
      propertyCount: number;
    }>({ path: "prospects/stats" });
    return {
      totalProspects: data.total,
      totalBailleurs: data.byType.landlord ?? 0,
      totalAgences: data.byType.agency ?? 0,
      totalBiens: data.propertyCount,
      nouveaux: data.byStatus.new,
      enCours: data.byStatus.in_progress,
      reticents: data.byStatus.reluctant,
      conclus: data.byStatus.closed,
      tauxConversion: data.total
        ? Math.round((data.byStatus.closed / data.total) * 100)
        : 0,
    };
  }
  async getDashboardStatistics(
    period: ProspectPeriod = "month",
    startDate?: string,
    endDate?: string,
  ): Promise<ProspectDashboardStatistics> {
    const query = new URLSearchParams({ period });
    if (startDate) query.set("startDate", startDate);
    if (endDate) query.set("endDate", endDate);
    return (
      await apiFetch<ProspectDashboardStatistics>({
        path: `prospects/statistics?${query}`,
      })
    ).data;
  }
}
export default new ProspectService();
