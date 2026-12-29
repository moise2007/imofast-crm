import { nowISO } from '../../shared/utils/index.js';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { StorageService } from '../../common/storage/storage.service.js';
import { CreateCallDto } from '../../shared/dtos/index.js';
import {
  AppointmentStatus,
  AppointmentType,
  CalendarActivityType,
} from '../../shared/enums/index.js';
import type { Appointment } from '../../shared/interfaces/index.js';
import {
  ProspectsService,
  type ProspectActor,
} from '../prospects/prospects.service.js';
import { CallsService } from '../calls/calls.service.js';
import { CalendarService } from '../calendar/calendar.service.js';
import { AppointmentsService } from '../appointments/appointments.service.js';
import type { CreateFollowupDto } from './prospect-followup.dto.js';

@Injectable()
export class ProspectFollowupService {
  constructor(
    private readonly storage: StorageService,
    private readonly prospects: ProspectsService,
    private readonly calls: CallsService,
    private readonly calendar: CalendarService,
    private readonly appointments: AppointmentsService,
  ) {}
  async recordCall(id: string, dto: CreateCallDto, actor: ProspectActor) {
    return this.storage.transaction(async () => {
      await this.prospects.requireAccessible(id, actor);
      if (dto.prospectId !== id)
        throw new BadRequestException(
          'Le prospect de l’appel ne correspond pas à la fiche',
        );
      if (dto.followupActivityId) {
        const scheduled = await this.calendar.findById(dto.followupActivityId);
        if (
          !scheduled ||
          scheduled.userId !== actor.userId ||
          scheduled.prospectId !== id ||
          scheduled.type !== CalendarActivityType.CALL ||
          scheduled.callId ||
          ![
            AppointmentStatus.SCHEDULED,
            AppointmentStatus.CONFIRMED,
            AppointmentStatus.MISSED,
          ].includes(scheduled.status)
        )
          throw new ConflictException(
            'Le créneau choisi est indisponible ou a déjà un compte rendu.',
          );
      }
      const result = await this.calls.create(
        dto,
        actor.userId,
        actor.username,
        actor,
      );
      const upcoming = dto.followupActivityId
        ? (await this.calendar.findById(dto.followupActivityId))!
        : (await this.calendar.findAll())
            .filter(
              (e) =>
                e.userId === actor.userId &&
                e.prospectId === id &&
                e.type === CalendarActivityType.CALL &&
                [
                  AppointmentStatus.SCHEDULED,
                  AppointmentStatus.CONFIRMED,
                ].includes(e.status) &&
                e.startDate.slice(0, 10) === dto.date.slice(0, 10),
            )
            .sort(
              (a, b) =>
                Math.abs(
                  Number(a.startTime.slice(0, 2)) * 60 +
                    Number(a.startTime.slice(3)) -
                    (Number(dto.time.slice(0, 2)) * 60 +
                      Number(dto.time.slice(3))),
                ) -
                Math.abs(
                  Number(b.startTime.slice(0, 2)) * 60 +
                    Number(b.startTime.slice(3)) -
                    (Number(dto.time.slice(0, 2)) * 60 +
                      Number(dto.time.slice(3))),
                ),
            )[0];
      if (upcoming) {
        const opts = {
          filename: 'calendar.json',
          defaultData:
            [] as import('../../shared/interfaces/index.js').CalendarActivity[],
        };
        await this.storage.write(
          opts,
          (await this.storage.read(opts)).map((e) =>
            e.id === upcoming.id
              ? {
                  ...e,
                  status: AppointmentStatus.COMPLETED,
                  callId: result.data!.id,
                }
              : e,
          ),
        );
        if (!dto.nextContactAt) await this.refreshNextContact(id, actor);
      }
      if (dto.nextContactAt) {
        const day = dto.nextContactAt.slice(0, 10),
          time = dto.nextContactAt.slice(11, 16);
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
          throw new BadRequestException(
            'Choisissez une date et une heure de relance.',
          );
        const p = new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Africa/Douala',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
        }).formatToParts(new Date(nowISO()));
        const get = (key: string) => p.find((p) => p.type === key)!.value;
        if (
          `${day}T${time}` <=
          `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`
        )
          throw new BadRequestException(
            'La relance doit être prévue dans le futur.',
          );
        if (
          !(await this.calendar.findAll()).some(
            (e) =>
              e.userId === actor.userId &&
              e.prospectId === id &&
              e.type === CalendarActivityType.CALL &&
              [
                AppointmentStatus.SCHEDULED,
                AppointmentStatus.CONFIRMED,
              ].includes(e.status) &&
              e.startDate === day &&
              e.startTime === time,
          )
        )
          await this.create(
            id,
            {
              type: 'call',
              title: 'Relance après appel',
              date: day,
              time,
              duration: 15,
              mode: 'telephone',
              objective: dto.nextAction || 'Recontacter le prospect',
            },
            actor,
          );
      }
      return result;
    });
  }
  async create(id: string, dto: CreateFollowupDto, actor: ProspectActor) {
    return this.storage.transaction(async () => {
      await this.prospects.requireAccessible(id, actor);
      if (dto.date < nowISO().slice(0, 10))
        throw new BadRequestException('Choisissez une date de suivi à venir');
      if (
        dto.type === 'appointment' &&
        dto.mode !== 'telephone' &&
        !dto.location?.trim()
      )
        throw new BadRequestException(
          'Renseignez le lieu ou le lien du rendez-vous',
        );
      const end = new Date(`${dto.date}T${dto.time}:00Z`);
      end.setUTCMinutes(end.getUTCMinutes() + (dto.duration ?? 30));
      const endDate = end.toISOString().slice(0, 10),
        endTime = end.toISOString().slice(11, 16);
      const start = `${dto.date}T${dto.time}`,
        finish = `${endDate}T${endTime}`;
      const activities = await this.calendar.findAll();
      const appointments = await this.appointments.findAll();
      const active = (status: AppointmentStatus) =>
        status === AppointmentStatus.SCHEDULED ||
        status === AppointmentStatus.CONFIRMED;
      const busy =
        activities.some(
          (a) =>
            a.userId === actor.userId &&
            active(a.status) &&
            start < `${a.endDate}T${a.endTime}` &&
            finish > `${a.startDate}T${a.startTime}`,
        ) ||
        appointments.some((a) => {
          const end = new Date(`${a.date.slice(0, 10)}T${a.time}:00Z`);
          end.setUTCMinutes(end.getUTCMinutes() + a.duration);
          return (
            a.userId === actor.userId &&
            active(a.status) &&
            start < end.toISOString().slice(0, 16) &&
            finish > `${a.date.slice(0, 10)}T${a.time}`
          );
        });
      if (busy)
        throw new ConflictException(
          'Ce créneau est déjà occupé. Choisissez une autre heure.',
        );
      let appointment: Appointment | undefined;
      if (dto.type === 'appointment')
        appointment = (
          await this.appointments.create(
            {
              prospectId: id,
              date: dto.date,
              time: dto.time,
              duration: dto.duration ?? 30,
              type:
                dto.mode === 'visio'
                  ? AppointmentType.VIDEO
                  : dto.mode === 'telephone'
                    ? AppointmentType.PHONE
                    : AppointmentType.PHYSICAL,
              location: dto.location?.trim() ?? '',
              objective: dto.objective?.trim() || dto.title,
              title: dto.title,
            },
            actor.userId,
          )
        ).data!;
      const result = await this.calendar.create({
        userId: actor.userId,
        type:
          dto.type === 'call'
            ? CalendarActivityType.CALL
            : CalendarActivityType.APPOINTMENT,
        title: dto.title,
        description: dto.objective ?? '',
        startDate: dto.date,
        startTime: dto.time,
        endDate,
        endTime,
        mode: dto.mode,
        prospectId: id,
        appointmentId: appointment?.id,
        location: dto.location,
      });
      await this.refreshNextContact(id, actor);
      return result;
    });
  }
  async status(
    id: string,
    activityId: string,
    status: AppointmentStatus,
    actor: ProspectActor,
  ) {
    return this.storage.transaction(async () => {
      await this.prospects.requireAccessible(id, actor);
      const activity = await this.calendar.findById(activityId);
      if (!activity || activity.prospectId !== id)
        throw new NotFoundException('Activité non trouvée');
      if (activity.appointmentId)
        await this.appointments.updateStatus(activity.appointmentId, status);
      const result = await this.calendar.update(activityId, { status });
      await this.refreshNextContact(id, actor);
      return result;
    });
  }
  async refreshNextContact(id: string, actor: ProspectActor): Promise<void> {
    const active = (status: AppointmentStatus) =>
      [AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED].includes(
        status,
      );
    const events = (await this.calendar.findAll())
      .filter((a) => a.prospectId === id && active(a.status))
      .map((a) => `${a.startDate.slice(0, 10)}T${a.startTime}:00`);
    const appointments = (await this.appointments.findAll())
      .filter((a) => a.prospectId === id && active(a.status))
      .map((a) => `${a.date.slice(0, 10)}T${a.time}:00`);
    const nextContactAt = [...events, ...appointments].sort()[0] ?? null;
    await this.prospects.update(
      id,
      { nextContactAt },
      actor.userId,
      actor.username,
      undefined,
      'FOLLOW_UP_CHANGED',
    );
  }
}
