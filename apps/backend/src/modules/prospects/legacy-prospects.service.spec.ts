import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DesktopStorage as StorageService } from '../../../../desktop/src/storage/desktop-storage.js';
import { ProspectsService } from './prospects.service.js';
import { LegacyProspectsService } from './legacy-prospects.service.js';
const actor = {
  userId: '3425f86b-cb92-4d8b-b120-e158599c3427',
  username: 'Admin',
  role: 'admin',
};
describe('Non-destructive legacy prospect import', () => {
  let directory: string,
    legacy: string,
    storage: StorageService,
    service: LegacyProspectsService;
  beforeEach(async () => {
    directory = await mkdtemp(path.join(tmpdir(), 'imofast-legacy-'));
    legacy = path.join(directory, 'legacy.db');
    vi.stubEnv('DATA_DIRECTORY', path.join(directory, 'data'));
    vi.stubEnv('BACKUP_DIRECTORY', path.join(directory, 'backups'));
    vi.stubEnv('STORAGE_DRIVER', 'sqlite');
    vi.stubEnv('LEGACY_DATABASE_PATH', legacy);
    const db = new DatabaseSync(legacy);
    db.exec(`CREATE TABLE prospects(id TEXT, nom TEXT, prenom TEXT, telephone TEXT, type TEXT, statut TEXT, pays TEXT, ville TEXT, createdAt TEXT, updatedAt TEXT);
      INSERT INTO prospects VALUES ('old-prospect','Ancien','Bailleur','699123456','landlord','en_cours','Cameroun','Yaoundé','2026-01-01T00:00:00Z','2026-12-01T00:00:00Z');
      CREATE TABLE prospect_calls(id TEXT, prospectId TEXT, callDate TEXT, callTime TEXT, duration INTEGER, subject TEXT, result TEXT, statusAfterCall TEXT, createdAt TEXT, updatedAt TEXT);
      INSERT INTO prospect_calls VALUES ('old-call','old-prospect','2026-12-01','09:00',0,'Contact','positif','en_cours','2026-12-01T09:00:00Z','2026-12-01T09:00:00Z');
      CREATE TABLE prospect_activities(id TEXT, prospectId TEXT, activityDate TEXT, activityTime TEXT, type TEXT, title TEXT, status TEXT, createdAt TEXT, updatedAt TEXT);
      INSERT INTO prospect_activities VALUES ('old-activity','old-prospect','2030-01-01','09:00','appel','Relancer','planifie','2026-12-01T00:00:00Z','2026-12-01T00:00:00Z');`);
    db.close();
    storage = new StorageService();
    await storage.onModuleInit();
    await storage.write({ filename: 'users.json', defaultData: [] }, [
      { id: actor.userId, status: 'active' },
    ]);
    service = new LegacyProspectsService(
      storage,
      new ProspectsService(storage),
    );
  });
  afterEach(async () => {
    await storage.onModuleDestroy();
    vi.unstubAllEnvs();
    await rm(directory, { recursive: true, force: true });
  });
  it('imports prospects and both historical date schemas, preserves the source, and is idempotent', async () => {
    expect((await service.status()).data.pending).toBe(3);
    expect((await service.import(actor)).data).toEqual({
      prospects: 1,
      calls: 1,
      activities: 1,
    });
    const rows = await new ProspectsService(storage).findAll();
    expect(rows[0]).toMatchObject({
      phone: '+237699123456',
      firstName: 'Bailleur',
      createdAt: '2026-01-01T00:00:00Z',
    });
    expect(
      (await new ProspectsService(storage).getActivities(rows[0].id)).data
        ?.calls[0].oldProspectStatus,
    ).toBeNull();
    expect((await service.import(actor)).data).toEqual({
      prospects: 0,
      calls: 0,
      activities: 0,
    });
    const db = new DatabaseSync(legacy, { readOnly: true });
    expect(
      db.prepare('SELECT count(*) AS count FROM prospect_activities').get()
        ?.count,
    ).toBe(1);
    db.close();
    expect(
      await storage.readExisting('legacy-prospect-data.json'),
    ).toHaveLength(1);
  });
  it('rolls back every target write on invalid legacy data without changing the source', async () => {
    const db = new DatabaseSync(legacy);
    db.exec("UPDATE prospect_calls SET callTime='invalid'");
    db.close();
    await expect(service.import(actor)).rejects.toThrow('appel');
    expect(await new ProspectsService(storage).findAll()).toEqual([]);
    expect(
      await storage.readExisting('legacy-prospect-imports.json'),
    ).toBeNull();
  });
});
