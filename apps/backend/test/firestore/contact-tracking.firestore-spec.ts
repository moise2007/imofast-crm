import { DatabaseSync } from 'node:sqlite';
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
  throw new Error('Émulateur local de test obligatoire');
let app: INestApplication,
  cloud: StorageService,
  router: DomainRouter,
  local: DesktopStorage,
  cached: LocalRouter,
  directory: string,
  sync: SyncService;
let actor: { userId: string; username: string; role: string },
  other: typeof actor,
  pid: string,
  otherPid: string,
  week: string;
const request = (method: string, url: string, body?: unknown, who = actor) =>
  router.handle(method, url, body, who) as Promise<any>;
async function pull() {
  const snapshot = (await sync.snapshot(actor)).data;
  for (const [filename, data] of Object.entries(snapshot.tables))
    await local.write({ filename, defaultData: null as unknown }, data);
}
async function mutate(method: string, url: string, body: unknown) {
  const command: DomainCommand = {
    id: randomUUID(),
    method,
    path: url,
    body,
    userId: actor.userId,
    timestamp: new Date().toISOString(),
    ids: [],
    bases: [],
  };
  const result = await runOperation(command, () =>
    local.transaction(() => cached.handle(method, url, body, actor)),
  );
  return {
    result: result as any,
    command: local.outbox().find((r) => r.id === command.id)!.command,
  };
}
async function upload(command: DomainCommand) {
  return sync.command(
    {
      ...command,
      bases: command.bases.map((b) => ({
        ...b,
        before: createHash('sha256').update(stable(b.before)).digest('hex'),
      })),
    },
    actor,
  );
}
beforeAll(async () => {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  app = module.createNestApplication();
  await app.init();
  cloud = app.get(StorageService);
  router = new DomainRouter(cloud);
  sync = new SyncService(cloud);
  const users = app.get(UsersService);
  const actors = [];
  for (const name of ['one', 'two']) {
    const user = (
      await users.create({
        firstName: `Suivi ${name}`,
        lastName: 'Agent',
        email: `tracking-${name}@example.test`,
        username: `tracking-${name}`,
        phone: name === 'one' ? '+237690303010' : '+237690303011',
        password: 'tracking-test-password',
        accessCode: '123456',
        role: UserRole.AGENT,
        status: UserStatus.ACTIVE,
      })
    ).data!;
    actors.push({
      userId: user.id,
      username: `Suivi ${name} Agent`,
      role: 'agent',
    });
  }
  [actor, other] = actors;
  pid = (
    await request('POST', 'prospects', {
      firstName: 'Contact',
      lastName: 'Suivi',
      phone: '+237690303020',
      country: 'Cameroun',
      type: 'landlord',
    })
  ).data.id;
  otherPid = (
    await request(
      'POST',
      'prospects',
      {
        firstName: 'Contact',
        lastName: 'Privé',
        phone: '+237690303021',
        country: 'Cameroun',
        type: 'agency',
      },
      other,
    )
  ).data.id;
  const monday = new Date();
  monday.setUTCDate(monday.getUTCDate() + ((8 - monday.getUTCDay()) % 7 || 7));
  week = monday.toISOString().slice(0, 10);
  directory = await mkdtemp(path.join(tmpdir(), 'imofast-contact-tracking-'));
  local = new DesktopStorage(directory);
  await local.onModuleInit();
  cached = new LocalRouter(local);
});
afterAll(async () => {
  await local?.onModuleDestroy();
  await app?.close();
  if (directory) await rm(directory, { recursive: true, force: true });
});
it('records a scheduled call offline, keeps no-answer truthful, creates a real callback and synchronizes each report exactly once', async () => {
  const scheduled = (
    await request('POST', 'calendar', {
      prospectId: pid,
      type: 'call',
      title: 'Contact prévu',
      date: week,
      time: '09:00',
      duration: 15,
    })
  ).data;
  await pull();
  const body = {
    prospectId: pid,
    date: week,
    time: '09:00',
    duration: 0,
    subject: 'Tentative de contact',
    summary: 'Aucune réponse',
    result: 'positive',
    outcome: 'no_answer',
    direction: 'outgoing',
    oldProspectStatus: 'closed',
    newProspectStatus: 'closed',
    importantInfo: '',
    followupActivityId: scheduled.id,
    nextContactAt: `${week}T10:15:00`,
    nextAction: 'Rappeler le contact',
  };
  const first = await mutate('POST', 'calls', body);
  expect(local.outbox()).toHaveLength(1);
  expect(first.result.data).toMatchObject({
    outcome: 'no_answer',
    result: 'neutral',
    oldProspectStatus: 'new',
    newProspectStatus: 'new',
    direction: 'outgoing',
  });
  await upload(first.command);
  await upload(first.command);
  local.acknowledge(first.command.id);
  let tracking = (await request('GET', 'calls/tracking?limit=100')).data;
  expect(
    tracking.records.filter((r: any) => r.prospectId === pid),
  ).toHaveLength(1);
  expect(tracking.pending).toHaveLength(1);
  expect(tracking.pending[0]).toMatchObject({
    startTime: '10:15',
    prospectId: pid,
  });
  expect(await router.calendar.findById(scheduled.id)).toMatchObject({
    status: 'completed',
    callId: first.result.data.id,
  });
  await expect(request('POST', 'calls', body)).rejects.toThrow(
    'déjà un compte rendu',
  );
  const second = await mutate('POST', 'calls', {
    ...body,
    time: '10:15',
    duration: 180,
    summary: 'Intéressé par une présentation',
    outcome: 'interested',
    followupActivityId: tracking.pending[0].id,
    nextContactAt: undefined,
    nextAction: undefined,
  });
  await upload(second.command);
  local.acknowledge(second.command.id);
  tracking = (await request('GET', 'calls/tracking?limit=100')).data;
  expect(tracking.pending).toHaveLength(0);
  expect(tracking.records).toHaveLength(2);
  const correction = await mutate('PATCH', `calls/${first.result.data.id}`, {
    outcome: 'neutral',
    summary: 'Compte rendu corrigé',
    expectedUpdatedAt: tracking.records.find(
      (r: any) => r.id === first.result.data.id,
    ).updatedAt,
  });
  await upload(correction.command);
  local.acknowledge(correction.command.id);
  expect(
    (await request('GET', `calls/${first.result.data.id}`)).data,
  ).toMatchObject({
    date: week,
    time: '09:00',
    duration: 0,
    outcome: 'neutral',
    summary: 'Compte rendu corrigé',
    prospectId: pid,
  });

  expect((await request('GET', `prospects/${pid}`)).data).toMatchObject({
    status: 'in_progress',
    nextContactAt: null,
  });
  expect(
    (await request('GET', 'calls/tracking?limit=100', undefined, other)).data
      .records,
  ).toHaveLength(0);
  await expect(
    request('POST', 'calls', { ...body, outcome: null }),
  ).rejects.toThrow();
});
it('keeps appointment statuses, reports and calendar aligned; preserves an offline rescheduling conflict and safely restores the online version', async () => {
  const created = (
    await request('POST', 'appointments', {
      prospectId: pid,
      title: 'Présentation',
      date: week,
      time: '11:00',
      duration: 30,
      type: 'physical',
      location: 'Bastos',
      objective: 'Présenter ImoFast',
      additionalInfo: 'Préparer une démonstration',
    })
  ).data;
  const hidden = (
    await request(
      'POST',
      'appointments',
      {
        prospectId: otherPid,
        date: week,
        time: '11:00',
        duration: 30,
        type: 'phone',
        location: '',
        objective: 'Échange privé',
      },
      other,
    )
  ).data;
  expect(
    (await request('GET', 'appointments?limit=100')).data.map((a: any) => a.id),
  ).not.toContain(hidden.id);
  await expect(
    request('GET', `appointments/${created.id}`, undefined, other),
  ).rejects.toThrow();
  await pull();
  const confirmation = await mutate(
    'PATCH',
    `appointments/${created.id}/status`,
    { status: 'confirmed', expectedUpdatedAt: created.updatedAt },
  );
  await upload(confirmation.command);
  local.acknowledge(confirmation.command.id);
  const event = (await router.calendar.findAll()).find(
    (e) => e.appointmentId === created.id,
  )!;
  expect(event.status).toBe('confirmed');
  const confirmed = (await request('GET', `appointments/${created.id}`)).data;
  const busyPid = (
    await request('POST', 'prospects', {
      firstName: 'Occupation',
      lastName: 'Créneau',
      phone: '+237690303022',
      country: 'Cameroun',
      type: 'landlord',
    })
  ).data.id;
  await request('POST', 'appointments', {
    prospectId: busyPid,
    date: week,
    time: '12:00',
    duration: 30,
    type: 'phone',
    location: '',
    objective: 'Autre rendez-vous',
  });
  const draft = await mutate('PATCH', `appointments/${created.id}`, {
    time: '12:00',
    expectedUpdatedAt: confirmed.updatedAt,
  });
  await expect(upload(draft.command)).rejects.toThrow('occupé');
  local.conflict(draft.command.id, 'Créneau occupé en ligne');
  expect(
    (await request('GET', `appointments/${created.id}`)).data,
  ).toMatchObject({ time: '11:00', status: 'confirmed' });
  expect(
    (
      (await cached.handle(
        'GET',
        `appointments/${created.id}`,
        undefined,
        actor,
      )) as any
    ).data.time,
  ).toBe('12:00');
  await local.discardConflict(draft.command.id);
  const audit = new DatabaseSync(path.join(directory, 'imofast.sqlite'), {
    readOnly: true,
  });
  expect(
    audit
      .prepare('SELECT count(*) AS total FROM sync_abandoned WHERE id=?')
      .get(draft.command.id)?.total,
  ).toBe(1);
  audit.close();
  await pull();
  expect(local.outbox()).toHaveLength(0);
  expect(
    (
      (await cached.handle(
        'GET',
        `appointments/${created.id}`,
        undefined,
        actor,
      )) as any
    ).data.time,
  ).toBe('11:00');
  const completion = await mutate('PATCH', `appointments/${created.id}`, {
    report: 'Présentation effectuée. Démonstration acceptée.',
    status: 'completed',
  });
  await upload(completion.command);
  local.acknowledge(completion.command.id);
  expect(
    (await request('GET', `appointments/${created.id}`)).data,
  ).toMatchObject({
    status: 'completed',
    report: 'Présentation effectuée. Démonstration acceptée.',
  });
  expect((await router.calendar.findById(event.id))!.status).toBe('completed');
  await expect(
    request('DELETE', `appointments/${created.id}`),
  ).rejects.toThrow();
  await expect(
    request('PATCH', `appointments/${created.id}`, {
      report: 'Brouillon périmé',
      expectedUpdatedAt: created.updatedAt,
    }),
  ).rejects.toThrow('changé');
});
