import { AuthSessionsService } from './auth-sessions.service.js';
import {
  RegistrationService,
  AuthMailService,
} from './registration.service.js';
import {
  RegistrationController,
  AuthRateGuard,
} from './registration.controller.js';
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { JwtStrategy } from './strategies/jwt.strategy.js';
import { UsersModule } from '../users/users.module.js';

@Module({
  imports: [
    UsersModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: '24h' },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController, RegistrationController],
  providers: [
    AuthService,
    AuthSessionsService,
    JwtStrategy,
    RegistrationService,
    AuthMailService,
    AuthRateGuard,
  ],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
