import { AuthSessionsService } from './auth-sessions.service.js';
import { IsString, Length, IsOptional, IsBoolean } from 'class-validator';
export class RefreshSessionDto {
  @IsString() @Length(32, 200) refreshToken: string;
  @IsOptional() @IsBoolean() lock?: boolean;
}
import { AuthRateGuard } from './registration.controller.js';
import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from './auth.service.js';
import {
  LoginDto,
  VerifyAccessCodeDto,
  ChangePasswordDto,
} from '../../shared/dtos/index.js';
import {
  ApiResponse as Type,
  ApiResponse as ApiResponseType,
} from '../../shared/interfaces/index.js';

@ApiTags('Authentification')
@Controller('auth')
@UseGuards(AuthRateGuard)
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly sessions: AuthSessionsService,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Connexion avec identifiants' })
  @ApiResponse({ status: 200, description: 'Connexion réussie' })
  @ApiResponse({ status: 401, description: 'Identifiants invalides' })
  async login(@Body() loginDto: LoginDto): Promise<ApiResponseType> {
    return this.authService.login(loginDto);
  }

  @Post('refresh') @HttpCode(200) refresh(@Body() dto: RefreshSessionDto) {
    return this.sessions.refresh(dto.refreshToken, dto.lock);
  }
  @Post('access-code') @UseGuards(AuthGuard('jwt')) @HttpCode(200) setup(
    @Body() dto: VerifyAccessCodeDto,
    @Req() req: { user: { sub: string; sessionId: string } },
  ) {
    return this.authService.setupAccessCode(
      dto.code,
      req.user.sub,
      req.user.sessionId,
    );
  }
  @Post('verify-access-code')
  @UseGuards(AuthGuard('jwt'))
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Vérifier le code d'accès à 6 chiffres" })
  @ApiResponse({ status: 200, description: 'Vérification effectuée' })
  async verifyAccessCode(
    @Body() verifyDto: VerifyAccessCodeDto,
    @Req() req: { user: { sub: string; sessionId: string } },
  ): Promise<ApiResponseType> {
    return this.authService.verifyAccessCode(
      verifyDto,
      req.user.sub,
      req.user.sessionId,
    );
  }

  @Post('logout')
  @UseGuards(AuthGuard('jwt'))
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Déconnexion' })
  @ApiResponse({ status: 200, description: 'Déconnexion réussie' })
  async logout(
    @Req() req: { user: { sub: string } },
  ): Promise<ApiResponseType> {
    return this.authService.logout(req.user.sub);
  }

  @Get('me')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: "Récupérer le profil de l'utilisateur connecté" })
  @ApiResponse({ status: 200, description: 'Profil récupéré' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  async me(@Req() req: { user: { sub: string } }): Promise<ApiResponseType> {
    return this.authService.me(req.user.sub);
  }

  @Post('change-password')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Changer le mot de passe' })
  @ApiResponse({ status: 200, description: 'Mot de passe modifié' })
  @ApiResponse({ status: 401, description: 'Mot de passe actuel incorrect' })
  async changePassword(
    @Req() req: { user: { sub: string } },
    @Body() body: ChangePasswordDto,
  ): Promise<ApiResponseType> {
    return this.authService.changePassword(
      req.user.sub,
      body.currentPassword,
      body.newPassword,
    );
  }
}
