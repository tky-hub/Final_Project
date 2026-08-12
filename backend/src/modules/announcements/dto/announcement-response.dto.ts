import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AnnouncementResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiPropertyOptional({ nullable: true })
  content!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  publishedAt!: Date;
}
