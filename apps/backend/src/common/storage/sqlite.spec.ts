import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DesktopStorage as StorageService } from '../../../../desktop/src/storage/desktop-storage.js';

describe('SQLite storage uses the same validation and transactions', () => {
  let root: string;
  const opened: StorageService[] = [];
  const options = {
    filename: 'records.json',
    defaultData: [] as number[],
    validate: (v: unknown): v is number[] =>
      Array.isArray(v) && v.every((n) => typeof n === 'number'),
  };
  async function open() {
    const s = new StorageService();
    await s.onModuleInit();
    opened.push(s);
    return s;
  }
  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'imofast-sqlite-'));
    vi.stubEnv('STORAGE_DRIVER', 'sqlite');
    vi.stubEnv('DATA_DIRECTORY', path.join(root, 'data'));
    vi.stubEnv('BACKUP_DIRECTORY', path.join(root, 'backups'));
  });
  afterEach(async () => {
    for (const s of opened.splice(0)) await s.onModuleDestroy();
    vi.unstubAllEnvs();
    await rm(root, { recursive: true, force: true });
  });
  it('imports legacy JSON once, retains original and survives restart', async () => {
    await mkdir(path.join(root, 'data'));
    const legacy = path.join(root, 'data', 'records.json');
    await writeFile(legacy, '[1]');
    const s = await open();
    expect(await s.read(options)).toEqual([1]);
    await s.write(options, [2]);
    expect(await readFile(legacy, 'utf8')).toBe('[1]');
    expect(await (await open()).read(options)).toEqual([2]);
  });
  it('rolls back all tables, rejects invalid writes and serializes concurrent changes', async () => {
    const s = await open();
    await expect(
      s.transaction(async () => {
        await s.write(options, [1]);
        throw new Error('failure');
      }),
    ).rejects.toThrow();
    expect(await s.read(options)).toEqual([]);
    await expect(
      s.write(options, ['bad'] as unknown as number[]),
    ).rejects.toThrow('Structure invalide');
    await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        s.transaction(async () => {
          const rows = await s.read(options);
          await s.write(options, [...rows, i]);
        }),
      ),
    );
    expect(await s.read(options)).toHaveLength(20);
    expect(await s.readExisting('records.json')).toHaveLength(20);
  });
});
