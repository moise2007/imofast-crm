import { beforeAll, afterAll, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { AppModule } from '../../src/app.module.js';
import { StorageService } from '../../src/common/storage/storage.service.js';
import { DomainRouter } from '../../src/shared/domain/router.js';
import { SyncService } from '../../src/modules/sync/sync.service.js';
import { UsersService } from '../../src/modules/users/users.service.js';
import { UserRole, UserStatus } from '../../src/shared/enums/index.js';
import { DesktopStorage } from '../../../desktop/src/storage/desktop-storage.js';
import {
  DomainRouter as LocalRouter,
  runOperation,
  stable,
  type DomainCommand,
} from '../../../../packages/domain/index.js';
if (
  !process.env.FIRESTORE_EMULATOR_HOST?.startsWith('127.0.0.1:') ||
  process.env.FIREBASE_PROJECT_ID !== 'demo-imofast-tests'
)
  throw new Error('Émulateur de test obligatoire');
let app: INestApplication,
  cloud: StorageService,
  directory: string,
  local: DesktopStorage,
  router: DomainRouter,
  cached: LocalRouter;
let actor: { userId: string; username: string; role: string },
  rules: Record<string, unknown>;
const request = (method: string, url: string, body?: unknown) =>
  router.handle(method, url, body, actor) as Promise<any>;
const myEvents = async () =>
  (await router.calendar.findAll()).filter((e) => e.userId === actor.userId);
beforeAll(async () => {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  app = module.createNestApplication();
  await app.init();
  cloud = app.get(StorageService);
  router = new DomainRouter(cloud);
  const user = (
    await app.get(UsersService).create({
      firstName: 'Planning',
      lastName: 'Agent',
      email: 'planning-agent@example.test',
      username: 'planning-agent',
      password: 'planning-test-password',
      accessCode: '123456',
      phone: '+237690101010',
      role: UserRole.AGENT,
      status: UserStatus.ACTIVE,
    })
  ).data!;
  actor = { userId: user.id, username: 'Planning Agent', role: 'agent' };
  const contacts = [];
  for (let i = 0; i < 6; i++)
    contacts.push(
      (
        await request('POST', 'prospects', {
          firstName: `Prospect ${i}`,
          lastName: 'Planning',
          phone: `+23769010102${i}`,
          country: 'Cameroun',
          type: 'landlord',
          status: i < 2 ? 'in_progress' : 'new',
          priority: i === 0 ? 'urgent' : 'medium',
        })
      ).data,
    );
  const monday = new Date();
  monday.setUTCDate(monday.getUTCDate() + ((8 - monday.getUTCDay()) % 7 || 7));
  const week = monday.toISOString().slice(0, 10);
  const plan = (
    await request('POST', 'weekly-plans', {
      startDate: week,
      objectives: [
        { category: 'appels', target: 3 },
        { category: 'relances', target: 1 },
        { category: 'rendezvous', target: 1 },
      ],
    })
  ).data;
  await request('POST', 'calendar', {
    prospectId: contacts[5].id,
    type: 'call',
    title: 'Déjà réservé',
    date: week,
    time: '09:00',
    duration: 60,
  });
  rules = {
    planId: plan.id,
    workStart: '09:00',
    workEnd: '12:00',
    breakStart: '10:00',
    breakEnd: '10:30',
    days: [1, 2],
    callDuration: 15,
    appointmentDuration: 30,
    dailyLimit: 2,
    timeZone: 'Africa/Douala',
  };
  directory = await mkdtemp(path.join(tmpdir(), 'imofast-planning-cache-'));
  local = new DesktopStorage(directory);
  await local.onModuleInit();
  cached = new LocalRouter(local);
  const snapshot = (await new SyncService(cloud).snapshot(actor)).data;
  for (const [filename, data] of Object.entries(snapshot.tables))
    await local.write({ filename, defaultData: null as unknown }, data);
});
afterAll(async () => {
  await local?.onModuleDestroy();
  await app?.close();
  if (directory) await rm(directory, { recursive: true, force: true });
});
it('previews without writes, respects quotas and occupied hours, then replays the same durable SQLite command in Firebase exactly once', async () => {
  const before = (await myEvents()).length;
  const preview = (
    (await cached.handle(
      'POST',
      'calendar/automatic/preview',
      rules,
      actor,
    )) as any
  ).data;
  expect((await myEvents()).length).toBe(before);
  expect(local.outbox()).toHaveLength(0);
  expect(preview.items).toHaveLength(3);
  expect(preview.items.filter((i: any) => i.type === 'call')).toHaveLength(2);
  expect(preview.remaining).toEqual({ call: 0, appointment: 0 });
  expect(preview.remainingFollowups).toBe(0);
  expect(new Set(preview.items.map((i: any) => i.prospectId)).size).toBe(3);
  for (const item of preview.items) {
    expect(item.time < '10:00' || item.time >= '10:30').toBe(true);
    if (item.date === preview.week.startDate)
      expect(item.time >= '10:30').toBe(true);
  }
  const command: DomainCommand = {
    id: randomUUID(),
    method: 'POST',
    path: 'calendar/automatic/apply',
    body: { ...rules, items: preview.items },
    userId: actor.userId,
    timestamp: new Date().toISOString(),
    ids: [],
    bases: [],
  };
  await runOperation(command, () =>
    local.transaction(() =>
      cached.handle(command.method, command.path, command.body, actor),
    ),
  );
  expect(local.outbox()).toHaveLength(1);
  const queued = local.outbox()[0].command;
  const upload = {
    ...queued,
    bases: queued.bases.map((b) => ({
      ...b,
      before: createHash('sha256').update(stable(b.before)).digest('hex'),
    })),
  };
  const sync = new SyncService(cloud);
  await sync.command(upload, actor);
  await sync.command(upload, actor);
  const events = await myEvents();
  expect(events).toHaveLength(before + 3);
  expect(
    (await router.appointments.findAll()).filter(
      (a) => a.userId === actor.userId,
    ),
  ).toHaveLength(1);
  expect(events.filter((e) => e.automaticPlanId === rules.planId)).toHaveLength(
    3,
  );
  expect(
    (await request('POST', 'calendar/automatic/preview', rules)).data.items,
  ).toEqual([]);
  expect(
    (
      await request(
        'GET',
        `calendar?dateFrom=${preview.week.startDate}&dateTo=${preview.week.endDate}`,
      )
    ).data,
  ).toHaveLength(before + 3);
  local.acknowledge(queued.id);
  const plannedCall = events.find(
    (e) => e.automaticPlanId && e.type === 'call',
  )!;
  const logged = await request('POST', 'calls', {
    prospectId: plannedCall.prospectId,
    date: plannedCall.startDate,
    time: plannedCall.startTime,
    duration: 60,
    subject: 'Suivi effectué',
    summary: 'Compte rendu réel',
    result: 'positive',
    oldProspectStatus: 'new',
    newProspectStatus: 'in_progress',
    importantInfo: '',
  });
  expect(await router.calendar.findById(plannedCall.id)).toMatchObject({
    status: 'completed',
    callId: logged.data.id,
  });
  expect(
    (await request('POST', 'calendar/automatic/preview', rules)).data.items,
  ).toEqual([]);
});
it('rejects stale proposals atomically and protects another agent’s calendar', async () => {
  const call = (await myEvents()).find(
    (e) => e.automaticPlanId && e.type === 'call' && e.status === 'scheduled',
  )!;
  await request('PATCH', `calendar/${call.id}/status`, { status: 'cancelled' });
  const preview = (await request('POST', 'calendar/automatic/preview', rules))
    .data;
  expect(preview.items.length).toBeGreaterThan(0);
  const slot = preview.items[0];
  await request('POST', 'calendar', {
    prospectId: call.prospectId,
    type: 'other',
    title: 'Réservation concurrente',
    date: slot.date,
    time: slot.time,
    duration: slot.duration,
  });
  const before = (await myEvents()).length;
  await expect(
    request('POST', 'calendar/automatic/apply', {
      ...rules,
      items: preview.items,
    }),
  ).rejects.toThrow('proposition a changé');
  expect((await myEvents()).length).toBe(before);
  await expect(
    request('PATCH', `calendar/${call.id}`, {
      prospectId: call.prospectId,
      type: 'call',
      title: 'Ancien brouillon',
      date: call.startDate,
      time: call.startTime,
      duration: 15,
      expectedUpdatedAt: '2000-01-01T00:00:00.000Z',
    }),
  ).rejects.toThrow('activité a changé');
  await expect(
    request('GET', 'calendar?dateFrom=2026-02-31&dateTo=2026-03-10'),
  ).rejects.toThrow('Période');
  const stranger = {
    userId: randomUUID(),
    username: 'Autre agent',
    role: 'agent',
  };
  await expect(
    router.handle(
      'PATCH',
      `calendar/${call.id}/status`,
      { status: 'completed' },
      stranger,
    ),
  ).rejects.toThrow();
  await expect(
    router.handle('POST', 'calendar/automatic/preview', rules, stranger),
  ).rejects.toThrow('personnelle');
});
