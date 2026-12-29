import { DesktopStorage } from '../../desktop/src/storage/desktop-storage.js';
import { StorageService } from '../src/common/storage/storage.service.js';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { UsersService } from '../src/modules/users/users.service.js';
import { UserRole, UserStatus } from '../src/shared/enums/index.js';
import { AuthMailService } from '../src/modules/auth/registration.service.js';

describe('Prospect HTTP workflow, permissions and follow-up persistence', () => {
  let app: INestApplication, directory: string;
  let agentToken: string,
    otherToken: string,
    managerToken: string,
    otherId: string;
  let prospectId: string;
  beforeAll(async () => {
    directory = await mkdtemp(path.join(tmpdir(), 'imofast-prospect-http-'));
    process.env.DATA_DIRECTORY = path.join(directory, 'data');
    process.env.BACKUP_DIRECTORY = path.join(directory, 'backups');
    process.env.STORAGE_DRIVER = 'sqlite';
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(StorageService)
      .useFactory({factory: () => new DesktopStorage()})
      .overrideProvider(AuthMailService)
      .useValue({
        send: async () => {
          throw new Error('No real mail in tests');
        },
      })
      .compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
    const users = app.get(UsersService);
    for (const [name, role] of [
      ['agent', UserRole.AGENT],
      ['other', UserRole.AGENT],
      ['manager', UserRole.MANAGER],
    ] as const) {
      const user = await users.create({
        firstName: name,
        lastName: 'Test',
        email: `${name}@example.test`,
        username: name,
        phone: '+237699123456',
        password: 'test-password-123',
        accessCode: '123456',
        role,
        status: UserStatus.ACTIVE,
      });
      const login = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          username: `${name}@example.test`,
          password: 'test-password-123',
        })
        .expect(200);
      const unlocked = await request(app.getHttpServer()).post('/api/auth/verify-access-code').auth(login.body.data.accessToken,{type:'bearer'}).send({code:'123456'}).expect(200);
      login.body.data.accessToken = unlocked.body.data.accessToken;
      if (name === 'agent') agentToken = login.body.data.accessToken;
      else if (name === 'other') {
        otherToken = login.body.data.accessToken;
        otherId = user.data!.id;
      } else managerToken = login.body.data.accessToken;
    }
  });
  afterAll(async () => {
    await app?.close();
    if (directory) await rm(directory, { recursive: true, force: true });
  });
  it('creates the complete frontend profile with normalized phones and validates malformed bodies', async () => {
    const http = app.getHttpServer();
    await request(http).get('/api/prospects').expect(401);
    await request(http)
      .post('/api/prospects')
      .auth(agentToken, { type: 'bearer' })
      .send({ type: 'agency', phone: 'invalid' })
      .expect(400);
    const result = await request(http)
      .post('/api/prospects')
      .auth(agentToken, { type: 'bearer' })
      .send({
        type: 'agency',
        agencyName: 'Agence Yaoundé',
        phone: '699 123 457',
        country: 'Cameroun',
        region: 'Centre',
        city: 'Yaoundé',
        source: 'terrain',
        priority: 'urgent',
        gender: 'female',
        age: 35,
        propertyCount: 3,
        propertyTypes: ['housing', 'office'],
      })
      .expect(201);
    prospectId = result.body.data.id;
    expect(result.body.data).toMatchObject({
      agencyName: 'Agence Yaoundé',
      phone: '+237699123457',
      priority: 'urgent',
      age: 35,
    });
    await request(http)
      .post('/api/prospects')
      .auth(agentToken, { type: 'bearer' })
      .send({ type: 'agency', agencyName: 'Doublon', phone: '+237699123457' })
      .expect(409);
    await request(http)
      .patch(`/api/prospects/${prospectId}/status`)
      .auth(agentToken, { type: 'bearer' })
      .send({ status: 'inconnu' })
      .expect(400);
    await request(http)
      .patch(`/api/prospects/${prospectId}`)
      .auth(agentToken, { type: 'bearer' })
      .send({ priority: null })
      .expect(400);
  });
  it('enforces agent scope for reads, statistics, histories and mutations; managers can assign', async () => {
    const http = app.getHttpServer();
    await request(http)
      .get(`/api/prospects/${prospectId}`)
      .auth(otherToken, { type: 'bearer' })
      .expect(404);
    await request(http)
      .get(`/api/prospects/${prospectId}/history`)
      .auth(otherToken, { type: 'bearer' })
      .expect(404);
    const stats = await request(http)
      .get('/api/prospects/stats')
      .auth(otherToken, { type: 'bearer' })
      .expect(200);
    expect(stats.body.data.total).toBe(0);
    await request(http)
      .patch(`/api/prospects/${prospectId}`)
      .auth(agentToken, { type: 'bearer' })
      .send({ assignedUserId: otherId })
      .expect(403);
    const list = await request(http)
      .get('/api/prospects?search=yaounde&priority=urgent')
      .auth(managerToken, { type: 'bearer' })
      .expect(200);
    expect(list.body.meta.total).toBe(1);
    await request(http)
      .patch(`/api/prospects/${prospectId}`)
      .auth(managerToken, { type: 'bearer' })
      .send({ notes: 'Informations utiles', secondaryPhone: '+237699123459' })
      .expect(200);
  });
  it('records calls and plans actual appointments/calendar events atomically, rejecting time conflicts', async () => {
    const http = app.getHttpServer();
    const call = await request(http)
      .post(`/api/prospects/${prospectId}/calls`)
      .auth(agentToken, { type: 'bearer' })
      .send({
        prospectId,
        date: '2026-12-19',
        time: '09:00',
        duration: 5,
        subject: 'Premier contact',
        summary: '',
        importantInfo: '',
        result: 'positive',
        oldProspectStatus: 'closed',
        newProspectStatus: 'in_progress',
      })
      .expect(201);
    expect(call.body.data.oldProspectStatus).toBe('new');
    const followup = {
      type: 'appointment',
      title: 'Présentation',
      date: '2030-01-15',
      time: '09:00',
      mode: 'presentiel',
      location: 'Bastos',
      objective: 'Présenter ImoFast',
    };
    await request(http)
      .post(`/api/prospects/${prospectId}/follow-ups`)
      .auth(agentToken, { type: 'bearer' })
      .send(followup)
      .expect(201);
    await request(http)
      .post(`/api/prospects/${prospectId}/follow-ups`)
      .auth(agentToken, { type: 'bearer' })
      .send(followup)
      .expect(409);
    const details = await request(http)
      .get(`/api/prospects/${prospectId}/activities`)
      .auth(agentToken, { type: 'bearer' })
      .expect(200);
    expect(details.body.data.calls).toHaveLength(1);
    expect(details.body.data.appointments).toHaveLength(1);
    expect(details.body.data.activities).toHaveLength(1);
    const found = await request(http)
      .get(`/api/prospects/${prospectId}`)
      .auth(agentToken, { type: 'bearer' })
      .expect(200);
    expect(found.body.data.status).toBe('in_progress');
    expect(found.body.data.lastContactAt).toBe('2026-12-19');
    expect(found.body.data.nextContactAt).toBe('2030-01-15T09:00:00');
    await request(http)
      .delete(`/api/prospects/${prospectId}`)
      .auth(managerToken, { type: 'bearer' })
      .expect(409);
  });
  it('assigns to another agent, protects the call history and deletes only unrelated prospects', async () => {
    const http = app.getHttpServer();
    await request(http)
      .patch(`/api/prospects/${prospectId}`)
      .auth(managerToken, { type: 'bearer' })
      .send({ assignedUserId: otherId })
      .expect(200);
    await request(http)
      .get(`/api/prospects/${prospectId}`)
      .auth(agentToken, { type: 'bearer' })
      .expect(404);
    await request(http)
      .get(`/api/calls/prospect/${prospectId}`)
      .auth(agentToken, { type: 'bearer' })
      .expect(404);
    await request(http)
      .get(`/api/prospects/${prospectId}`)
      .auth(otherToken, { type: 'bearer' })
      .expect(200);
    await request(http)
      .get('/api/prospects/legacy-import')
      .auth(otherToken, { type: 'bearer' })
      .expect(403);
    const empty = await request(http)
      .post('/api/prospects')
      .auth(managerToken, { type: 'bearer' })
      .send({
        type: 'landlord',
        firstName: 'À supprimer',
        phone: '+237699123460',
      })
      .expect(201);
    await request(http)
      .delete(`/api/prospects/${empty.body.data.id}`)
      .auth(managerToken, { type: 'bearer' })
      .expect(200);
    await request(http)
      .get(`/api/prospects/${empty.body.data.id}`)
      .auth(managerToken, { type: 'bearer' })
      .expect(404);
  });
});
