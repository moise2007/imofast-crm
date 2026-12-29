import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, readFile, writeFile, rm, readdir, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DesktopStorage as StorageService } from '../../../../desktop/src/storage/desktop-storage.js';
import { ProspectsService } from '../../modules/prospects/prospects.service.js';
import { CallsService } from '../../modules/calls/calls.service.js';
import { ProspectType, ProspectStatus, CallResult } from '../../shared/enums/index.js';

describe('Persistent transactional JSON storage', () => {
  let root: string;
  let storage: StorageService;
  const options = { filename: 'records.json', defaultData: [] as number[], validate: (v: unknown): v is number[] => Array.isArray(v) && v.every(n => typeof n === 'number') };
  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'imofast-storage-'));
    vi.stubEnv('STORAGE_DRIVER', 'json');
    vi.stubEnv('DATA_DIRECTORY', path.join(root, 'data'));
    vi.stubEnv('BACKUP_DIRECTORY', path.join(root, 'backups'));
    storage = new StorageService(); await storage.onModuleInit();
  });
  afterEach(async () => { await storage.onModuleDestroy(); vi.unstubAllEnvs(); await rm(root, { recursive: true, force: true }); });
  it('keeps concurrent read-modify-write operations and persists across restart', async () => {
    await Promise.all(Array.from({ length: 25 }, (_, i) => storage.transaction(async () => {
      const rows = await storage.read(options); rows.push(i); await storage.write(options, rows);
    })));
    const restarted = new StorageService(); await restarted.onModuleInit();
    expect(await restarted.read(options)).toEqual(Array.from({ length: 25 }, (_, i) => i));
    expect((await readdir(storage.getDataDir())).filter(f => f.endsWith('.tmp'))).toEqual([]);
  });
  it('rolls back staged writes when business logic fails', async () => {
    await storage.write(options, [1]);
    await expect(storage.transaction(async () => {
      await storage.write(options, [2]);
      await storage.write({ ...options, filename: 'other.json' }, [3]);
      throw new Error('business failure');
    })).rejects.toThrow('business failure');
    expect(await storage.read(options)).toEqual([1]);
    expect(await storage.read({ ...options, filename: 'other.json' })).toEqual([]);
  });
  it('rejects invalid writes and unsafe paths without damaging existing content', async () => {
    await storage.write(options, [1]);
    await expect(storage.write(options, ['invalid'] as unknown as number[])).rejects.toThrow('Structure invalide');
    await expect(storage.read({ ...options, filename: '../outside.json' })).rejects.toThrow('non autorisé');
    await expect(storage.deleteBackup('../outside.json')).rejects.toThrow('non autorisé');
    expect(await storage.read(options)).toEqual([1]);
  });
  it('recovers corrupt files from a validated backup and preserves corrupt evidence', async () => {
    await storage.write(options, [1]); await storage.write(options, [2]);
    await writeFile(path.join(storage.getDataDir(), options.filename), '{broken');
    expect(await storage.read(options)).toEqual([1]);
    expect((await readdir(storage.getBackupDir())).some(f => f.endsWith('.corrupt'))).toBe(true);
    expect(JSON.parse(await readFile(path.join(storage.getBackupDir(), 'records.json.backup'), 'utf8'))).toEqual([1]);
  });
  it('does not silently return defaults when both copies are corrupt', async () => {
    await writeFile(path.join(storage.getDataDir(), options.filename), '{broken');
    await expect(storage.read(options)).rejects.toThrow('corrompues');
    expect(await readFile(path.join(storage.getDataDir(), options.filename), 'utf8')).toBe('{broken');
  });
  it('finishes an interrupted multi-file commit on restart', async () => {
    await storage.write(options, [1]);
    await writeFile(path.join(storage.getDataDir(), 'transaction-journal.json'), JSON.stringify({ version: 1, writes: [
      { filename: 'records.json', content: '[2]' }, { filename: 'other.json', content: '[3]' },
    ] }));
    const restarted = new StorageService(); await restarted.onModuleInit();
    expect(await restarted.read(options)).toEqual([2]);
    expect(await restarted.read({ ...options, filename: 'other.json' })).toEqual([3]);
    expect(await readdir(storage.getDataDir())).not.toContain('transaction-journal.json');
  });
  it('does not erase a table when its primary path cannot be replaced', async () => {
    await mkdir(path.join(storage.getDataDir(), options.filename));
    await expect(storage.write(options, [1])).rejects.toThrow('non régulier');
    await storage.write({ ...options, filename: 'healthy.json' }, [2]);
    expect(await storage.read({ ...options, filename: 'healthy.json' })).toEqual([2]);
  });
  it('preserves all concurrent prospects and calls with nested prospect updates', async () => {
    const prospects = new ProspectsService(storage);
    const created = await Promise.all(Array.from({ length: 8 }, (_, i) => prospects.create({
      type: ProspectType.LANDLORD, firstName: `Prospect ${i}`, lastName: 'Test', phone: `+3361234567${i}`, neighborhood: 'Centre', address: 'Rue de test',
    }, 'agent', 'Agent')));
    expect((await prospects.findAll()).length).toBe(8);
    const calls = new CallsService(storage, prospects);
    await Promise.all(Array.from({ length: 5 }, () => calls.create({
      prospectId: created[0].data!.id, date: '2026-12-11', time: '10:00', duration: 5,
      subject: 'Suivi', summary: 'Résumé', result: CallResult.POSITIVE,
      oldProspectStatus: ProspectStatus.NEW, newProspectStatus: ProspectStatus.IN_PROGRESS, importantInfo: 'À rappeler',
    }, 'agent')));
    expect((await calls.findAll()).length).toBe(5);
    expect((await prospects.findById(created[0].data!.id))?.lastContactAt).toBe('2026-12-11');
  });
});
