import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { StorageService } from '../../common/storage/storage.service.js';
import {
  CreateCallDto,
  UpdateCallDto,
  CallFiltersDto,
} from '../../shared/dtos/index.js';
import {
  Call,
  CallResult,
  ProspectStatus,
  ApiResponse,
  PaginationMeta,
} from '../../shared/interfaces/index.js';
import type { ProspectActor } from '../prospects/prospects.service.js';
import { ProspectsService } from '../prospects/prospects.service.js';
import {
  generateId,
  nowISO,
  paginate,
  sortBy,
  searchInFields,
} from '../../shared/utils/index.js';

@Injectable()
export class CallsService {
  private readonly FILENAME = 'calls.json';

  constructor(
    private readonly storage: StorageService,
    private readonly prospectsService: ProspectsService,
  ) {}

  private getDefaultCalls(): Call[] {
    return [];
  }

  private validateCall(data: unknown): data is Call[] {
    return Array.isArray(data);
  }

  async findAll(): Promise<Call[]> {
    return this.storage.read<Call[]>({
      filename: this.FILENAME,
      defaultData: this.getDefaultCalls(),
      validate: this.validateCall,
    });
  }

  async findById(id: string): Promise<Call | null> {
    const calls = await this.findAll();
    return calls.find((c) => c.id === id) || null;
  }

  async findByProspect(prospectId: string): Promise<Call[]> {
    const calls = await this.findAll();
    return calls
      .filter((c) => c.prospectId === prospectId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  async findWithFilters(
    filters: CallFiltersDto,
    actor?: ProspectActor,
  ): Promise<{ data: Call[]; meta: PaginationMeta }> {
    let calls = await this.findAll();
    if (actor) {
      const visible = new Set(
        (await this.prospectsService.findAllVisible(actor)).map((p) => p.id),
      );
      calls = calls.filter((c) => visible.has(c.prospectId));
    }

    if (filters.search) {
      calls = searchInFields(calls, filters.search, [
        'subject',
        'summary',
        'importantInfo',
        'comment',
      ]);
    }

    if (filters.prospectId) {
      calls = calls.filter((c) => c.prospectId === filters.prospectId);
    }

    if (filters.userId) {
      calls = calls.filter((c) => c.userId === filters.userId);
    }

    if (filters.result) {
      calls = calls.filter((c) => c.result === filters.result);
    }

    if (filters.dateFrom) {
      calls = calls.filter(
        (c) => c.date.slice(0, 10) >= filters.dateFrom!.slice(0, 10),
      );
    }

    if (filters.dateTo) {
      calls = calls.filter(
        (c) => c.date.slice(0, 10) <= filters.dateTo!.slice(0, 10),
      );
    }

    calls = sortBy(
      calls,
      filters.sortBy || 'date',
      filters.sortOrder || 'desc',
    );

    return paginate(calls, filters.page || 1, filters.limit || 20);
  }

  async create(
    createCallDto: CreateCallDto,
    userId: string,
    userName = userId,
    actor?: ProspectActor,
  ): Promise<ApiResponse<Call>> {
    return this.storage.transaction(() =>
      this.createInTransaction(createCallDto, userId, userName, actor),
    );
  }

  private async createInTransaction(
    createCallDto: CreateCallDto,
    userId: string,
    userName: string,
    actor?: ProspectActor,
  ): Promise<ApiResponse<Call>> {
    const calls = await this.findAll();

    const prospect = actor
      ? await this.prospectsService.requireAccessible(
          createCallDto.prospectId,
          actor,
        )
      : await this.prospectsService.findById(createCallDto.prospectId);
    if (!prospect) {
      throw new NotFoundException('Prospect non trouvé');
    }

    const outcome = createCallDto.outcome;
    const nextStatus =
      outcome && prospect.status === ProspectStatus.CLOSED
        ? ProspectStatus.CLOSED
        : outcome === 'converted'
          ? ProspectStatus.CLOSED
          : outcome === 'interested'
            ? ProspectStatus.IN_PROGRESS
            : outcome === 'not_interested'
              ? ProspectStatus.RELUCTANT
              : outcome
                ? prospect.status
                : createCallDto.newProspectStatus;
    const result = outcome
      ? ['interested', 'converted'].includes(outcome)
        ? CallResult.POSITIVE
        : outcome === 'not_interested'
          ? CallResult.NEGATIVE
          : CallResult.NEUTRAL
      : createCallDto.result;
    const newCall: Call = {
      id: generateId(),
      outcome,
      direction: createCallDto.direction,
      prospectId: createCallDto.prospectId,
      userId,
      date: createCallDto.date.slice(0, 10),
      time: createCallDto.time,
      duration: createCallDto.duration,
      subject: createCallDto.subject,
      summary: createCallDto.summary,
      result,
      oldProspectStatus: prospect.status,
      newProspectStatus: nextStatus,
      importantInfo: createCallDto.importantInfo,
      nextAction: createCallDto.nextAction || null,
      nextContactAt: createCallDto.nextContactAt || null,
      comment: createCallDto.comment || null,
      createdAt: nowISO(),
      updatedAt: nowISO(),
    };

    calls.push(newCall);
    await this.storage.write(
      {
        filename: this.FILENAME,
        defaultData: this.getDefaultCalls(),
        validate: this.validateCall,
      },
      calls,
    );

    await this.prospectsService.updateLastContact(
      createCallDto.prospectId,
      createCallDto.date,
    );

    await this.prospectsService.update(
      createCallDto.prospectId,
      {
        status: nextStatus,
        ...(createCallDto.nextAction !== undefined
          ? { nextAction: createCallDto.nextAction || null }
          : {}),
        ...(createCallDto.nextContactAt !== undefined
          ? { nextContactAt: createCallDto.nextContactAt }
          : {}),
      },
      userId,
      userName,
      actor,
      'CALL_RECORDED',
    );

    return {
      success: true,
      message: 'Appel enregistré avec succès',
      data: newCall,
    };
  }

  async update(
    id: string,
    updateCallDto: UpdateCallDto,
    actor?: ProspectActor,
  ): Promise<ApiResponse<Call>> {
    return this.storage.transaction(() =>
      this.updateInTransaction(id, updateCallDto, actor),
    );
  }

  private async updateInTransaction(
    id: string,
    updateCallDto: UpdateCallDto,
    actor?: ProspectActor,
  ): Promise<ApiResponse<Call>> {
    const calls = await this.findAll();
    const index = calls.findIndex((c) => c.id === id);

    if (index === -1) {
      throw new NotFoundException('Appel non trouvé');
    }

    if (actor)
      await this.prospectsService.requireAccessible(
        calls[index].prospectId,
        actor,
      );
    if (actor?.role === 'agent' && calls[index].userId !== actor.userId)
      throw new ForbiddenException(
        'Vous pouvez corriger uniquement vos propres comptes rendus.',
      );
    if (
      updateCallDto.expectedUpdatedAt &&
      updateCallDto.expectedUpdatedAt !== calls[index].updatedAt
    )
      throw new ConflictException('Cet appel a changé. Rechargez-le.');
    if (
      updateCallDto.oldProspectStatus !== undefined ||
      updateCallDto.newProspectStatus !== undefined
    )
      throw new BadRequestException(
        'Le statut actuel du prospect se modifie depuis sa fiche.',
      );
    const { expectedUpdatedAt, ...rawFields } = updateCallDto;
    const fields = Object.fromEntries(
      Object.entries(rawFields).filter(([, value]) => value !== undefined),
    ) as UpdateCallDto;
    if (fields.outcome)
      fields.result = ['interested', 'converted'].includes(fields.outcome)
        ? CallResult.POSITIVE
        : fields.outcome === 'not_interested'
          ? CallResult.NEGATIVE
          : CallResult.NEUTRAL;
    const updatedCall = {
      ...calls[index],
      ...fields,
      updatedAt: nowISO(),
    };

    calls[index] = updatedCall;
    await this.storage.write(
      {
        filename: this.FILENAME,
        defaultData: this.getDefaultCalls(),
        validate: this.validateCall,
      },
      calls,
    );

    return {
      success: true,
      message: 'Appel mis à jour avec succès',
      data: updatedCall,
    };
  }

  async delete(id: string, actor?: ProspectActor): Promise<ApiResponse<null>> {
    return this.storage.transaction(() => this.deleteInTransaction(id, actor));
  }

  private async deleteInTransaction(
    id: string,
    actor?: ProspectActor,
  ): Promise<ApiResponse<null>> {
    const calls = await this.findAll();
    const index = calls.findIndex((c) => c.id === id);

    if (index === -1) {
      throw new NotFoundException('Appel non trouvé');
    }

    if (actor)
      await this.prospectsService.requireAccessible(
        calls[index].prospectId,
        actor,
      );
    const events = await this.storage.read({
      filename: 'calendar.json',
      defaultData: [] as { callId: string | null }[],
    });
    if (events.some((e) => e.callId === id))
      throw new ConflictException(
        'Cet appel clôture une activité du calendrier. Corrigez son compte rendu pour conserver le suivi.',
      );
    calls.splice(index, 1);
    await this.storage.write(
      {
        filename: this.FILENAME,
        defaultData: this.getDefaultCalls(),
        validate: this.validateCall,
      },
      calls,
    );

    return {
      success: true,
      message: 'Appel supprimé avec succès',
      data: null,
    };
  }

  async getStats(actor?: ProspectActor): Promise<
    ApiResponse<{
      total: number;
      byResult: Record<CallResult, number>;
      thisWeek: number;
      thisMonth: number;
    }>
  > {
    let calls = await this.findAll();
    if (actor) {
      const visible = new Set(
        (await this.prospectsService.findAllVisible(actor)).map((p) => p.id),
      );
      calls = calls.filter((c) => visible.has(c.prospectId));
    }
    const today = new Date().toISOString().split('T')[0];
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const weekStartStr = weekStart.toISOString().split('T')[0];
    const monthStart = new Date();
    monthStart.setDate(1);
    const monthStartStr = monthStart.toISOString().split('T')[0];

    const byResult = Object.values(CallResult).reduce(
      (acc, result) => ({
        ...acc,
        [result]: calls.filter((c) => c.result === result).length,
      }),
      {} as Record<CallResult, number>,
    );

    const thisWeek = calls.filter((c) => c.date >= weekStartStr).length;
    const thisMonth = calls.filter((c) => c.date >= monthStartStr).length;

    return {
      success: true,
      message: 'Statistiques récupérées',
      data: { total: calls.length, byResult, thisWeek, thisMonth },
    };
  }
}
