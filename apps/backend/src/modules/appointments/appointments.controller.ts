import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { StorageService } from '../../common/storage/storage.service.js';
import { DomainRouter } from '../../shared/domain/router.js';
import {
  CreateAppointmentDto,
  UpdateAppointmentDto,
  AppointmentFiltersDto,
} from '../../shared/dtos/index.js';
import type { ProspectActor } from '../prospects/prospects.service.js';
@Controller('appointments')
@UseGuards(AuthGuard('jwt'))
export class AppointmentsController {
  constructor(private readonly storage: StorageService) {}
  private request(
    method: string,
    path: string,
    body: unknown,
    actor: ProspectActor,
  ) {
    return new DomainRouter(this.storage).handle(method, path, body, actor);
  }
  @Get() list(
    @Query() filters: AppointmentFiltersDto,
    @Req() req: { user: ProspectActor },
  ) {
    const query = new URLSearchParams(
      Object.entries(filters)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, String(v)]),
    );
    return this.request('GET', `appointments?${query}`, undefined, req.user);
  }
  @Get('stats') stats(@Req() req: { user: ProspectActor }) {
    return new DomainRouter(this.storage).appointmentTracking.stats(req.user);
  }
  @Get('prospect/:prospectId') byProspect(
    @Param('prospectId') id: string,
    @Req() req: { user: ProspectActor },
  ) {
    return this.request(
      'GET',
      `appointments/prospect/${id}`,
      undefined,
      req.user,
    );
  }
  @Get(':id') get(
    @Param('id') id: string,
    @Req() req: { user: ProspectActor },
  ) {
    return this.request('GET', `appointments/${id}`, undefined, req.user);
  }
  @Post() create(
    @Body() dto: CreateAppointmentDto,
    @Req() req: { user: ProspectActor },
  ) {
    return this.request('POST', 'appointments', dto, req.user);
  }
  @Patch(':id/status') status(
    @Param('id') id: string,
    @Body() dto: UpdateAppointmentDto,
    @Req() req: { user: ProspectActor },
  ) {
    return this.request('PATCH', `appointments/${id}/status`, dto, req.user);
  }
  @Patch(':id') update(
    @Param('id') id: string,
    @Body() dto: UpdateAppointmentDto,
    @Req() req: { user: ProspectActor },
  ) {
    return this.request('PATCH', `appointments/${id}`, dto, req.user);
  }
  @Delete(':id') remove(
    @Param('id') id: string,
    @Req() req: { user: ProspectActor },
  ) {
    return this.request('DELETE', `appointments/${id}`, undefined, req.user);
  }
}
