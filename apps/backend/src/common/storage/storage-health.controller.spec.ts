import { describe, expect, it, vi } from 'vitest';
import { StorageHealthController } from './storage-health.controller.js';
import type { StorageService } from './storage.service.js';

describe('Storage readiness endpoint', () => {
  it('returns the checked driver without exposing Firebase credentials', async () => {
    const storage = {
      checkHealth: vi
        .fn()
        .mockResolvedValue({ driver: 'firestore', status: 'ok' }),
    } as unknown as StorageService;
    const result = await new StorageHealthController(storage).check();
    expect(result).toEqual({
      success: true,
      message: 'Stockage disponible',
      data: { driver: 'firestore', status: 'ok' },
    });
  });
  it('reports unavailable storage instead of claiming a successful connection', async () => {
    const storage = {
      checkHealth: vi.fn().mockRejectedValue(new Error('provider detail')),
    } as unknown as StorageService;
    await expect(new StorageHealthController(storage).check()).rejects.toThrow(
      'Le stockage configuré est indisponible.',
    );
  });
});
