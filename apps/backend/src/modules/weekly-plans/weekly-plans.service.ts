import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  IsArray,
  IsIn,
  IsInt,
  IsString,
  Matches,
  Max,
  Min,
  ValidateNested,
  ArrayMinSize,
  ArrayMaxSize,
  IsOptional,
  IsUUID,
} from 'class-validator';
import { Type, plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { StorageService } from '../../common/storage/storage.service.js';
import { generateId, nowISO } from '../../shared/utils/index.js';
import type { ProspectActor } from '../prospects/prospects.service.js';
import type {
  Prospect,
  Call,
  Property,
  Appointment,
  Commission,
} from '../../shared/interfaces/index.js';
const categories = [
  'appels',
  'prospects',
  'bailleurs',
  'agences',
  'annonces',
  'relances',
  'rendezvous',
  'qualification',
  'transactions',
  'commissions',
] as const;
type Category = (typeof categories)[number];
const labels: Record<Category, [string, string]> = {
  appels: ['Passer des appels', 'appels'],
  prospects: ['Acquérir de nouveaux prospects', 'prospects'],
  bailleurs: ['Convertir des bailleurs', 'bailleurs'],
  agences: ['Convertir des agences', 'agences'],
  annonces: ['Obtenir des annonces', 'annonces'],
  relances: ['Effectuer des relances', 'relances'],
  rendezvous: ['Organiser des rendez-vous', 'rendez-vous'],
  qualification: ['Qualifier les prospects', 'prospects qualifiés'],
  transactions: ['Réaliser des transactions', 'transactions réglées'],
  commissions: ['Obtenir des commissions', 'FCFA'],
};
export class WeeklyTargetDto {
  @IsIn(categories) category: Category;
  @IsInt() @Min(1) @Max(1000000000) target: number;
}
export class SaveWeeklyPlanDto {
  @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/) startDate: string;
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => WeeklyTargetDto)
  objectives: WeeklyTargetDto[];
  @IsOptional() @IsUUID() userId?: string;
}
interface Plan {
  id: string;
  userId: string;
  startDate: string;
  endDate: string;
  objectives: WeeklyTargetDto[];
  createdAt: string;
  updatedAt: string;
}
@Injectable()
export class WeeklyPlansService {
  private readonly options = {
    filename: 'weekly-plans.json',
    defaultData: [] as Plan[],
  };
  constructor(private readonly storage: StorageService) {}
  async save(input: SaveWeeklyPlanDto, actor: ProspectActor, id?: string) {
    const dto = plainToInstance(SaveWeeklyPlanDto, input);
    if (
      validateSync(dto, { whitelist: true, forbidNonWhitelisted: true }).length
    )
      throw new BadRequestException(
        'Objectifs invalides : catégories et nombres entiers positifs requis.',
      );
    if (dto.userId && dto.userId !== actor.userId)
      throw new BadRequestException('Planification personnelle uniquement.');
    const start = new Date(`${dto.startDate}T00:00:00Z`);
    if (
      !Number.isFinite(+start) ||
      start.toISOString().slice(0, 10) !== dto.startDate ||
      start.getUTCDay() !== 1
    )
      throw new BadRequestException(
        'La semaine doit commencer un lundi valide.',
      );
    // Actual server time enforces the lock; a late offline command remains a visible conflict.
    if (dto.startDate <= new Date().toISOString().slice(0, 10))
      throw new ConflictException(
        'Cette semaine a commencé : sa planification est verrouillée.',
      );
    if (
      new Set(dto.objectives.map((o) => o.category)).size !==
      dto.objectives.length
    )
      throw new BadRequestException(
        'Une catégorie ne peut apparaître qu’une fois.',
      );
    return this.storage.transaction(async () => {
      const plans = await this.storage.read(this.options);
      const existing = id
        ? plans.find((p) => p.id === id && p.userId === actor.userId)
        : undefined;
      if (id && !existing)
        throw new NotFoundException('Planification introuvable');
      if (existing && existing.startDate !== dto.startDate)
        throw new BadRequestException('La semaine ne peut pas être déplacée.');
      if (
        plans.some(
          (p) =>
            p.userId === actor.userId &&
            p.startDate === dto.startDate &&
            p.id !== id,
        )
      )
        throw new ConflictException(
          'Une planification existe déjà pour cette semaine.',
        );
      start.setUTCDate(start.getUTCDate() + 6);
      const plan: Plan = {
        id: existing?.id ?? generateId(),
        userId: actor.userId,
        startDate: dto.startDate,
        endDate: start.toISOString().slice(0, 10),
        objectives: dto.objectives.map((o) => ({
          category: o.category,
          target: o.target,
        })),
        createdAt: existing?.createdAt ?? nowISO(),
        updatedAt: nowISO(),
      };
      await this.storage.write(this.options, [
        ...plans.filter((p) => p.id !== plan.id),
        plan,
      ]);
      return {
        success: true,
        message: 'Planification enregistrée',
        data: await this.present(plan, actor),
      };
    });
  }
  async list(actor: ProspectActor) {
    return this.storage.transaction(async () => {
      const plans = (await this.storage.read(this.options)).filter(
        (p) => p.userId === actor.userId,
      );
      return {
        success: true,
        message: 'Planifications récupérées',
        data: await Promise.all(plans.map((p) => this.present(p, actor))),
      };
    });
  }
  private async present(plan: Plan, actor: ProspectActor) {
    const read = <T>(name: string) =>
      this.storage.read({ filename: `${name}.json`, defaultData: [] as T[] });
    const [prospects, calls, properties, appointments, commissions] =
      await Promise.all([
        read<Prospect>('prospects'),
        read<Call>('calls'),
        read<Property>('properties'),
        read<Appointment>('appointments'),
        read<Commission>('commissions'),
      ]);
    const inside = (date: string | null | undefined) =>
      Boolean(
        date &&
        date.slice(0, 10) >= plan.startDate &&
        date.slice(0, 10) <= plan.endDate,
      );
    const owned = (p: Prospect) =>
      p.assignedUserId === actor.userId ||
      (!p.assignedUserId && p.createdById === actor.userId);
    const personal = prospects.filter(owned),
      ids = new Set(personal.map((p) => p.id));
    const myCalls = calls.filter(
      (c) => c.userId === actor.userId && inside(c.date),
    );
    const converted = (p: Prospect) =>
      p.history.some(
        (h) =>
          h.userId === actor.userId &&
          inside(h.date) &&
          h.action === 'STATUS_CHANGED' &&
          (h.newValue === 'closed' ||
            (h.newValue as { status?: string })?.status === 'closed'),
      );
    const paid = commissions.filter(
      (c) => c.responsibleUserId === actor.userId,
    );
    const progress: Record<Category, number> = {
      appels: myCalls.length,
      prospects: personal.filter(
        (p) => p.createdById === actor.userId && inside(p.createdAt),
      ).length,
      bailleurs: personal.filter((p) => p.type === 'landlord' && converted(p))
        .length,
      agences: personal.filter((p) => p.type === 'agency' && converted(p))
        .length,
      annonces: properties.filter(
        (p) =>
          ids.has(p.ownerId) &&
          p.status === 'published' &&
          (p.history.some(
            (h) =>
              h.userId === actor.userId &&
              inside(h.date) &&
              (h.action === 'PUBLISHED' ||
                (h.newValue as { status?: string })?.status === 'published'),
          ) ||
            inside(p.createdAt)),
      ).length,
      relances: myCalls.filter(
        (c) => c.oldProspectStatus !== null && c.oldProspectStatus !== 'new',
      ).length,
      rendezvous: appointments.filter(
        (a) =>
          a.userId === actor.userId &&
          inside(a.date) &&
          a.status !== 'cancelled',
      ).length,
      qualification: personal.filter((p) =>
        p.history.some(
          (h) =>
            h.userId === actor.userId &&
            inside(h.date) &&
            h.action === 'STATUS_CHANGED' &&
            (h.newValue === 'in_progress' ||
              (h.newValue as { status?: string })?.status === 'in_progress'),
        ),
      ).length,
      transactions: new Set(
        paid
          .filter((c) => c.status === 'paid' && inside(c.paidDate))
          .map((c) => c.propertyId),
      ).size,
      commissions: paid.reduce(
        (sum, c) =>
          sum +
          c.paymentHistory
            .filter((p) => inside(p.date))
            .reduce((n, p) => n + p.amount, 0),
        0,
      ),
    };
    return {
      ...plan,
      objectives: plan.objectives.map((o) => ({
        ...o,
        id: `${plan.id}:${o.category}`,
        title: labels[o.category][0],
        description:
          'Progression calculée à partir des opérations enregistrées.',
        unit: labels[o.category][1],
        progress: progress[o.category],
      })),
    };
  }
}
