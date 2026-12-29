import { Injectable } from '@nestjs/common';
import { ProspectsService } from '../prospects/prospects.service.js';
import { CallsService } from '../calls/calls.service.js';
import { PropertiesService } from '../properties/properties.service.js';
import { CommissionsService } from '../commissions/commissions.service.js';
import {
  StatisticsProspects,
  StatisticsCalls,
  StatisticsProperties,
  StatisticsCommissions,
  ProspectStatus,
  ProspectType,
  PropertyType,
  PropertyStatus,
  CallResult,
  ApiResponse,
} from '../../shared/interfaces/index.js';
import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  nowISO,
} from '../../shared/utils/index.js';

@Injectable()
export class StatisticsService {
  constructor(
    private readonly prospectsService: ProspectsService,
    private readonly callsService: CallsService,
    private readonly propertiesService: PropertiesService,
    private readonly commissionsService: CommissionsService,
  ) {}

  async getProspectsStatistics(): Promise<ApiResponse<StatisticsProspects>> {
    const prospects = await this.prospectsService.findAll();
    const today = nowISO().split('T')[0];
    const weekStart = startOfWeek(today);
    const monthStart = startOfMonth(today);

    const byStatus = Object.values(ProspectStatus).reduce(
      (acc, status) => ({
        ...acc,
        [status]: prospects.filter((p) => p.status === status).length,
      }),
      {} as Record<ProspectStatus, number>,
    );

    const byType = Object.values(ProspectType).reduce(
      (acc, type) => ({
        ...acc,
        [type]: prospects.filter((p) => p.type === type).length,
      }),
      {} as Record<ProspectType, number>,
    );

    const byNeighborhood = prospects.reduce(
      (acc, p) => {
        acc[p.neighborhood] = (acc[p.neighborhood] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    const newThisWeek = prospects.filter(
      (p) => p.createdAt >= weekStart,
    ).length;
    const newThisMonth = prospects.filter(
      (p) => p.createdAt >= monthStart,
    ).length;

    const closed = prospects.filter(
      (p) => p.status === ProspectStatus.CLOSED,
    ).length;
    const total = prospects.length;
    const conversionRate = total > 0 ? Math.round((closed / total) * 100) : 0;

    return {
      success: true,
      message: 'Statistiques prospects récupérées',
      data: {
        total,
        byStatus,
        byType,
        byNeighborhood,
        newThisWeek,
        newThisMonth,
        conversionRate,
      },
    };
  }

  async getCallsStatistics(): Promise<ApiResponse<StatisticsCalls>> {
    const calls = await this.callsService.findAll();
    const today = nowISO().split('T')[0];
    const weekStart = startOfWeek(today);
    const monthStart = startOfMonth(today);

    const byResult = Object.values(CallResult).reduce(
      (acc, result) => ({
        ...acc,
        [result]: calls.filter((c) => c.result === result).length,
      }),
      {} as Record<CallResult, number>,
    );

    const byUser = calls.reduce(
      (acc, c) => {
        acc[c.userId ?? 'unknown'] = (acc[c.userId ?? 'unknown'] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    const totalDuration = calls.reduce((sum, c) => sum + c.duration, 0);
    const averageDuration =
      calls.length > 0 ? Math.round(totalDuration / calls.length) : 0;

    const thisWeek = calls.filter((c) => c.date >= weekStart).length;
    const thisMonth = calls.filter((c) => c.date >= monthStart).length;

    return {
      success: true,
      message: 'Statistiques appels récupérées',
      data: {
        total: calls.length,
        byResult,
        byUser,
        averageDuration,
        thisWeek,
        thisMonth,
      },
    };
  }

  async getPropertiesStatistics(): Promise<ApiResponse<StatisticsProperties>> {
    const properties = await this.propertiesService.findAll();
    const today = nowISO().split('T')[0];
    const monthStart = startOfMonth(today);

    const byType = Object.values(PropertyType).reduce(
      (acc, type) => ({
        ...acc,
        [type]: properties.filter((p) => p.type === type).length,
      }),
      {} as Record<PropertyType, number>,
    );

    const byStatus = Object.values(PropertyStatus).reduce(
      (acc, status) => ({
        ...acc,
        [status]: properties.filter((p) => p.status === status).length,
      }),
      {} as Record<PropertyStatus, number>,
    );

    const byCity = properties.reduce(
      (acc, p) => {
        acc[p.city] = (acc[p.city] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    const totalPrice = properties.reduce((sum, p) => sum + p.price, 0);
    const averagePrice =
      properties.length > 0 ? Math.round(totalPrice / properties.length) : 0;

    const publishedThisMonth = properties.filter(
      (p) => p.status === PropertyStatus.PUBLISHED && p.createdAt >= monthStart,
    ).length;

    return {
      success: true,
      message: 'Statistiques biens récupérées',
      data: {
        total: properties.length,
        byType,
        byStatus,
        byCity,
        averagePrice,
        publishedThisMonth,
      },
    };
  }

  async getCommissionsStatistics(): Promise<
    ApiResponse<StatisticsCommissions>
  > {
    const commissions = await this.commissionsService.findAll();
    const today = nowISO().split('T')[0];
    const monthStart = startOfMonth(today);

    const total = commissions.reduce((sum, c) => sum + c.amount, 0);
    const pending = commissions
      .filter((c) => c.status === 'pending')
      .reduce((sum, c) => sum + c.amount, 0);
    const paid = commissions
      .filter((c) => c.status === 'paid')
      .reduce((sum, c) => sum + c.paidAmount, 0);
    const partial = commissions
      .filter((c) => c.status === 'partial')
      .reduce((sum, c) => sum + c.paidAmount, 0);

    const byUser = commissions.reduce(
      (acc, c) => {
        acc[c.responsibleUserId] = (acc[c.responsibleUserId] || 0) + c.amount;
        return acc;
      },
      {} as Record<string, number>,
    );

    const thisMonth = commissions
      .filter((c) => c.paidDate && c.paidDate >= monthStart)
      .reduce((sum, c) => sum + c.paidAmount, 0);

    const expectedThisMonth = commissions
      .filter(
        (c) =>
          c.expectedDate >= monthStart && c.expectedDate <= endOfMonth(today),
      )
      .reduce((sum, c) => sum + c.amount, 0);

    return {
      success: true,
      message: 'Statistiques commissions récupérées',
      data: {
        total,
        pending,
        paid,
        partial,
        byUser,
        thisMonth,
        expectedThisMonth,
      },
    };
  }
}
