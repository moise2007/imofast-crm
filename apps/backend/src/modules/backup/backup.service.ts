import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { StorageService } from '../../common/storage/storage.service.js';
import { BackupInfo, ApiResponse } from '../../shared/interfaces/index.js';
import { generateId, nowISO } from '../../shared/utils/index.js';

const ARRAY_TABLES = [
  'users',
  'prospects',
  'properties',
  'calls',
  'appointments',
  'objectives',
  'weekly-plans',
  'commissions',
  'calendar',
] as const;
const OBJECT_TABLES = ['settings', 'security', 'backup'] as const;
const TABLES = [...ARRAY_TABLES, ...OBJECT_TABLES];
interface Archive {
  version: 1;
  createdAt: string;
  tables: Record<string, unknown>;
}
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

@Injectable()
export class BackupService {
  constructor(private readonly storage: StorageService) {}

  private validateTables(
    tables: unknown,
  ): asserts tables is Record<string, unknown> {
    if (
      !isRecord(tables) ||
      Object.keys(tables).length !== TABLES.length ||
      TABLES.some((table) => !(table in tables))
    ) {
      throw new BadRequestException(
        'Archive incomplète ou tables non autorisées',
      );
    }
    for (const table of ARRAY_TABLES) {
      const rows = tables[table];
      if (
        !Array.isArray(rows) ||
        rows.some((row) => !isRecord(row) || typeof row.id !== 'string') ||
        new Set(rows.map((row) => row.id)).size !== rows.length
      ) {
        throw new BadRequestException(`Table invalide : ${table}`);
      }
    }
    for (const table of OBJECT_TABLES) {
      if (tables[table] !== null && !isRecord(tables[table]))
        throw new BadRequestException(`Paramètres invalides : ${table}`);
    }
    for (const user of tables.users as Record<string, unknown>[]) {
      if (
        typeof user.passwordHash !== 'string' ||
        typeof user.email !== 'string' ||
        typeof user.role !== 'string'
      ) {
        throw new BadRequestException(
          'Compte utilisateur invalide dans l’archive',
        );
      }
    }
  }
  private decodeArchive(value: unknown): Archive {
    if (
      !isRecord(value) ||
      value.version !== 1 ||
      typeof value.createdAt !== 'string' ||
      !Number.isFinite(Date.parse(value.createdAt))
    ) {
      throw new BadRequestException(
        'Format ou version d’archive non pris en charge',
      );
    }
    if(isRecord(value.tables)&&!('weekly-plans' in value.tables))value.tables['weekly-plans']=[];
    this.validateTables(value.tables);
    return { version: 1, createdAt: value.createdAt, tables: value.tables };
  }
  private async snapshot(): Promise<Archive> {
    const tables: Record<string, unknown> = {};
    for (const table of TABLES) {
      tables[table] =
        (await this.storage.readExisting(`${table}.json`)) ??
        (ARRAY_TABLES.includes(table as (typeof ARRAY_TABLES)[number])
          ? []
          : null);
    }
    this.validateTables(tables);
    return { version: 1, createdAt: nowISO(), tables };
  }
  async createBackup(): Promise<ApiResponse<BackupInfo>> {
    return this.storage.transaction(async () => {
      const archive = await this.snapshot();
      const id = generateId();
      const filename = `backup-${id}.json`;
      await this.storage.writeArchive(filename, archive);
      const info: BackupInfo = {
        id,
        filename,
        createdAt: archive.createdAt,
        size: Buffer.byteLength(JSON.stringify(archive, null, 2)),
        tables: [...TABLES],
      };
      await this.storage.write(
        {
          filename: 'backups.json',
          defaultData: [] as BackupInfo[],
          validate: Array.isArray,
        },
        [...(await this.getBackupsList()), info],
      );
      return {
        success: true,
        message: 'Sauvegarde créée avec succès',
        data: info,
      };
    });
  }
  async listBackups(): Promise<ApiResponse<BackupInfo[]>> {
    return {
      success: true,
      message: 'Liste des sauvegardes récupérée',
      data: (await this.getBackupsList()).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      ),
    };
  }
  async restoreBackup(backupName: string): Promise<ApiResponse<null>> {
    return this.storage.transaction(async () => {
      await this.requireBackup(backupName);
      let archive: Archive;
      try {
        archive = this.decodeArchive(
          await this.storage.readArchive(backupName),
        );
      } catch (error) {
        if (error instanceof BadRequestException) throw error;
        throw new BadRequestException('Archive illisible ou corrompue');
      }
      const currentUsers = await this.storage.readExisting('users.json');
      const versions = new Map<string, number>();
      if (Array.isArray(currentUsers))
        for (const user of currentUsers as Record<string, unknown>[]) {
          if (typeof user.id === 'string')
            versions.set(
              user.id,
              typeof user.sessionVersion === 'number' ? user.sessionVersion : 0,
            );
        }
      for (const user of archive.tables.users as Record<string, unknown>[]) {
        const previous =
          typeof user.sessionVersion === 'number' ? user.sessionVersion : 0;
        user.sessionVersion =
          Math.max(previous, versions.get(String(user.id)) ?? 0) + 1;
      }
      // Validate everything first, then preserve the full current state before staging changes.
      await this.createBackup();
      for (const table of TABLES) {
        // Missing settings are represented by null and return to service defaults on read.
        await this.storage.write(
          { filename: `${table}.json`, defaultData: null },
          archive.tables[table],
        );
      }
      // Confirmation codes are temporary credentials and must not survive a restore.
      await this.storage.write(
        { filename: 'registrations.json', defaultData: [] },
        [],
      );
      await this.storage.write(
        { filename: 'approval-receipts.json', defaultData: [] },
        [],
      );
      return {
        success: true,
        message: 'Restauration effectuée avec succès',
        data: null,
      };
    });
  }
  async deleteBackup(backupName: string): Promise<ApiResponse<null>> {
    return this.storage.transaction(async () => {
      await this.requireBackup(backupName);
      await this.storage.deleteBackup(backupName);
      await this.storage.write(
        {
          filename: 'backups.json',
          defaultData: [] as BackupInfo[],
          validate: Array.isArray,
        },
        (await this.getBackupsList()).filter((b) => b.filename !== backupName),
      );
      return { success: true, message: 'Sauvegarde supprimée', data: null };
    });
  }
  private async requireBackup(name: string): Promise<void> {
    if (typeof name !== 'string' || !/^backup-[a-zA-Z0-9-]+\.json$/.test(name))
      throw new BadRequestException('Nom de sauvegarde invalide');
    if (!(await this.getBackupsList()).some((b) => b.filename === name))
      throw new NotFoundException('Sauvegarde non trouvée');
  }
  private async getBackupsList(): Promise<BackupInfo[]> {
    return this.storage.read({
      filename: 'backups.json',
      defaultData: [] as BackupInfo[],
      validate: Array.isArray,
    });
  }
}
