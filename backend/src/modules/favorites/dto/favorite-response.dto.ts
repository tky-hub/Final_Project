import { ApiProperty } from '@nestjs/swagger';

export class FavoriteMountainDto {
  @ApiProperty()
  mountainId!: string;

  @ApiProperty()
  mountainName!: string;
}

export class FavoritesResponseDto {
  @ApiProperty({ type: [FavoriteMountainDto] })
  favorites!: FavoriteMountainDto[];

  @ApiProperty()
  count!: number;
}

export class FavoriteStatusDto {
  @ApiProperty({ enum: ['added', 'removed'] })
  status!: 'added' | 'removed';
}

export class RelatedSacredPlaceDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;
}

export class RelatedSacredPlacesResponseDto {
  @ApiProperty({ type: [RelatedSacredPlaceDto] })
  sites!: RelatedSacredPlaceDto[];

  @ApiProperty()
  count!: number;
}
