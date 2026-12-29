import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    include: ['test/firestore/**/*.firestore-spec.ts'],
    env: {
      STORAGE_DRIVER: 'firestore',
      FIREBASE_PROJECT_ID: 'demo-imofast-tests',
      NODE_ENV: 'test',
      JWT_SECRET: 'firestore-test-secret-at-least-32-characters',
      SUPER_ADMIN_CODE: 'firestore-test-admin-secret-32-characters',
    },
    testTimeout: 30000,
    hookTimeout: 30000,
    fileParallelism: false,
  },
});
