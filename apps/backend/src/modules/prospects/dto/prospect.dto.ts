import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsEmail,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsPhoneNumber,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { PartialType } from '@nestjs/swagger';
import {
  ProspectType,
  ProspectStatus,
  PropertyType,
} from '../../../shared/enums/index.js';

export const PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export const SOURCES = ['terrain', 'social_media', 'other'] as const;
export const GENDERS = ['male', 'female', 'other'] as const;
export const PROSPECT_PROPERTIES = [
  ...Object.values(PropertyType),
  'housing',
  'other',
] as const;
export type Priority = (typeof PRIORITIES)[number];
export type Source = (typeof SOURCES)[number];
export type Gender = (typeof GENDERS)[number];
export type ProspectProperty = (typeof PROSPECT_PROPERTIES)[number];
export function normalizePhone(value: unknown, country?: string): unknown {
  if (typeof value !== 'string') return value;
  let phone = value.trim().replace(/[\s().-]/g, '');
  if (phone.startsWith('00')) phone = `+${phone.slice(2)}`;
  if (
    /^6\d{8}$/.test(phone) &&
    /^(cameroun|cameroon|cm)$/i.test(country?.trim() ?? '')
  )
    phone = `+237${phone}`;
  return phone;
}
const phoneTransform = ({
  value,
  obj,
}: {
  value: unknown;
  obj: { country?: string };
}) => normalizePhone(value, obj.country);
const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const supplied = (_: unknown, value: unknown) => value !== undefined;

export class CreateProspectDto {
  @IsEnum(ProspectType) type: ProspectType;
  @IsOptional() @Transform(trim) @IsString() @Length(0, 100) firstName?: string;
  @IsOptional() @Transform(trim) @IsString() @Length(0, 100) lastName?: string;
  @IsOptional() @Transform(trim) @IsString() @Length(0, 150) agencyName?:
    string | null;
  @Transform(phoneTransform) @IsPhoneNumber() phone: string;
  @IsOptional() @Transform(phoneTransform) @IsPhoneNumber() secondaryPhone?:
    string | null;
  @IsOptional() @Transform(trim) @IsEmail() email?: string | null;
  @IsOptional() @IsString() @Length(0, 100) country?: string;
  @IsOptional() @IsString() @Length(0, 100) region?: string;
  @IsOptional() @IsString() @Length(0, 100) city?: string;
  @IsOptional() @IsString() @Length(0, 100) neighborhood?: string;
  @IsOptional() @IsString() @Length(0, 200) address?: string;
  @ValidateIf(supplied) @IsEnum(ProspectStatus) status?: ProspectStatus;
  @ValidateIf(supplied) @IsIn(PRIORITIES) priority?: Priority;
  @ValidateIf(supplied) @IsIn(SOURCES) source?: Source;
  @IsOptional() @IsIn(GENDERS) gender?: Gender | null;
  @IsOptional() @IsInt() @Min(0) @Max(120) age?: number | null;
  @ValidateIf(supplied) @IsInt() @Min(0) propertyCount?: number;
  @ValidateIf(supplied)
  @IsArray()
  @IsIn(PROSPECT_PROPERTIES, { each: true })
  propertyTypes?: ProspectProperty[];
  @IsOptional() @IsString() @Length(0, 5000) notes?: string;
  @IsOptional() @IsString() @Length(0, 1000) nextAction?: string | null;
  @IsOptional() @IsDateString() nextContactAt?: string | null;
  @IsOptional() @IsUUID() assignedUserId?: string | null;
}
export class UpdateProspectDto extends PartialType(CreateProspectDto, {
  skipNullProperties: false,
}) {}
export class ProspectStatusDto {
  @IsEnum(ProspectStatus) status: ProspectStatus;
}
export class ProspectFiltersDto {
  @Type(() => Number) @IsOptional() @IsInt() @Min(1) page?: number = 1;
  @Type(() => Number) @IsOptional() @IsInt() @Min(1) @Max(100) limit?: number =
    20;
  @IsOptional() @IsString() @Length(0, 200) search?: string;
  @IsOptional() @IsEnum(ProspectType) type?: ProspectType;
  @IsOptional() @IsEnum(ProspectStatus) status?: ProspectStatus;
  @IsOptional() @IsIn(PRIORITIES) priority?: Priority;
  @IsOptional() @IsIn(SOURCES) source?: Source;
  @IsOptional() @IsUUID() assignedUserId?: string;
  @IsOptional() @IsString() country?: string;
  @IsOptional() @IsString() region?: string;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsString() neighborhood?: string;
  @IsOptional() @IsDateString() dateFrom?: string;
  @IsOptional() @IsDateString() dateTo?: string;
  @IsOptional()
  @IsIn([
    'lastName',
    'firstName',
    'createdAt',
    'priority',
    'status',
    'propertyCount',
  ])
  sortBy?: string = 'createdAt';
  @IsOptional() @IsIn(['asc', 'desc']) sortOrder?: 'asc' | 'desc' = 'desc';
}
