import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiQuery } from '@nestjs/swagger';
import { SacredPlacesService } from './sacred-places.service';
import { FindSacredPlacesQueryDto } from './dto/find-sacred-places-query.dto';

@Controller('sacred-places')
export class SacredPlacesController {
  constructor(private readonly sacredPlacesService: SacredPlacesService) {}

  @Get()
  @ApiQuery({
    name: 'category',
    required: false,
    description: 'カテゴリID（categories.id）で絞り込む',
  })
  @ApiQuery({ name: 'keyword', required: false, description: '聖地名・説明文のキーワード検索' })
  findAll(@Query() query: FindSacredPlacesQueryDto) {
    return this.sacredPlacesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.sacredPlacesService.findOne(id);
  }

  @Get(':id/detail')
  findDetail(@Param('id') id: string) {
    return this.sacredPlacesService.findDetail(id);
  }
}
