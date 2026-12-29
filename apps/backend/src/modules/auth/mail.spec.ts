import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfigService } from '@nestjs/config';
import { AuthMailService } from './registration.service.js';
describe('Resend mail transport', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('sends the branded HTML and text without interpreting profile markup', async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetch);
    const mail = new AuthMailService(
      new ConfigService({
        API_KEY_RESEND: 'test-key',
        MAIL_FROM: 'ImoFast <contact@imofast.org>',
      }),
    );
    await mail.send(
      'person@example.com',
      'Inscription',
      '<script>alert(1)</script> Code : 123456',
    );
    const payload = JSON.parse(fetch.mock.calls[0][1].body);
    expect(payload.to).toEqual(['person@example.com']);
    expect(payload.html).toContain('&lt;script&gt;');
    expect(payload.html).not.toContain('<script>');
    expect(payload.text).toContain('123456');
  });
  it('fails visibly when Resend refuses delivery or is unconfigured', async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: false });
    vi.stubGlobal('fetch', fetch);
    await expect(
      new AuthMailService(new ConfigService()).send(
        'a@b.com',
        'Code',
        '123456',
      ),
    ).rejects.toThrow('non configuré');
    const configured = new AuthMailService(
      new ConfigService({
        RESEND_API_KEY: 'key',
        MAIL_FROM: 'sender@example.com',
      }),
    );
    await expect(configured.send('a@b.com', 'Code', '123456')).rejects.toThrow(
      'Impossible',
    );
  });
});
