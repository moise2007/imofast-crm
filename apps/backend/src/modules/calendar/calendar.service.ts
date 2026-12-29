import { Injectable } from '@nestjs/common';
import { StorageService } from '../../common/storage/storage.service.js';
import {
  CreateCalendarActivityDto,
  UpdateCalendarActivityDto,
  CalendarFiltersDto,
} from '../../shared/dtos/index.js';
import {
  CalendarActivity,
  CalendarActivityType,
  AppointmentStatus,
  ApiResponse,
  PaginationMeta,
} from '../../shared/interfaces/index.js';
import { CallsService } from '../calls/calls.service.js';
import { AppointmentsService } from '../appointments/appointments.service.js';
import { CommissionsService } from '../commissions/commissions.service.js';
import {
  generateId,
  nowISO,
  paginate,
  sortBy,
} from '../../shared/utils/index.js';

@Injectable()
export class CalendarService {
  private readonly FILENAME = 'calendar.json';

  constructor(
    private readonly storage: StorageService,
    private readonly callsService: CallsService,
    private readonly appointmentsService: AppointmentsService,
    private readonly commissionsService: CommissionsService,
  ) {}

  private getDefaultActivities(): CalendarActivity[] {
    return [];
  }

  private validateActivity(data: unknown): data is CalendarActivity[] {
    return Array.isArray(data);
  }

  async findAll(): Promise<CalendarActivity[]> {
    return this.storage.read<CalendarActivity[]>({
      filename: this.FILENAME,
      defaultData: this.getDefaultActivities(),
      validate: this.validateActivity,
    });
  }

  async findById(id: string): Promise<CalendarActivity | null> {
    const activities = await this.findAll();
    return activities.find((a) => a.id === id) || null;
  }

  async findWithFilters(
    filters: CalendarFiltersDto,
  ): Promise<CalendarActivity[]> {
    const activities = await this.findAll();

    let filtered = activities.filter((a) => {
      if (filters.userId && a.userId !== filters.userId) return false;
      if (filters.type && a.type !== filters.type) return false;
      if (filters.status && a.status !== filters.status) return false;
      if (a.startDate < filters.dateFrom) return false;
      if (a.startDate > filters.dateTo) return false;
      return true;
    });

    filtered = sortBy(filtered, 'startDate', 'asc');
    return filtered;
  }

  async getCalendarView(
    filters: CalendarFiltersDto,
  ): Promise<ApiResponse<CalendarActivity[]>> {
    const activities = await this.findWithFilters(filters);
    return {
      success: true,
      message: 'Calendrier récupéré',
      data: activities,
    };
  }

  async create(
    createDto: CreateCalendarActivityDto,
  ): Promise<ApiResponse<CalendarActivity>> {
    return this.storage.transaction(() => this.createInTransaction(createDto));
  }

  private async createInTransaction(
    createDto: CreateCalendarActivityDto,
  ): Promise<ApiResponse<CalendarActivity>> {
    const activities = await this.findAll();

    const newActivity: CalendarActivity = {
      id: generateId(),
      mode: createDto.mode,
      userId: createDto.userId,
      type: createDto.type,
      title: createDto.title,
      description: createDto.description || '',
      startDate: createDto.startDate,
      startTime: createDto.startTime,
      endDate: createDto.endDate,
      endTime: createDto.endTime,
      prospectId: createDto.prospectId || null,
      propertyId: createDto.propertyId || null,
      callId: createDto.callId || null,
      appointmentId: createDto.appointmentId || null,
      commissionId: createDto.commissionId || null,
      location: createDto.location || null,
      status: createDto.status || AppointmentStatus.SCHEDULED,
      isAllDay: createDto.isAllDay || false,
      createdAt: nowISO(),
      updatedAt: nowISO(),
    };

    activities.push(newActivity);
    await this.storage.write(
      {
        filename: this.FILENAME,
        defaultData: this.getDefaultActivities(),
        validate: this.validateActivity,
      },
      activities,
    );

    return {
      success: true,
      message: 'Activité créée avec succès',
      data: newActivity,
    };
  }

  async update(
    id: string,
    updateDto: UpdateCalendarActivityDto,
  ): Promise<ApiResponse<CalendarActivity>> {
    return this.storage.transaction(() =>
      this.updateInTransaction(id, updateDto),
    );
  }

  private async updateInTransaction(
    id: string,
    updateDto: UpdateCalendarActivityDto,
  ): Promise<ApiResponse<CalendarActivity>> {
    const activities = await this.findAll();
    const index = activities.findIndex((a) => a.id === id);

    if (index === -1) {
      return { success: false, message: 'Activité non trouvée', data: null };
    }

    const updatedActivity = {
      ...activities[index],
      ...Object.fromEntries(
        Object.entries(updateDto).filter(([, value]) => value !== undefined),
      ),
      updatedAt: nowISO(),
    };

    activities[index] = updatedActivity;
    await this.storage.write(
      {
        filename: this.FILENAME,
        defaultData: this.getDefaultActivities(),
        validate: this.validateActivity,
      },
      activities,
    );

    return {
      success: true,
      message: 'Activité mise à jour avec succès',
      data: updatedActivity,
    };
  }

  async delete(id: string): Promise<ApiResponse<null>> {
    return this.storage.transaction(() => this.deleteInTransaction(id));
  }

  private async deleteInTransaction(id: string): Promise<ApiResponse<null>> {
    const activities = await this.findAll();
    const index = activities.findIndex((a) => a.id === id);

    if (index === -1) {
      return { success: false, message: 'Activité non trouvée', data: null };
    }

    activities.splice(index, 1);
    await this.storage.write(
      {
        filename: this.FILENAME,
        defaultData: this.getDefaultActivities(),
        validate: this.validateActivity,
      },
      activities,
    );

    return {
      success: true,
      message: 'Activité supprimée avec succès',
      data: null,
    };
  }

  async syncFromCalls(
    userId: string,
    dateFrom: string,
    dateTo: string,
  ): Promise<ApiResponse<number>> {
    return this.storage.transaction(() =>
      this.syncFromCallsInTransaction(userId, dateFrom, dateTo),
    );
  }

  private async syncFromCallsInTransaction(
    userId: string,
    dateFrom: string,
    dateTo: string,
  ): Promise<ApiResponse<number>> {
    const calls = await this.callsService.findWithFilters({
      userId,
      dateFrom,
      dateTo,
      page: 1,
      limit: 1000,
    });

    let synced = 0;
    for (const call of calls.data) {
      const exists = (await this.findAll()).some((a) => a.callId === call.id);
      if (!exists) {
        await this.create({
          userId,
          type: CalendarActivityType.CALL,
          title: `Appel: ${call.subject}`,
          description: call.summary,
          startDate: call.date,
          startTime: call.time,
          endDate: call.date,
          endTime: call.time,
          prospectId: call.prospectId,
          callId: call.id,
          status: AppointmentStatus.COMPLETED,
        });
        synced++;
      }
    }

    return {
      success: true,
      message: `${synced} appels synchronisés`,
      data: synced,
    };
  }

  async syncFromAppointments(
    userId: string,
    dateFrom: string,
    dateTo: string,
  ): Promise<ApiResponse<number>> {
    return this.storage.transaction(() =>
      this.syncFromAppointmentsInTransaction(userId, dateFrom, dateTo),
    );
  }

  private async syncFromAppointmentsInTransaction(
    userId: string,
    dateFrom: string,
    dateTo: string,
  ): Promise<ApiResponse<number>> {
    const appointments = await this.appointmentsService.findWithFilters({
      userId,
      dateFrom,
      dateTo,
      page: 1,
      limit: 1000,
    });

    let synced = 0;
    for (const appointment of appointments.data) {
      const exists = (await this.findAll()).some(
        (a) => a.appointmentId === appointment.id,
      );
      if (!exists) {
        await this.create({
          userId,
          type: CalendarActivityType.APPOINTMENT,
          title: `RDV: ${appointment.objective}`,
          description: appointment.additionalInfo,
          startDate: appointment.date,
          startTime: appointment.time,
          endDate: appointment.date,
          endTime: appointment.time,
          prospectId: appointment.prospectId,
          appointmentId: appointment.id,
          location: appointment.location,
          status: appointment.status,
        });
        synced++;
      }
    }

    return {
      success: true,
      message: `${synced} rendez-vous synchronisés`,
      data: synced,
    };
  }

  async syncFromCommissions(
    userId: string,
    dateFrom: string,
    dateTo: string,
  ): Promise<ApiResponse<number>> {
    return this.storage.transaction(() =>
      this.syncFromCommissionsInTransaction(userId, dateFrom, dateTo),
    );
  }

  private async syncFromCommissionsInTransaction(
    userId: string,
    dateFrom: string,
    dateTo: string,
  ): Promise<ApiResponse<number>> {
    const commissions = await this.commissionsService.findWithFilters({
      responsibleUserId: userId,
      dateFrom,
      dateTo,
      page: 1,
      limit: 1000,
    });

    let synced = 0;
    for (const commission of commissions.data) {
      if (
        commission.expectedDate >= dateFrom &&
        commission.expectedDate <= dateTo
      ) {
        const exists = (await this.findAll()).some(
          (a) => a.commissionId === commission.id,
        );
        if (!exists) {
          await this.create({
            userId,
            type: CalendarActivityType.COMMISSION_COLLECTION,
            title: `Commission: ${commission.amount} MAD`,
            description: `Récupération commission pour bien ${commission.propertyId}`,
            startDate: commission.expectedDate,
            startTime: '09:00',
            endDate: commission.expectedDate,
            endTime: '10:00',
            prospectId: commission.prospectId,
            commissionId: commission.id,
            status:
              commission.status === 'paid'
                ? AppointmentStatus.COMPLETED
                : AppointmentStatus.SCHEDULED,
          });
          synced++;
        }
      }
    }

    return {
      success: true,
      message: `${synced} commissions synchronisées`,
      data: synced,
    };
  }

  async detectConflicts(
    userId: string,
    startDate: string,
    startTime: string,
    endDate: string,
    endTime: string,
  ): Promise<ApiResponse<CalendarActivity[]>> {
    const activities = await this.findAll();
    const conflicts = activities.filter((a) => {
      if (a.userId !== userId) return false;
      if (a.status === AppointmentStatus.CANCELLED) return false;

      const aStart = new Date(`${a.startDate}T${a.startTime}`);
      const aEnd = new Date(`${a.endDate}T${a.endTime}`);
      const newStart = new Date(`${startDate}T${startTime}`);
      const newEnd = new Date(`${endDate}T${endTime}`);

      return newStart < aEnd && newEnd > aStart;
    });

    return {
      success: true,
      message: `${conflicts.length} conflits détectés`,
      data: conflicts,
    };
  }
}
