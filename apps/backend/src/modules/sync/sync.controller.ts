import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  IsArray,
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
  ArrayMaxSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import type { ProspectActor } from '../prospects/prospects.service.js';
import type { DomainCommand } from '../../shared/domain/operation.js';
import { SyncService } from './sync.service.js';
class BaseDto {
  @IsString() @MaxLength(300) key: string;
  @IsString() @MaxLength(64) before: string;
}
class CommandDto implements DomainCommand {
  @IsUUID() id: string;
  @IsUUID() userId: string;
  @IsIn(['POST', 'PATCH', 'DELETE']) method: string;
  @IsString() @MaxLength(500) path: string;
  @IsOptional() body?: unknown;
  @IsISO8601() timestamp: string;
  @IsArray()
  @ArrayMaxSize(2000)
  @IsUUID(undefined, { each: true })
  ids: string[];
  @IsArray()
  @ArrayMaxSize(2000)
  @ValidateNested({ each: true })
  @Type(() => BaseDto)
  bases: BaseDto[];
}
@Controller('sync')
@UseGuards(AuthGuard('jwt'))
export class SyncController {
  constructor(private readonly sync: SyncService) {}
  @Get('snapshot') snapshot(@Req() req: { user: ProspectActor }) {
    return this.sync.snapshot(req.user);
  }
  @Post('commands') command(
    @Body() dto: CommandDto,
    @Req() req: { user: ProspectActor },
  ) {
    return this.sync.command(dto, req.user);
  }
}
