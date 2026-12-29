import { Injectable, NotFoundException } from '@nestjs/common';
import { StorageService } from '../../common/storage/storage.service.js';
import {
  CreateObjectiveDto,
  UpdateObjectiveDto,
  ObjectiveFiltersDto,
} from '../../shared/dtos/index.js';
import {
  Objective,
  ObjectivePeriod,
  ObjectiveType,
  ApiResponse,
  PaginationMeta,
} from '../../shared/interfaces/index.js';
import { CallsService } from '../calls/calls.service.js';
import { ProspectsService } from '../prospects/prospects.service.js';
import { PropertiesService } from '../properties/properties.service.js';
import { AppointmentsService } from '../appointments/appointments.service.js';
import {
  generateId,
  nowISO,
  paginate,
  sortBy,
  calculatePercentage,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
} from '../../shared/utils/index.js';

@Injectable()
export class ObjectivesService {
  private readonly FILENAME = 'objectives.json';

  constructor(
    private readonly storage: StorageService,
    private readonly callsService: CallsService,
    private readonly prospectsService: ProspectsService,
    private readonly propertiesService: PropertiesService,
    private readonly appointmentsService: AppointmentsService,
  ) {}

  private getDefaultObjectives(): Objective[] {
    return [];
  }

  private validateObjective(data: unknown): data is Objective[] {
    return Array.isArray(data);
  }

  async findAll(): Promise<Objective[]> {
    return this.storage.read<Objective[]>({
      filename: this.FILENAME,
      defaultData: this.getDefaultObjectives(),
      validate: this.validateObjective,
    });
  }

  async findById(id: string): Promise<Objective | null> {
    const objectives = await this.findAll();
    return objectives.find((o) => o.id === id) || null;
  }

  async findWithFilters(
    filters: ObjectiveFiltersDto,
  ): Promise<{ data: Objective[]; meta: PaginationMeta }> {
    let objectives = await this.findAll();

    if (filters.userId) {
      objectives = objectives.filter((o) => o.userId === filters.userId);
    }

    if (filters.period) {
      objectives = objectives.filter((o) => o.period === filters.period);
    }

    if (filters.type) {
      objectives = objectives.filter((o) => o.type === filters.type);
    }

    objectives = sortBy(
      objectives,
      filters.sortBy || 'createdAt',
      filters.sortOrder || 'desc',
    );

    return paginate(objectives, filters.page || 1, filters.limit || 20);
  }

  async calculateProgress(objective: Objective): Promise<number> {
    const inside = (date: string) =>
      date.slice(0, 10) >= objective.startDate.slice(0, 10) &&
      date.slice(0, 10) <= objective.endDate.slice(0, 10);
    const userId = objective.isTeamObjective ? null : objective.userId;
    const prospects = await this.prospectsService.findAll();
    const owned = new Set(
      prospects
        .filter(
          (p) =>
            !userId ||
            p.assignedUserId === userId ||
            (!p.assignedUserId && p.createdById === userId),
        )
        .map((p) => p.id),
    );
    const calls = (await this.callsService.findAll()).filter(
      (c) => (!userId || c.userId === userId) && inside(c.date),
    );
    switch (objective.type) {
      case ObjectiveType.LANDLORDS_CONTACTED: {
        const landlords = new Set(
          prospects.filter((p) => p.type === 'landlord').map((p) => p.id),
        );
        return new Set(
          calls
            .filter((c) => landlords.has(c.prospectId))
            .map((c) => c.prospectId),
        ).size;
      }
      case ObjectiveType.PROSPECTS_REGISTERED:
        return prospects.filter(
          (p) => (!userId || p.createdById === userId) && inside(p.createdAt),
        ).length;
      case ObjectiveType.PROPERTIES_PUBLISHED:
        return (await this.propertiesService.findAll()).filter(
          (p) =>
            owned.has(p.ownerId) &&
            p.status === 'published' &&
            inside(p.createdAt),
        ).length;
      case ObjectiveType.CALLS_MADE:
        return calls.length;
      case ObjectiveType.APPOINTMENTS_COMPLETED:
        return (await this.appointmentsService.findAll()).filter(
          (a) =>
            (!userId || a.userId === userId) &&
            inside(a.date) &&
            a.status === 'completed',
        ).length;
      default:
        return 0;
    }
  }

  async create(
    createObjectiveDto: CreateObjectiveDto,
    userId: string,
  ): Promise<ApiResponse<Objective>> {
    return this.storage.transaction(() =>
      this.createInTransaction(createObjectiveDto, userId),
    );
  }

  private async createInTransaction(
    createObjectiveDto: CreateObjectiveDto,
    userId: string,
  ): Promise<ApiResponse<Objective>> {
    const objectives = await this.findAll();

    const newObjective: Objective = {
      id: generateId(),
      userId: createObjectiveDto.isTeamObjective
        ? null
        : createObjectiveDto.userId || userId,
      period: createObjectiveDto.period,
      type: createObjectiveDto.type,
      target: createObjectiveDto.target,
      current: 0,
      startDate: createObjectiveDto.startDate,
      endDate: createObjectiveDto.endDate,
      isTeamObjective: createObjectiveDto.isTeamObjective || false,
      createdAt: nowISO(),
      updatedAt: nowISO(),
    };

    objectives.push(newObjective);
    await this.storage.write(
      {
        filename: this.FILENAME,
        defaultData: this.getDefaultObjectives(),
        validate: this.validateObjective,
      },
      objectives,
    );

    return {
      success: true,
      message: 'Objectif créé avec succès',
      data: newObjective,
    };
  }

  async update(
    id: string,
    updateObjectiveDto: UpdateObjectiveDto,
  ): Promise<ApiResponse<Objective>> {
    return this.storage.transaction(() =>
      this.updateInTransaction(id, updateObjectiveDto),
    );
  }

  private async updateInTransaction(
    id: string,
    updateObjectiveDto: UpdateObjectiveDto,
  ): Promise<ApiResponse<Objective>> {
    const objectives = await this.findAll();
    const index = objectives.findIndex((o) => o.id === id);

    if (index === -1) {
      throw new NotFoundException('Objectif non trouvé');
    }

    const updatedObjective = {
      ...objectives[index],
      ...updateObjectiveDto,
      updatedAt: nowISO(),
    };

    objectives[index] = updatedObjective;
    await this.storage.write(
      {
        filename: this.FILENAME,
        defaultData: this.getDefaultObjectives(),
        validate: this.validateObjective,
      },
      objectives,
    );

    return {
      success: true,
      message: 'Objectif mis à jour avec succès',
      data: updatedObjective,
    };
  }

  async delete(id: string): Promise<ApiResponse<null>> {
    return this.storage.transaction(() => this.deleteInTransaction(id));
  }

  private async deleteInTransaction(id: string): Promise<ApiResponse<null>> {
    const objectives = await this.findAll();
    const index = objectives.findIndex((o) => o.id === id);

    if (index === -1) {
      throw new NotFoundException('Objectif non trouvé');
    }

    objectives.splice(index, 1);
    await this.storage.write(
      {
        filename: this.FILENAME,
        defaultData: this.getDefaultObjectives(),
        validate: this.validateObjective,
      },
      objectives,
    );

    return {
      success: true,
      message: 'Objectif supprimé avec succès',
      data: null,
    };
  }

  async refreshProgress(id: string): Promise<ApiResponse<Objective>> {
    return this.storage.transaction(() =>
      this.refreshProgressInTransaction(id),
    );
  }

  private async refreshProgressInTransaction(
    id: string,
  ): Promise<ApiResponse<Objective>> {
    const objective = await this.findById(id);
    if (!objective) {
      throw new NotFoundException('Objectif non trouvé');
    }

    const current = await this.calculateProgress(objective);
    return this.update(id, { current });
  }

  async refreshAllProgress(): Promise<ApiResponse<number>> {
    return this.storage.transaction(() =>
      this.refreshAllProgressInTransaction(),
    );
  }

  private async refreshAllProgressInTransaction(): Promise<
    ApiResponse<number>
  > {
    const objectives = await this.findAll();
    let updated = 0;

    for (const objective of objectives) {
      const current = await this.calculateProgress(objective);
      if (current !== objective.current) {
        await this.update(objective.id, { current });
        updated++;
      }
    }

    return {
      success: true,
      message: `${updated} objectifs mis à jour`,
      data: updated,
    };
  }

  async getProgress(
    userId?: string,
  ): Promise<
    ApiResponse<{ objectives: (Objective & { percentage: number })[] }>
  > {
    let objectives = await this.findAll();

    if (userId) {
      objectives = objectives.filter(
        (o) => o.userId === userId || o.isTeamObjective,
      );
    }

    const objectivesWithProgress = await Promise.all(
      objectives.map(async (o) => {
        const current = await this.calculateProgress(o);
        return {
          ...o,
          current,
          percentage: calculatePercentage(current, o.target),
        };
      }),
    );

    return {
      success: true,
      message: 'Progression récupérée',
      data: { objectives: objectivesWithProgress },
    };
  }
}
