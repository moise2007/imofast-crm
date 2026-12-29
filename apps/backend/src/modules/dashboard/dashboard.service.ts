import { Injectable } from '@nestjs/common';
import { ProspectsService } from '../prospects/prospects.service.js';
import { PropertiesService } from '../properties/properties.service.js';
import { CallsService } from '../calls/calls.service.js';
import { AppointmentsService } from '../appointments/appointments.service.js';
import { CommissionsService } from '../commissions/commissions.service.js';
import { UsersService } from '../users/users.service.js';
import { DashboardOverview, ProspectStatus, PropertyType, CallResult, ActivityItem, ApiResponse, AppointmentStatus } from '../../shared/interfaces/index.js';
import { nowISO, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from '../../shared/utils/index.js';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prospectsService: ProspectsService,
    private readonly propertiesService: PropertiesService,
    private readonly callsService: CallsService,
    private readonly appointmentsService: AppointmentsService,
    private readonly commissionsService: CommissionsService,
    private readonly usersService: UsersService,
  ) {}

  async getOverview(): Promise<ApiResponse<DashboardOverview>> {
    const [
      prospectsStats,
      propertiesStats,
      callsStats,
      appointmentsStats,
      commissionsStats,
      usersStats,
    ] = await Promise.all([
      this.prospectsService.getStats(),
      this.propertiesService.getStats(),
      this.callsService.getStats(),
      this.appointmentsService.getStats(),
      this.commissionsService.getStats(),
      this.usersService.getStats(),
    ]);

    const today = nowISO().split('T')[0];
    const weekStart = startOfWeek(today);
    const weekEnd = endOfWeek(today);

    const upcomingAppointments = (await this.appointmentsService.findWithFilters({
      dateFrom: today,
      dateTo: weekEnd,
      status: AppointmentStatus.SCHEDULED,
      page: 1,
      limit: 10,
    })).data.length;

    const recentActivity = await this.getRecentActivity(10);

    const totalCommissions = commissionsStats.data?.totalAmount || 0;
    const paidAmount = commissionsStats.data?.paidAmount || 0;

    const overview: DashboardOverview = {
      totalProspects: prospectsStats.data?.total || 0,
      totalLandlords: prospectsStats.data?.byType?.landlord || 0,
      totalAgencies: prospectsStats.data?.byType?.agency || 0,
      totalProperties: propertiesStats.data?.total || 0,
      totalCalls: callsStats.data?.total || 0,
      upcomingAppointments,
      totalCommissions,
      pendingCommissions: totalCommissions - paidAmount,
      prospectsByStatus: (prospectsStats.data?.byStatus as Record<ProspectStatus, number>) || {} as Record<ProspectStatus, number>,
      propertiesByType: (propertiesStats.data?.byType as Record<PropertyType, number>) || {} as Record<PropertyType, number>,
      callsByResult: (callsStats.data?.byResult as Record<CallResult, number>) || {} as Record<CallResult, number>,
      recentActivity,
    };

    return {
      success: true,
      message: 'Tableau de bord récupéré',
      data: overview,
    };
  }

  async getActivity(
    dateFrom: string,
    dateTo: string,
  ): Promise<ApiResponse<ActivityItem[]>> {
    const activities: ActivityItem[] = [];

    return {
      success: true,
      message: 'Activité récupérée',
      data: activities,
    };
  }

  private async getRecentActivity(limit: number): Promise<ActivityItem[]> {
    const activities: ActivityItem[] = [];

    return activities.slice(0, limit);
  }
}