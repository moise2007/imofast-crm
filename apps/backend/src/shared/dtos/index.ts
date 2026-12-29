import {
  Equals,
  Matches,
  IsIn,
  IsString,
  IsEmail,
  IsPhoneNumber,
  IsEnum,
  IsOptional,
  IsInt,
  IsNumber,
  IsBoolean,
  IsArray,
  ValidateIf,
  ValidateNested,
  IsDateString,
  Min,
  Max,
  Length,
  IsUUID,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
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

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */

export class CreateUserDto {
  @IsString()
  @Length(1, 100)
  firstName: string;

  @IsString()
  @Length(1, 100)
  lastName: string;

  @IsEmail()
  email: string;

  @IsPhoneNumber()
  phone: string;

  @IsString()
  @Length(3, 50)
  username: string;

  @IsString()
  @Length(6, 100)
  password: string;

  @IsString()
  @Length(6, 6)
  accessCode: string;

  @IsEnum(UserRole)
  role: UserRole;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  permissions?: string[];

  @IsEnum(UserStatus)
  @IsOptional()
  status?: UserStatus;
}

export class UpdateUserDto {
  @IsString()
  @Length(1, 100)
  @IsOptional()
  firstName?: string;

  @IsString()
  @Length(1, 100)
  @IsOptional()
  lastName?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsPhoneNumber()
  @IsOptional()
  phone?: string;

  @IsString()
  @Length(3, 50)
  @IsOptional()
  username?: string;

  @IsEnum(UserRole)
  @IsOptional()
  role?: UserRole;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  permissions?: string[];

  @IsEnum(UserStatus)
  @IsOptional()
  status?: UserStatus;
}

export class ChangePasswordDto {
  @IsString()
  @Length(6, 100)
  currentPassword: string;

  @IsString()
  @Length(10, 72)
  newPassword: string;

  @IsString()
  @Length(6, 6)
  @IsOptional()
  accessCode?: string;
}

export class LoginDto {
  @IsOptional()
  @IsString()
  @Length(1, 200)
  superAdminCode?: string;
  @IsString()
  username: string;

  @IsString()
  password: string;
}

export class VerifyAccessCodeDto {
  @IsString()
  @Matches(/^\d{6}$/)
  @Length(6, 6)
  code: string;
}

/* ------------------------------------------------------------------ */
/* Prospects                                                           */
/* ------------------------------------------------------------------ */

export {
  CreateProspectDto,
  UpdateProspectDto,
  ProspectFiltersDto,
} from '../../modules/prospects/dto/prospect.dto.js';

/* ------------------------------------------------------------------ */
/* Properties                                                          */
/* ------------------------------------------------------------------ */

export class CreatePropertyDto {
  @IsUUID()
  ownerId: string;

  @IsEnum(ProspectType)
  ownerType: ProspectType;

  @IsEnum(PropertyType)
  type: PropertyType;

  @IsString()
  @Length(1, 500)
  description: string;

  @IsString()
  @Length(1, 100)
  city: string;

  @IsString()
  @Length(1, 100)
  neighborhood: string;

  @IsString()
  @Length(1, 200)
  address: string;

  @IsNumber()
  @Min(0)
  price: number;

  @IsEnum(Currency)
  @IsOptional()
  currency?: Currency = Currency.MAD;

  @IsNumber()
  @Min(0)
  @IsOptional()
  bedrooms?: number = 0;

  @IsNumber()
  @Min(0)
  @IsOptional()
  bathrooms?: number = 0;

  @IsNumber()
  @Min(0)
  @IsOptional()
  surfaceArea?: number = 0;

  @IsEnum(PropertyStatus)
  @IsOptional()
  status?: PropertyStatus = PropertyStatus.DRAFT;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  photos?: string[];
}

export class UpdatePropertyDto {
  @IsEnum(PropertyType)
  @IsOptional()
  type?: PropertyType;

  @IsString()
  @Length(1, 500)
  @IsOptional()
  description?: string;

  @IsString()
  @Length(1, 100)
  @IsOptional()
  city?: string;

  @IsString()
  @Length(1, 100)
  @IsOptional()
  neighborhood?: string;

  @IsString()
  @Length(1, 200)
  @IsOptional()
  address?: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  price?: number;

  @IsEnum(Currency)
  @IsOptional()
  currency?: Currency;

  @IsNumber()
  @Min(0)
  @IsOptional()
  bedrooms?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  bathrooms?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  surfaceArea?: number;

  @IsEnum(PropertyStatus)
  @IsOptional()
  status?: PropertyStatus;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  photos?: string[];
}

export class PropertyFiltersDto {
  @IsNumber()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  page?: number = 1;

  @IsNumber()
  @Min(1)
  @Max(100)
  @IsOptional()
  @Type(() => Number)
  limit?: number = 20;

  @IsString()
  @IsOptional()
  search?: string;

  @IsEnum(PropertyType)
  @IsOptional()
  type?: PropertyType;

  @IsEnum(PropertyStatus)
  @IsOptional()
  status?: PropertyStatus;

  @IsUUID()
  @IsOptional()
  ownerId?: string;

  @IsString()
  @IsOptional()
  city?: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  minPrice?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  maxPrice?: number;

  @IsString()
  @IsOptional()
  sortBy?: string = 'createdAt';

  @IsEnum(['asc', 'desc'])
  @IsOptional()
  sortOrder?: 'asc' | 'desc' = 'desc';
}

/* ------------------------------------------------------------------ */
/* Calls                                                               */
/* ------------------------------------------------------------------ */

export class CreateCallDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsIn([
    'interested',
    'no_answer',
    'callback',
    'not_interested',
    'converted',
    'neutral',
  ])
  outcome?:
    | 'interested'
    | 'no_answer'
    | 'callback'
    | 'not_interested'
    | 'converted'
    | 'neutral';
  @ValidateIf((_, value) => value !== undefined)
  @IsIn(['incoming', 'outgoing'])
  direction?: 'incoming' | 'outgoing';

  @ValidateIf((_, value) => value !== undefined)
  @IsUUID()
  followupActivityId?: string;
  @IsUUID()
  prospectId: string;

  @IsDateString()
  date: string;

  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  time: string;

  @IsInt()
  @Min(0)
  duration: number;

  @IsString()
  @Length(1, 200)
  subject: string;

  @IsString()
  @Length(0, 2000)
  summary: string;

  @IsEnum(CallResult)
  result: CallResult;

  @IsEnum(ProspectStatus)
  oldProspectStatus: ProspectStatus;

  @IsEnum(ProspectStatus)
  newProspectStatus: ProspectStatus;

  @IsString()
  @Length(0, 500)
  importantInfo: string;

  @IsString()
  @IsOptional()
  nextAction?: string;

  @IsDateString()
  @IsOptional()
  nextContactAt?: string;

  @IsString()
  @IsOptional()
  comment?: string;
}

export class UpdateCallDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsIn([
    'interested',
    'no_answer',
    'callback',
    'not_interested',
    'converted',
    'neutral',
  ])
  outcome?:
    | 'interested'
    | 'no_answer'
    | 'callback'
    | 'not_interested'
    | 'converted'
    | 'neutral';
  @ValidateIf((_, value) => value !== undefined)
  @IsIn(['incoming', 'outgoing'])
  direction?: 'incoming' | 'outgoing';

  @ValidateIf((_, value) => value !== undefined)
  @IsDateString()
  expectedUpdatedAt?: string;
  @IsDateString()
  @ValidateIf((_, value) => value !== undefined)
  date?: string;

  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  @ValidateIf((_, value) => value !== undefined)
  time?: string;

  @IsInt()
  @Min(0)
  @ValidateIf((_, value) => value !== undefined)
  duration?: number;

  @IsString()
  @Length(1, 200)
  @ValidateIf((_, value) => value !== undefined)
  subject?: string;

  @IsString()
  @Length(0, 2000)
  @ValidateIf((_, value) => value !== undefined)
  summary?: string;

  @IsEnum(CallResult)
  @ValidateIf((_, value) => value !== undefined)
  result?: CallResult;

  @IsEnum(ProspectStatus)
  @ValidateIf((_, value) => value !== undefined)
  oldProspectStatus?: ProspectStatus;

  @IsEnum(ProspectStatus)
  @ValidateIf((_, value) => value !== undefined)
  newProspectStatus?: ProspectStatus;

  @IsString()
  @Length(1, 500)
  @ValidateIf((_, value) => value !== undefined)
  importantInfo?: string;

  @IsString()
  @IsOptional()
  nextAction?: string;

  @IsDateString()
  @IsOptional()
  nextContactAt?: string;

  @IsString()
  @IsOptional()
  comment?: string;
}

export class CallFiltersDto {
  @IsNumber()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  page?: number = 1;

  @IsNumber()
  @Min(1)
  @Max(100)
  @IsOptional()
  @Type(() => Number)
  limit?: number = 20;

  @IsString()
  @IsOptional()
  search?: string;

  @IsUUID()
  @IsOptional()
  prospectId?: string;

  @IsUUID()
  @IsOptional()
  userId?: string;

  @IsEnum(CallResult)
  @IsOptional()
  result?: CallResult;

  @IsDateString()
  @IsOptional()
  dateFrom?: string;

  @IsDateString()
  @IsOptional()
  dateTo?: string;

  @IsString()
  @IsOptional()
  sortBy?: string = 'date';

  @IsEnum(['asc', 'desc'])
  @IsOptional()
  sortOrder?: 'asc' | 'desc' = 'desc';
}

/* ------------------------------------------------------------------ */
/* Appointments                                                        */
/* ------------------------------------------------------------------ */

// IMPORTANT : doit être déclaré AVANT CreateAppointmentDto et
// UpdateAppointmentDto, sinon erreur « Cannot access 'CoordinatesDto'
// before initialization » à cause des métadonnées de décorateurs.
export class CoordinatesDto {
  @IsNumber()
  lat: number;

  @IsNumber()
  lng: number;
}

export class CreateAppointmentDto {
  @IsOptional() @IsString() @Length(1, 200) title?: string;
  @IsUUID()
  prospectId: string;

  @IsDateString()
  date: string;

  @IsString()
  @Length(5, 5)
  time: string;

  @IsInt()
  @Min(15)
  duration: number;

  @IsEnum(AppointmentType)
  type: AppointmentType;

  @IsString()
  @Length(0, 200)
  location: string;

  @ValidateNested()
  @Type(() => CoordinatesDto)
  @IsOptional()
  coordinates?: CoordinatesDto;

  @IsString()
  @Length(1, 200)
  objective: string;

  @IsString()
  @IsOptional()
  additionalInfo?: string;

  @IsEnum(AppointmentStatus)
  @IsOptional()
  status?: AppointmentStatus = AppointmentStatus.SCHEDULED;
}

export class UpdateAppointmentDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsDateString()
  expectedUpdatedAt?: string;
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Length(0, 2000)
  report?: string;
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Length(1, 200)
  title?: string;
  @IsDateString()
  @ValidateIf((_, value) => value !== undefined)
  date?: string;

  @IsString()
  @Length(5, 5)
  @ValidateIf((_, value) => value !== undefined)
  time?: string;

  @IsInt()
  @Min(15)
  @ValidateIf((_, value) => value !== undefined)
  duration?: number;

  @IsEnum(AppointmentType)
  @ValidateIf((_, value) => value !== undefined)
  type?: AppointmentType;

  @IsString()
  @Length(1, 200)
  @ValidateIf((_, value) => value !== undefined)
  location?: string;

  @ValidateNested()
  @Type(() => CoordinatesDto)
  @IsOptional()
  coordinates?: CoordinatesDto;

  @IsString()
  @Length(1, 200)
  @ValidateIf((_, value) => value !== undefined)
  objective?: string;

  @IsString()
  @ValidateIf((_, value) => value !== undefined)
  additionalInfo?: string;

  @IsEnum(AppointmentStatus)
  @ValidateIf((_, value) => value !== undefined)
  status?: AppointmentStatus;
}

export class AppointmentFiltersDto {
  @IsNumber()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  page?: number = 1;

  @IsNumber()
  @Min(1)
  @Max(100)
  @IsOptional()
  @Type(() => Number)
  limit?: number = 20;

  @IsString()
  @IsOptional()
  search?: string;

  @IsUUID()
  @IsOptional()
  prospectId?: string;

  @IsUUID()
  @IsOptional()
  userId?: string;

  @IsEnum(AppointmentStatus)
  @IsOptional()
  status?: AppointmentStatus;

  @IsEnum(AppointmentType)
  @IsOptional()
  type?: AppointmentType;

  @IsDateString()
  @IsOptional()
  dateFrom?: string;

  @IsDateString()
  @IsOptional()
  dateTo?: string;

  @IsString()
  @IsOptional()
  sortBy?: string = 'date';

  @IsEnum(['asc', 'desc'])
  @IsOptional()
  sortOrder?: 'asc' | 'desc' = 'asc';
}

/* ------------------------------------------------------------------ */
/* Objectives                                                          */
/* ------------------------------------------------------------------ */

export class CreateObjectiveDto {
  @IsUUID()
  @IsOptional()
  userId?: string;

  @IsEnum(ObjectivePeriod)
  period: ObjectivePeriod;

  @IsEnum(ObjectiveType)
  type: ObjectiveType;

  @IsNumber()
  @Min(1)
  target: number;

  @IsDateString()
  startDate: string;

  @IsDateString()
  endDate: string;

  @IsBoolean()
  @IsOptional()
  isTeamObjective?: boolean = false;
}

export class UpdateObjectiveDto {
  @IsNumber()
  @Min(1)
  @IsOptional()
  target?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  current?: number;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsBoolean()
  @IsOptional()
  isTeamObjective?: boolean;
}

export class ObjectiveFiltersDto {
  @IsNumber()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  page?: number = 1;

  @IsNumber()
  @Min(1)
  @Max(100)
  @IsOptional()
  @Type(() => Number)
  limit?: number = 20;

  @IsUUID()
  @IsOptional()
  userId?: string;

  @IsEnum(ObjectivePeriod)
  @IsOptional()
  period?: ObjectivePeriod;

  @IsEnum(ObjectiveType)
  @IsOptional()
  type?: ObjectiveType;

  @IsString()
  @IsOptional()
  sortBy?: string = 'createdAt';

  @IsEnum(['asc', 'desc'])
  @IsOptional()
  sortOrder?: 'asc' | 'desc' = 'desc';
}

/* ------------------------------------------------------------------ */
/* Commissions                                                         */
/* ------------------------------------------------------------------ */

export class CreateCommissionDto {
  @IsUUID()
  prospectId: string;

  @IsUUID()
  propertyId: string;

  @IsNumber()
  @Min(0)
  amount: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  percentage: number;

  @IsDateString()
  expectedDate: string;

  @IsUUID()
  responsibleUserId: string;
}

export class UpdateCommissionDto {
  @IsNumber()
  @Min(0)
  @IsOptional()
  amount?: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  percentage?: number;

  @IsDateString()
  @IsOptional()
  expectedDate?: string;

  @IsDateString()
  @IsOptional()
  paidDate?: string;

  @IsEnum(CommissionStatus)
  @IsOptional()
  status?: CommissionStatus;

  @IsNumber()
  @Min(0)
  @IsOptional()
  paidAmount?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  remainingAmount?: number;
}

export class AddCommissionPaymentDto {
  @IsDateString()
  date: string;

  @IsNumber()
  @Min(0.01)
  amount: number;

  @IsString()
  @Length(1, 50)
  method: string;

  @IsString()
  @IsOptional()
  reference?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class CommissionFiltersDto {
  @IsNumber()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  page?: number = 1;

  @IsNumber()
  @Min(1)
  @Max(100)
  @IsOptional()
  @Type(() => Number)
  limit?: number = 20;

  @IsString()
  @IsOptional()
  search?: string;

  @IsUUID()
  @IsOptional()
  prospectId?: string;

  @IsUUID()
  @IsOptional()
  propertyId?: string;

  @IsEnum(CommissionStatus)
  @IsOptional()
  status?: CommissionStatus;

  @IsUUID()
  @IsOptional()
  responsibleUserId?: string;

  @IsDateString()
  @IsOptional()
  dateFrom?: string;

  @IsDateString()
  @IsOptional()
  dateTo?: string;

  @IsString()
  @IsOptional()
  sortBy?: string = 'createdAt';

  @IsEnum(['asc', 'desc'])
  @IsOptional()
  sortOrder?: 'asc' | 'desc' = 'desc';
}

/* ------------------------------------------------------------------ */
/* Calendar                                                            */
/* ------------------------------------------------------------------ */

export class CreateCalendarActivityDto {
  @IsOptional() @IsEnum(['telephone', 'visio', 'presentiel']) mode?:
    'telephone' | 'visio' | 'presentiel';
  @IsUUID()
  userId: string;

  @IsEnum(CalendarActivityType)
  type: CalendarActivityType;

  @IsString()
  @Length(1, 200)
  title: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsDateString()
  startDate: string;

  @IsString()
  @Length(5, 5)
  startTime: string;

  @IsDateString()
  endDate: string;

  @IsString()
  @Length(5, 5)
  endTime: string;

  @IsUUID()
  @IsOptional()
  prospectId?: string;

  @IsUUID()
  @IsOptional()
  propertyId?: string;

  @IsUUID()
  @IsOptional()
  callId?: string;

  @IsUUID()
  @IsOptional()
  appointmentId?: string;

  @IsUUID()
  @IsOptional()
  commissionId?: string;

  @IsString()
  @IsOptional()
  location?: string;

  @IsEnum(AppointmentStatus)
  @IsOptional()
  status?: AppointmentStatus = AppointmentStatus.SCHEDULED;

  @IsBoolean()
  @IsOptional()
  isAllDay?: boolean = false;
}

export class UpdateCalendarActivityDto {
  @IsOptional() @IsIn(['telephone', 'visio', 'presentiel']) mode?:
    'telephone' | 'visio' | 'presentiel';
  @IsEnum(CalendarActivityType)
  @IsOptional()
  type?: CalendarActivityType;

  @IsString()
  @Length(1, 200)
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsString()
  @Length(5, 5)
  @IsOptional()
  startTime?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsString()
  @Length(5, 5)
  @IsOptional()
  endTime?: string;

  @IsUUID()
  @IsOptional()
  prospectId?: string;

  @IsUUID()
  @IsOptional()
  propertyId?: string;

  @IsString()
  @IsOptional()
  location?: string;

  @IsEnum(AppointmentStatus)
  @IsOptional()
  status?: AppointmentStatus;

  @IsBoolean()
  @IsOptional()
  isAllDay?: boolean;
}

export class CalendarFiltersDto {
  @IsUUID()
  @IsOptional()
  userId?: string;

  @IsEnum(CalendarActivityType)
  @IsOptional()
  type?: CalendarActivityType;

  @IsEnum(AppointmentStatus)
  @IsOptional()
  status?: AppointmentStatus;

  @IsDateString()
  dateFrom: string;

  @IsDateString()
  dateTo: string;
}

/* ------------------------------------------------------------------ */
/* Backup                                                              */
/* ------------------------------------------------------------------ */

export class BackupRestoreDto {
  @Matches(/^backup-[a-zA-Z0-9-]+\.json$/)
  @IsString()
  backupName: string;

  @Transform(({ obj }: { obj: { confirm: unknown } }) => obj.confirm)
  @Equals(true)
  @IsBoolean()
  confirm: boolean;
}
