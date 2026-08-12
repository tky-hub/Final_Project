import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import { AnnouncementsService } from './announcements.service';
import { AnnouncementResponseDto } from './dto/announcement-response.dto';

@Controller('announcements')
export class AnnouncementsController {
  constructor(private readonly announcementsService: AnnouncementsService) {}

  @Get()
  @ApiOperation({ summary: '公開中の一般お知らせ一覧を取得する' })
  @ApiOkResponse({ type: AnnouncementResponseDto, isArray: true })
  findAll() {
    return this.announcementsService.findPublished();
  }
}
