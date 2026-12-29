import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { StorageService } from '../../common/storage/storage.service.js';
import { DomainRouter } from '../../shared/domain/router.js';
import type { ProspectActor } from '../prospects/prospects.service.js';
import { PlanningRulesDto, ApplyPlanningDto } from './planning.dto.js';
@Controller('calendar/automatic')
@UseGuards(AuthGuard('jwt'))
export class PlanningController {
  constructor(private readonly storage: StorageService) {}
  @Post('preview') preview(
    @Body() dto: PlanningRulesDto,
    @Req() req: { user: ProspectActor },
  ) {
    return new DomainRouter(this.storage).handle(
      'POST',
      'calendar/automatic/preview',
      dto,
      req.user,
    );
  }
  @Post('apply') apply(
    @Body() dto: ApplyPlanningDto,
    @Req() req: { user: ProspectActor },
  ) {
    return new DomainRouter(this.storage).handle(
      'POST',
      'calendar/automatic/apply',
      dto,
      req.user,
    );
  }
}
