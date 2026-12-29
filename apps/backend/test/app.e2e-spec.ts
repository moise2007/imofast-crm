import { DesktopStorage } from '../../desktop/src/storage/desktop-storage.js';
import { StorageService } from '../src/common/storage/storage.service.js';
import { Test } from '@nestjs/testing';
import { type INestApplication } from '@nestjs/common';
import request from 'supertest';
import { mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { AuthMailService } from '../src/modules/auth/registration.service.js';

// Real SQLite, controllers, validation, guards and password hashing; only email is replaced.
describe('Registration HTTP contract', () => {
  let app: INestApplication;
  let directory: string;
  const sent: { to: string; text: string }[] = [];
  const admin = {
    email: 'admin@example.com',
    profileName: 'Admin',
    password: 'very-secret-password',
    superAdminCode: 'test-super-admin-secret-32-characters',
  };
  beforeAll(async () => {
    directory = await mkdtemp(path.join(tmpdir(), 'imofast-http-'));
    process.env.DATA_DIRECTORY = path.join(directory, 'data');
    process.env.BACKUP_DIRECTORY = path.join(directory, 'backups');
    process.env.STORAGE_DRIVER = 'sqlite';
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(StorageService)
      .useFactory({factory: () => new DesktopStorage()})
      .overrideProvider(AuthMailService)
      .useValue({
        send: async (to: string, _subject: string, text: string) => {
          sent.push({ to, text });
        },
      })
      .compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });
  afterAll(async () => {
    await app?.close();
    if (directory) await rm(directory, { recursive: true, force: true });
  });
  async function restart() {
    await app.close();
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(StorageService)
      .useFactory({factory: () => new DesktopStorage()})
      .overrideProvider(AuthMailService)
      .useValue({ send: async () => {} })
      .compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  }
  it('rejects invalid data, verifies both codes, requires an actual administrator approval and revokes logout', async () => {
    const http = app.getHttpServer();
    await request(http).get('/api/auth/me').expect(401);
    await request(http)
      .post('/api/auth/register')
      .send({ email: 'invalid' })
      .expect(400);
    await request(http).post('/api/auth/register').send(admin).expect(201);
    const signed = await request(http)
      .post('/api/auth/login')
      .send({
        username: admin.email,
        password: admin.password,
        superAdminCode: admin.superAdminCode,
      })
      .expect(200);
    const unlock = await request(http).post('/api/auth/access-code').auth(signed.body.data.accessToken,{type:'bearer'}).send({code:'123456'}).expect(200);
    const token = unlock.body.data.accessToken as string;
    const person = {
      email: 'person@example.com',
      profileName: 'Personne',
      password: 'strong-person-password',
    };
    const registered = await request(http)
      .post('/api/auth/register')
      .send(person)
      .expect(201);
    expect(sent).toHaveLength(2);
    const verified = await request(http)
      .post('/api/auth/confirm')
      .send({
        registrationId: registered.body.data.registrationId,
        emailCode: sent[0].text.match(/\d{6}/)![0],
        adminCode: sent[1].text.match(/\d{6}/)![0],
      })
      .expect(201);
    expect(verified.body.data).toHaveProperty('refreshToken');
    await request(http).get('/api/prospects').auth(verified.body.data.accessToken, {type:'bearer'}).expect(401);
    const receiptId = verified.body.data.receiptId as string;
    const pending = await request(http)
      .post('/api/auth/approval-status')
      .send({ receiptId })
      .expect(200);
    expect(pending.body.data.status).toBe('pending');
    await request(http)
      .post('/api/auth/login')
      .send({ username: person.email, password: person.password })
      .expect(401);
    const listed = await request(http)
      .get('/api/users?status=pending')
      .auth(token, { type: 'bearer' })
      .expect(200);
    expect(listed.body.data).toHaveLength(1);
    await request(http)
      .get('/api/users?page=0')
      .auth(token, { type: 'bearer' })
      .expect(400);
    expect(listed.body.data[0]).not.toHaveProperty('passwordHash');
    const id = listed.body.data[0].id as string;
    await request(http)
      .patch(`/api/users/${id}/approval`)
      .auth(token, { type: 'bearer' })
      .send({ status: 'active' })
      .expect(200);
    const approved = await request(http)
      .post('/api/auth/approval-status')
      .send({ receiptId })
      .expect(200);
    expect(approved.body.data.status).toBe('active');
    const login = await request(http)
      .post('/api/auth/login')
      .send({ username: person.email, password: person.password })
      .expect(200);
    const personUnlock = await request(http).post('/api/auth/access-code').auth(login.body.data.accessToken,{type:'bearer'}).send({code:'654321'}).expect(200);
    const personToken = personUnlock.body.data.accessToken as string;
    await request(http)
      .patch(`/api/users/${id}`)
      .auth(personToken, { type: 'bearer' })
      .send({ role: 'admin' })
      .expect(403);
    await request(http)
      .get('/api/auth/me')
      .auth(personToken, { type: 'bearer' })
      .expect(200);
    await request(http)
      .post('/api/auth/logout')
      .auth(personToken, { type: 'bearer' })
      .expect(200);
    await request(http)
      .get('/api/auth/me')
      .auth(personToken, { type: 'bearer' })
      .expect(401);
  });
  it('retains the approved account and revocation version after restarting the backend', async () => {
    await restart();
    const response = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        username: 'person@example.com',
        password: 'strong-person-password',
      })
      .expect(200);
    expect(response.body.data.user.status).toBe('active');
    expect(response.body.data.user).not.toHaveProperty('passwordHash');
  });
});
