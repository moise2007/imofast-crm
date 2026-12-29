export enum UserRole {
  SUPER_ADMIN = 'super_admin',
  ADMIN = 'admin',
  MANAGER = 'manager',
  AGENT = 'agent',
}

export enum UserStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
}

export enum ProspectType {
  INDIVIDUAL = 'individual',
  INVESTOR = 'investor',
  BUSINESS = 'business',
  OTHER = 'other',
  LANDLORD = 'landlord',
  AGENCY = 'agency',
}

export enum ProspectStatus {
  NEW = 'new',
  RELUCTANT = 'reluctant',
  IN_PROGRESS = 'in_progress',
  CLOSED = 'closed',
}

export enum PropertyType {
  APARTMENT = 'apartment',
  ROOM = 'room',
  STUDIO = 'studio',
  VILLA = 'villa',
  HOUSE = 'house',
  DUPLEX = 'duplex',
  LAND = 'land',
  SHOP = 'shop',
  OFFICE = 'office',
}

export enum PropertyStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
}

export enum CallResult {
  POSITIVE = 'positive',
  NEUTRAL = 'neutral',
  NEGATIVE = 'negative',
}

export enum AppointmentType {
  PHONE = 'phone',
  PHYSICAL = 'physical',
  VIDEO = 'video',
}

export enum AppointmentStatus {
  SCHEDULED = 'scheduled',
  CONFIRMED = 'confirmed',
  COMPLETED = 'completed',
  MISSED = 'missed',
  CANCELLED = 'cancelled',
}

export enum ObjectivePeriod {
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
}

export enum ObjectiveType {
  LANDLORDS_CONTACTED = 'landlords_contacted',
  PROSPECTS_REGISTERED = 'prospects_registered',
  PROPERTIES_PUBLISHED = 'properties_published',
  CALLS_MADE = 'calls_made',
  APPOINTMENTS_COMPLETED = 'appointments_completed',
}

export enum CommissionStatus {
  PENDING = 'pending',
  PARTIAL = 'partial',
  PAID = 'paid',
}

export enum CalendarActivityType {
  EMAIL = 'email',
  OTHER = 'other',
  CALL = 'call',
  APPOINTMENT = 'appointment',
  VISIT = 'visit',
  PHOTO_SESSION = 'photo_session',
  COMMISSION_COLLECTION = 'commission_collection',
}

export enum Currency {
  EUR = 'EUR',
  USD = 'USD',
  MAD = 'MAD',
}
