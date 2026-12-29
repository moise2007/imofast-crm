import { AuthSessionsService } from './auth-sessions.service.js';
import {
  Injectable,
  BadRequestException,
  ConflictException,
  UnauthorizedException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  randomInt,
  randomBytes,
  createHash,
  timingSafeEqual,
} from 'node:crypto';
import { StorageService } from '../../common/storage/storage.service.js';
import { UsersService } from '../users/users.service.js';
import { hashPassword, verifyPassword } from '../../shared/utils/index.js';
import { UserRole, UserStatus } from '../../shared/enums/index.js';
import type { RegisterDto, ConfirmDto } from './registration.controller.js';

interface Registration {
  id: string;
  email: string;
  profileName: string;
  passwordHash: string;
  emailHash: string;
  adminHash: string;
  expires: number;
  attempts: number;
}
const digest = (value: string) => createHash('sha256').update(value).digest();

@Injectable()
export class AuthMailService {
  constructor(private readonly config: ConfigService) {}
  private html(text: string): string {
    const escaped = text.replace(
      /[&<>"']/g,
      (c) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[c]!,
    );
    const content = escaped.replace(
      /\b(\d{6})\b/g,
      '<strong style="color:#0066ff;font-size:32px;letter-spacing:6px">$1</strong>',
    );
    return `<!DOCTYPE html><html lang="fr"><body style="margin:0;background:#f4f4f4;font-family:Arial,sans-serif"><table role="presentation" width="100%"><tr><td align="center" style="padding:40px 16px"><table role="presentation" width="600" style="max-width:100%;background:white;border-radius:10px;padding:40px"><tr><td><h1 style="text-align:center;color:#1a1a2e">Imo<span style="color:#0066ff">Fast</span></h1><p style="white-space:pre-line;color:#333;line-height:1.7">${content}</p><p style="color:#888;font-size:13px">Si vous n’êtes pas à l’origine de cette demande, ignorez cet email.</p><hr><p style="color:#aaa;font-size:12px">© ${new Date().getFullYear()} ImoFast Cameroun</p></td></tr></table></td></tr></table></body></html>`;
  }
  async send(to: string, subject: string, text: string) {
    const key =
      this.config.get<string>('RESEND_API_KEY') ||
      this.config.get<string>('API_KEY_RESEND');
    const from = this.config.get<string>('MAIL_FROM');
    if (!key || !from)
      throw new ServiceUnavailableException(
        'Envoi email non configuré : RESEND_API_KEY et MAIL_FROM requis',
      );
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [to],
          subject,
          text,
          html: this.html(text),
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error('Mail rejected');
    } catch {
      throw new ServiceUnavailableException(
        'Impossible d’envoyer les codes. Réessayez plus tard.',
      );
    }
  }
}

@Injectable()
export class RegistrationService {
  private queue: Promise<unknown> = Promise.resolve();
  private readonly receipts = {
    filename: 'approval-receipts.json',
    defaultData: [] as { id: string; userId: string; expires: number }[],
  };
  private readonly options = {
    filename: 'registrations.json',
    defaultData: [] as Registration[],
  };
  constructor(
    private readonly storage: StorageService,
    private readonly users: UsersService,
    private readonly config: ConfigService,
    private readonly mail: AuthMailService,
    private readonly sessions: AuthSessionsService,
  ) {}
  private serial<T>(action: () => Promise<T>): Promise<T> {
    const result = this.queue.then(action);
    this.queue = result.catch(() => {});
    return result;
  }
  checkSuperCode(code?: string) {
    const expected = this.config.get<string>('SUPER_ADMIN_CODE');
    if (
      !expected ||
      !code ||
      !timingSafeEqual(digest(expected), digest(code))
    ) {
      throw new UnauthorizedException(
        'Code super_admin incorrect ou non configuré',
      );
    }
  }
  register(dto: RegisterDto) {
    return this.serial(async () => {
      const email = dto.email.trim().toLowerCase();
      if (await this.users.findByEmail(email))
        throw new ConflictException('Cet email est déjà inscrit');
      if (!dto.profileName.trim())
        throw new BadRequestException('Nom du profil requis');
      if (dto.superAdminCode) {
        this.checkSuperCode(dto.superAdminCode);
        const created = await this.users.create({
          firstName: dto.profileName.trim(),
          lastName: '',
          username: email,
          email,
          phone: '',
          password: dto.password,
          accessCode: randomBytes(24).toString('hex'),
          role: UserRole.SUPER_ADMIN,
          status: UserStatus.ACTIVE,
        });
        return {
          success: true,
          message:
            'Compte super_admin créé. Connectez-vous avec vos identifiants et votre code.',
          data: { status: 'active', ...await this.sessions.issue((await this.users.findById(created.data!.id))!) },
        };
      }
      const rows = (await this.storage.read(this.options)).filter(
        (r) => r.expires > Date.now(),
      );
      const previous = rows.find((r) => r.email === email);
      if (previous && previous.expires - Date.now() > 9 * 60000)
        throw new BadRequestException(
          'Patientez une minute avant de renvoyer les codes',
        );
      const emailCode = String(randomInt(100000, 1000000));
      const adminCode = String(randomInt(100000, 1000000));
      const record: Registration = {
        id: randomBytes(24).toString('hex'),
        email,
        profileName: dto.profileName.trim(),
        passwordHash: await hashPassword(dto.password),
        emailHash: await hashPassword(emailCode),
        adminHash: await hashPassword(adminCode),
        expires: Date.now() + 10 * 60000,
        attempts: 0,
      };
      await this.deliverCodes(record, emailCode, adminCode);
      await this.storage.transaction(async () => {
        const current = (await this.storage.read(this.options)).filter(
          (r) => r.expires > Date.now(),
        );
        const recent = current.find((r) => r.email === email);
        if (recent && recent.expires - Date.now() > 9 * 60000)
          throw new ConflictException(
            'Une demande récente existe déjà. Utilisez les codes reçus.',
          );
        await this.storage.write(this.options, [
          ...current.filter((r) => r.email !== email),
          record,
        ]);
      });
      return {
        success: true,
        message: 'Les deux codes ont été envoyés.',
        data: { status: 'verification', registrationId: record.id },
      };
    });
  }
  private async deliverCodes(
    record: Registration,
    emailCode: string,
    adminCode: string,
  ): Promise<void> {
    await this.mail.send(
      record.email,
      'ImoFast — confirmation de votre email',
      `Votre code : ${emailCode}. Valable 10 minutes. Demandez aussi le code administrateur pour terminer votre inscription.`,
    );
    await this.mail.send(
      this.config.get<string>('REGISTRATION_ADMIN_EMAIL') ||
        'bakomenm@gmail.com',
      'ImoFast — demande d’inscription',
      `Profil : ${record.profileName}\nEmail : ${record.email}\nCode administrateur : ${adminCode}\nValable 10 minutes. Communiquez-le au demandeur si vous autorisez sa demande. L’approbation finale se fait dans le CRM.`,
    );
  }
  resend(registrationId: string) {
    return this.serial(async () => {
      const rows = await this.storage.read(this.options);
      const record = rows.find((r) => r.id === registrationId);
      if (!record || record.expires <= Date.now() || record.attempts >= 5)
        throw new BadRequestException(
          'Demande expirée. Recommencez l’inscription.',
        );
      if (record.expires - Date.now() > 9 * 60000)
        throw new BadRequestException(
          'Patientez une minute avant de renvoyer les codes',
        );
      const emailCode = String(randomInt(100000, 1000000));
      const adminCode = String(randomInt(100000, 1000000));
      const emailHash = await hashPassword(emailCode);
      const adminHash = await hashPassword(adminCode);
      await this.deliverCodes(record, emailCode, adminCode);
      await this.storage.transaction(async () => {
        const current = await this.storage.read(this.options);
        const pending = current.find((r) => r.id === registrationId);
        if (!pending || pending.emailHash !== record.emailHash)
          throw new ConflictException('Demande modifiée. Recommencez.');
        Object.assign(pending, {
          emailHash,
          adminHash,
          expires: Date.now() + 10 * 60000,
        });
        await this.storage.write(this.options, current);
      });
      return {
        success: true,
        message:
          'Deux nouveaux codes ont été envoyés. Les anciens ne sont plus valables.',
        data: null,
      };
    });
  }
  async approvalStatus(receiptId: string) {
    const receipt = (await this.storage.read(this.receipts)).find(
      (r) => r.id === receiptId && r.expires > Date.now(),
    );
    if (!receipt)
      throw new BadRequestException(
        'Demande introuvable ou expirée. Reconnectez-vous.',
      );
    const user = await this.users.findById(receipt.userId);
    return {
      success: true,
      message:
        user?.status === UserStatus.ACTIVE
          ? 'Votre compte est approuvé. Vous pouvez vous connecter.'
          : 'Votre compte attend une approbation.',
      data: { status: user?.status ?? 'inactive' },
    };
  }
  confirm(dto: ConfirmDto) {
    return this.serial(async () => {
      const record = await this.storage.transaction(async () => {
        const rows = await this.storage.read(this.options);
        const record = rows.find((r) => r.id === dto.registrationId);
        if (!record || record.expires <= Date.now() || record.attempts >= 5)
          throw new BadRequestException(
            'Codes expirés ou trop de tentatives. Recommencez l’inscription.',
          );
        record.attempts++;
        await this.storage.write(this.options, rows);
        return record;
      });
      const valid = await Promise.all([
        verifyPassword(dto.emailCode, record.emailHash),
        verifyPassword(dto.adminCode, record.adminHash),
      ]);
      if (!valid.every(Boolean))
        throw new BadRequestException('Codes incorrects');
      return this.storage.transaction(async () => {
        const rows = await this.storage.read(this.options);
        const current = rows.find((r) => r.id === record.id);
        if (
          !current ||
          current.emailHash !== record.emailHash ||
          current.expires <= Date.now()
        )
          throw new BadRequestException('Demande expirée ou déjà confirmée');
        const result = await this.users.createRegistered(
          record.profileName,
          record.email,
          record.passwordHash,
        );
        const receipt = {
          id: randomBytes(24).toString('hex'),
          userId: result.data!.id,
          expires: Date.now() + 30 * 86400000,
        };
        const receipts = (await this.storage.read(this.receipts)).filter(
          (r) => r.expires > Date.now(),
        );
        await this.storage.write(this.receipts, [...receipts, receipt]);
        await this.storage.write(
          this.options,
          rows.filter((r) => r.id !== record.id),
        );
        return {
          success: true,
          message:
            'Email confirmé. Votre compte attend l’approbation de l’administrateur.',
          data: { status: 'pending', receiptId: receipt.id, ...await this.sessions.issue((await this.users.findById(result.data!.id))!) },
        };
      });
    });
  }
}
