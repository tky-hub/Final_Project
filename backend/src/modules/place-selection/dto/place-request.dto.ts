import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUrl, IsUUID, MaxLength } from 'class-validator';
import { PLACE_TYPES, PlaceType } from './place-candidate-query.dto';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreatePlaceRegistrationRequestDto {
  @IsIn(PLACE_TYPES)
  placeType!: PlaceType;

  @Transform(trim)
  @IsString()
  @MaxLength(150)
  name!: string;

  @Transform(trim)
  @IsString()
  @MaxLength(20)
  prefecture!: string;

  @Transform(trim)
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(2048)
  referenceUrl?: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class ReviewPlaceRegistrationRequestDto {
  @IsIn(['approved', 'rejected'])
  status!: 'approved' | 'rejected';

  @IsOptional()
  @IsUUID('4')
  approvedPlaceId?: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(500)
  rejectionReason?: string;
}
