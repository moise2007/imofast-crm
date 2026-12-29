import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsDateString,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  AppointmentStatus,
  CalendarActivityType,
} from '../../shared/enums/index.js';
export class PlanningRulesDto {
  @IsUUID() planId: string;
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/) workStart: string = '09:00';
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/) workEnd: string = '17:00';
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/) breakStart: string = '12:00';
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/) breakEnd: string = '13:00';
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(7)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(7, { each: true })
  days: number[] = [1, 2, 3, 4, 5];
  @IsInt() @Min(15) @Max(120) callDuration: number = 15;
  @IsInt() @Min(15) @Max(180) appointmentDuration: number = 30;
  @IsInt() @Min(1) @Max(40) dailyLimit: number = 20;
  @IsIn(['Africa/Douala']) timeZone: string = 'Africa/Douala';
}
export class ProposedSlotDto {
  @IsUUID() prospectId: string;
  @IsIn(['call', 'appointment']) type: 'call' | 'appointment';
  @Matches(/^\d{4}-\d{2}-\d{2}$/) date: string;
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/) time: string;
  @IsInt() @Min(15) @Max(180) duration: number;
  @IsString() @Length(1, 200) title: string;
  @IsString() @Length(1, 300) reason: string;
}
export class ApplyPlanningDto extends PlanningRulesDto {
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => ProposedSlotDto)
  items: ProposedSlotDto[];
}
export class CalendarEntryDto {
  @IsOptional() @IsDateString() expectedUpdatedAt?: string;
  @IsIn(['telephone', 'visio', 'presentiel']) mode:
    'telephone' | 'visio' | 'presentiel' = 'telephone';
  @IsUUID() prospectId: string;
  @IsIn(Object.values(CalendarActivityType)) type: CalendarActivityType;
  @IsString() @Length(1, 200) title: string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/) date: string;
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/) time: string;
  @IsInt() @Min(15) @Max(480) duration: number;
  @IsOptional() @IsString() @Length(0, 500) location?: string;
  @IsOptional() @IsString() @Length(0, 1000) description?: string;
}
export class CalendarStatusDto {
  @IsIn(Object.values(AppointmentStatus)) status: AppointmentStatus;
}
