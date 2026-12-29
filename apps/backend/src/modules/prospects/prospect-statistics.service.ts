import { BadRequestException, Injectable } from '@nestjs/common';
import { IsDateString, IsIn, IsOptional } from 'class-validator';
import { ProspectsService, type ProspectActor } from './prospects.service.js';
import { UsersService } from '../users/users.service.js';
import type { Prospect } from '../../shared/interfaces/index.js';

export class ProspectStatisticsDto {
  @IsOptional() @IsIn(['day', 'week', 'month', 'year']) period?:
    'day' | 'week' | 'month' | 'year';
  @IsOptional() @IsDateString() startDate?: string;
  @IsOptional() @IsDateString() endDate?: string;
}
const statuses = {
  new: 'nouveau',
  in_progress: 'en_cours',
  reluctant: 'reticent',
  closed: 'conclu',
} as const;
function overview(rows: Prospect[]) {
  const count = (status: string) =>
    rows.filter((p) => p.status === status).length;
  return {
    totalProspects: rows.length,
    totalBailleurs: rows.filter((p) => p.type === 'landlord').length,
    totalAgences: rows.filter((p) => p.type === 'agency').length,
    totalBiens: rows.reduce((n, p) => n + p.propertyCount, 0),
    nouveaux: count('new'),
    enCours: count('in_progress'),
    reticents: count('reluctant'),
    conclus: count('closed'),
    tauxConversion: rows.length
      ? Math.round((count('closed') / rows.length) * 100)
      : 0,
  };
}
@Injectable()
export class ProspectStatisticsService {
  constructor(
    private readonly prospects: ProspectsService,
    private readonly users: UsersService,
  ) {}
  async get(query: ProspectStatisticsDto, actor: ProspectActor) {
    if (query.startDate && query.endDate && query.startDate > query.endDate)
      throw new BadRequestException('Période invalide');
    const period = query.period ?? 'month';
    const rows = (await this.prospects.findAllVisible(actor)).filter(
      (p) =>
        (!query.startDate ||
          p.createdAt.slice(0, 10) >= query.startDate.slice(0, 10)) &&
        (!query.endDate ||
          p.createdAt.slice(0, 10) <= query.endDate.slice(0, 10)),
    );
    const distribution = (field: (p: Prospect) => string) => {
      const counts = new Map<string, number>();
      for (const row of rows) {
        const key = field(row);
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      return [...counts].map(([label, count]) => ({
        label,
        count,
        percentage: rows.length ? Math.round((count / rows.length) * 100) : 0,
      }));
    };
    const groups = new Map<string, Prospect[]>();
    for (const p of rows) {
      let key = p.createdAt.slice(0, 10);
      if (period === 'month') key = key.slice(0, 7);
      else if (period === 'year') key = key.slice(0, 4);
      else if (period === 'week') {
        const date = new Date(`${key}T00:00:00Z`);
        date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
        key = date.toISOString().slice(0, 10);
      }
      groups.set(key, [...(groups.get(key) ?? []), p]);
    }
    const locations = new Map<string, Prospect[]>(),
      commercials = new Map<string, Prospect[]>();
    for (const p of rows) {
      const location = JSON.stringify([
        p.country ?? '',
        p.region ?? '',
        p.city ?? '',
      ]);
      locations.set(location, [...(locations.get(location) ?? []), p]);
      const user = p.assignedUserId ?? '';
      commercials.set(user, [...(commercials.get(user) ?? []), p]);
    }
    const users = await this.users.findAll();
    const all = overview(rows);
    return {
      success: true,
      message: 'Statistiques des prospects récupérées',
      data: {
        overview: all,
        byStatus: distribution((p) => statuses[p.status]),
        byType: distribution((p) => p.type),
        byPriority: distribution((p) => p.priority ?? 'medium'),
        bySource: distribution((p) => p.source ?? 'other'),
        trend: {
          period,
          startDate:
            query.startDate ??
            rows.map((p) => p.createdAt.slice(0, 10)).sort()[0] ??
            new Date().toISOString().slice(0, 10),
          endDate: query.endDate ?? new Date().toISOString().slice(0, 10),
          points: [...groups]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([key, list]) => ({
              period: key,
              label: key,
              total: list.length,
              nouveaux: overview(list).nouveaux,
              enCours: overview(list).enCours,
              reticents: overview(list).reticents,
              conclus: overview(list).conclus,
            })),
        },
        byLocation: [...locations.values()].map((list) => ({
          pays: list[0].country ?? '',
          region: list[0].region ?? '',
          ville: list[0].city ?? '',
          ...overview(list),
        })),
        byCommercial: [...commercials].map(([id, list]) => {
          const user = users.find((u) => u.id === id);
          return {
            commercialId: id,
            commercialName: user
              ? `${user.firstName} ${user.lastName}`.trim()
              : id
                ? 'Utilisateur historique'
                : 'Non attribué',
            ...overview(list),
          };
        }),
        generatedAt: new Date().toISOString(),
      },
    };
  }
}
