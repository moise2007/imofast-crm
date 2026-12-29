import { beforeEach, describe, expect, it, vi } from 'vitest';
const { api } = vi.hoisted(() => ({ api: vi.fn() }));
vi.mock('../../frontend/src/hooks/useFetchStore', () => ({ apiFetch: api }));
import prospectService from '../../frontend/src/services/prospect.service';
import detailService from '../../frontend/src/services/prospect-details.service';
const record = {
  id: 'prospect',
  type: 'agency',
  firstName: '',
  lastName: '',
  agencyName: 'Agence',
  phone: '+237699123456',
  email: '',
  neighborhood: 'Centre',
  address: '',
  country: 'Cameroun',
  region: 'Centre',
  city: 'Yaoundé',
  gender: 'female',
  age: 35,
  priority: 'urgent',
  source: 'terrain',
  status: 'new',
  propertyCount: 2,
  propertyTypes: ['housing', 'office'],
  notes: 'Observations',
  lastContactAt: null,
  nextContactAt: null,
  assignedUserId: 'agent',
  createdAt: '2026-12-19T00:00:00Z',
  updatedAt: '2026-12-19T00:00:00Z',
  history: [],
};
describe('Existing French frontend fields match the authenticated backend contract', () => {
  beforeEach(() => api.mockReset());
  it('converts creation fields without creating local users, tokens or IPC records', async () => {
    api.mockResolvedValue({ success: true, data: record });
    const result = await prospectService.create({
      nom: '',
      prenom: '',
      nomAgence: 'Agence',
      telephone: '699123456',
      pays: 'Cameroun',
      region: 'Centre',
      ville: 'Yaoundé',
      source: 'terrain',
      type: 'agency',
      priorite: 'urgent',
      typesBiens: ['logement', 'bureau'],
    });
    expect(api.mock.calls[0][0]).toMatchObject({
      path: 'prospects',
      method: 'POST',
      body: {
        agencyName: 'Agence',
        phone: '699123456',
        country: 'Cameroun',
        propertyTypes: ['housing', 'office'],
      },
    });
    expect(result).toMatchObject({
      nomAgence: 'Agence',
      statut: 'nouveau',
      priorite: 'urgent',
      ville: 'Yaoundé',
      typesBiens: ['logement', 'bureau'],
    });
  });
  it('maps filters, server pagination and explicit clearing of optional fields', async () => {
    api.mockResolvedValue({
      success: true,
      data: [record],
      meta: { page: 2, limit: 10, total: 11, totalPages: 2 },
    });
    const result = await prospectService.getPaginated({
      statut: 'en_cours',
      type: 'agency',
      page: 2,
      limit: 10,
      sortBy: 'nom',
    });
    expect(api.mock.calls[0][0].path).toContain('status=in_progress');
    expect(api.mock.calls[0][0].path).toContain('sortBy=lastName');
    expect(result.pagination).toMatchObject({
      page: 2,
      totalItems: 11,
      hasNextPage: false,
      hasPreviousPage: true,
    });
    api.mockResolvedValue({ success: true, data: record });
    await prospectService.update('prospect', {
      email: null,
      quartier: null,
      besoin: null,
      assignedToId: null,
    });
    expect(api.mock.calls[1][0].body).toEqual({
      email: null,
      neighborhood: '',
      notes: '',
      assignedUserId: null,
    });
  });
  it('records calls through the server without accepting a renderer-supplied user identity', async () => {
    api.mockResolvedValue({
      success: true,
      data: {
        id: 'call',
        prospectId: 'prospect',
        userId: 'server-user',
        date: '2026-12-19',
        time: '09:00',
        duration: 5,
        subject: 'Contact',
        summary: '',
        result: 'positive',
        newProspectStatus: 'in_progress',
        importantInfo: '',
        nextAction: null,
        createdAt: '2026-12-19',
        updatedAt: '2026-12-19',
      },
    });
    const result = await detailService.createCall({
      prospectId: 'prospect',
      userId: 'forged',
      date: '2026-12-19',
      time: '09:00',
      duration: 5,
      subject: 'Contact',
      result: 'positif',
      statusAfterCall: 'en_cours',
    });
    expect(api.mock.calls[0][0].path).toBe('prospects/prospect/calls');
    expect(api.mock.calls[0][0].body).not.toHaveProperty('userId');
    expect(result).toMatchObject({
      result: 'positif',
      statusAfterCall: 'en_cours',
      userId: 'server-user',
    });
  });
});
