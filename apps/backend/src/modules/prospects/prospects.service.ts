import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { StorageService } from '../../common/storage/storage.service.js';
import {
  CreateProspectDto,
  UpdateProspectDto,
  ProspectFiltersDto,
  normalizePhone,
} from './dto/prospect.dto.js';
import {
  Prospect,
  ProspectType,
  ProspectStatus,
  ApiResponse,
  PaginationMeta,
  ProspectHistoryEntry,
  User,
  UserRole,
  Call,
  Appointment,
  CalendarActivity,
  Property,
} from '../../shared/interfaces/index.js';
import {
  generateId,
  nowISO,
  paginate,
  sortBy,
} from '../../shared/utils/index.js';

export interface ProspectActor {
  userId: string;
  username: string;
  role: string;
}
const text = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
const options = {
  filename: 'prospects.json',
  defaultData: [] as Prospect[],
  validate: (v: unknown): v is Prospect[] =>
    Array.isArray(v) &&
    v.every(
      (p) =>
        p &&
        typeof p.id === 'string' &&
        typeof p.phone === 'string' &&
        Array.isArray(p.history),
    ),
};

@Injectable()
export class ProspectsService {
  constructor(private readonly storage: StorageService) {}
  async findAll(): Promise<Prospect[]> {
    return this.storage.read(options);
  }
  async findAllVisible(actor?: ProspectActor): Promise<Prospect[]> {
    return (await this.findAll()).filter((p) => this.visible(p, actor));
  }
  async findById(id: string): Promise<Prospect | null> {
    return (await this.findAll()).find((p) => p.id === id) ?? null;
  }
  private visible(prospect: Prospect, actor?: ProspectActor): boolean {
    return (
      !actor ||
      actor.role !== UserRole.AGENT ||
      prospect.assignedUserId === actor.userId ||
      (!prospect.assignedUserId && prospect.createdById === actor.userId)
    );
  }
  async requireAccessible(
    id: string,
    actor?: ProspectActor,
  ): Promise<Prospect> {
    const p = await this.findById(id);
    if (!p || !this.visible(p, actor))
      throw new NotFoundException('Prospect non trouvé');
    return p;
  }
  async findWithFilters(
    filters: ProspectFiltersDto,
    actor?: ProspectActor,
  ): Promise<{ data: Prospect[]; meta: PaginationMeta }> {
    if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo)
      throw new BadRequestException(
        'La date de début doit précéder la date de fin',
      );
    let rows = (await this.findAll()).filter((p) => this.visible(p, actor));
    if (filters.search) {
      const query = text(filters.search.trim());
      rows = rows.filter((p) =>
        [
          p.firstName,
          p.lastName,
          p.agencyName,
          p.phone,
          p.secondaryPhone,
          p.email,
          p.city,
          p.region,
          p.country,
          p.neighborhood,
          p.address,
          p.notes,
        ].some((v) => v && text(v).includes(query)),
      );
    }
    for (const field of [
      'type',
      'status',
      'priority',
      'source',
      'assignedUserId',
      'country',
      'region',
      'city',
      'neighborhood',
    ] as const) {
      if (filters[field])
        rows = rows.filter((p) => p[field] === filters[field]);
    }
    if (filters.dateFrom)
      rows = rows.filter((p) => p.createdAt >= filters.dateFrom!);
    if (filters.dateTo) {
      const end =
        filters.dateTo.length === 10
          ? `${filters.dateTo}T23:59:59.999Z`
          : filters.dateTo;
      rows = rows.filter((p) => p.createdAt <= end);
    }
    const field = filters.sortBy ?? 'createdAt';
    if (field === 'priority') {
      const ranks = { low: 0, medium: 1, high: 2, urgent: 3 };
      rows.sort(
        (a, b) =>
          (ranks[a.priority ?? 'medium'] - ranks[b.priority ?? 'medium']) *
          (filters.sortOrder === 'asc' ? 1 : -1),
      );
    } else rows = sortBy(rows, field, filters.sortOrder ?? 'desc');
    return paginate(rows, filters.page ?? 1, filters.limit ?? 20);
  }
  private validate<T extends CreateProspectDto | UpdateProspectDto>(
    input: T,
    update: boolean,
  ): T {
    const dto = plainToInstance(
      update ? UpdateProspectDto : CreateProspectDto,
      input,
    );
    const errors = validateSync(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    if (errors.length)
      throw new BadRequestException(
        errors.flatMap((e) => Object.values(e.constraints ?? {})),
      );
    return Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    ) as T;
  }
  private async checkAssignment(
    id: string | null | undefined,
    actor?: ProspectActor,
  ): Promise<void> {
    if (!id) return;
    if (actor?.role === UserRole.AGENT && id !== actor.userId)
      throw new ForbiddenException(
        'Seul un responsable peut attribuer un prospect à un autre utilisateur',
      );
    const users = await this.storage.read({
      filename: 'users.json',
      defaultData: [] as User[],
    });
    if (!users.some((u) => u.id === id && u.status === 'active'))
      throw new BadRequestException(
        'Le responsable doit être un utilisateur actif',
      );
  }
  private checkIdentity(
    p: Pick<Prospect, 'firstName' | 'lastName' | 'agencyName'>,
  ): void {
    if (![p.firstName, p.lastName, p.agencyName].some((v) => v?.trim()))
      throw new BadRequestException(
        'Renseignez un nom, un prénom ou un nom d’agence',
      );
  }
  private checkDuplicate(
    rows: Prospect[],
    p: Pick<Prospect, 'phone' | 'email'>,
    exclude?: string,
  ): void {
    if (
      rows.some(
        (r) =>
          r.id !== exclude &&
          (normalizePhone(r.phone, r.country) === p.phone ||
            (p.email &&
              r.email?.trim().toLowerCase() === p.email.toLowerCase())),
      )
    )
      throw new ConflictException(
        'Un prospect possède déjà ce téléphone ou cette adresse email',
      );
  }
  private history(
    userId: string,
    userName: string,
    action: string,
    oldValue?: unknown,
    newValue?: unknown,
  ): ProspectHistoryEntry {
    return {
      id: generateId(),
      date: nowISO(),
      userId,
      userName,
      action,
      oldValue,
      newValue,
    };
  }
  async create(
    input: CreateProspectDto,
    userId: string,
    userName: string,
    actor?: ProspectActor,
  ): Promise<ApiResponse<Prospect>> {
    const dto = this.validate(input, false);
    return this.storage.transaction(async () => {
      const rows = await this.findAll();
      const assignedUserId = dto.assignedUserId ?? (actor ? userId : null);
      await this.checkAssignment(assignedUserId, actor);
      const p: Prospect = {
        id: generateId(),
        type: dto.type,
        firstName: dto.firstName?.trim() ?? '',
        lastName: dto.lastName?.trim() ?? '',
        agencyName: dto.agencyName?.trim() || null,
        phone: dto.phone,
        secondaryPhone: dto.secondaryPhone || null,
        email: dto.email?.trim().toLowerCase() || '',
        country: dto.country?.trim() ?? '',
        region: dto.region?.trim() ?? '',
        city: dto.city?.trim() ?? '',
        neighborhood: dto.neighborhood?.trim() ?? '',
        address: dto.address?.trim() ?? '',
        status: dto.status ?? ProspectStatus.NEW,
        priority: dto.priority ?? 'medium',
        source: dto.source ?? 'other',
        gender: dto.gender ?? null,
        age: dto.age ?? null,
        propertyCount: dto.propertyCount ?? 0,
        propertyTypes: dto.propertyTypes ?? [],
        notes: dto.notes?.trim() ?? '',
        lastContactAt: null,
        nextAction: dto.nextAction ?? null,
        nextContactAt: dto.nextContactAt ?? null,
        createdById: userId,
        assignedUserId,
        history: [this.history(userId, userName, 'CREATED')],
        createdAt: nowISO(),
        updatedAt: nowISO(),
      };
      this.checkIdentity(p);
      this.checkDuplicate(rows, p);
      rows.push(p);
      await this.storage.write(options, rows);
      return { success: true, message: 'Prospect créé avec succès', data: p };
    });
  }
  async update(
    id: string,
    input: UpdateProspectDto,
    userId: string,
    userName: string,
    actor?: ProspectActor,
    action = 'UPDATED',
  ): Promise<ApiResponse<Prospect>> {
    const dto = this.validate(input, true);
    return this.storage.transaction(async () => {
      const old = await this.requireAccessible(id, actor);
      if ('assignedUserId' in dto) {
        if (
          actor?.role === UserRole.AGENT &&
          dto.assignedUserId !== old.assignedUserId
        )
          throw new ForbiddenException(
            'Seul un responsable peut modifier l’attribution',
          );
        if (dto.assignedUserId !== old.assignedUserId)
          await this.checkAssignment(dto.assignedUserId, actor);
      }
      const p: Prospect = {
        ...old,
        ...dto,
        firstName: dto.firstName?.trim() ?? old.firstName,
        lastName: dto.lastName?.trim() ?? old.lastName,
        email:
          dto.email === null
            ? ''
            : (dto.email?.trim().toLowerCase() ?? old.email),
        updatedAt: nowISO(),
      };
      this.checkIdentity(p);
      const rows = await this.findAll();
      this.checkDuplicate(rows, p, id);
      const before = Object.fromEntries(
        Object.keys(dto).map((key) => [key, old[key as keyof Prospect]]),
      );
      p.history = [
        ...old.history,
        this.history(userId, userName, action, before, dto),
      ];
      rows[rows.findIndex((r) => r.id === id)] = p;
      await this.storage.write(options, rows);
      return {
        success: true,
        message: 'Prospect mis à jour avec succès',
        data: p,
      };
    });
  }
  async delete(id: string, actor?: ProspectActor): Promise<ApiResponse<null>> {
    return this.storage.transaction(async () => {
      await this.requireAccessible(id, actor);
      for (const [filename, field] of [
        ['properties.json', 'ownerId'],
        ['calls.json', 'prospectId'],
        ['appointments.json', 'prospectId'],
        ['commissions.json', 'prospectId'],
        ['calendar.json', 'prospectId'],
      ] as const) {
        const related = await this.storage.read({
          filename,
          defaultData: [] as Record<string, unknown>[],
        });
        if (related.some((r) => r[field] === id))
          throw new ConflictException(
            'Suppression impossible : ce prospect possède des biens ou un historique d’activités',
          );
      }
      await this.storage.write(
        options,
        (await this.findAll()).filter((p) => p.id !== id),
      );
      return {
        success: true,
        message: 'Prospect supprimé avec succès',
        data: null,
      };
    });
  }
  async getHistory(
    id: string,
    actor?: ProspectActor,
  ): Promise<ApiResponse<ProspectHistoryEntry[]>> {
    const p = await this.requireAccessible(id, actor);
    return {
      success: true,
      message: 'Historique récupéré',
      data: [...p.history].sort((a, b) => b.date.localeCompare(a.date)),
    };
  }
  async getActivities(
    id: string,
    actor?: ProspectActor,
  ): Promise<
    ApiResponse<{
      calls: Call[];
      appointments: Appointment[];
      activities: CalendarActivity[];
      properties: Property[];
    }>
  > {
    return this.storage.transaction(async () => {
      await this.requireAccessible(id, actor);
      const calls = (
        await this.storage.read({
          filename: 'calls.json',
          defaultData: [] as Call[],
        })
      )
        .filter((c) => c.prospectId === id)
        .sort((a, b) =>
          `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`),
        );
      const appointments = (
        await this.storage.read({
          filename: 'appointments.json',
          defaultData: [] as Appointment[],
        })
      ).filter((a) => a.prospectId === id);
      const activities = (
        await this.storage.read({
          filename: 'calendar.json',
          defaultData: [] as CalendarActivity[],
        })
      ).filter((a) => a.prospectId === id);
      const properties = (
        await this.storage.read({
          filename: 'properties.json',
          defaultData: [] as Property[],
        })
      ).filter((p) => p.ownerId === id);
      return {
        success: true,
        message: 'Activités récupérées',
        data: { calls, appointments, activities, properties },
      };
    });
  }
  async updateLastContact(id: string, date: string): Promise<void> {
    return this.storage.transaction(async () => {
      const rows = await this.findAll();
      const p = rows.find((p) => p.id === id);
      if (!p) throw new NotFoundException('Prospect non trouvé');
      if (!p.lastContactAt || date > p.lastContactAt) p.lastContactAt = date;
      p.updatedAt = nowISO();
      await this.storage.write(options, rows);
    });
  }
  async updateStatus(
    id: string,
    status: ProspectStatus,
    userId: string,
    userName: string,
    actor?: ProspectActor,
  ): Promise<ApiResponse<Prospect>> {
    return this.update(
      id,
      { status },
      userId,
      userName,
      actor,
      'STATUS_CHANGED',
    );
  }
  async getStats(actor?: ProspectActor) {
    const rows = (await this.findAll()).filter((p) => this.visible(p, actor));
    const byStatus = Object.fromEntries(
      Object.values(ProspectStatus).map((s) => [
        s,
        rows.filter((p) => p.status === s).length,
      ]),
    ) as Record<ProspectStatus, number>;
    const byType = Object.fromEntries(
      Object.values(ProspectType).map((t) => [
        t,
        rows.filter((p) => p.type === t).length,
      ]),
    ) as Record<ProspectType, number>;
    return {
      success: true,
      message: 'Statistiques récupérées',
      data: {
        total: rows.length,
        byStatus,
        byType,
        propertyCount: rows.reduce((n, p) => n + p.propertyCount, 0),
      },
    };
  }
}
