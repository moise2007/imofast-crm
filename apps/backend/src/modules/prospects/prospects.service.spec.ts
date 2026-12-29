import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DesktopStorage as StorageService } from '../../../../desktop/src/storage/desktop-storage.js';
import { ProspectsService, type ProspectActor } from './prospects.service.js';
import { ProspectType, ProspectStatus } from '../../shared/enums/index.js';

const firstId = 'd8032657-c16e-4f38-905a-2aebc8668f83';
const secondId = '199598c5-9818-46a6-af64-eb21480fe7be';
const first: ProspectActor = {
  userId: firstId,
  username: 'Premier agent',
  role: 'agent',
};
const manager: ProspectActor = {
  userId: secondId,
  username: 'Responsable',
  role: 'manager',
};
const input = {
  type: ProspectType.AGENCY,
  agencyName: 'Agence Centre',
  phone: '699 123 456',
  country: 'Cameroun',
  city: 'Yaoundé',
  region: 'Centre',
  source: 'terrain' as const,
  priority: 'high' as const,
  age: 42,
  propertyTypes: ['housing' as const],
  propertyCount: 2,
};
describe('Prospect business logic with real SQLite', () => {
  let storage: StorageService;
  let service: ProspectsService;
  let directory: string;
  beforeEach(async () => {
    directory = await mkdtemp(path.join(tmpdir(), 'imofast-prospects-'));
    vi.stubEnv('STORAGE_DRIVER', 'sqlite');
    vi.stubEnv('DATA_DIRECTORY', path.join(directory, 'data'));
    vi.stubEnv('BACKUP_DIRECTORY', path.join(directory, 'backups'));
    storage = new StorageService();
    await storage.onModuleInit();
    service = new ProspectsService(storage);
    await storage.write({ filename: 'users.json', defaultData: [] }, [
      { id: firstId, status: 'active' },
      { id: secondId, status: 'active' },
    ]);
  });
  afterEach(async () => {
    await storage.onModuleDestroy();
    vi.unstubAllEnvs();
    await rm(directory, { recursive: true, force: true });
  });
  it('preserves frontend fields, normalizes Cameroon phones and assigns the authenticated creator', async () => {
    const result = await service.create(input, firstId, first.username, first);
    expect(result.data).toMatchObject({
      agencyName: input.agencyName,
      phone: '+237699123456',
      city: 'Yaoundé',
      source: 'terrain',
      priority: 'high',
      age: 42,
      assignedUserId: firstId,
      createdById: firstId,
    });
    expect(
      (await service.findWithFilters({ search: 'yaounde' }, first)).meta.total,
    ).toBe(1);
    expect((await service.getStats(first)).data.propertyCount).toBe(2);
  });
  it('rejects duplicate concurrent requests, invalid data, invalid assignment and identity-less records', async () => {
    const concurrent = await Promise.allSettled([
      service.create(input, firstId, first.username, first),
      service.create(input, firstId, first.username, first),
    ]);
    expect(concurrent.map((r) => r.status)).toEqual(['fulfilled', 'rejected']);
    await expect(
      service.create(
        { ...input, phone: 'invalid' },
        firstId,
        first.username,
        first,
      ),
    ).rejects.toThrow();
    await expect(
      service.create(
        { ...input, phone: '+237699123457', agencyName: '' },
        firstId,
        first.username,
        first,
      ),
    ).rejects.toThrow('nom');
    await expect(
      service.create(
        { ...input, phone: '+237699123457', assignedUserId: secondId },
        firstId,
        first.username,
        first,
      ),
    ).rejects.toThrow('responsable');
    expect(await service.findAll()).toHaveLength(1);
  });
  it('protects agent data, permits manager assignment and records bounded history', async () => {
    const p = (await service.create(input, firstId, first.username, first))
      .data!;
    await expect(
      service.requireAccessible(p.id, { ...first, userId: secondId }),
    ).rejects.toThrow('non trouvé');
    expect(
      (await service.findWithFilters({}, { ...first, userId: secondId })).meta
        .total,
    ).toBe(0);
    await service.update(
      p.id,
      { notes: 'Premier échange' },
      firstId,
      first.username,
      first,
    );
    await service.updateStatus(
      p.id,
      ProspectStatus.IN_PROGRESS,
      firstId,
      first.username,
      first,
    );
    await service.update(
      p.id,
      { assignedUserId: secondId },
      secondId,
      manager.username,
      manager,
    );
    const history = (await service.getHistory(p.id, manager)).data!;
    expect(history).toHaveLength(4);
    expect(JSON.stringify(history)).not.toContain('"history"');
    await expect(service.requireAccessible(p.id, first)).rejects.toThrow(
      'non trouvé',
    );
  });
  it('refuses orphaning related records and never regresses last-contact dates', async () => {
    const p = (await service.create(input, firstId, first.username, first))
      .data!;
    await service.updateLastContact(p.id, '2026-12-19');
    await service.updateLastContact(p.id, '2026-12-01');
    expect((await service.findById(p.id))?.lastContactAt).toBe('2026-12-19');
    await storage.write({ filename: 'calls.json', defaultData: [] }, [
      { id: 'call', prospectId: p.id },
    ]);
    await expect(service.delete(p.id, manager)).rejects.toThrow('historique');
    expect(await service.findById(p.id)).not.toBeNull();
  });
});
