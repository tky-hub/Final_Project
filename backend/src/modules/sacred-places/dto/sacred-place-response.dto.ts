import { ApiProperty } from '@nestjs/swagger';

export class CategoryResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  sortOrder!: number;
}

export class SacredPlaceListItemDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  prefecture!: string;

  @ApiProperty()
  lat!: number;

  @ApiProperty()
  lng!: number;

  @ApiProperty({ nullable: true, type: String })
  thumbnailUrl!: string | null;

  @ApiProperty()
  categoryId!: string;

  @ApiProperty({ nullable: true, type: String })
  mountainId!: string | null;

  @ApiProperty({ nullable: true, type: String })
  authorId!: string | null;

  @ApiProperty()
  isSeed!: boolean;
}

export class LatestPostDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ format: 'date-time' })
  publishedAt!: Date;
}

export class SacredPlaceSummaryDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  prefecture!: string;

  @ApiProperty({ nullable: true, type: String })
  photoUrl!: string | null;

  @ApiProperty({ nullable: true, type: String })
  description!: string | null;

  @ApiProperty({ nullable: true, type: String })
  mountainId!: string | null;

  @ApiProperty({ type: LatestPostDto, nullable: true })
  latestPost!: LatestPostDto | null;

  @ApiProperty()
  isSeed!: boolean;
}

export class RelatedMountainDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  elevation!: number;

  @ApiProperty({ nullable: true, type: String })
  difficulty!: string | null;

  @ApiProperty({ nullable: true, type: String })
  recommendedSeason!: string | null;
}

export class PackingItemDto {
  @ApiProperty()
  equipmentName!: string;

  @ApiProperty()
  requiredLevel!: string;
}

export class SacredPlacePostDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  userId!: string;

  @ApiProperty()
  nickname!: string;

  @ApiProperty({ nullable: true, type: String })
  photoUrl!: string | null;

  @ApiProperty({ nullable: true, type: String })
  caption!: string | null;

  @ApiProperty({ format: 'date-time' })
  publishedAt!: Date;
}

export class SacredPlaceDetailDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  prefecture!: string;

  @ApiProperty({ nullable: true, type: String })
  description!: string | null;

  @ApiProperty({ nullable: true, type: String })
  photoUrl!: string | null;

  @ApiProperty({ type: CategoryResponseDto })
  category!: CategoryResponseDto;

  @ApiProperty({ nullable: true, type: String })
  annictWorkId!: string | null;

  @ApiProperty({ type: RelatedMountainDto, nullable: true })
  mountain!: RelatedMountainDto | null;

  @ApiProperty({ type: [PackingItemDto] })
  packingList!: PackingItemDto[];

  @ApiProperty({ type: [SacredPlacePostDto] })
  posts!: SacredPlacePostDto[];
}
