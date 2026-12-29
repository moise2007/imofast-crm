import { Injectable, NotFoundException } from '@nestjs/common';
import { StorageService } from '../../common/storage/storage.service.js';
import {
  CreateAppointmentDto,
  UpdateAppointmentDto,
  AppointmentFiltersDto,
  CoordinatesDto,
} from '../../shared/dtos/index.js';
import {
  Appointment,
  AppointmentType,
  AppointmentStatus,
  ApiResponse,
  PaginationMeta,
} from '../../shared/interfaces/index.js';
import {
  generateId,
  nowISO,
  paginate,
  sortBy,
  searchInFields,
} from '../../shared/utils/index.js';

@Injectable()
export class AppointmentsService {
  private readonly FILENAME = 'appointments.json';

  constructor(private readonly storage: StorageService) {}

  private getDefaultAppointments(): Appointment[] {
    return [];
  }

  private validateAppointment(data: unknown): data is Appointment[] {
    return Array.isArray(data);
  }

  async findAll(): Promise<Appointment[]> {
    return this.storage.read<Appointment[]>({
      filename: this.FILENAME,
      defaultData: this.getDefaultAppointments(),
      validate: this.validateAppointment,
    });
  }

  async findById(id: string): Promise<Appointment | null> {
    const appointments = await this.findAll();
    return appointments.find((a) => a.id === id) || null;
  }

  async findByProspect(prospectId: string): Promise<Appointment[]> {
    const appointments = await this.findAll();
    return appointments
      .filter((a) => a.prospectId === prospectId)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }

  async findWithFilters(
    filters: AppointmentFiltersDto,
  ): Promise<{ data: Appointment[]; meta: PaginationMeta }> {
    let appointments = await this.findAll();

    if (filters.search) {
      appointments = searchInFields(appointments, filters.search, [
        'location',
        'objective',
        'additionalInfo',
      ]);
    }

    if (filters.prospectId) {
      appointments = appointments.filter(
        (a) => a.prospectId === filters.prospectId,
      );
    }

    if (filters.userId) {
      appointments = appointments.filter((a) => a.userId === filters.userId);
    }

    if (filters.status) {
      appointments = appointments.filter((a) => a.status === filters.status);
    }

    if (filters.type) {
      appointments = appointments.filter((a) => a.type === filters.type);
    }

    if (filters.dateFrom) {
      appointments = appointments.filter((a) => a.date >= filters.dateFrom!);
    }

    if (filters.dateTo) {
      appointments = appointments.filter((a) => a.date <= filters.dateTo!);
    }

    appointments = sortBy(
      appointments,
      filters.sortBy || 'date',
      filters.sortOrder || 'asc',
    );

    return paginate(appointments, filters.page || 1, filters.limit || 20);
  }

  async create(
    createAppointmentDto: CreateAppointmentDto,
    userId: string,
  ): Promise<ApiResponse<Appointment>> {
    return this.storage.transaction(() =>
      this.createInTransaction(createAppointmentDto, userId),
    );
  }

  private async createInTransaction(
    createAppointmentDto: CreateAppointmentDto,
    userId: string,
  ): Promise<ApiResponse<Appointment>> {
    const appointments = await this.findAll();

    const newAppointment: Appointment = {
      id: generateId(),
      title: createAppointmentDto.title,
      prospectId: createAppointmentDto.prospectId,
      userId,
      date: createAppointmentDto.date,
      time: createAppointmentDto.time,
      duration: createAppointmentDto.duration,
      type: createAppointmentDto.type,
      location: createAppointmentDto.location,
      coordinates: createAppointmentDto.coordinates || null,
      objective: createAppointmentDto.objective,
      additionalInfo: createAppointmentDto.additionalInfo || '',
      status: createAppointmentDto.status || AppointmentStatus.SCHEDULED,
      createdAt: nowISO(),
      updatedAt: nowISO(),
    };

    appointments.push(newAppointment);
    await this.storage.write(
      {
        filename: this.FILENAME,
        defaultData: this.getDefaultAppointments(),
        validate: this.validateAppointment,
      },
      appointments,
    );

    return {
      success: true,
      message: 'Rendez-vous créé avec succès',
      data: newAppointment,
    };
  }

  async update(
    id: string,
    updateAppointmentDto: UpdateAppointmentDto,
  ): Promise<ApiResponse<Appointment>> {
    return this.storage.transaction(() =>
      this.updateInTransaction(id, updateAppointmentDto),
    );
  }

  private async updateInTransaction(
    id: string,
    updateAppointmentDto: UpdateAppointmentDto,
  ): Promise<ApiResponse<Appointment>> {
    const appointments = await this.findAll();
    const index = appointments.findIndex((a) => a.id === id);

    if (index === -1) {
      throw new NotFoundException('Rendez-vous non trouvé');
    }

    const updatedAppointment = {
      ...appointments[index],
      ...Object.fromEntries(
        Object.entries(updateAppointmentDto).filter(
          ([, value]) => value !== undefined,
        ),
      ),
      updatedAt: nowISO(),
    };

    appointments[index] = updatedAppointment;
    await this.storage.write(
      {
        filename: this.FILENAME,
        defaultData: this.getDefaultAppointments(),
        validate: this.validateAppointment,
      },
      appointments,
    );

    return {
      success: true,
      message: 'Rendez-vous mis à jour avec succès',
      data: updatedAppointment,
    };
  }

  async updateStatus(
    id: string,
    status: AppointmentStatus,
  ): Promise<ApiResponse<Appointment>> {
    return this.storage.transaction(() =>
      this.updateStatusInTransaction(id, status),
    );
  }

  private async updateStatusInTransaction(
    id: string,
    status: AppointmentStatus,
  ): Promise<ApiResponse<Appointment>> {
    const appointments = await this.findAll();
    const index = appointments.findIndex((a) => a.id === id);

    if (index === -1) {
      throw new NotFoundException('Rendez-vous non trouvé');
    }

    appointments[index].status = status;
    appointments[index].updatedAt = nowISO();

    await this.storage.write(
      {
        filename: this.FILENAME,
        defaultData: this.getDefaultAppointments(),
        validate: this.validateAppointment,
      },
      appointments,
    );

    return {
      success: true,
      message: 'Statut du rendez-vous mis à jour',
      data: appointments[index],
    };
  }

  async delete(id: string): Promise<ApiResponse<null>> {
    return this.storage.transaction(() => this.deleteInTransaction(id));
  }

  private async deleteInTransaction(id: string): Promise<ApiResponse<null>> {
    const appointments = await this.findAll();
    const index = appointments.findIndex((a) => a.id === id);

    if (index === -1) {
      throw new NotFoundException('Rendez-vous non trouvé');
    }

    appointments.splice(index, 1);
    await this.storage.write(
      {
        filename: this.FILENAME,
        defaultData: this.getDefaultAppointments(),
        validate: this.validateAppointment,
      },
      appointments,
    );

    return {
      success: true,
      message: 'Rendez-vous supprimé avec succès',
      data: null,
    };
  }

  async getStats(): Promise<
    ApiResponse<{
      total: number;
      byStatus: Record<AppointmentStatus, number>;
      byType: Record<AppointmentType, number>;
      upcoming: number;
    }>
  > {
    const appointments = await this.findAll();
    const today = new Date().toISOString().split('T')[0];

    const byStatus = Object.values(AppointmentStatus).reduce(
      (acc, status) => ({
        ...acc,
        [status]: appointments.filter((a) => a.status === status).length,
      }),
      {} as Record<AppointmentStatus, number>,
    );

    const byType = Object.values(AppointmentType).reduce(
      (acc, type) => ({
        ...acc,
        [type]: appointments.filter((a) => a.type === type).length,
      }),
      {} as Record<AppointmentType, number>,
    );

    const upcoming = appointments.filter(
      (a) => a.date >= today && a.status === AppointmentStatus.SCHEDULED,
    ).length;

    return {
      success: true,
      message: 'Statistiques récupérées',
      data: { total: appointments.length, byStatus, byType, upcoming },
    };
  }
}
