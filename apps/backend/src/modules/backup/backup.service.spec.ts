import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, rm, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DesktopStorage as StorageService } from '../../../../desktop/src/storage/desktop-storage.js';
import { BackupService } from './backup.service.js';
import { SettingsService } from '../settings/settings.service.js';

describe('Real local backup and restore', () => {
  let root: string;
  let storage: StorageService;
  let backups: BackupService;
  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'imofast-backup-'));
    vi.stubEnv('DATA_DIRECTORY', path.join(root, 'data'));
    vi.stubEnv('BACKUP_DIRECTORY', path.join(root, 'backups'));
    storage = new StorageService();
    await storage.onModuleInit();
    backups = new BackupService(storage);
  });
  afterEach(async () => {
    await storage.onModuleDestroy();
    vi.unstubAllEnvs();
    await rm(root, { recursive: true, force: true });
  });
  it('archives distinct tables and settings, restores them and saves the pre-restore state', async () => {
    const options = {
      filename: 'prospects.json',
      defaultData: [] as { id: string }[],
    };
    await storage.write(options, [{ id: 'original' }]);
    const settings = new SettingsService(storage);
    await settings.updateAppSettings({ companyName: 'Original company' });
    const created = await backups.createBackup();
    const name = created.data!.filename;
    expect(
      JSON.parse(
        await readFile(path.join(storage.getBackupDir(), name), 'utf8'),
      ).tables.settings.companyName,
    ).toBe('Original company');
    await storage.write(options, [{ id: 'new' }]);
    await settings.updateAppSettings({ companyName: 'Changed' });
    await backups.restoreBackup(name);
    expect(await storage.read(options)).toEqual([{ id: 'original' }]);
    expect((await settings.getAppSettings()).data?.companyName).toBe(
      'Original company',
    );
    expect((await backups.listBackups()).data).toHaveLength(2);
    const beforeRestore = (await backups.listBackups()).data!.find(
      (b) => b.filename !== name,
    )!;
    const snapshot = (await storage.readArchive(beforeRestore.filename)) as {
      tables: { prospects: unknown };
    };
    expect(snapshot.tables.prospects).toEqual([{ id: 'new' }]);
    const restarted = new StorageService();
    await restarted.onModuleInit();
    expect(await restarted.read(options)).toEqual([{ id: 'original' }]);
    await restarted.onModuleDestroy();
    await backups.deleteBackup(name);
    expect((await backups.listBackups()).data).toHaveLength(1);
  });
  it('backs up and restores a fresh installation without corrupting default settings', async () => {
    const created = await backups.createBackup();
    await backups.restoreBackup(created.data!.filename);
    expect(
      (await new SettingsService(storage).getAppSettings()).data?.appName,
    ).toBe('ImoFast CRM');
  });
  it('invalidates existing sessions and approval receipts when restoring accounts', async () => {
    const options = {
      filename: 'users.json',
      defaultData: [] as Record<string, unknown>[],
    };
    await storage.write(options, [
      {
        id: 'user-1',
        email: 'user@example.com',
        role: 'agent',
        passwordHash: 'hash',
        sessionVersion: 0,
      },
    ]);
    const backup = await backups.createBackup();
    await storage.write(options, [
      {
        id: 'user-1',
        email: 'user@example.com',
        role: 'agent',
        passwordHash: 'hash',
        sessionVersion: 3,
      },
    ]);
    await storage.write(
      { filename: 'approval-receipts.json', defaultData: [] },
      [{ id: 'receipt', userId: 'user-1' }],
    );
    await backups.restoreBackup(backup.data!.filename);
    expect((await storage.read(options))[0].sessionVersion).toBe(4);
    expect(await storage.readExisting('approval-receipts.json')).toEqual([]);
  });
  it('refuses corrupt, incomplete and future archives before changing any live data', async () => {
    const created = await backups.createBackup();
    const name = created.data!.filename;
    await storage.write({ filename: 'prospects.json', defaultData: [] }, [
      { id: 'keep-me' },
    ]);
    for (const content of [
      '{broken',
      JSON.stringify({ version: 2, tables: {} }),
      JSON.stringify({
        version: 1,
        createdAt: new Date().toISOString(),
        tables: {},
      }),
    ]) {
      await writeFile(path.join(storage.getBackupDir(), name), content);
      await expect(backups.restoreBackup(name)).rejects.toThrow();
      expect(
        await storage.read({ filename: 'prospects.json', defaultData: [] }),
      ).toEqual([{ id: 'keep-me' }]);
      expect((await backups.listBackups()).data).toHaveLength(1);
    }
    await expect(backups.restoreBackup('../outside.json')).rejects.toThrow(
      'invalide',
    );
    await expect(backups.restoreBackup('backup-missing.json')).rejects.toThrow(
      'non trouvée',
    );
  });
});
