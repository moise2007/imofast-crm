import { AuthSessionsService } from '../auth-sessions.service.js';
import type { Request } from 'express';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
    private readonly sessions: AuthSessionsService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      passReqToCallback: true,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(
    req: Request,
    payload: {
      sid: string;
      purpose: string;
      sub: string;
      username: string;
      role: string;
      version?: number;
    },
  ) {
    const user = await this.authService.validateUser(
      payload.sub,
      payload.version ?? -1,
    );
    const session = user
      ? await this.sessions.validate(payload.sid, user.id)
      : null;
    if (
      !user ||
      !session ||
      payload.purpose === 'approval' ||
      !['access', 'pin'].includes(payload.purpose) ||
      ((payload.purpose === 'pin' || !session.pinVerified) &&
        !req.originalUrl.split('?')[0].startsWith('/api/auth/'))
    ) {
      throw new UnauthorizedException('Utilisateur non trouvé ou inactif');
    }
    return {
      sessionId: session.id,
      sub: user.id,
      userId: user.id,
      username: `${user.firstName} ${user.lastName}`.trim(),
      role: user.role,
      permissions: user.permissions,
    };
  }
}
