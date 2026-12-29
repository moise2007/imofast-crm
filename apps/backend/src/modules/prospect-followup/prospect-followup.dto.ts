import { IsDateString, IsEnum, IsIn, IsInt, IsOptional, IsString, Length, Matches, Max, Min } from 'class-validator';
import { AppointmentStatus } from '../../shared/enums/index.js';
export class CreateFollowupDto {
  @IsIn(['call', 'appointment']) type: 'call' | 'appointment';
  @IsString() @Length(1, 200) title: string;
  @IsDateString({ strict: true }) @Matches(/^\d{4}-\d{2}-\d{2}$/) date: string;
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/) time: string;
  @IsOptional() @IsInt() @Min(15) @Max(480) duration?: number;
  @IsIn(['telephone', 'visio', 'presentiel']) mode:
    'telephone' | 'visio' | 'presentiel';
  @IsOptional() @IsString() @Length(0, 500) location?: string;
  @IsOptional() @IsString() @Length(0, 1000) objective?: string;
}
export class FollowupStatusDto {
  @IsEnum(AppointmentStatus) status: AppointmentStatus;
}
