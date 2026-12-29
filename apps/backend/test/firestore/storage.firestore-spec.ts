import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { StorageService } from '../../src/common/storage/storage.service.js';
import { UsersService } from '../../src/modules/users/users.service.js';
import { ProspectsService } from '../../src/modules/prospects/prospects.service.js';
import {
  UserRole,
  UserStatus,
  ProspectType,
} from '../../src/shared/enums/index.js';

// Refuse to run this suite against a real project, even if shell credentials are present.
if (
  !process.env.FIRESTORE_EMULATOR_HOST?.startsWith('127.0.0.1:') ||
  process.env.FIREBASE_PROJECT_ID !== 'demo-imofast-tests'
) {
  throw new Error(
    'Ces tests exigent l’émulateur local et le projet demo-imofast-tests. Utilisez pnpm --filter backend test:firestore.',
  );
}

describe('Real Firestore persistence through the existing business services', () => {
  const stores: StorageService[] = [];
  let directory: string;
  let storage: StorageService;
  const options = {
    filename: 'integration-records.json',
    defaultData: [] as number[],
    validate: (v: unknown): v is number[] =>
      Array.isArray(v) && v.every((n) => typeof n === 'number'),
  };
  async function open() {
    const s = new StorageService();
    await s.onModuleInit();
    stores.push(s);
    return s;
  }
  beforeAll(async () => {
    directory = await mkdtemp(path.join(tmpdir(), 'imofast-firestore-'));
    process.env.DATA_DIRECTORY = path.join(directory, 'data');
    process.env.BACKUP_DIRECTORY = path.join(directory, 'backups');
    storage = await open();
  });
  afterAll(async () => {
    for (const s of stores) await s.onModuleDestroy();
    if (directory) await rm(directory, { recursive: true, force: true });
  });
  it('checks the actual cloud storage transport and survives a backend reconnect', async () => {
    expect(await storage.checkHealth()).toEqual({
      driver: 'firestore',
      status: 'ok',
    });
    await storage.write(options, [1, 2, 3]);
    expect(await (await open()).read(options)).toEqual([1, 2, 3]);
  });
  it('keeps validation and rolls back multiple datasets if a business rule fails', async () => {
    await expect(
      storage.write(options, ['invalid'] as unknown as number[]),
    ).rejects.toThrow('Structure invalide');
    await expect(
      storage.transaction(async () => {
        await storage.write(options, [9]);
        await storage.write(
          { ...options, filename: 'integration-other.json' },
          [9],
        );
        throw new Error('business failure');
      }),
    ).rejects.toThrow('business failure');
    expect(await storage.read(options)).toEqual([1, 2, 3]);
    expect(
      await storage.read({ ...options, filename: 'integration-other.json' }),
    ).toEqual([]);
  });
  it('preserves concurrent read-modify-write operations from independent backend connections', async () => {
    await storage.write(options, []);
    const second = await open();
    await Promise.all(
      Array.from({ length: 6 }, (_, i) =>
        (i % 2 ? second : storage).transaction(async () => {
          const rows = await (i % 2 ? second : storage).read(options);
          await (i % 2 ? second : storage).write(options, [...rows, i]);
        }),
      ),
    );
    expect((await storage.read(options)).sort()).toEqual([0, 1, 2, 3, 4, 5]);
  });
  it('persists accounts and prospects using the same NestJS services as SQLite', async () => {
    const users = new UsersService(storage);
    const created = await users.create({
      firstName: 'Agent',
      lastName: 'Cloud',
      email: 'agent@imofast.test',
      username: 'agent-cloud',
      phone: '+237699123456',
      password: 'test-password-only',
      accessCode: '123456',
      role: UserRole.AGENT,
      status: UserStatus.ACTIVE,
    });
    const agentId = created.data!.id;
    const prospects = new ProspectsService(storage);
    const prospect = await prospects.create(
      {
        type: ProspectType.LANDLORD,
        firstName: 'Bailleur',
        lastName: 'Cloud',
        phone: '+237699123457',
        neighborhood: 'Centre',
        address: 'Adresse de test',
      },
      agentId,
      'Agent Cloud',
    );
    const reconnected = await open();
    expect(
      (await new UsersService(reconnected).findByEmail('agent@imofast.test'))
        ?.id,
    ).toBe(agentId);
    expect(
      (await new ProspectsService(reconnected).findById(prospect.data!.id))
        ?.firstName,
    ).toBe('Bailleur');
  });
});
