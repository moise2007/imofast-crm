import { describe, expect, it } from 'vitest';
import { readFirebaseConfig } from './firebase.config.js';

describe('Firebase server environment configuration', () => {
  it('requires an actual project id and defaults to the default database', () => {
    expect(() => readFirebaseConfig({})).toThrow('FIREBASE_PROJECT_ID');
    expect(() =>
      readFirebaseConfig({
        FIREBASE_PROJECT_ID: 'https://example.com/project',
      }),
    ).toThrow('FIREBASE_PROJECT_ID');
    expect(
      readFirebaseConfig({ FIREBASE_PROJECT_ID: ' imofast-crm ' }),
    ).toMatchObject({ projectId: 'imofast-crm', databaseId: '(default)' });
  });
  it('supports service account fields in .env and expands escaped newlines', () => {
    const config = readFirebaseConfig({
      FIREBASE_PROJECT_ID: 'imofast-crm',
      FIREBASE_CLIENT_EMAIL: 'server@imofast-crm.iam.gserviceaccount.com',
      FIREBASE_PRIVATE_KEY:
        '-----BEGIN PRIVATE KEY-----\\nexample\\n-----END PRIVATE KEY-----',
    });
    expect(config.privateKey).toContain('\nexample\n');
    expect(config.privateKey).not.toContain('\\n');
    expect(() =>
      readFirebaseConfig({
        FIREBASE_PROJECT_ID: 'imofast-crm',
        FIREBASE_CLIENT_EMAIL: 'only-email',
      }),
    ).toThrow('ensemble');
  });
  it('accepts file/default server credentials without requiring inline secrets', () => {
    expect(
      readFirebaseConfig({
        FIREBASE_PROJECT_ID: 'imofast-crm',
        GOOGLE_APPLICATION_CREDENTIALS: '/server/account.json',
      }).privateKey,
    ).toBeUndefined();
  });
  it('restricts emulators to explicit local non-production configurations', () => {
    expect(
      readFirebaseConfig({
        FIREBASE_PROJECT_ID: 'demo-imofast',
        FIRESTORE_EMULATOR_HOST: '127.0.0.1:8180',
      }).emulatorHost,
    ).toBe('127.0.0.1:8180');
    expect(() =>
      readFirebaseConfig({
        FIREBASE_PROJECT_ID: 'demo-imofast',
        FIRESTORE_EMULATOR_HOST: 'http://127.0.0.1:8180',
      }),
    ).toThrow('sans http');
    expect(() =>
      readFirebaseConfig({
        FIREBASE_PROJECT_ID: 'demo-imofast',
        FIRESTORE_EMULATOR_HOST: '127.0.0.1:8180',
        NODE_ENV: 'production',
      }),
    ).toThrow('production');
  });
});
