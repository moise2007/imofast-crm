import {
  Body,
  Controller,
  Post,
  UseGuards,
  Injectable,
  HttpException,
  HttpCode,
} from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import {
  IsEmail,
  IsString,
  Length,
  IsOptional,
  Matches,
} from 'class-validator';
import { RegistrationService } from './registration.service.js';

export class RegisterDto {
  @IsEmail() email: string;
  @IsString() @Length(1, 100) profileName: string;
  @IsString() @Length(10, 72) password: string;
  @IsOptional() @IsString() @Length(1, 200) superAdminCode?: string;
}
export class ConfirmDto {
  @IsString() @Length(48, 48) registrationId: string;
  @IsString() @Matches(/^\d{6}$/) emailCode: string;
  @IsString() @Matches(/^\d{6}$/) adminCode: string;
}
@Injectable()
export class AuthRateGuard implements CanActivate {
  private attempts = new Map<string, { count: number; until: number }>();
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    if (req.method === 'GET') return true;
    const now = Date.now();
    for (const [key, value] of this.attempts)
      if (value.until <= now) this.attempts.delete(key);
    const key = req.ip ?? 'local';
    const bucket = this.attempts.get(key) ?? { count: 0, until: now + 60000 };
    this.attempts.set(key, bucket);
    if (++bucket.count > 10)
      throw new HttpException(
        'Trop de tentatives. Réessayez dans une minute.',
        429,
      );
    return true;
  }
}
export class ResendCodesDto {
  @IsString() @Matches(/^[a-f0-9]{48}$/) registrationId: string;
}
export class ApprovalStatusDto {
  @IsString() @Matches(/^[a-f0-9]{48}$/) receiptId: string;
}
@Controller('auth')
@UseGuards(AuthRateGuard)
export class RegistrationController {
  constructor(private readonly registration: RegistrationService) {}
  @Post('register') register(@Body() dto: RegisterDto) {
    return this.registration.register(dto);
  }
  @Post('resend-codes') @HttpCode(200) resend(@Body() dto: ResendCodesDto) {
    return this.registration.resend(dto.registrationId);
  }
  @Post('approval-status') @HttpCode(200) status(
    @Body() dto: ApprovalStatusDto,
  ) {
    return this.registration.approvalStatus(dto.receiptId);
  }
  @Post('confirm') confirm(@Body() dto: ConfirmDto) {
    return this.registration.confirm(dto);
  }
}
