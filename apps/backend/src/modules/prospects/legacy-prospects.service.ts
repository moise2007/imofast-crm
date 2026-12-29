import { LegacyProspectsImportService } from './legacy-prospects-import.service.js';
import { BadRequestException, Injectable } from '@nestjs/common';
import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import path from 'node:path';

import { isISO8601 } from 'class-validator';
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
import { generateId } from '../../shared/utils/index.js';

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
export class LegacyProspectsService {
  constructor(
    private readonly storage: StorageService,
    private readonly prospects: ProspectsService,
    private readonly desktopPath?: string,
  ) {}
  private sourcePath(): string | null {
    if(this.desktopPath)return this.desktopPath;
    return process.env.LEGACY_DATABASE_PATH
      ? path.resolve(process.env.LEGACY_DATABASE_PATH)
      : null;
  }
  readSource(filename: string): Source {
    const db = new DatabaseSync(filename, { readOnly: true });
    try {
      const tables = new Set(
        db
          .prepare("SELECT name FROM sqlite_master WHERE type='table'")
          .all()
          .map((r) => r.name),
      );
      const rows = (table: string): Row[] =>
        tables.has(table) ? db.prepare(`SELECT * FROM ${table}`).all() : [];
      return {
        prospects: rows('prospects'),
        calls: rows('prospect_calls'),
        activities: [
          ...rows('prospect_activities').map((r) => ({
            ...r,
            _source: 'activities',
          })),
          ...rows('prospect_followups').map((r) => ({
            ...r,
            _source: 'followups',
          })),
        ],
      };
    } finally {
      db.close();
    }
  }
  async status() {
    const filename = this.sourcePath();
    if (!filename || !existsSync(filename))
      return {
        success: true,
        message: 'Aucune ancienne base détectée',
        data: { available: false, pending: 0 },
      };
    try {
      const source = this.readSource(filename);
      const state = (await this.storage.read(states)).find(
        (s) => s.path === filename || s.path.startsWith("desktop:"),
      );
      const current = new Set(
        (await this.prospects.findAll()).map((p) => p.id),
      );
      const calls = new Set(
        (
          await this.storage.read({
            filename: 'calls.json',
            defaultData: [] as Call[],
          })
        ).map((c) => c.id),
      );
      const activities = new Set(
        (
          await this.storage.read({
            filename: 'calendar.json',
            defaultData: [] as CalendarActivity[],
          })
        ).map((a) => a.id),
      );
      const prospectIds = new Set(source.prospects.map((r) => string(r, 'id')));
      const pendingProspects = source.prospects.filter(
        (r) =>
          !state?.prospects[string(r, 'id')] ||
          !current.has(state.prospects[string(r, 'id')]),
      ).length;
      const pendingCalls = source.calls.filter(
        (r) =>
          !state?.calls[string(r, 'id')] ||
          !calls.has(state.calls[string(r, 'id')]),
      ).length;
      const pendingActivities = source.activities.filter(
        (r) =>
          prospectIds.has(string(r, 'prospectId')) &&
          (!state?.activities[`${string(r, '_source')}:${string(r, 'id')}`] ||
            !activities.has(
              state.activities[`${string(r, '_source')}:${string(r, 'id')}`],
            )),
      ).length;
      return {
        success: true,
        message: 'Ancienne base disponible en lecture seule',
        data: {
          available: true,
          pending: pendingProspects + pendingCalls + pendingActivities,
        },
      };
    } catch {
      throw new BadRequestException(
        'L’ancienne base ne peut pas être lue. Elle a été conservée intacte.',
      );
    }
  }
  async import(actor: ProspectActor) {
    const filename = this.sourcePath();
    if (!filename || !existsSync(filename))
      throw new BadRequestException('Aucune ancienne base configurée');
    let source: Source;
    try {
      source = this.readSource(filename);
    } catch {
      throw new BadRequestException(
        'Ancienne base illisible. Aucune donnée modifiée.',
      );
    }
    return new LegacyProspectsImportService(this.storage,this.prospects).importSource(source,`desktop:${actor.userId}`,actor);
  }
}
