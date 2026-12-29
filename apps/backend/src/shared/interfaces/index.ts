import {
  UserRole,
  UserStatus,
  ProspectType,
  ProspectStatus,
  PropertyType,
  PropertyStatus,
  CallResult,
  AppointmentType,
  AppointmentStatus,
  ObjectivePeriod,
  ObjectiveType,
  CommissionStatus,
  CalendarActivityType,
  Currency,
} from '../enums/index.js';

export {
  UserRole,
  UserStatus,
  ProspectType,
  ProspectStatus,
  PropertyType,
  PropertyStatus,
  CallResult,
  AppointmentType,
  AppointmentStatus,
  ObjectivePeriod,
  ObjectiveType,
  CommissionStatus,
  CalendarActivityType,
  Currency,
};

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface User extends BaseEntity {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  username: string;
  passwordHash: string;
  accessCodeHash: string;
  accessCodeConfigured?: boolean;
  role: UserRole;
  permissions: string[];
  status: UserStatus;
  lastLoginAt: string | null;
  sessionVersion?: number;
}

export interface Prospect extends BaseEntity {
  agencyName?: string | null;
  secondaryPhone?: string | null;
  country?: string;
  region?: string;
  city?: string;
  gender?: 'male' | 'female' | 'other' | null;
  age?: number | null;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  source?: 'terrain' | 'social_media' | 'other';
  createdById?: string | null;
  type: ProspectType;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  neighborhood: string;
  address: string;
  status: ProspectStatus;
  propertyCount: number;
  propertyTypes: (PropertyType | 'housing' | 'other')[];
  notes: string;
  lastContactAt: string | null;
  nextAction: string | null;
  nextContactAt: string | null;
  assignedUserId: string | null;
  history: ProspectHistoryEntry[];
}

export interface ProspectHistoryEntry {
  id: string;
  date: string;
  userId: string;
  userName: string;
  action: string;
  oldValue?: unknown;
  newValue?: unknown;
  details?: string;
}

export interface Property extends BaseEntity {
  ownerId: string;
  ownerType: ProspectType;
  type: PropertyType;
  description: string;
  city: string;
  neighborhood: string;
  address: string;
  price: number;
  currency: Currency;
  bedrooms: number;
  bathrooms: number;
  surfaceArea: number;
  status: PropertyStatus;
  photos: string[];
  history: PropertyHistoryEntry[];
}

export interface PropertyHistoryEntry {
  id: string;
  date: string;
  userId: string;
  userName: string;
  action: string;
  oldValue?: unknown;
  newValue?: unknown;
  details?: string;
}

export interface Call extends BaseEntity {
  outcome?: 'interested'|'no_answer'|'callback'|'not_interested'|'converted'|'neutral';
  direction?:'incoming'|'outgoing';
  legacyUserId?: string | null;
  prospectId: string;
  userId: string | null;
  date: string;
  time: string;
  duration: number;
  subject: string;
  summary: string;
  result: CallResult;
  oldProspectStatus: ProspectStatus | null;
  newProspectStatus: ProspectStatus;
  importantInfo: string;
  nextAction: string | null;
  nextContactAt: string | null;
  comment: string | null;
}

export interface Appointment extends BaseEntity {
  report?:string;
  title?: string;
  prospectId: string;
  userId: string;
  date: string;
  time: string;
  duration: number;
  type: AppointmentType;
  location: string;
  coordinates: { lat: number; lng: number } | null;
  objective: string;
  additionalInfo: string;
  status: AppointmentStatus;
}

export interface Objective extends BaseEntity {
  userId: string | null;
  period: ObjectivePeriod;
  type: ObjectiveType;
  target: number;
  current: number;
  startDate: string;
  endDate: string;
  isTeamObjective: boolean;
}

export interface Commission extends BaseEntity {
  prospectId: string;
  propertyId: string;
  amount: number;
  percentage: number;
  expectedDate: string;
  paidDate: string | null;
  status: CommissionStatus;
  paidAmount: number;
  remainingAmount: number;
  paymentHistory: CommissionPayment[];
  responsibleUserId: string;
}

export interface CommissionPayment {
  id: string;
  date: string;
  amount: number;
  method: string;
  reference: string | null;
  notes: string | null;
}

export interface CalendarActivity extends BaseEntity {
  automaticPlanId?: string;
  legacyCreatedById?: string | null;
  mode?: 'telephone' | 'visio' | 'presentiel';
  userId: string;
  type: CalendarActivityType;
  title: string;
  description: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  prospectId: string | null;
  propertyId: string | null;
  callId: string | null;
  appointmentId: string | null;
  commissionId: string | null;
  location: string | null;
  status: AppointmentStatus;
  isAllDay: boolean;
}

export interface BackupInfo {
  id: string;
  filename: string;
  createdAt: string;
  size: number;
  tables: string[];
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T | null;
  meta?: PaginationMeta;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ProspectFilters extends PaginationParams {
  search?: string;
  type?: ProspectType;
  status?: ProspectStatus;
  assignedUserId?: string;
  neighborhood?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface PropertyFilters extends PaginationParams {
  search?: string;
  type?: PropertyType;
  status?: PropertyStatus;
  ownerId?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface CallFilters extends PaginationParams {
  search?: string;
  prospectId?: string;
  userId?: string;
  result?: CallResult;
  dateFrom?: string;
  dateTo?: string;
}

export interface AppointmentFilters extends PaginationParams {
  search?: string;
  prospectId?: string;
  userId?: string;
  status?: AppointmentStatus;
  type?: AppointmentType;
  dateFrom?: string;
  dateTo?: string;
}

export interface CommissionFilters extends PaginationParams {
  search?: string;
  prospectId?: string;
  propertyId?: string;
  status?: CommissionStatus;
  responsibleUserId?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface ObjectiveFilters extends PaginationParams {
  userId?: string;
  period?: ObjectivePeriod;
  type?: ObjectiveType;
}

export interface CalendarFilters {
  userId?: string;
  type?: CalendarActivityType;
  status?: AppointmentStatus;
  dateFrom: string;
  dateTo: string;
}

export interface DashboardOverview {
  totalProspects: number;
  totalLandlords: number;
  totalAgencies: number;
  totalProperties: number;
  totalCalls: number;
  upcomingAppointments: number;
  totalCommissions: number;
  pendingCommissions: number;
  prospectsByStatus: Record<ProspectStatus, number>;
  propertiesByType: Record<PropertyType, number>;
  callsByResult: Record<CallResult, number>;
  recentActivity: ActivityItem[];
}

export interface ActivityItem {
  id: string;
  type: string;
  title: string;
  description: string;
  date: string;
  userId: string;
  userName: string;
  prospectId?: string;
  prospectName?: string;
}

export interface StatisticsProspects {
  total: number;
  byStatus: Record<ProspectStatus, number>;
  byType: Record<ProspectType, number>;
  byNeighborhood: Record<string, number>;
  newThisWeek: number;
  newThisMonth: number;
  conversionRate: number;
}

export interface StatisticsCalls {
  total: number;
  byResult: Record<CallResult, number>;
  byUser: Record<string, number>;
  averageDuration: number;
  thisWeek: number;
  thisMonth: number;
}

export interface StatisticsProperties {
  total: number;
  byType: Record<PropertyType, number>;
  byStatus: Record<PropertyStatus, number>;
  byCity: Record<string, number>;
  averagePrice: number;
  publishedThisMonth: number;
}

export interface StatisticsCommissions {
  total: number;
  pending: number;
  paid: number;
  partial: number;
  byUser: Record<string, number>;
  thisMonth: number;
  expectedThisMonth: number;
}
