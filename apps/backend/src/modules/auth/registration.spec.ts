import { AuthSessionsService } from './auth-sessions.service.js';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  RegistrationService,
  AuthMailService,
} from './registration.service.js';
import { AuthService } from './auth.service.js';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service.js';
import { StorageService } from '../../common/storage/storage.service.js';
import { JwtService } from '@nestjs/jwt';
import { UserStatus } from '../../shared/enums/index.js';

describe('Registration and approval authentication flow', () => {
  let sessions: AuthSessionsService;
  let registration: RegistrationService;
  let users: UsersService;
  let mail: { send: ReturnType<typeof vi.fn> };
  let store: Map<string, unknown>;
  let config: ConfigService;
  const dto = {
    email: 'person@example.com',
    profileName: 'Mon profil',
    password: 'very-secret-password',
  };
  beforeEach(() => {
    store = new Map();
    const storage = {
      transaction: async <T>(action: () => Promise<T>) => action(),
      read: vi.fn(async (opts: { filename: string; defaultData: unknown }) =>
        structuredClone(store.get(opts.filename) ?? opts.defaultData),
      ),
      write: vi.fn(async (opts: { filename: string }, data: unknown) => {
        store.set(opts.filename, structuredClone(data));
      }),
    } as unknown as StorageService;
    users = new UsersService(storage);
    config = new ConfigService({ SUPER_ADMIN_CODE: 'super-secret-admin-code' });
    mail = { send: vi.fn().mockResolvedValue(undefined) };
    sessions = new AuthSessionsService(storage, users, new JwtService({secret:'test-jwt-secret'}));
    registration = new RegistrationService(
      storage,
      users,
      config,
      mail as unknown as AuthMailService,
      sessions,
    );
  });
  function codes() {
    return {
      emailCode: mail.send.mock.calls[0][2].match(/\d{6}/)[0],
      adminCode: mail.send.mock.calls[1][2].match(/\d{6}/)[0],
    };
  }
  function auth() {
    return new AuthService(
      registration,
      users,
      new JwtService({ secret: 'test-jwt-secret' }),
      config,
      sessions,
    );
  }
  it('requires two codes, then admin approval before login; codes cannot be replayed', async () => {
    const result = await registration.register(dto);
    expect(mail.send.mock.calls.map((call) => call[0])).toEqual([
      dto.email,
      'bakomenm@gmail.com',
    ]);
    expect(await users.findByEmail(dto.email)).toBeNull();
    const confirmation = {
      registrationId: result.data.registrationId!,
      ...codes(),
    };
    await expect(
      registration.confirm({ ...confirmation, adminCode: '000000' }),
    ).rejects.toThrow('Codes incorrects');
    const confirmed = await registration.confirm(confirmation);
    expect(
      (await registration.approvalStatus(confirmed.data.receiptId)).data.status,
    ).toBe('pending');
    await expect(registration.confirm(confirmation)).rejects.toThrow();
    const user = (await users.findByEmail(dto.email))!;
    expect(user.status).toBe(UserStatus.PENDING);
    await expect(
      auth().login({ username: dto.email, password: dto.password }),
    ).rejects.toThrow('approbation');
    await users.updateStatus(user.id, UserStatus.ACTIVE);
    expect(
      (await registration.approvalStatus(confirmed.data.receiptId)).data.status,
    ).toBe('active');
    const login = await auth().login({
      username: dto.email.toUpperCase(),
      password: dto.password,
    });
    expect(login.data?.accessToken).toBeTruthy();
    expect(login.data?.user).not.toHaveProperty('passwordHash');
    await users.updateStatus(user.id, UserStatus.SUSPENDED);
    expect(await auth().validateUser(user.id)).toBeNull();
  });
  it('requires the environment code for super admin registration and every login', async () => {
    await expect(
      registration.register({ ...dto, superAdminCode: 'incorrect' }),
    ).rejects.toThrow();
    await registration.register({
      ...dto,
      superAdminCode: 'super-secret-admin-code',
    });
    expect(mail.send).not.toHaveBeenCalled();
    await expect(
      auth().login({ username: dto.email, password: dto.password }),
    ).rejects.toThrow('Code super_admin');
    const login = await auth().login({
      username: dto.email,
      password: dto.password,
      superAdminCode: 'super-secret-admin-code',
    });
    expect(login.data?.user.role).toBe('super_admin');
    await expect(auth().verifyAccessCode({ code: '123456' })).rejects.toThrow();
  });
  it('locks verification after five wrong attempts and expires codes', async () => {
    const result = await registration.register(dto);
    const confirmation = {
      registrationId: result.data.registrationId!,
      ...codes(),
    };
    for (let i = 0; i < 5; i++)
      await expect(
        registration.confirm({ ...confirmation, emailCode: '000000' }),
      ).rejects.toThrow();
    await expect(registration.confirm(confirmation)).rejects.toThrow(
      'trop de tentatives',
    );
    const records = store.get('registrations.json') as {
      expires: number;
      attempts: number;
    }[];
    records[0].attempts = 0;
    records[0].expires = Date.now() - 1;
    await expect(registration.confirm(confirmation)).rejects.toThrow('expirés');
  });
  it('does not create an account or usable registration on mail failure', async () => {
    mail.send.mockRejectedValue(new Error('Mail unavailable'));
    await expect(registration.register(dto)).rejects.toThrow();
    expect(await users.findAll()).toEqual([]);
    expect(store.has('registrations.json')).toBe(false);
  });
  it('resends only after cooldown, invalidates old codes and preserves attempt limits', async () => {
    const result = await registration.register(dto);
    const original = {
      registrationId: result.data.registrationId!,
      ...codes(),
    };
    await expect(registration.resend(original.registrationId)).rejects.toThrow(
      'une minute',
    );
    const records = store.get('registrations.json') as { expires: number }[];
    records[0].expires = Date.now() + 8 * 60000;
    await registration.resend(original.registrationId);
    await expect(registration.confirm(original)).rejects.toThrow(
      'Codes incorrects',
    );
    await registration.confirm({
      registrationId: original.registrationId,
      emailCode: mail.send.mock.calls[2][2].match(/\d{6}/)[0],
      adminCode: mail.send.mock.calls[3][2].match(/\d{6}/)[0],
    });
    expect((await users.findByEmail(dto.email))?.status).toBe(
      UserStatus.PENDING,
    );
  });
  it('revokes issued tokens on logout and password changes', async () => {
    await registration.register({
      ...dto,
      superAdminCode: 'super-secret-admin-code',
    });
    const service = auth();
    const user = (await users.findByEmail(dto.email))!;
    expect(await service.validateUser(user.id, 0)).not.toBeNull();
    await service.logout(user.id);
    expect(await service.validateUser(user.id, 0)).toBeNull();
    expect(await service.validateUser(user.id, 1)).not.toBeNull();
    await service.changePassword(
      user.id,
      dto.password,
      'a-new-secret-password',
    );
    expect(await service.validateUser(user.id, 1)).toBeNull();
  });
  it('rejects duplicate accounts and serializes simultaneous registrations', async () => {
    const results = await Promise.allSettled([
      registration.register({
        ...dto,
        superAdminCode: 'super-secret-admin-code',
      }),
      registration.register({
        ...dto,
        superAdminCode: 'super-secret-admin-code',
      }),
    ]);
    expect(results.map((r) => r.status)).toEqual(['fulfilled', 'rejected']);
    expect((await users.findAll()).length).toBe(1);
  });
});
