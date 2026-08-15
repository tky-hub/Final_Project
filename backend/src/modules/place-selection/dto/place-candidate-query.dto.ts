import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export const PLACE_TYPES = ['mountain', 'sacred_site'] as const;
export type PlaceType = (typeof PLACE_TYPES)[number];

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class PlaceCandidateQueryDto {
  @Transform(trim)
  @IsString()
  @MaxLength(20)
  prefecture!: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(150)
  keyword?: string;

  @IsOptional()
  @IsIn(PLACE_TYPES)
  type?: PlaceType;
}
