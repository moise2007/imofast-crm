import { StorageService } from '../../common/storage/storage.service.js';
import { CallsService } from '../calls/calls.service.js';
import { CalendarService } from '../calendar/calendar.service.js';
import {
  ProspectsService,
  type ProspectActor,
} from '../prospects/prospects.service.js';
import type { CallFiltersDto } from '../../shared/dtos/index.js';
import type { User } from '../../shared/interfaces/index.js';
export class CallTrackingService {
  constructor(
    private readonly storage: StorageService,
    private readonly calls: CallsService,
    private readonly prospects: ProspectsService,
    private readonly calendar: CalendarService,
  ) {}
  async get(filters: CallFiltersDto, actor: ProspectActor) {
    const prospects = await this.prospects.findAllVisible(actor),
      users = await this.storage.read({
        filename: 'users.json',
        defaultData: [] as User[],
      });
    const contact = (id: string, userId: string | null) => {
      const p = prospects.find((p) => p.id === id),
        u = users.find((u) => u.id === userId);
      return {
        prospectName:
          p?.agencyName || `${p?.firstName ?? ''} ${p?.lastName ?? ''}`.trim(),
        prospectType: p?.type ?? 'other',
        phone: p?.phone ?? '',
        location: [p?.city, p?.neighborhood].filter(Boolean).join(', '),
        agencyName: p?.agencyName ?? '',
        userName: u
          ? `${u.firstName} ${u.lastName}`.trim()
          : 'Historique importé',
      };
    };
    const result = await this.calls.findWithFilters(filters, actor);
    const pending = (await this.calendar.findAll())
      .filter(
        (e) =>
          e.type === 'call' &&
          !e.callId &&
          ['scheduled', 'confirmed', 'missed'].includes(e.status) &&
          e.prospectId &&
          prospects.some((p) => p.id === e.prospectId) &&
          (actor.role !== 'agent' || e.userId === actor.userId),
      )
      .sort((a, b) =>
        `${a.startDate}${a.startTime}`.localeCompare(
          `${b.startDate}${b.startTime}`,
        ),
      )
      .map((e) => ({
        ...e,
        ...contact(e.prospectId!, e.userId),
        canEdit: e.userId === actor.userId,
      }));
    return {
      success: true,
      message: 'Suivi des appels récupéré',
      data: {
        records: result.data.map((c) => ({
          ...c,
          ...contact(c.prospectId, c.userId),
          canEdit: actor.role !== 'agent' || c.userId === actor.userId,
        })),
        pending,
      },
      meta: result.meta,
    };
  }
}
