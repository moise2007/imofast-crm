import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/configure-app.js';
import { StorageService } from '../../src/common/storage/storage.service.js';
import { DesktopRuntime } from '../../../desktop/src/runtime/desktop-runtime.js';
import {
  SessionStore,
  OFFLINE_MS,
} from '../../../desktop/src/auth/session-store.js';

if (
  !process.env.FIRESTORE_EMULATOR_HOST?.startsWith('127.0.0.1:') ||
  process.env.FIREBASE_PROJECT_ID !== 'demo-imofast-tests'
)
  throw new Error('Émulateur de test obligatoire');
let app: INestApplication,
  directory: string,
  client: DesktopRuntime,
  url: string;
let flow: typeof import('../../../frontend/src/services/desktop-client.service.js').desktopFlow;
const onlineFetch = globalThis.fetch;
beforeAll(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'imofast-desktop-flow-'));
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  app = module.createNestApplication();
  configureApp(app);
  await app.listen(0, '127.0.0.1');
  url = `${await app.getUrl()}/api`;
  client = new DesktopRuntime(directory);
  vi.stubEnv('VITE_API_URL', url);
  const bridge = new Proxy(
    {},
    {
      get:
        (_target, key) =>
        (...args: unknown[]) =>
          Promise.resolve((client as any)[key](...args)),
    },
  );
  vi.stubGlobal(
    'window',
    Object.assign(new EventTarget(), { desktop: { client: bridge } }),
  );
  flow = (
    await import('../../../frontend/src/services/desktop-client.service.js')
  ).desktopFlow;
});
afterAll(async () => {
  vi.stubGlobal('fetch', onlineFetch);
  await client?.close();
  await app?.close();
  if (directory) await rm(directory, { recursive: true, force: true });
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it('persists private sessions, requires PIN after refresh, works offline, synchronizes objectives and preserves conflicts', async () => {
  const registration = await flow.register({
    email: 'desktop-flow@example.test',
    profileName: 'Desktop Test',
    password: 'desktop-test-password',
    superAdminCode: process.env.SUPER_ADMIN_CODE,
  });
  expect(registration.session?.authenticated).toBe(true);
  expect(JSON.stringify(registration)).not.toContain('refreshToken');
  await expect(flow.request({ path: 'prospects' })).rejects.toThrow(
    'Déverrouillez',
  );
  await flow.unlock('123456', true);
  await flow.sync();
  const { applyDesktopSession } =
    await import('../../../frontend/src/services/auth.service.js');
  const { useSession } =
    await import('../../../frontend/src/store/auth.store.js');
  const { apiFetch } =
    await import('../../../frontend/src/hooks/useFetchStore.js');
  applyDesktopSession(await client.info());
  const sessionToken = useSession.getState().token;
  for (const route of ['prospects', 'weekly-plans', 'prospects'])
    await apiFetch({ path: route });
  expect(useSession.getState()).toMatchObject({
    token: sessionToken,
    unlocked: true,
    ready: true,
  });
  expect(await flow.approval()).toMatchObject({ unlocked: true });
  expect(useSession.getState().unlocked).toBe(true);

  const created = (await flow.request({
    path: 'prospects',
    method: 'POST',
    body: {
      type: 'landlord',
      firstName: 'Local',
      lastName: 'Firebase',
      phone: '+237699112233',
      country: 'Cameroun',
    },
  })) as { data: { id: string } };
  // Wait for a possible background sync before explicitly checking its result.
  await flow.sync();
  await flow.sync();
  expect(client.syncStatus()).toMatchObject({
    pending: 0,
    conflicts: [],
    error: '',
  });
  const storage = app.get(StorageService);
  const rows = await storage.read({
    filename: 'prospects.json',
    defaultData: [] as { id: string; notes: string }[],
  });
  expect(rows.some((p) => p.id === created.data.id)).toBe(true);
  const pin = new SessionStore(path.join(directory, 'identity'));
  const saved = pin.get()!;
  pin.close();
  expect(saved.refreshToken).toBeTruthy();
  expect(saved.pinHash).not.toBe('123456');
  const disk = await readFile(
    path.join(directory, 'identity', 'sessions.sqlite'),
  );
  expect(disk.includes(Buffer.from(saved.refreshToken))).toBe(false);
  await client.close();
  client = new DesktopRuntime(directory);
  expect(await flow.bootstrap()).toMatchObject({
    authenticated: true,
    unlocked: false,
    pinMode: 'verify',
    online: true,
  });
  await expect(flow.unlock('000000')).rejects.toThrow('incorrect');
  await flow.unlock('123456');
  await flow.sync();
  // Use a real unavailable network while SQLite remains available.
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Offline')));
  await client.close();
  client = new DesktopRuntime(directory);
  expect(await flow.bootstrap()).toMatchObject({
    authenticated: true,
    unlocked: false,
    online: false,
  });
  await flow.unlock('123456');
  const monday = new Date();
  monday.setUTCDate(monday.getUTCDate() + ((8 - monday.getUTCDay()) % 7 || 7));
  const week = monday.toISOString().slice(0, 10);
  await flow.request({
    path: 'weekly-plans',
    method: 'POST',
    body: {
      startDate: week,
      objectives: [
        { category: 'appels', target: 100 },
        { category: 'prospects', target: 20 },
      ],
    },
  });
  await flow.request({
    path: `prospects/${created.data.id}`,
    method: 'PATCH',
    body: { notes: 'Modification hors ligne' },
  });
  await flow.sync();
  expect(client.syncStatus().pending).toBe(2);
  await client.close();
  client = new DesktopRuntime(directory);
  await flow.bootstrap();
  await flow.unlock('123456');
  expect(
    ((await flow.request({ path: 'weekly-plans' })) as { data: unknown[] })
      .data,
  ).toHaveLength(1);
  expect(client.syncStatus().pending).toBe(2);
  await storage.transaction(async () => {
    const data = await storage.read({
      filename: 'prospects.json',
      defaultData: rows,
    });
    data.find((p) => p.id === created.data.id)!.notes = 'Autre poste';
    await storage.write(
      { filename: 'prospects.json', defaultData: rows },
      data,
    );
  });
  vi.stubGlobal('fetch', onlineFetch);
  await flow.sync();
  await flow.sync();
  expect(client.syncStatus().conflicts).toHaveLength(1);
  const plans = await storage.read({
    filename: 'weekly-plans.json',
    defaultData: [] as { startDate: string }[],
  });
  expect(plans.some((p) => p.startDate === week)).toBe(true);
  const local = (
    (await flow.request({ path: `prospects/${created.data.id}` })) as {
      data: { notes: string };
    }
  ).data;
  expect(local.notes).toBe('Modification hors ligne');
  await flow.retryConflict(client.syncStatus().conflicts[0].id);
  expect(client.syncStatus()).toMatchObject({
    pending: 0,
    conflicts: [],
    error: '',
  });
  expect(
    (
      await storage.read({ filename: 'prospects.json', defaultData: rows })
    ).find((p) => p.id === created.data.id)!.notes,
  ).toBe('Modification hors ligne');
  // Read the same locked local session with an expired lease; offline access is refused.
  await client.close();
  const identity = new SessionStore(path.join(directory, 'identity'));
  const old = identity.get()!;
  old.lastOnlineAt = Date.now() - OFFLINE_MS - 1;
  identity.save(old);
  identity.close();
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Offline')));
  client = new DesktopRuntime(directory);
  expect((await flow.bootstrap()).authenticated).toBe(false);
  await expect(flow.unlock('123456')).rejects.toThrow('Connexion requise');
}, 45000);
