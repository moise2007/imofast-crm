import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/configure-app.js';
import { AuthMailService } from '../../src/modules/auth/registration.service.js';

if (
  !process.env.FIRESTORE_EMULATOR_HOST?.startsWith('127.0.0.1:') ||
  process.env.FIREBASE_PROJECT_ID !== 'demo-imofast-tests'
) {
  throw new Error(
    'Exécuter ces tests uniquement avec le projet demo-imofast-tests et l’émulateur local.',
  );
}
describe('Real HTTP API backed by Firestore', () => {
  let app: INestApplication;
  let directory: string;
  beforeAll(async () => {
    directory = await mkdtemp(path.join(tmpdir(), 'imofast-firestore-http-'));
    process.env.DATA_DIRECTORY = path.join(directory, 'data');
    process.env.BACKUP_DIRECTORY = path.join(directory, 'backups');
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AuthMailService)
      .useValue({
        send: async () => {
          throw new Error('Ces tests ne doivent envoyer aucun email');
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
  it('uses Firestore for authenticated CRUD and enforces the existing DTOs and guards', async () => {
    const http = app.getHttpServer();
    const health = await request(http).get('/api/health/storage').expect(200);
    expect(health.body.data).toEqual({ driver: 'firestore', status: 'ok' });
    await request(http).get('/api/prospects').expect(401);
    const admin = {
      email: 'http-admin@imofast.test',
      profileName: 'Admin Firestore',
      password: 'test-password-only',
      superAdminCode: process.env.SUPER_ADMIN_CODE,
    };
    await request(http).post('/api/auth/register').send(admin).expect(201);
    const login = await request(http)
      .post('/api/auth/login')
      .send({
        username: admin.email,
        password: admin.password,
        superAdminCode: admin.superAdminCode,
      })
      .expect(200);
    const unlocked = await request(http).post('/api/auth/access-code').auth(login.body.data.accessToken,{type:'bearer'}).send({code:'123456'}).expect(200);
    const token = unlocked.body.data.accessToken as string;
    await request(http)
      .post('/api/prospects')
      .auth(token, { type: 'bearer' })
      .send({ phone: 'invalid' })
      .expect(400);
    const created = await request(http)
      .post('/api/prospects')
      .auth(token, { type: 'bearer' })
      .send({
        type: 'landlord',
        firstName: 'Bailleur HTTP',
        lastName: 'Firestore',
        phone: '+237699123458',
        neighborhood: 'Centre',
        address: 'Adresse de test',
      })
      .expect(201);
    const id = created.body.data.id as string;
    const found = await request(http)
      .get(`/api/prospects/${id}`)
      .auth(token, { type: 'bearer' })
      .expect(200);
    expect(found.body.data.firstName).toBe('Bailleur HTTP');
    await request(http)
      .patch(`/api/prospects/${id}`)
      .auth(token, { type: 'bearer' })
      .send({ notes: 'Écriture en ligne vérifiée' })
      .expect(200);
    const updated = await request(http)
      .get(`/api/prospects/${id}`)
      .auth(token, { type: 'bearer' })
      .expect(200);
    expect(updated.body.data.notes).toBe('Écriture en ligne vérifiée');
    await request(http)
      .delete(`/api/prospects/${id}`)
      .auth(token, { type: 'bearer' })
      .expect(200);
    await request(http)
      .post('/api/auth/logout')
      .auth(token, { type: 'bearer' })
      .expect(200);
    await request(http)
      .get('/api/auth/me')
      .auth(token, { type: 'bearer' })
      .expect(401);
  });
});
