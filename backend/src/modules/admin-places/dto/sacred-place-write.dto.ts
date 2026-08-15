import { Transform, Type } from 'class-transformer';
import { PartialType } from '@nestjs/swagger';
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsISO8601,
  IsNotEmpty,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const SACRED_SITE_TYPES = ['anime', 'drama', 'shrine', 'temple'] as const;
export type SacredSiteType = (typeof SACRED_SITE_TYPES)[number];

function trim(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function emptyToNull(value: unknown): unknown {
  const transformed = trim(value);
  return transformed === '' ? null : transformed;
}

export class SacredPlaceWriteDto {
  @Transform(({ value }: { value: unknown }) => trim(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @Transform(({ value }: { value: unknown }) => emptyToNull(value))
  @IsOptional()
  @IsString()
  @MaxLength(150)
  nameKana?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  @MaxLength(150, { each: true })
  aliases?: string[];

  @Transform(({ value }: { value: unknown }) => trim(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  prefecture!: string;

  @IsUUID('4')
  categoryId!: string;

  @Transform(({ value }: { value: unknown }) => emptyToNull(value))
  @IsOptional()
  @IsUUID('4')
  mountainId?: string | null;

  @Transform(({ value }: { value: unknown }) => emptyToNull(value))
  @IsOptional()
  @IsString()
  @MaxLength(10000)
  description?: string | null;

  @Transform(({ value }: { value: unknown }) => emptyToNull(value))
  @IsOptional()
  @IsString()
  @MaxLength(100)
  annictWorkId?: string | null;

  @Transform(({ value }: { value: unknown }) => emptyToNull(value))
  @IsOptional()
  @IsIn(SACRED_SITE_TYPES)
  sacredSiteType?: SacredSiteType | null;

  @Transform(({ value }: { value: unknown }) => emptyToNull(value))
  @IsOptional()
  @IsString()
  @MaxLength(200)
  workTitle?: string | null;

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

  @Transform(({ value }: { value: unknown }) => emptyToNull(value))
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(2048)
  sourceUrl?: string | null;

  @IsOptional()
  @IsISO8601({ strict: true })
  verifiedAt?: string | null;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @Transform(({ value }: { value: unknown }) => emptyToNull(value))
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(2048)
  thumbnailUrl?: string | null;
}

export class CreateSacredPlaceDto extends SacredPlaceWriteDto {}

export class UpdateSacredPlaceDto extends PartialType(SacredPlaceWriteDto) {}
