import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
const fake = vi.hoisted(() => ({
  rows: new Map<string, unknown>(),
  writesStarted: false,
  terminated: 0,
  deleted: 0,
  offline: false,
}));
vi.mock('firebase-admin/app', () => ({
  applicationDefault: () => ({}),
  cert: () => ({}),
  deleteApp: async () => {
    fake.deleted++;
  },
  initializeApp: () => ({}),
}));
vi.mock('firebase-admin/firestore', () => {
  function reference(path: string): {
    path: string;
    collection: (name: string) => {
      doc: (id: string) => ReturnType<typeof reference>;
    };
  } {
    return {
      path,
      collection: (name) => ({
        doc: (id) => reference(`${path}/${name}/${id}`),
      }),
    };
  }
  const get = async (r: ReturnType<typeof reference>) => {
    if (fake.writesStarted) throw new Error('Read after write');
    const row = fake.rows.get(r.path) as Record<string, unknown> | undefined;
    return { exists: !!row, get: (field: string) => row?.[field] };
  };
  return {
    getFirestore: () => ({
      getAll: async () => {
        if (fake.offline) throw new Error('Unavailable');
        return [];
      },
      terminate: async () => {
        fake.terminated++;
      },
      collection: (name: string) => ({
        doc: (id: string) => reference(`${name}/${id}`),
      }),
      runTransaction: async (action: (tx: unknown) => Promise<unknown>) => {
        fake.writesStarted = false;
        const changes = new Map<string, unknown>();
        const result = await action({
          get,
          getAll: (...refs: ReturnType<typeof reference>[]) =>
            Promise.all(refs.map(get)),
          set: (r: ReturnType<typeof reference>, value: unknown) => {
            fake.writesStarted = true;
            changes.set(r.path, value);
          },
          delete: (r: ReturnType<typeof reference>) => {
            fake.writesStarted = true;
            changes.set(r.path, null);
          },
        });
        for (const [key, value] of changes)
          if (value === null) fake.rows.delete(key);
          else fake.rows.set(key, value);
        return result;
      },
    }),
  };
});
import { FirebaseStore } from './firebase.store.js';
describe('Firestore transaction adapter', () => {
  afterEach(() => vi.unstubAllEnvs());
  beforeEach(() => {
    fake.rows.clear();
    vi.stubEnv('FIREBASE_PROJECT_ID', 'demo-imofast');
    fake.terminated = 0;
    fake.deleted = 0;
    fake.offline = false;
  });
  it('stores large Unicode datasets in chunks and reads every document before writing', async () => {
    const store = new FirebaseStore();
    const content = JSON.stringify(['é'.repeat(500000)]);
    await store.run(async () => {
      await store.commit(
        new Map([
          ['prospects.json', content],
          ['calls.json', '[]'],
        ]),
      );
    });
    expect(fake.rows.size).toBeGreaterThan(4);
    expect(await store.run(() => store.read('prospects.json'))).toBe(content);
    await store.run(() => store.commit(new Map([['prospects.json', '[1]']])));
    expect(await store.run(() => store.read('prospects.json'))).toBe('[1]');
    expect(fake.rows.has('imofast_datasets/prospects.json/chunks/2')).toBe(
      false,
    );
  });
  it('rejects a truncated dataset instead of returning empty data', async () => {
    fake.rows.set('imofast_datasets/prospects.json', { version: 1, chunks: 1 });
    const store = new FirebaseStore();
    await expect(store.run(() => store.read('prospects.json'))).rejects.toThrow(
      'incomplètes',
    );
  });
  it('checks the real transport without writing and closes its SDK resources exactly once', async () => {
    const store = new FirebaseStore();
    await store.checkConnection();
    expect(fake.rows.size).toBe(0);
    fake.offline = true;
    await expect(store.checkConnection()).rejects.toThrow('Unavailable');
    await store.close();
    await store.close();
    expect(fake.terminated).toBe(1);
    expect(fake.deleted).toBe(1);
  });
  it('rejects oversized commits before writing any document', async () => {
    const store = new FirebaseStore();
    await expect(
      store.run(() =>
        store.commit(
          new Map([['prospects.json', 'x'.repeat(7 * 1024 * 1024)]]),
        ),
      ),
    ).rejects.toThrow('volumineuse');
    expect(fake.rows.size).toBe(0);
  });
});
