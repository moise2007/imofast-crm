import {
  Body,
  Controller,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { AppointmentStatus } from '../../shared/enums/index.js';
import { CreateCallDto } from '../../shared/dtos/index.js';
import type { ProspectActor } from '../prospects/prospects.service.js';
import { ProspectFollowupService } from './prospect-followup.service.js';

export { CreateFollowupDto, FollowupStatusDto } from './prospect-followup.dto.js';
import { CreateFollowupDto, FollowupStatusDto } from './prospect-followup.dto.js';
@Controller('prospects')
@UseGuards(AuthGuard('jwt'))
export class ProspectFollowupController {
  constructor(private readonly followup: ProspectFollowupService) {}
  @Post(':id/calls') createCall(
    @Param('id') id: string,
    @Body() dto: CreateCallDto,
    @Req() req: { user: ProspectActor },
  ) {
    return this.followup.recordCall(id, dto, req.user);
  }
  @Post(':id/follow-ups') create(
    @Param('id') id: string,
    @Body() dto: CreateFollowupDto,
    @Req() req: { user: ProspectActor },
  ) {
    return this.followup.create(id, dto, req.user);
  }
  @Patch(':id/follow-ups/:activityId') status(
    @Param('id') id: string,
    @Param('activityId') activityId: string,
    @Body() dto: FollowupStatusDto,
    @Req() req: { user: ProspectActor },
  ) {
    return this.followup.status(id, activityId, dto.status, req.user);
  }
}
