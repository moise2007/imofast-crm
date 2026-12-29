
import { randomUUID } from "node:crypto";

import { ProspectRepository } from "../database/repositories/prospects.repository.js";

import {
    ProspectGender,
    ProspectPriority,
    ProspectPropertyType,
    ProspectSource,
    ProspectStatus,
    ProspectType,

} from "../models/index.js";

import type {
    Prospect,
    CreateProspectInput,
    UpdateProspectInput,
    ProspectListItem,
    ProspectFilters,
    PaginatedProspects,
    ProspectStatistics,
    ProspectDistributionItem,
    ProspectStatusStatistics,
    ProspectTypeStatistics,
    ProspectPriorityStatistics,
    ProspectSourceStatistics,
    ProspectTrendPoint,
    ProspectTrendStatistics,
    ProspectLocationStatistics,
    ProspectCommercialStatistics,
    ProspectDashboardStatistics,
    ProspectPeriod,
} from "../models/index.js";


export class ProspectService {
    constructor(
        private readonly repository: ProspectRepository
    ) { }

    // =====================================================
    // VALIDATION
    // =====================================================

    private validateRequired(
        value: string,
        field: string
    ): void {
        if (!value || !value.trim()) {
            throw new Error(`${field} est obligatoire.`);
        }
    }

    private validateInput(
        input: CreateProspectInput
    ): void {
        this.validateRequired(input.nom, "Le nom");
        this.validateRequired(input.prenom, "Le prénom");
        this.validateRequired(input.telephone, "Le téléphone");
        this.validateRequired(input.pays, "Le pays");
        this.validateRequired(input.region, "La région");
        this.validateRequired(input.ville, "La ville");

        if (
            input.age !== undefined &&
            input.age !== null &&
            (!Number.isInteger(input.age) ||
                input.age < 0 ||
                input.age > 120)
        ) {
            throw new Error("L'âge est invalide.");
        }

        if (
            input.nombreBiens !== undefined &&
            (!Number.isInteger(input.nombreBiens) ||
                input.nombreBiens < 0)
        ) {
            throw new Error("Le nombre de biens est invalide.");
        }

        if (
            input.email &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)
        ) {
            throw new Error("L'adresse email est invalide.");
        }

        if (
            input.typesBiens &&
            !Array.isArray(input.typesBiens)
        ) {
            throw new Error("Les types de biens sont invalides.");
        }
    }

    // =====================================================
    // CREATE
    // =====================================================

    create(input: CreateProspectInput): Prospect {
        const nom = input.nom?.trim() ?? "";
        const prenom = input.prenom?.trim() ?? "";
        const nomAgence = input.nomAgence?.trim() || null;

        if (!nom && !prenom && !nomAgence) {
            throw new Error("Renseignez au moins un nom, un prénom ou un nom d'agence.");
        }
        if (!input.telephone?.trim()) {
            throw new Error("Le téléphone principal est obligatoire.");
        }
        if (!input.pays?.trim() || !input.region?.trim() || !input.ville?.trim()) {
            throw new Error("Le pays, la région et la ville sont obligatoires.");
        }

        const now = new Date().toISOString();

        const prospect: Prospect = {
            id: randomUUID(),

            nom,
            prenom,
            nomAgence,
            sexe: input.sexe ?? null,
            age: input.age ?? null,

            telephone: input.telephone.trim(),
            telephoneSecondaire: input.telephoneSecondaire?.trim() || null,
            email: input.email?.trim() || null,

            pays: input.pays.trim(),
            region: input.region.trim(),
            ville: input.ville.trim(),
            quartier: input.quartier?.trim() || null,
            adresse: input.adresse?.trim() || null,

            source: input.source,
            type: input.type,
            priorite: input.priorite ?? "medium",
            statut: "nouveau",
            besoin: input.besoin?.trim() || null,

            nombreBiens: input.nombreBiens ?? 0,
            typesBiens: input.typesBiens ?? [],

            dernierContact: null,
            prochainContact: null,

            createdById: null,
            assignedToId: input.assignedToId ?? null,

            createdAt: now,
            updatedAt: now,
        };

        return this.repository.create(prospect);
    }
    // =====================================================
    // READ
    // =====================================================

    getById(id: string): Prospect {
        const prospect = this.repository.findById(id);

        if (!prospect) {
            throw new Error("Prospect introuvable.");
        }

        return prospect;
    }

    getAll(): Prospect[] {
        return this.repository.findAll();
    }

    // =====================================================
    // UPDATE
    // =====================================================

    update(
        id: string,
        input: UpdateProspectInput
    ): Prospect {
        const existing = this.getById(id);

        const merged: Prospect = {
            ...existing,
            ...input,

            // Protection des propriétés système
            id: existing.id,
            createdAt: existing.createdAt,
            createdById: existing.createdById,

            nom: input.nom?.trim() ?? existing.nom,
            prenom: input.prenom?.trim() ?? existing.prenom,
            telephone:
                input.telephone?.trim() ?? existing.telephone,

            email:
                input.email === undefined
                    ? existing.email
                    : input.email?.trim() || null,

            nomAgence:
                input.nomAgence === undefined
                    ? existing.nomAgence
                    : input.nomAgence?.trim() || null,

            telephoneSecondaire:
                input.telephoneSecondaire === undefined
                    ? existing.telephoneSecondaire
                    : input.telephoneSecondaire?.trim() || null,

            pays: input.pays?.trim() ?? existing.pays,
            region: input.region?.trim() ?? existing.region,
            ville: input.ville?.trim() ?? existing.ville,

            quartier:
                input.quartier === undefined
                    ? existing.quartier
                    : input.quartier?.trim() || null,

            adresse:
                input.adresse === undefined
                    ? existing.adresse
                    : input.adresse?.trim() || null,

            besoin:
                input.besoin === undefined
                    ? existing.besoin
                    : input.besoin?.trim() || null,

            updatedAt: new Date().toISOString(),
        };

        this.validateInput({
            nom: merged.nom,
            prenom: merged.prenom,
            telephone: merged.telephone,
            pays: merged.pays,
            region: merged.region,
            ville: merged.ville,
            source: merged.source,
            type: merged.type,
            age: merged.age,
            nombreBiens: merged.nombreBiens,
            email: merged.email ?? undefined,
            typesBiens: merged.typesBiens,
        });

        return this.repository.update(merged);
    }

    // =====================================================
    // UPDATE STATUS
    // =====================================================

    updateStatus(
        id: string,
        statut: ProspectStatus
    ): Prospect {
        const prospect = this.getById(id);

        return this.repository.update({
            ...prospect,
            statut,
            updatedAt: new Date().toISOString(),
        });
    }

    // =====================================================
    // UPDATE PRIORITY
    // =====================================================

    updatePriority(
        id: string,
        priorite: ProspectPriority
    ): Prospect {
        const prospect = this.getById(id);

        return this.repository.update({
            ...prospect,
            priorite,
            updatedAt: new Date().toISOString(),
        });
    }

    // =====================================================
    // DELETE
    // =====================================================

    delete(id: string): boolean {
        this.getById(id);
        return this.repository.delete(id);
    }

    // =====================================================
    // FILTERING
    // =====================================================

    private applyFilters(
        prospects: Prospect[],
        filters: ProspectFilters
    ): Prospect[] {
        const search = filters.search?.trim().toLowerCase();

        return prospects.filter((prospect) => {
            if (search) {
                const searchable = [
                    prospect.nom,
                    prospect.prenom,
                    prospect.nomAgence,
                    prospect.telephone,
                    prospect.email,
                    prospect.ville,
                    prospect.quartier,
                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();

                if (!searchable.includes(search)) return false;
            }

            if (
                filters.type &&
                filters.type !== "all" &&
                prospect.type !== filters.type
            ) return false;

            if (
                filters.statut &&
                filters.statut !== "all" &&
                prospect.statut !== filters.statut
            ) return false;

            if (
                filters.priorite &&
                filters.priorite !== "all" &&
                prospect.priorite !== filters.priorite
            ) return false;

            if (
                filters.source &&
                filters.source !== "all" &&
                prospect.source !== filters.source
            ) return false;

            if (
                filters.pays &&
                prospect.pays !== filters.pays
            ) return false;

            if (
                filters.region &&
                prospect.region !== filters.region
            ) return false;

            if (
                filters.ville &&
                prospect.ville !== filters.ville
            ) return false;

            if (
                filters.quartier &&
                prospect.quartier !== filters.quartier
            ) return false;

            if (
                filters.assignedToId &&
                prospect.assignedToId !== filters.assignedToId
            ) return false;

            if (
                filters.dateDebut &&
                prospect.createdAt < filters.dateDebut
            ) return false;

            if (
                filters.dateFin &&
                prospect.createdAt > filters.dateFin
            ) return false;

            return true;
        });
    }

    // =====================================================
    // SORTING
    // =====================================================

    private sortProspects(
        prospects: Prospect[],
        filters: ProspectFilters
    ): Prospect[] {
        const sortBy = filters.sortBy ?? "createdAt";
        const direction = filters.sortOrder === "asc" ? 1 : -1;

        const priorityOrder: Record<ProspectPriority, number> = {
            [ProspectPriority.LOW]: 1,
            [ProspectPriority.MEDIUM]: 2,
            [ProspectPriority.HIGH]: 3,
            [ProspectPriority.URGENT]: 4,
        };

        return [...prospects].sort((a, b) => {
            let comparison = 0;

            if (sortBy === "priorite") {
                comparison =
                    priorityOrder[a.priorite] -
                    priorityOrder[b.priorite];
            } else {
                const valueA = a[sortBy];
                const valueB = b[sortBy];

                comparison = String(valueA ?? "").localeCompare(
                    String(valueB ?? ""),
                    "fr",
                    { numeric: true }
                );
            }

            return comparison * direction;
        });
    }

    // =====================================================
    // PAGINATED LIST
    // =====================================================

    getPaginated(
        filters: ProspectFilters = {}
    ): PaginatedProspects {
        const page = Math.max(1, filters.page ?? 1);
        const limit = Math.max(1, filters.limit ?? 10);

        const prospects = this.repository.findAll();

        const filtered = this.applyFilters(prospects, filters);
        const sorted = this.sortProspects(filtered, filters);

        const totalItems = sorted.length;
        const totalPages = Math.ceil(totalItems / limit);
        const startIndex = (page - 1) * limit;

        const data: ProspectListItem[] = sorted
            .slice(startIndex, startIndex + limit)
            .map((prospect) => ({
                id: prospect.id,
                nom: prospect.nom,
                prenom: prospect.prenom,
                nomAgence: prospect.nomAgence,
                telephone: prospect.telephone,
                email: prospect.email,
                type: prospect.type,
                statut: prospect.statut,
                priorite: prospect.priorite,
                ville: prospect.ville,
                quartier: prospect.quartier,
                nombreBiens: prospect.nombreBiens,
                dernierContact: prospect.dernierContact,
                prochainContact: prospect.prochainContact,
                createdAt: prospect.createdAt,
            }));

        return {
            data,
            pagination: {
                page,
                limit,
                totalItems,
                totalPages,
                hasNextPage: page < totalPages,
                hasPreviousPage: page > 1 && totalPages > 0,
            },
        };
    }

    // =====================================================
    // STATISTICS HELPERS
    // =====================================================

    private distribution<T extends string>(
        prospects: Prospect[],
        values: readonly T[],
        getValue: (prospect: Prospect) => T
    ): ProspectDistributionItem<T>[] {
        const total = prospects.length;

        return values.map((value) => {
            const count = prospects.filter(
                (prospect) => getValue(prospect) === value
            ).length;

            return {
                label: value,
                count,
                percentage:
                    total === 0 ? 0 : Number(((count / total) * 100).toFixed(2)),
            };
        });
    }

    // =====================================================
    // GENERAL STATISTICS
    // =====================================================

    getOverviewStatistics(
        prospects: Prospect[] = this.repository.findAll()
    ): ProspectStatistics {
        const totalProspects = prospects.length;

        const totalBailleurs = prospects.filter(
            (p) => p.type === ProspectType.LANDLORD
        ).length;

        const totalAgences = prospects.filter(
            (p) => p.type === ProspectType.AGENCY
        ).length;

        const totalBiens = prospects.reduce(
            (total, prospect) => total + prospect.nombreBiens,
            0
        );

        const nouveaux = prospects.filter(
            (p) => p.statut === ProspectStatus.NEW
        ).length;

        const enCours = prospects.filter(
            (p) => p.statut === ProspectStatus.IN_PROGRESS
        ).length;

        const reticents = prospects.filter(
            (p) => p.statut === ProspectStatus.RELUCTANT
        ).length;

        const conclus = prospects.filter(
            (p) => p.statut === ProspectStatus.CONVERTED
        ).length;

        return {
            totalProspects,
            totalBailleurs,
            totalAgences,
            totalBiens,
            nouveaux,
            enCours,
            reticents,
            conclus,
            tauxConversion:
                totalProspects === 0
                    ? 0
                    : Number(((conclus / totalProspects) * 100).toFixed(2)),
        };
    }

    // =====================================================
    // DISTRIBUTION STATISTICS
    // =====================================================

    getStatusStatistics(
        prospects: Prospect[] = this.repository.findAll()
    ): ProspectStatusStatistics[] {
        return this.distribution(
            prospects,
            Object.values(ProspectStatus),
            (p) => p.statut
        );
    }

    getTypeStatistics(
        prospects: Prospect[] = this.repository.findAll()
    ): ProspectTypeStatistics[] {
        return this.distribution(
            prospects,
            Object.values(ProspectType),
            (p) => p.type
        );
    }

    getPriorityStatistics(
        prospects: Prospect[] = this.repository.findAll()
    ): ProspectPriorityStatistics[] {
        return this.distribution(
            prospects,
            Object.values(ProspectPriority),
            (p) => p.priorite
        );
    }

    getSourceStatistics(
        prospects: Prospect[] = this.repository.findAll()
    ): ProspectSourceStatistics[] {
        return this.distribution(
            prospects,
            Object.values(ProspectSource),
            (p) => p.source
        );
    }

    // =====================================================
    // TREND STATISTICS
    // =====================================================

    private getPeriodKey(
        date: Date,
        period: ProspectPeriod
    ): string {
        const year = date.getUTCFullYear();
        const month = String(date.getUTCMonth() + 1).padStart(2, "0");
        const day = String(date.getUTCDate()).padStart(2, "0");

        switch (period) {
            case "day":
                return `${year}-${month}-${day}`;

            case "week": {
                const monday = new Date(Date.UTC(year, date.getUTCMonth(), date.getUTCDate()));
                const weekday = monday.getUTCDay() || 7;
                monday.setUTCDate(monday.getUTCDate() - weekday + 1);

                return monday.toISOString().slice(0, 10);
            }

            case "month":
                return `${year}-${month}`;

            case "year":
                return String(year);
        }
    }

    private getPeriodLabel(
        key: string,
        period: ProspectPeriod
    ): string {
        if (period === "year") return key;

        if (period === "month") {
            const [year, month] = key.split("-").map(Number);

            return new Intl.DateTimeFormat("fr-FR", {
                month: "long",
                year: "numeric",
                timeZone: "UTC",
            }).format(new Date(Date.UTC(year, month - 1, 1)));
        }

        return key;
    }

    getTrendStatistics(
        period: ProspectPeriod = "month",
        startDate?: string,
        endDate?: string,
        prospects: Prospect[] = this.repository.findAll()
    ): ProspectTrendStatistics {
        const dates = prospects.map(
            (p) => new Date(p.createdAt).getTime()
        );

        const earliest = dates.length
            ? new Date(Math.min(...dates)).toISOString().slice(0, 10)
            : new Date().toISOString().slice(0, 10);

        const start = startDate ?? earliest;
        const end = endDate ?? new Date().toISOString().slice(0, 10);

        const filtered = prospects.filter((p) => {
            const date = p.createdAt.slice(0, 10);
            return date >= start && date <= end;
        });

        const buckets = new Map<string, Prospect[]>();

        for (const prospect of filtered) {
            const key = this.getPeriodKey(
                new Date(prospect.createdAt),
                period
            );

            const bucket = buckets.get(key) ?? [];
            bucket.push(prospect);
            buckets.set(key, bucket);
        }

        const points: ProspectTrendPoint[] = [...buckets.entries()]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([key, items]) => ({
                period: key,
                label: this.getPeriodLabel(key, period),
                total: items.length,
                nouveaux: items.filter(
                    (p) => p.statut === ProspectStatus.NEW
                ).length,
                enCours: items.filter(
                    (p) => p.statut === ProspectStatus.IN_PROGRESS
                ).length,
                reticents: items.filter(
                    (p) => p.statut === ProspectStatus.RELUCTANT
                ).length,
                conclus: items.filter(
                    (p) => p.statut === ProspectStatus.CONVERTED
                ).length,
            }));

        return {
            period,
            startDate: start,
            endDate: end,
            points,
        };
    }

    // =====================================================
    // LOCATION STATISTICS
    // =====================================================

    getLocationStatistics(
        prospects: Prospect[] = this.repository.findAll()
    ): ProspectLocationStatistics[] {
        const groups = new Map<string, Prospect[]>();

        for (const prospect of prospects) {
            const key = [
                prospect.pays,
                prospect.region,
                prospect.ville,
            ].join("|");

            const group = groups.get(key) ?? [];
            group.push(prospect);
            groups.set(key, group);
        }

        return [...groups.values()].map((items) => ({
            pays: items[0].pays,
            region: items[0].region,
            ville: items[0].ville,

            totalProspects: items.length,

            totalBailleurs: items.filter(
                (p) => p.type === ProspectType.LANDLORD
            ).length,

            totalAgences: items.filter(
                (p) => p.type === ProspectType.AGENCY
            ).length,

            totalBiens: items.reduce(
                (total, p) => total + p.nombreBiens,
                0
            ),
        }));
    }

    // =====================================================
    // COMMERCIAL STATISTICS
    // =====================================================

    getCommercialStatistics(
        prospects: Prospect[] = this.repository.findAll()
    ): ProspectCommercialStatistics[] {
        const groups = new Map<string, Prospect[]>();

        for (const prospect of prospects) {
            const commercialId =
                prospect.assignedToId ?? "unassigned";

            const group = groups.get(commercialId) ?? [];
            group.push(prospect);
            groups.set(commercialId, group);
        }

        return [...groups.entries()].map(
            ([commercialId, items]) => {
                const conclus = items.filter(
                    (p) => p.statut === ProspectStatus.CONVERTED
                ).length;

                return {
                    commercialId,
                    // En attendant la table users, l'identifiant
                    // sert de valeur d'affichage.
                    commercialName:
                        commercialId === "unassigned"
                            ? "Non attribué"
                            : commercialId,

                    totalProspects: items.length,

                    nouveaux: items.filter(
                        (p) => p.statut === ProspectStatus.NEW
                    ).length,

                    enCours: items.filter(
                        (p) => p.statut === ProspectStatus.IN_PROGRESS
                    ).length,

                    reticents: items.filter(
                        (p) => p.statut === ProspectStatus.RELUCTANT
                    ).length,

                    conclus,

                    totalBiens: items.reduce(
                        (total, p) => total + p.nombreBiens,
                        0
                    ),

                    tauxConversion:
                        items.length === 0
                            ? 0
                            : Number(((conclus / items.length) * 100).toFixed(2)),
                };
            }
        );
    }

    // =====================================================
    // COMPLETE DASHBOARD
    // =====================================================

    getDashboardStatistics(
        period: ProspectPeriod = "month",
        startDate?: string,
        endDate?: string
    ): ProspectDashboardStatistics {
        const prospects = this.repository.findAll();

        return {
            overview: this.getOverviewStatistics(prospects),

            byStatus: this.getStatusStatistics(prospects),
            byType: this.getTypeStatistics(prospects),
            byPriority: this.getPriorityStatistics(prospects),
            bySource: this.getSourceStatistics(prospects),

            trend: this.getTrendStatistics(
                period,
                startDate,
                endDate,
                prospects
            ),

            byLocation: this.getLocationStatistics(prospects),
            byCommercial: this.getCommercialStatistics(prospects),

            generatedAt: new Date().toISOString(),
        };
    }
}
