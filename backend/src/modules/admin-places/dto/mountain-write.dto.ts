import { Transform, Type } from 'class-transformer';
import { OmitType, PartialType } from '@nestjs/swagger';
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDefined,
  IsIn,
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { IsNotFutureDate } from './is-not-future-date.validator';
import { MAX_ROUND_TRIP_MINUTES } from '../../../ai/recommendation/recommendation-data';

export const MOUNTAIN_TAG_CODES = ['autumn_leaves', 'scenic_view'] as const;
export const PUBLIC_TRANSPORT_ACCESS_VALUES = ['good', 'limited', 'none'] as const;

export type MountainTagCode = (typeof MOUNTAIN_TAG_CODES)[number];
export type PublicTransportAccess = (typeof PUBLIC_TRANSPORT_ACCESS_VALUES)[number];

function trim(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function emptyToNull(value: unknown): unknown {
  const transformed = trim(value);
  return transformed === '' ? null : transformed;
}

export class MountainSearchAttributesDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_ROUND_TRIP_MINUTES)
  roundTripMinutes!: number;

  @IsBoolean()
  dayTripSuitable!: boolean;

  @IsIn(PUBLIC_TRANSPORT_ACCESS_VALUES)
  publicTransportAccess!: PublicTransportAccess;

  @Transform(({ value }: { value: unknown }) => emptyToNull(value))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  publicTransportNotes?: string | null;

  @Transform(({ value }: { value: unknown }) => trim(value))
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(2048)
  sourceUrl!: string;

  @IsISO8601({ strict: true })
  @IsNotFutureDate()
  verifiedAt!: string;
}

export class MountainFeatureTagDto {
  @IsIn(MOUNTAIN_TAG_CODES)
  tagCode!: MountainTagCode;

  @Transform(({ value }: { value: unknown }) => trim(value))
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(2048)
  sourceUrl!: string;

  @IsISO8601({ strict: true })
  @IsNotFutureDate()
  verifiedAt!: string;
}

export class MountainWriteDto {
  @Transform(({ value }: { value: unknown }) => trim(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @Transform(({ value }: { value: unknown }) => trim(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nameKana!: string;

  @Transform(({ value }: { value: unknown }) => trim(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  prefecture!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10000)
  elevation!: number;

  @Transform(({ value }: { value: unknown }) => emptyToNull(value))
  @IsOptional()
  @IsString()
  @MaxLength(50)
  difficulty?: string | null;

  @Transform(({ value }: { value: unknown }) => emptyToNull(value))
  @IsOptional()
  @IsString()
  @MaxLength(100)
  recommendedSeason?: string | null;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(-90)
  @Max(90)
  latitude!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(-180)
  @Max(180)
  longitude!: number;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  aliases?: string[];

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @IsDefined()
  @ValidateNested()
  @Type(() => MountainSearchAttributesDto)
  searchAttributes!: MountainSearchAttributesDto;

  @IsDefined()
  @IsArray()
  @ArrayUnique((tag: MountainFeatureTagDto) => tag.tagCode)
  @ValidateNested({ each: true })
  @Type(() => MountainFeatureTagDto)
  featureTags!: MountainFeatureTagDto[];
}

export class CreateMountainDto extends MountainWriteDto {}

export class UpdateMountainDto extends PartialType(
  OmitType(MountainWriteDto, ['searchAttributes', 'featureTags'] as const),
) {
  @IsDefined()
  @ValidateNested()
  @Type(() => MountainSearchAttributesDto)
  searchAttributes!: MountainSearchAttributesDto;

  @IsDefined()
  @IsArray()
  @ArrayUnique((tag: MountainFeatureTagDto) => tag.tagCode)
  @ValidateNested({ each: true })
  @Type(() => MountainFeatureTagDto)
  featureTags!: MountainFeatureTagDto[];
}
