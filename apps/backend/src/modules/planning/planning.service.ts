import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { StorageService } from '../../common/storage/storage.service.js';
import { CalendarService } from '../calendar/calendar.service.js';
import {
  ProspectsService,
  type ProspectActor,
} from '../prospects/prospects.service.js';
import { ProspectFollowupService } from '../prospect-followup/prospect-followup.service.js';
import { AppointmentsService } from '../appointments/appointments.service.js';
import type {
  CalendarActivity,
  Prospect,
  User,
} from '../../shared/interfaces/index.js';
import {
  AppointmentType,
  AppointmentStatus,
  CalendarActivityType,
} from '../../shared/enums/index.js';
import { nowISO } from '../../shared/utils/index.js';
import { stable } from '../../shared/domain/operation.js';
import {
  PlanningRulesDto,
  ApplyPlanningDto,
  CalendarEntryDto,
  type ProposedSlotDto,
} from './planning.dto.js';
interface Plan {
  id: string;
  userId: string;
  startDate: string;
  endDate: string;
  objectives: { category: string; target: number }[];
}
const active = (status: string) =>
  status === 'scheduled' || status === 'confirmed';
const minute = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const clock = (n: number) =>
  `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
const overlaps = (start: string, end: string, a: string, b: string) =>
  start < b && end > a;
export class PlanningService {
  constructor(
    private readonly storage: StorageService,
    private readonly prospects: ProspectsService,
    private readonly calendar: CalendarService,
    private readonly followup: ProspectFollowupService,
    private readonly appointments: AppointmentsService,
  ) {}
  async preview(rules: PlanningRulesDto, actor: ProspectActor) {
    return this.storage.transaction(async () => {
      const plan = (
        await this.storage.read({
          filename: 'weekly-plans.json',
          defaultData: [] as Plan[],
        })
      ).find((p) => p.id === rules.planId && p.userId === actor.userId);
      if (!plan)
        throw new NotFoundException(
          'Choisissez une planification hebdomadaire personnelle.',
        );
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: rules.timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }).formatToParts(new Date(nowISO()));
      const part = (name: string) => parts.find((p) => p.type === name)!.value;
      const today = `${part('year')}-${part('month')}-${part('day')}`,
        now = `${today}T${part('hour')}:${part('minute')}`;
      if (plan.endDate < today)
        throw new BadRequestException('Cette semaine est terminée.');
      if (
        minute(rules.workStart) >= minute(rules.workEnd) ||
        minute(rules.breakStart) > minute(rules.breakEnd) ||
        minute(rules.breakStart) < minute(rules.workStart) ||
        minute(rules.breakEnd) > minute(rules.workEnd)
      )
        throw new BadRequestException(
          'Les horaires de travail et la pause doivent être cohérents.',
        );
      const events = (await this.calendar.findAll())
        .filter((e) => e.userId === actor.userId)
        .map((e) => ({
          ...e,
          startDate: e.startDate.slice(0, 10),
          endDate: e.endDate.slice(0, 10),
        }));
      const appointments = (await this.appointments.findAll()).filter(
        (a) => a.userId === actor.userId,
      );
      const calls = await this.storage.read({
        filename: 'calls.json',
        defaultData: [] as {
          userId: string;
          date: string;
          oldProspectStatus?: string | null;
        }[],
      });
      const inWeek = (date: string) =>
        date.slice(0, 10) >= plan.startDate &&
        date.slice(0, 10) <= plan.endDate;
      const target = (category: string) =>
        plan.objectives.find((o) => o.category === category)?.target ?? 0;
      const prospects = (await this.prospects.findAllVisible(actor)).filter(
        (p) =>
          p.status !== 'closed' &&
          (p.assignedUserId === actor.userId ||
            (!p.assignedUserId && p.createdById === actor.userId)) &&
          (!p.nextContactAt || p.nextContactAt.slice(0, 10) <= plan.endDate),
      );
      const callTarget = target('appels');
      const appointmentTarget = target('rendezvous');
      const bookedCalls = events.filter(
        (e) => e.type === 'call' && active(e.status) && inWeek(e.startDate),
      ).length;
      const completedCalls = calls.filter(
        (c) => c.userId === actor.userId && inWeek(c.date),
      ).length;
      const bookedAppointments =
        appointments.filter((a) => a.status !== 'cancelled' && inWeek(a.date))
          .length +
        events.filter(
          (e) =>
            e.type === 'appointment' &&
            !e.appointmentId &&
            e.status !== 'cancelled' &&
            inWeek(e.startDate),
        ).length;
      let generalCallsRemaining = Math.max(
        0,
        callTarget - bookedCalls - completedCalls,
      );
      const followed = new Set(
        prospects.filter((p) => p.status !== 'new').map((p) => p.id),
      );
      let followupsRemaining = Math.max(
        0,
        target('relances') -
          calls.filter(
            (c) =>
              c.userId === actor.userId &&
              inWeek(c.date) &&
              c.oldProspectStatus &&
              c.oldProspectStatus !== 'new',
          ).length -
          events.filter(
            (e) =>
              e.type === 'call' &&
              active(e.status) &&
              inWeek(e.startDate) &&
              followed.has(e.prospectId ?? ''),
          ).length,
      );
      const remaining = {
        call: Math.max(generalCallsRemaining, followupsRemaining),
        appointment: Math.max(0, appointmentTarget - bookedAppointments),
      };
      const initial = { ...remaining };
      const rank: Record<string, number> = {
        urgent: 0,
        high: 1,
        medium: 2,
        low: 3,
      };
      prospects.sort(
        (a, b) =>
          Number(!(a.nextContactAt && a.nextContactAt.slice(0, 10) <= today)) -
            Number(
              !(b.nextContactAt && b.nextContactAt.slice(0, 10) <= today),
            ) ||
          rank[a.priority ?? 'medium'] - rank[b.priority ?? 'medium'] ||
          (a.nextContactAt ?? '9999').localeCompare(
            b.nextContactAt ?? '9999',
          ) ||
          a.id.localeCompare(b.id),
      );
      const queues = {
        call: prospects.filter(
          (p) =>
            !events.some(
              (e) =>
                e.prospectId === p.id &&
                e.type === 'call' &&
                active(e.status) &&
                inWeek(e.startDate),
            ),
        ),
        appointment: prospects.filter(
          (p) =>
            p.status === 'in_progress' &&
            !appointments.some(
              (a) =>
                a.prospectId === p.id && active(a.status) && inWeek(a.date),
            ) &&
            !events.some(
              (e) =>
                e.prospectId === p.id &&
                e.type === 'appointment' &&
                active(e.status) &&
                inWeek(e.startDate),
            ),
        ),
      };
      const days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(`${plan.startDate}T00:00:00Z`);
        d.setUTCDate(d.getUTCDate() + i);
        return { date: d.toISOString().slice(0, 10), weekday: i + 1 };
      }).filter((d) => rules.days.includes(d.weekday) && d.date >= today);
      const items: ProposedSlotDto[] = [];
      const dailyCounts = new Map(
        days.map((d) => [
          d.date,
          events.filter((e) => e.startDate === d.date && active(e.status))
            .length +
            appointments.filter(
              (a) =>
                a.date.slice(0, 10) === d.date &&
                active(a.status) &&
                !events.some((e) => e.appointmentId === a.id),
            ).length,
        ]),
      );
      // Compute free slots once, then remove overlaps as the proposal is filled.
      const durations = {
        call: rules.callDuration,
        appointment: rules.appointmentDuration,
      };
      const available = {
        call: new Map<string, number[]>(),
        appointment: new Map<string, number[]>(),
      };
      for (const type of ['call', 'appointment'] as const) {
        for (const day of days) {
          const slots: number[] = [];
          for (
            let start = minute(rules.workStart);
            start + durations[type] <= minute(rules.workEnd);
            start += 5
          ) {
            const end = start + durations[type],
              from = `${day.date}T${clock(start)}`,
              to = `${day.date}T${clock(end)}`;
            if (
              from < now ||
              (rules.breakStart !== rules.breakEnd &&
                start < minute(rules.breakEnd) &&
                end > minute(rules.breakStart))
            )
              continue;
            if (
              events.some(
                (e) =>
                  active(e.status) &&
                  overlaps(
                    from,
                    to,
                    `${e.startDate}T${e.startTime}`,
                    `${e.endDate}T${e.endTime}`,
                  ),
              )
            )
              continue;
            if (
              appointments.some((a) => {
                if (!active(a.status)) return false;
                const date = a.date.slice(0, 10),
                  finish = new Date(`${date}T${a.time}:00Z`);
                finish.setUTCMinutes(finish.getUTCMinutes() + a.duration);
                return overlaps(
                  from,
                  to,
                  `${date}T${a.time}`,
                  finish.toISOString().slice(0, 16),
                );
              })
            )
              continue;
            slots.push(start);
          }
          available[type].set(day.date, slots);
        }
      }
      let cursor = 0;
      const place = (p: Prospect, type: 'call' | 'appointment') => {
        for (let n = 0; n < days.length; n++) {
          const day = days[(cursor + n) % days.length];
          if ((dailyCounts.get(day.date) ?? 0) >= rules.dailyLimit) continue;
          const start = available[type]
            .get(day.date)!
            .find(
              (time) =>
                !p.nextContactAt ||
                `${day.date}T${clock(time)}` >= p.nextContactAt.slice(0, 16),
            );
          if (start === undefined) continue;
          const duration = durations[type],
            end = start + duration;
          items.push({
            prospectId: p.id,
            type,
            date: day.date,
            time: clock(start),
            duration,
            title: type === 'call' ? 'Appel de suivi' : 'Présentation ImoFast',
            reason:
              p.nextContactAt && p.nextContactAt.slice(0, 10) <= today
                ? 'Relance arrivée à échéance'
                : type === 'appointment'
                  ? 'Prospect en cours de qualification'
                  : `Priorité ${p.priority ?? 'medium'}`,
          });
          for (const kind of ['call', 'appointment'] as const)
            available[kind].set(
              day.date,
              available[kind]
                .get(day.date)!
                .filter((t) => !(t < end && t + durations[kind] > start)),
            );
          dailyCounts.set(day.date, (dailyCounts.get(day.date) ?? 0) + 1);
          cursor = (cursor + n + 1) % days.length;
          return true;
        }
        return false;
      };
      if (followupsRemaining > 0)
        queues.call.sort(
          (a, b) => Number(a.status === 'new') - Number(b.status === 'new'),
        );
      for (const type of ['appointment', 'call'] as const) {
        for (const p of queues[type]) {
          if (remaining[type] === 0 || items.length === 100) break;
          if (items.some((i) => i.prospectId === p.id)) continue;
          if (
            type === 'call' &&
            generalCallsRemaining === 0 &&
            (followupsRemaining === 0 || p.status === 'new')
          )
            continue;
          if (place(p, type)) {
            if (type === 'call') {
              generalCallsRemaining = Math.max(0, generalCallsRemaining - 1);
              if (p.status !== 'new')
                followupsRemaining = Math.max(0, followupsRemaining - 1);
              remaining.call = Math.max(
                generalCallsRemaining,
                followupsRemaining,
              );
            } else remaining.appointment--;
          }
        }
      }
      const names = Object.fromEntries(
        prospects.map((p) => [
          p.id,
          p.agencyName || `${p.firstName} ${p.lastName}`.trim(),
        ]),
      );
      return {
        success: true,
        message: items.length
          ? 'Proposition prête à vérifier'
          : 'Aucun nouveau créneau à ajouter',
        data: {
          items,
          names,
          remaining,
          remainingFollowups: followupsRemaining,
          needed: initial,
          week: { startDate: plan.startDate, endDate: plan.endDate },
          timeZone: rules.timeZone,
          notes: [
            'Les rendez-vous proposés restent à confirmer avec les prospects.',
            ...(remaining.call + remaining.appointment > 0
              ? [
                  'Objectif incomplet : vérifiez les prospects éligibles, les jours et les créneaux disponibles.',
                ]
              : []),
          ],
        },
      };
    });
  }
  async apply(dto: ApplyPlanningDto, actor: ProspectActor) {
    return this.storage.transaction(async () => {
      const result = await this.preview(dto, actor);
      if (stable(result.data.items) !== stable(dto.items))
        throw new ConflictException(
          'La proposition a changé. Actualisez-la avant de l’appliquer.',
        );
      for (const item of dto.items) {
        const event = (
          await this.followup.create(
            item.prospectId,
            {
              type: item.type,
              title: item.title,
              date: item.date,
              time: item.time,
              duration: item.duration,
              mode: 'telephone',
              objective: item.reason,
            },
            actor,
          )
        ).data!;
        const opts = {
          filename: 'calendar.json',
          defaultData: [] as CalendarActivity[],
        };
        await this.storage.write(
          opts,
          (await this.storage.read(opts)).map((e) =>
            e.id === event.id ? { ...e, automaticPlanId: dto.planId } : e,
          ),
        );
      }
      return {
        success: true,
        message: `${dto.items.length} activité(s) ajoutée(s) au calendrier`,
        data: { created: dto.items.length, remaining: result.data.remaining },
      };
    });
  }
  async list(actor: ProspectActor, dateFrom: string, dateTo: string) {
    const validDay = (value: string) => {
      const date = new Date(`${value}T00:00:00Z`);
      return (
        Number.isFinite(+date) && date.toISOString().slice(0, 10) === value
      );
    };
    if (
      !validDay(dateFrom) ||
      !validDay(dateTo) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(dateFrom) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(dateTo) ||
      dateFrom > dateTo
    )
      throw new BadRequestException('Période de calendrier invalide');
    const prospects = await this.prospects.findAllVisible(actor),
      ids = new Set(prospects.map((p) => p.id));
    const users = await this.storage.read({
      filename: 'users.json',
      defaultData: [] as User[],
    });
    const events = (await this.calendar.findAll()).filter(
      (e) =>
        e.startDate <= dateTo &&
        e.endDate >= dateFrom &&
        (e.userId === actor.userId ||
          (actor.role !== 'agent' && (!e.prospectId || ids.has(e.prospectId)))),
    );
    return {
      success: true,
      message: 'Calendrier récupéré',
      data: events
        .sort((a, b) =>
          `${a.startDate}${a.startTime}`.localeCompare(
            `${b.startDate}${b.startTime}`,
          ),
        )
        .map((e) => ({
          ...e,
          prospectName:
            prospects.find((p) => p.id === e.prospectId)?.agencyName ||
            [
              prospects.find((p) => p.id === e.prospectId)?.firstName,
              prospects.find((p) => p.id === e.prospectId)?.lastName,
            ]
              .filter(Boolean)
              .join(' '),
          userName:
            users
              .filter((u) => u.id === e.userId)
              .map((u) => `${u.firstName} ${u.lastName}`.trim())[0] ??
            'Utilisateur',
        })),
    };
  }
  private async owned(id: string, actor: ProspectActor) {
    const event = await this.calendar.findById(id);
    if (!event) throw new NotFoundException('Activité introuvable');
    if (event.userId !== actor.userId && actor.role === 'agent')
      throw new ForbiddenException();
    if (event.prospectId)
      await this.prospects.requireAccessible(event.prospectId, actor);
    return event;
  }
  async status(id: string, status: AppointmentStatus, actor: ProspectActor) {
    return this.storage.transaction(async () => {
      const event = await this.owned(id, actor);
      if (active(status) && !active(event.status)) {
        const from = `${event.startDate}T${event.startTime}`,
          to = `${event.endDate}T${event.endTime}`;
        if (
          (await this.calendar.findAll()).some(
            (e) =>
              e.id !== id &&
              e.userId === event.userId &&
              active(e.status) &&
              overlaps(
                from,
                to,
                `${e.startDate}T${e.startTime}`,
                `${e.endDate}T${e.endTime}`,
              ),
          ) ||
          (await this.appointments.findAll()).some((a) => {
            const end = new Date(`${a.date.slice(0, 10)}T${a.time}:00Z`);
            end.setUTCMinutes(end.getUTCMinutes() + a.duration);
            return (
              a.id !== event.appointmentId &&
              a.userId === event.userId &&
              active(a.status) &&
              overlaps(
                from,
                to,
                `${a.date.slice(0, 10)}T${a.time}`,
                end.toISOString().slice(0, 16),
              )
            );
          })
        )
          throw new ConflictException(
            'Ce créneau est déjà occupé. Reportez le rendez-vous avant de le réactiver.',
          );
      }
      if (event.prospectId)
        return this.followup.status(event.prospectId, id, status, actor);
      return this.calendar.update(id, { status });
    });
  }
  async remove(id: string, actor: ProspectActor) {
    return this.storage.transaction(async () => {
      const event = await this.owned(id, actor);
      if (event.prospectId)
        await this.followup.status(
          event.prospectId,
          id,
          AppointmentStatus.CANCELLED,
          actor,
        );
      if (event.appointmentId)
        await this.appointments.delete(event.appointmentId);
      return this.calendar.delete(id);
    });
  }
  async save(dto: CalendarEntryDto, actor: ProspectActor, id?: string) {
    return this.storage.transaction(async () => {
      await this.prospects.requireAccessible(dto.prospectId, actor);
      if (
        dto.type === 'appointment' &&
        dto.mode !== 'telephone' &&
        !dto.location?.trim()
      )
        throw new BadRequestException(
          'Renseignez le lieu ou le lien du rendez-vous.',
        );
      const day = new Date(`${dto.date}T00:00:00Z`);
      if (!Number.isFinite(+day) || day.toISOString().slice(0, 10) !== dto.date)
        throw new BadRequestException('Date invalide');
      const end = new Date(`${dto.date}T${dto.time}:00Z`);
      end.setUTCMinutes(end.getUTCMinutes() + dto.duration);
      const endDate = end.toISOString().slice(0, 10),
        endTime = end.toISOString().slice(11, 16);
      const existing = id ? await this.owned(id, actor) : undefined;
      if (
        existing &&
        dto.expectedUpdatedAt &&
        existing.updatedAt !== dto.expectedUpdatedAt
      )
        throw new ConflictException(
          'Cette activité a changé. Rechargez-la avant de la modifier.',
        );
      if (
        existing &&
        ((existing.userId !== actor.userId && actor.role === 'agent') ||
          existing.prospectId !== dto.prospectId ||
          existing.type !== dto.type)
      )
        throw new BadRequestException(
          'Le responsable, le prospect et le type ne peuvent pas être changés.',
        );
      if (dto.date < nowISO().slice(0, 10))
        throw new BadRequestException('Choisissez une date à venir.');
      const ownerId = existing?.userId ?? actor.userId;
      const events = await this.calendar.findAll(),
        appointments = await this.appointments.findAll();
      const from = `${dto.date}T${dto.time}`,
        to = `${endDate}T${endTime}`;
      if (
        events.some(
          (e) =>
            e.id !== id &&
            e.userId === ownerId &&
            active(e.status) &&
            overlaps(
              from,
              to,
              `${e.startDate}T${e.startTime}`,
              `${e.endDate}T${e.endTime}`,
            ),
        ) ||
        appointments.some((a) => {
          const finish = new Date(`${a.date.slice(0, 10)}T${a.time}:00Z`);
          finish.setUTCMinutes(finish.getUTCMinutes() + a.duration);
          return (
            a.id !== existing?.appointmentId &&
            a.userId === ownerId &&
            active(a.status) &&
            overlaps(
              from,
              to,
              `${a.date.slice(0, 10)}T${a.time}`,
              finish.toISOString().slice(0, 16),
            )
          );
        })
      )
        throw new ConflictException('Ce créneau est déjà occupé.');
      if (!existing && (dto.type === 'call' || dto.type === 'appointment'))
        return this.followup.create(
          dto.prospectId,
          {
            type: dto.type as 'call' | 'appointment',
            title: dto.title,
            date: dto.date,
            time: dto.time,
            duration: dto.duration,
            mode: dto.type === 'call' ? 'telephone' : dto.mode,
            location: dto.location,
            objective: dto.description,
          },
          actor,
        );
      if (existing?.appointmentId)
        await this.appointments.update(existing.appointmentId, {
          date: dto.date,
          time: dto.time,
          duration: dto.duration,
          type:
            dto.mode === 'visio'
              ? AppointmentType.VIDEO
              : dto.mode === 'presentiel'
                ? AppointmentType.PHYSICAL
                : AppointmentType.PHONE,
          title: dto.title,
          objective: dto.description ?? dto.title,
          location: dto.location ?? '',
        });
      const result = existing
        ? await this.calendar.update(existing.id, {
            mode: dto.mode,
            title: dto.title,
            description: dto.description ?? '',
            startDate: dto.date,
            startTime: dto.time,
            endDate,
            endTime,
            location: dto.location,
          })
        : await this.calendar.create({
            userId: actor.userId,
            type: dto.type,
            mode: dto.mode,
            title: dto.title,
            description: dto.description,
            startDate: dto.date,
            startTime: dto.time,
            endDate,
            endTime,
            prospectId: dto.prospectId,
            location: dto.location,
          });
      if (existing?.prospectId)
        await this.followup.status(
          existing.prospectId,
          existing.id,
          existing.status,
          actor,
        );
      return result;
    });
  }
}
