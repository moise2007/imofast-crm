import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  WeeklyPlansService,
  SaveWeeklyPlanDto,
} from './weekly-plans.service.js';
import type { ProspectActor } from '../prospects/prospects.service.js';
@Controller('weekly-plans')
@UseGuards(AuthGuard('jwt'))
export class WeeklyPlansController {
  constructor(private readonly plans: WeeklyPlansService) {}
  @Get() list(@Req() req: { user: ProspectActor }) {
    return this.plans.list(req.user);
  }
  @Post() create(
    @Body() dto: SaveWeeklyPlanDto,
    @Req() req: { user: ProspectActor },
  ) {
    return this.plans.save(dto, req.user);
  }
  @Patch(':id') update(
    @Param('id') id: string,
    @Body() dto: SaveWeeklyPlanDto,
    @Req() req: { user: ProspectActor },
  ) {
    return this.plans.save(dto, req.user, id);
  }
}
