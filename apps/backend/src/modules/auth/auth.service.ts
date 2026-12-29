import { AuthSessionsService } from './auth-sessions.service.js';
import { RegistrationService } from './registration.service.js';
import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service.js';
import { LoginDto, VerifyAccessCodeDto } from '../../shared/dtos/index.js';
import { User, ApiResponse } from '../../shared/interfaces/index.js';
import {
  hashPassword,
  verifyPassword,
  hashAccessCode,
  verifyAccessCode,
  sanitizeUser,
  nowISO,
  generateId,
} from '../../shared/utils/index.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly registration: RegistrationService,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly sessions: AuthSessionsService,
  ) {}

  async login(
    loginDto: LoginDto,
  ): Promise<
    ApiResponse<{
      user: Partial<User>;
      accessToken: string;
      refreshToken: string;
      serverTime: string;
    }>
  > {
    const user = await this.usersService.findByEmail(loginDto.username);
    if (!user) {
      throw new UnauthorizedException('Identifiants invalides');
    }

    const isPasswordValid = await verifyPassword(
      loginDto.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Identifiants invalides');
    }

    if (user.status !== 'active') {
      throw new UnauthorizedException(
        'Compte en attente d’approbation, désactivé ou suspendu',
      );
    }

    if (user.role === 'super_admin')
      this.registration.checkSuperCode(loginDto.superAdminCode);
    await this.usersService.update(user.id, { lastLoginAt: nowISO() });

    return {
      success: true,
      message: 'Connexion réussie',
      data: await this.sessions.issue(user),
    };
  }

  async verifyAccessCode(
    verifyDto: VerifyAccessCodeDto,
    userId?: string,
    sessionId?: string,
  ) {
    if (!userId || !sessionId)
      throw new UnauthorizedException('Session requise');
    const user = await this.usersService.findById(userId);
    if (
      !user ||
      user.status !== 'active' ||
      !user.accessCodeConfigured ||
      !(await verifyAccessCode(verifyDto.code, user.accessCodeHash))
    )
      throw new UnauthorizedException('Code d’accès incorrect');
    return {
      success: true,
      message: 'Code vérifié',
      data: await this.sessions.unlock(user, sessionId),
    };
  }
  async setupAccessCode(code: string, userId: string, sessionId: string) {
    const user = await this.usersService.findById(userId);
    if (!user || user.status !== 'active') throw new UnauthorizedException();
    if (user.accessCodeConfigured)
      throw new ConflictException(
        'Un code existe déjà. Saisissez votre code personnel.',
      );
    await this.usersService.configureAccessCode(
      userId,
      await hashAccessCode(code),
    );
    return this.verifyAccessCode({ code }, userId, sessionId);
  }

  async logout(userId: string): Promise<ApiResponse<null>> {
    const user = await this.usersService.findById(userId);
    if (user)
      await this.usersService.update(userId, {
        sessionVersion: (user.sessionVersion ?? 0) + 1,
      });
    return {
      success: true,
      message: 'Déconnexion réussie',
      data: null,
    };
  }

  async me(userId: string): Promise<ApiResponse<Partial<User>>> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('Utilisateur non trouvé');
    }

    return {
      success: true,
      message: 'Profil récupéré',
      data: sanitizeUser(user),
    };
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<ApiResponse<null>> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('Utilisateur non trouvé');
    }

    const isCurrentValid = await verifyPassword(
      currentPassword,
      user.passwordHash,
    );
    if (!isCurrentValid) {
      throw new UnauthorizedException('Mot de passe actuel incorrect');
    }

    const newPasswordHash = await hashPassword(newPassword);
    await this.usersService.update(userId, {
      passwordHash: newPasswordHash,
      sessionVersion: (user.sessionVersion ?? 0) + 1,
    });

    return {
      success: true,
      message: 'Mot de passe modifié avec succès',
      data: null,
    };
  }

  async validateUser(userId: string, version?: number): Promise<User | null> {
    const user = await this.usersService.findById(userId);
    if (
      !user ||
      user.status !== 'active' ||
      (version !== undefined && (user.sessionVersion ?? 0) !== version)
    ) {
      return null;
    }
    return user;
  }
}
