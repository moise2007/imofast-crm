import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { StorageService } from '../../common/storage/storage.service.js';
import { UsersService } from '../users/users.service.js';
import { sanitizeUser } from '../../shared/utils/index.js';
import type { User } from '../../shared/interfaces/index.js';
interface Session {
  id: string;
  userId: string;
  version: number;
  refreshHash: string;
  usedHashes: string[];
  expiresAt: number;
  revoked: boolean;
  pinVerified: boolean;
}
const digest = (token: string) =>
  createHash('sha256').update(token).digest('hex');
@Injectable()
export class AuthSessionsService {
  private readonly options = {
    filename: 'auth-sessions.json',
    defaultData: [] as Session[],
  };
  constructor(
    private readonly storage: StorageService,
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}
  private token(user: User, session: Session) {
    return this.jwt.sign(
      {
        sub: user.id,
        username: user.username,
        version: user.sessionVersion ?? 0,
        sid: session.id,
        purpose:
          user.status === 'pending'
            ? 'approval'
            : session.pinVerified
              ? 'access'
              : 'pin',
      },
      { expiresIn: 900 },
    );
  }
  async issue(user: User) {
    return this.storage.transaction(async () => {
      const refreshToken = randomBytes(48).toString('base64url');
      const session: Session = {
        id: randomUUID(),
        userId: user.id,
        version: user.sessionVersion ?? 0,
        refreshHash: digest(refreshToken),
        usedHashes: [],
        expiresAt: Date.now() + 30 * 86400000,
        revoked: false,
        pinVerified: false,
      };
      const rows = (await this.storage.read(this.options)).filter(
        (s) => s.expiresAt > Date.now(),
      );
      await this.storage.write(this.options, [...rows, session]);
      return {
        user: sanitizeUser(user),
        accessToken: this.token(user, session),
        refreshToken,
        serverTime: new Date().toISOString(),
      };
    });
  }
  async refresh(refreshToken: string, lock = false) {
    const result = await this.storage.transaction(async () => {
      const rows = await this.storage.read(this.options),
        hash = digest(refreshToken);
      const session = rows.find((s) => s.refreshHash === hash);
      if (!session) {
        const replay = rows.find((s) => s.usedHashes.includes(hash));
        if (replay) {
          replay.revoked = true;
          await this.storage.write(this.options, rows);
        }
        return null;
      }
      const user = await this.users.findById(session.userId);
      if (
        !user ||
        !['active', 'pending'].includes(user.status) ||
        session.revoked ||
        session.expiresAt <= Date.now() ||
        session.version !== (user.sessionVersion ?? 0)
      )
        return null;
      const next = randomBytes(48).toString('base64url');
      session.usedHashes = [...session.usedHashes, hash].slice(-256);
      session.refreshHash = digest(next);
      if (lock) session.pinVerified = false;
      await this.storage.write(this.options, rows);
      return {
        user: sanitizeUser(user),
        accessToken: this.token(user, session),
        refreshToken: next,
        serverTime: new Date().toISOString(),
      };
    });
    if (!result)
      throw new UnauthorizedException(
        'Session expirée ou révoquée. Reconnectez-vous.',
      );
    return { success: true, message: 'Session renouvelée', data: result };
  }
  async validate(id: string, userId: string) {
    const s = (await this.storage.read(this.options)).find(
      (s) => s.id === id && s.userId === userId,
    );
    return s && !s.revoked && s.expiresAt > Date.now() ? s : null;
  }
  async unlock(user: User, sessionId: string) {
    return this.storage.transaction(async () => {
      const rows = await this.storage.read(this.options);
      const session = rows.find(
        (s) =>
          s.id === sessionId &&
          s.userId === user.id &&
          !s.revoked &&
          s.expiresAt > Date.now(),
      );
      if (!session) throw new UnauthorizedException('Session expirée');
      session.pinVerified = true;
      await this.storage.write(this.options, rows);
      return {
        valid: true,
        accessToken: this.token(user, session),
        user: sanitizeUser(user),
        serverTime: new Date().toISOString(),
      };
    });
  }
}
