import { BadRequestException, Injectable } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { isISO8601, validateSync } from 'class-validator';
import { StorageService } from '../../common/storage/storage.service.js';
import { CreateProspectDto } from './dto/prospect.dto.js';
import { CreateCallDto } from '../../shared/dtos/index.js';
import { ProspectsService, type ProspectActor } from './prospects.service.js';
import {
  AppointmentStatus,
  CalendarActivityType,
  CallResult,
  ProspectStatus,
  ProspectType,
} from '../../shared/enums/index.js';
import type { Call, CalendarActivity } from '../../shared/interfaces/index.js';
import { generateId, nowISO } from '../../shared/utils/index.js';

type Row = Record<string, unknown>;
interface Source {
  prospects: Row[];
  calls: Row[];
  activities: Row[];
}
interface ImportState {
  path: string;
  prospects: Record<string, string>;
  calls: Record<string, string>;
  activities: Record<string, string>;
}
const states = {
  filename: 'legacy-prospect-imports.json',
  defaultData: [] as ImportState[],
};
const string = (r: Row, ...fields: string[]) =>
  fields.map((f) => r[f]).find((v): v is string => typeof v === 'string') ?? '';
const statusMap: Record<string, ProspectStatus> = {
  nouveau: ProspectStatus.NEW,
  en_cours: ProspectStatus.IN_PROGRESS,
  reticent: ProspectStatus.RELUCTANT,
  conclu: ProspectStatus.CLOSED,
};
function date(value: string): string {
  if (!isISO8601(value, { strict: true }))
    throw new BadRequestException(
      'Une date de l’ancienne base est invalide. Aucune donnée n’a été importée.',
    );
  return value;
}

@Injectable()
export class LegacyProspectsImportService {
  constructor(
    private readonly storage: StorageService,
    private readonly prospects: ProspectsService,
  ) {}
  async importSource(source: Source, filename: string, actor: ProspectActor) {
    if (actor.role === 'agent')
      throw new BadRequestException('Import réservé aux responsables');
    if (
      filename !== `desktop:${actor.userId}` ||
      !source ||
      !['prospects', 'calls', 'activities'].every(
        (k) =>
          Array.isArray(source[k as keyof Source]) &&
          source[k as keyof Source].length <= 5000,
      )
    )
      throw new BadRequestException('Source d’import invalide');
    return this.storage.transaction(async () => {
      const previous = await this.storage.read(states);
      const state = structuredClone(
        previous.find((s) => s.path === filename) ?? {
          path: filename,
          prospects: {},
          calls: {},
          activities: {},
        },
      );
      let prospectCount = 0,
        callCount = 0,
        activityCount = 0;
      for (const row of source.prospects) {
        const sourceId = string(row, 'id');
        if (!sourceId)
          throw new BadRequestException('Ancien prospect sans identifiant');
        if (
          state.prospects[sourceId] &&
          (await this.prospects.findById(state.prospects[sourceId]))
        )
          continue;
        let propertyTypes: unknown;
        try {
          propertyTypes =
            typeof row.typesBiens === 'string'
              ? JSON.parse(row.typesBiens)
              : (row.typesBiens ?? []);
        } catch {
          throw new BadRequestException(
            'Types de biens invalides dans l’ancienne base',
          );
        }
        if (
          !Array.isArray(propertyTypes) ||
          propertyTypes.some((t) => typeof t !== 'string')
        )
          throw new BadRequestException(
            'Types de biens invalides dans l’ancienne base',
          );
        const mapped = propertyTypes.map(
          (t: string) =>
            ({
              logement: 'housing',
              bureau: 'office',
              boutique: 'shop',
              terrain: 'land',
              autre: 'other',
            })[t] ?? t,
        );
        const dto = plainToInstance(CreateProspectDto, {
          type: string(row, 'type'),
          firstName: string(row, 'prenom'),
          lastName: string(row, 'nom'),
          agencyName: string(row, 'nomAgence') || null,
          phone: string(row, 'telephone'),
          secondaryPhone: string(row, 'telephoneSecondaire') || null,
          email: string(row, 'email') || null,
          country: string(row, 'pays'),
          region: string(row, 'region'),
          city: string(row, 'ville'),
          neighborhood: string(row, 'quartier'),
          address: string(row, 'adresse'),
          gender: string(row, 'sexe') || null,
          age: row.age ?? null,
          status: statusMap[string(row, 'statut')] ?? string(row, 'statut'),
          priority: string(row, 'priorite') || 'medium',
          source: string(row, 'source') || 'other',
          propertyCount: row.nombreBiens ?? 0,
          propertyTypes: mapped,
          notes: string(row, 'besoin'),
        });
        const created = (
          await this.prospects.create(dto, actor.userId, actor.username, actor)
        ).data!;
        created.createdAt = date(string(row, 'createdAt'));
        created.updatedAt = date(string(row, 'updatedAt'));
        created.lastContactAt = string(row, 'dernierContact')
          ? date(string(row, 'dernierContact'))
          : null;
        created.nextContactAt = string(row, 'prochainContact')
          ? date(string(row, 'prochainContact'))
          : null;
        created.history.push({
          id: generateId(),
          date: nowISO(),
          action: 'LEGACY_IMPORTED',
          userId: actor.userId,
          userName: actor.username,
          oldValue: {
            sourceId,
            createdById: row.createdById,
            assignedToId: row.assignedToId,
          },
          details: 'Import depuis l’ancienne base, sans modifier la source',
        });
        const rows = await this.prospects.findAll();
        rows[rows.findIndex((p) => p.id === created.id)] = created;
        await this.storage.write(
          { filename: 'prospects.json', defaultData: rows },
          rows,
        );
        state.prospects[sourceId] = created.id;
        prospectCount++;
      }
      const calls = await this.storage.read({
        filename: 'calls.json',
        defaultData: [] as Call[],
      });
      for (const row of source.calls) {
        const sourceId = string(row, 'id');
        if (
          state.calls[sourceId] &&
          calls.some((c) => c.id === state.calls[sourceId])
        )
          continue;
        const prospectId = state.prospects[string(row, 'prospectId')];
        if (!prospectId)
          throw new BadRequestException(
            'Appel historique sans prospect associé',
          );
        const after = statusMap[string(row, 'statusAfterCall')];
        const dto = plainToInstance(CreateCallDto, {
          prospectId,
          date: date(string(row, 'date', 'callDate')),
          time: string(row, 'time', 'callTime'),
          duration: row.duration ?? 0,
          subject: string(row, 'subject'),
          summary: string(row, 'summary'),
          result: {
            positif: CallResult.POSITIVE,
            neutre: CallResult.NEUTRAL,
            negatif: CallResult.NEGATIVE,
          }[string(row, 'result')],
          oldProspectStatus: after,
          newProspectStatus: after,
          importantInfo: string(row, 'importantNote'),
        });
        if (
          validateSync(dto, { whitelist: true, forbidNonWhitelisted: true })
            .length
        )
          throw new BadRequestException(
            'Un appel de l’ancienne base est invalide. Import annulé.',
          );
        const id = generateId();
        calls.push({
          ...dto,
          id,
          userId: null,
          legacyUserId: string(row, 'userId') || null,
          oldProspectStatus: null,
          importantInfo: dto.importantInfo,
          nextAction: string(row, 'nextAction') || null,
          nextContactAt: null,
          comment:
            'Historique importé ; auteur d’origine conservé dans l’archive d’import',
          createdAt: date(string(row, 'createdAt')),
          updatedAt: date(string(row, 'updatedAt')),
        });
        state.calls[sourceId] = id;
        callCount++;
      }
      const activities = await this.storage.read({
        filename: 'calendar.json',
        defaultData: [] as CalendarActivity[],
      });
      for (const row of source.activities) {
        const sourceId = `${string(row, '_source')}:${string(row, 'id')}`;
        if (
          state.activities[sourceId] &&
          activities.some((a) => a.id === state.activities[sourceId])
        )
          continue;
        const prospectId = state.prospects[string(row, 'prospectId')];
        if (!prospectId) continue; // Non-prospect planning remains intact in the archive below.
        const rawDate = date(
          string(row, 'date', 'activityDate', 'dateActivite'),
        );
        const time =
          string(row, 'time', 'activityTime') || rawDate.slice(11, 16);
        if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
          throw new BadRequestException('Heure historique invalide');
        const startTime = time || '00:00',
          end = new Date(`${rawDate.slice(0, 10)}T${startTime}:00Z`);
        end.setUTCMinutes(end.getUTCMinutes() + 30);
        const status = {
          planifie: AppointmentStatus.SCHEDULED,
          planifiee: AppointmentStatus.SCHEDULED,
          confirme: AppointmentStatus.CONFIRMED,
          realise: AppointmentStatus.COMPLETED,
          terminee: AppointmentStatus.COMPLETED,
          annule: AppointmentStatus.CANCELLED,
          annulee: AppointmentStatus.CANCELLED,
        }[string(row, 'status', 'statut')];
        if (!status)
          throw new BadRequestException(
            'Statut d’activité historique invalide',
          );
        const id = generateId(),
          type =
            {
              appel: CalendarActivityType.CALL,
              relance: CalendarActivityType.CALL,
              rendez_vous: CalendarActivityType.APPOINTMENT,
              reunion: CalendarActivityType.APPOINTMENT,
              visite: CalendarActivityType.VISIT,
              email: CalendarActivityType.EMAIL,
            }[string(row, 'type')] ?? CalendarActivityType.OTHER;
        const mode = string(row, 'mode');
        activities.push({
          id,
          userId: actor.userId,
          legacyCreatedById: string(row, 'createdById') || null,
          prospectId,
          type,
          title: string(row, 'title', 'contenu') || string(row, 'type'),
          description: string(row, 'objective', 'contenu'),
          mode:
            mode === 'telephone' || mode === 'visio' || mode === 'presentiel'
              ? mode
              : undefined,
          startDate: rawDate.slice(0, 10),
          startTime,
          endDate: time ? end.toISOString().slice(0, 10) : rawDate.slice(0, 10),
          endTime: time ? end.toISOString().slice(11, 16) : '23:59',
          status,
          isAllDay: !time,
          location: string(row, 'location') || null,
          propertyId: null,
          callId: null,
          appointmentId: null,
          commissionId: null,
          createdAt: date(string(row, 'createdAt')),
          updatedAt: date(string(row, 'updatedAt')),
        });
        state.activities[sourceId] = id;
        activityCount++;
      }
      if (prospectCount || callCount || activityCount) {
        await this.storage.write(
          { filename: 'calls.json', defaultData: [] as Call[] },
          calls,
        );
        await this.storage.write(
          { filename: 'calendar.json', defaultData: [] as CalendarActivity[] },
          activities,
        );
        await this.storage.write(states, [
          ...previous.filter((s) => s.path !== filename),
          state,
        ]);
        // Preserve every original field, including activity kinds not used by the old detail screen.
        const archive = {
          filename: 'legacy-prospect-data.json',
          defaultData: [] as {
            id: string;
            importedAt: string;
            source: Source;
          }[],
        };
        await this.storage.write(archive, [
          ...(await this.storage.read(archive)),
          { id: generateId(), importedAt: nowISO(), source },
        ]);
      }
      return {
        success: true,
        message: `${prospectCount} prospects, ${callCount} appels et ${activityCount} activités importés. L’ancienne base est conservée.`,
        data: {
          prospects: prospectCount,
          calls: callCount,
          activities: activityCount,
        },
      };
    });
  }
}
