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
  CreateObjectiveDto,
  UpdateObjectiveDto,
  ObjectiveFiltersDto,
} from '../../shared/dtos/index.js';
import type { ProspectActor } from '../prospects/prospects.service.js';
@Controller('objectives')
@UseGuards(AuthGuard('jwt'))
export class ObjectivesController {
  constructor(private readonly storage: StorageService) {}
  private handle(
    method: string,
    path: string,
    body: unknown,
    actor: ProspectActor,
  ) {
    return new DomainRouter(this.storage).handle(method, path, body, actor);
  }
  @Get() list(
    @Query() query: ObjectiveFiltersDto,
    @Req() req: { user: ProspectActor },
  ) {
    const params = new URLSearchParams(
      Object.entries(query)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, String(v)]),
    );
    return this.handle('GET', `objectives?${params}`, undefined, req.user);
  }
  @Get('progress') progress(
    @Query('userId') userId: string | undefined,
    @Req() req: { user: ProspectActor },
  ) {
    return this.handle(
      'GET',
      `objectives/progress${userId ? '?userId=' + encodeURIComponent(userId) : ''}`,
      undefined,
      req.user,
    );
  }
  @Post('refresh') refreshAll(@Req() req: { user: ProspectActor }) {
    return this.handle('POST', 'objectives/refresh', undefined, req.user);
  }
  @Patch(':id/refresh') refresh(
    @Param('id') id: string,
    @Req() req: { user: ProspectActor },
  ) {
    return this.handle(
      'PATCH',
      `objectives/${id}/refresh`,
      undefined,
      req.user,
    );
  }
  @Get(':id') get(
    @Param('id') id: string,
    @Req() req: { user: ProspectActor },
  ) {
    return this.handle('GET', `objectives/${id}`, undefined, req.user);
  }
  @Post() create(
    @Body() dto: CreateObjectiveDto,
    @Req() req: { user: ProspectActor },
  ) {
    return this.handle('POST', 'objectives', dto, req.user);
  }
  @Patch(':id') update(
    @Param('id') id: string,
    @Body() dto: UpdateObjectiveDto,
    @Req() req: { user: ProspectActor },
  ) {
    return this.handle('PATCH', `objectives/${id}`, dto, req.user);
  }
  @Delete(':id') remove(
    @Param('id') id: string,
    @Req() req: { user: ProspectActor },
  ) {
    return this.handle('DELETE', `objectives/${id}`, undefined, req.user);
  }
}
