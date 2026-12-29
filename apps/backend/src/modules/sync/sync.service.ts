import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import { StorageService } from '../../common/storage/storage.service.js';
import { DomainRouter } from '../../shared/domain/router.js';
import {
  currentOperation,
  runOperation,
  stable,
  type DomainCommand,
} from '../../shared/domain/operation.js';
import type { ProspectActor } from '../prospects/prospects.service.js';
import { sanitizeUser } from '../../shared/utils/index.js';
const hash = (v: unknown) =>
  createHash('sha256').update(stable(v)).digest('hex');
@Injectable()
export class SyncService {
  constructor(private readonly storage: StorageService) {}
  async command(command: DomainCommand, actor: ProspectActor) {
    if (
      command.userId !== actor.userId ||
      !['POST', 'PATCH', 'DELETE'].includes(command.method) ||
      !/^\/(prospects|calls|appointments|calendar|properties|commissions|objectives|weekly-plans)(\/|\?|$)/.test(
        '/' + command.path.replace(/^\//, ''),
      )
    )
      throw new BadRequestException(
        'Commande de synchronisation non autorisée',
      );
    if (
      !Number.isFinite(Date.parse(command.timestamp)) ||
      Date.parse(command.timestamp) > Date.now() + 300000
    )
      throw new BadRequestException('Horodatage invalide');
    return this.storage.transaction(async () => {
      const receipt = `sync-receipt-${actor.userId}-${command.id}.json`;
      const previous = await this.storage.readExisting(receipt);
      if (previous !== null) return previous;
      for (const base of command.bases) {
        const cut = base.key.indexOf(':');
        const filename = base.key.slice(0, cut),
          id = base.key.slice(cut + 1);
        if (
          ![
            'prospects',
            'calls',
            'appointments',
            'calendar',
            'properties',
            'commissions',
            'objectives',
            'weekly-plans',
            'legacy-prospect-imports',
            'legacy-prospect-data',
          ].some((name) => filename === `${name}.json`)
        )
          throw new BadRequestException('Document non autorisé');
        const data = await this.storage.readExisting(filename);
        const record =
          Array.isArray(data) && id !== 'value'
            ? (data.find((r: { id?: string }) => r.id === id) ?? null)
            : data;
        const expected =
          typeof base.before === 'string' ? base.before : hash(base.before);
        if (hash(record) !== expected)
          throw new ConflictException(
            'Les données ont changé en ligne. Les modifications locales sont conservées ; réconciliez avant de réessayer.',
          );
      }
      const result = await runOperation(
        command,
        async () => {
          const value = await new DomainRouter(this.storage).handle(
            command.method,
            command.path,
            command.body,
            actor,
          );
          const op = currentOperation()!;
          if (
            op.ids.length !== command.ids.length ||
            [...op.changed.keys()].some(
              (key) => !command.bases.some((b) => b.key === key),
            )
          )
            throw new ConflictException(
              'Le résultat de la commande doit être réconcilié',
            );
          return value;
        },
        true,
      );
      await this.storage.write(
        { filename: receipt, defaultData: null as unknown },
        result,
      );
      return result;
    });
  }
  async snapshot(actor: ProspectActor) {
    return this.storage.transaction(async () => {
      const router = new DomainRouter(this.storage);
      const prospects = await router.prospects.findAllVisible(actor);
      const ids = new Set(prospects.map((p) => p.id));
      const tables: Record<string, unknown> = { 'prospects.json': prospects };
      for (const filename of [
        'calls',
        'appointments',
        'calendar',
        'properties',
        'commissions',
        'objectives',
        'weekly-plans',
      ]) {
        const rows = await this.storage.read({
          filename: `${filename}.json`,
          defaultData: [] as Record<string, unknown>[],
        });
        tables[`${filename}.json`] =
          actor.role !== 'agent'
            ? rows
            : rows.filter((r) =>
                filename === 'properties'
                  ? ids.has(String(r.ownerId))
                  : ['objectives', 'weekly-plans'].includes(filename)
                    ? r.userId === actor.userId || r.userId === null
                    : r.prospectId
                      ? ids.has(String(r.prospectId))
                      : r.userId === actor.userId,
              );
      }
      tables['users.json'] = (await router.users.findAll())
        .filter((u) => actor.role !== 'agent' || u.id === actor.userId)
        .map(sanitizeUser);
      tables['settings.json'] = (await router.settings.getAppSettings()).data;
      return {
        success: true,
        message: 'Données synchronisées',
        data: { tables, serverTime: new Date().toISOString() },
      };
    });
  }
}
