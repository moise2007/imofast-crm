import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    env: { JWT_SECRET: 'test-jwt-secret-at-least-32-characters', SUPER_ADMIN_CODE: 'test-super-admin-secret-32-characters' },
    root: './',
    include: ['**/*.e2e-spec.ts'],
  },
});
