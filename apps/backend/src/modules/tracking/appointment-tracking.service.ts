import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { StorageService } from '../../common/storage/storage.service.js';
import { AppointmentsService } from '../appointments/appointments.service.js';
import {
  ProspectsService,
  type ProspectActor,
} from '../prospects/prospects.service.js';
import { CalendarService } from '../calendar/calendar.service.js';
import { PlanningService } from '../planning/planning.service.js';
import { ProspectFollowupService } from '../prospect-followup/prospect-followup.service.js';
import {
  CreateAppointmentDto,
  UpdateAppointmentDto,
  AppointmentFiltersDto,
} from '../../shared/dtos/index.js';
import {
  AppointmentStatus,
  CalendarActivityType,
} from '../../shared/enums/index.js';
import type { Appointment, User } from '../../shared/interfaces/index.js';
import { paginate, sortBy } from '../../shared/utils/index.js';
export class AppointmentTrackingService {
  constructor(
    private readonly storage: StorageService,
    private readonly appointments: AppointmentsService,
    private readonly prospects: ProspectsService,
    private readonly calendar: CalendarService,
    private readonly planning: PlanningService,
    private readonly followup: ProspectFollowupService,
  ) {}
  private async accessible(id: string, actor: ProspectActor, write = false) {
    const appointment = await this.appointments.findById(id);
    if (!appointment) throw new NotFoundException('Rendez-vous introuvable');
    await this.prospects.requireAccessible(appointment.prospectId, actor);
    if (actor.role === 'agent' && appointment.userId !== actor.userId)
      throw new ForbiddenException(
        'Ce rendez-vous est attribué à un autre utilisateur',
      );
    if (write && appointment.userId !== actor.userId && actor.role === 'agent')
      throw new ForbiddenException();
    return appointment;
  }
  private async event(appointment: Appointment) {
    const existing = (await this.calendar.findAll()).find(
      (e) => e.appointmentId === appointment.id,
    );
    if (existing) return existing;
    const end = new Date(
      `${appointment.date.slice(0, 10)}T${appointment.time}:00Z`,
    );
    end.setUTCMinutes(end.getUTCMinutes() + appointment.duration);
    return (
      await this.calendar.create({
        userId: appointment.userId,
        type: CalendarActivityType.APPOINTMENT,
        title: appointment.title || appointment.objective,
        description: appointment.objective,
        startDate: appointment.date.slice(0, 10),
        startTime: appointment.time,
        endDate: end.toISOString().slice(0, 10),
        endTime: end.toISOString().slice(11, 16),
        prospectId: appointment.prospectId,
        appointmentId: appointment.id,
        location: appointment.location,
        status: appointment.status,
        mode:
          appointment.type === 'physical'
            ? 'presentiel'
            : appointment.type === 'video'
              ? 'visio'
              : 'telephone',
      })
    ).data!;
  }
  async list(filters: AppointmentFiltersDto, actor: ProspectActor) {
    const prospects = await this.prospects.findAllVisible(actor),
      ids = new Set(prospects.map((p) => p.id));
    const users = await this.storage.read({
        filename: 'users.json',
        defaultData: [] as User[],
      }),
      events = await this.calendar.findAll();
    let rows = (await this.appointments.findAll())
      .filter(
        (a) =>
          ids.has(a.prospectId) &&
          (actor.role !== 'agent' || a.userId === actor.userId),
      )
      .map((a) => {
        const p = prospects.find((p) => p.id === a.prospectId),
          u = users.find((u) => u.id === a.userId);
        return {
          ...a,
          activityId: events.find((e) => e.appointmentId === a.id)?.id ?? null,
          prospectName:
            p?.agencyName ||
            `${p?.firstName ?? ''} ${p?.lastName ?? ''}`.trim(),
          phone: p?.phone ?? '',
          userName: u ? `${u.firstName} ${u.lastName}`.trim() : 'Utilisateur',
        };
      });
    if (filters.prospectId)
      rows = rows.filter((a) => a.prospectId === filters.prospectId);
    if (filters.userId) rows = rows.filter((a) => a.userId === filters.userId);
    if (filters.status) rows = rows.filter((a) => a.status === filters.status);
    if (filters.type) rows = rows.filter((a) => a.type === filters.type);
    if (filters.dateFrom)
      rows = rows.filter(
        (a) => a.date.slice(0, 10) >= filters.dateFrom!.slice(0, 10),
      );
    if (filters.dateTo)
      rows = rows.filter(
        (a) => a.date.slice(0, 10) <= filters.dateTo!.slice(0, 10),
      );
    if (filters.search) {
      const query = filters.search.trim().toLocaleLowerCase();
      rows = rows.filter((a) =>
        [
          a.prospectName,
          a.phone,
          a.userName,
          a.objective,
          a.additionalInfo,
          a.report ?? '',
          a.location,
        ]
          .join(' ')
          .toLocaleLowerCase()
          .includes(query),
      );
    }
    const result = paginate(
      sortBy(rows, filters.sortBy ?? 'date', filters.sortOrder ?? 'asc'),
      filters.page ?? 1,
      filters.limit ?? 100,
    );
    return {
      success: true,
      message: 'Rendez-vous récupérés',
      data: result.data,
      meta: result.meta,
    };
  }
  async stats(actor: ProspectActor) {
    const visible = new Set(
      (await this.prospects.findAllVisible(actor)).map((p) => p.id),
    );
    const rows = (await this.appointments.findAll()).filter(
      (a) =>
        visible.has(a.prospectId) &&
        (actor.role !== 'agent' || a.userId === actor.userId),
    );
    const today = new Date().toLocaleDateString('en-CA', {
      timeZone: 'Africa/Douala',
    });
    return {
      success: true,
      message: 'Statistiques des rendez-vous',
      data: {
        total: rows.length,
        byStatus: Object.fromEntries(
          Object.values(AppointmentStatus).map((s) => [
            s,
            rows.filter((a) => a.status === s).length,
          ]),
        ),
        byType: Object.fromEntries(
          ['physical', 'video', 'phone'].map((t) => [
            t,
            rows.filter((a) => a.type === t).length,
          ]),
        ),
        today: rows.filter(
          (a) => a.date.slice(0, 10) === today && a.status !== 'cancelled',
        ).length,
        upcoming: rows.filter(
          (a) =>
            a.date.slice(0, 10) >= today &&
            ['scheduled', 'confirmed'].includes(a.status),
        ).length,
      },
    };
  }
  async get(id: string, actor: ProspectActor) {
    const a = await this.accessible(id, actor);
    return { success: true, message: 'Rendez-vous récupéré', data: a };
  }
  async create(dto: CreateAppointmentDto, actor: ProspectActor) {
    return this.storage.transaction(async () => {
      await this.prospects.requireAccessible(dto.prospectId, actor);
      const result = await this.planning.save(
        {
          prospectId: dto.prospectId,
          type: CalendarActivityType.APPOINTMENT,
          title: dto.title || dto.objective,
          date: dto.date.slice(0, 10),
          time: dto.time,
          duration: dto.duration,
          mode:
            dto.type === 'physical'
              ? 'presentiel'
              : dto.type === 'video'
                ? 'visio'
                : 'telephone',
          location: dto.location,
          description: dto.objective,
        },
        actor,
      );
      const appointmentId = result.data!.appointmentId!;
      await this.appointments.update(appointmentId, {
        additionalInfo: dto.additionalInfo ?? '',
        ...(dto.coordinates ? { coordinates: dto.coordinates } : {}),
      });
      if (dto.status && dto.status !== AppointmentStatus.SCHEDULED)
        await this.planning.status(result.data!.id, dto.status, actor);
      return this.get(appointmentId, actor);
    });
  }
  async update(id: string, dto: UpdateAppointmentDto, actor: ProspectActor) {
    return this.storage.transaction(async () => {
      const before = await this.accessible(id, actor, true);
      if (dto.expectedUpdatedAt && before.updatedAt !== dto.expectedUpdatedAt)
        throw new ConflictException(
          'Ce rendez-vous a changé. Rechargez-le avant de modifier votre brouillon.',
        );
      const moved =
        (dto.date !== undefined &&
          dto.date.slice(0, 10) !== before.date.slice(0, 10)) ||
        (dto.time !== undefined && dto.time !== before.time);
      const scheduling =
        moved ||
        (dto.duration !== undefined && dto.duration !== before.duration) ||
        (dto.type !== undefined && dto.type !== before.type) ||
        (dto.location !== undefined && dto.location !== before.location);
      let event = await this.event(before);
      if (scheduling) {
        const type = dto.type ?? before.type;
        // The existing assignment stays authoritative; managers may update another agent's booking.
        const bookingActor = actor;
        await this.planning.save(
          {
            prospectId: before.prospectId,
            type: CalendarActivityType.APPOINTMENT,
            title:
              dto.title ?? before.title ?? dto.objective ?? before.objective,
            date: (dto.date ?? before.date).slice(0, 10),
            time: dto.time ?? before.time,
            duration: dto.duration ?? before.duration,
            mode:
              type === 'physical'
                ? 'presentiel'
                : type === 'video'
                  ? 'visio'
                  : 'telephone',
            location: dto.location ?? before.location,
            description: dto.objective ?? before.objective,
          },
          bookingActor,
          event.id,
        );
      } else if (dto.title !== undefined || dto.objective !== undefined)
        await this.calendar.update(event.id, {
          title: dto.title ?? before.title ?? before.objective,
          description: dto.objective ?? before.objective,
        });
      const { expectedUpdatedAt, ...fields } = dto;
      await this.appointments.update(id, fields);
      if (moved)
        await this.planning.status(
          event.id,
          AppointmentStatus.SCHEDULED,
          actor,
        );
      else if (dto.status)
        await this.planning.status(event.id, dto.status, actor);
      await this.followup.refreshNextContact(before.prospectId, actor);
      return this.get(id, actor);
    });
  }
  async status(
    id: string,
    status: AppointmentStatus,
    actor: ProspectActor,
    report?: string,
    expectedUpdatedAt?: string,
  ) {
    return this.storage.transaction(async () => {
      const before = await this.accessible(id, actor, true);
      if (expectedUpdatedAt && before.updatedAt !== expectedUpdatedAt)
        throw new ConflictException('Ce rendez-vous a changé. Rechargez-le.');
      const event = await this.event(before);
      if (report !== undefined) await this.appointments.update(id, { report });
      await this.planning.status(event.id, status, actor);
      return this.get(id, actor);
    });
  }
  async remove(id: string, actor: ProspectActor) {
    return this.storage.transaction(async () => {
      if (actor.role === 'agent')
        throw new ForbiddenException(
          'Annulez le rendez-vous pour conserver son historique.',
        );
      const before = await this.accessible(id, actor, true);
      const event = await this.event(before);
      return this.planning.remove(event.id, actor);
    });
  }
}
