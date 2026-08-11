import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminGuard } from '../../auth/admin.guard';
import { BetterAuthGuard } from '../../auth/better-auth.guard';
import { AdminPlacesService } from './admin-places.service';
import { AdminPlacesQueryDto } from './dto/admin-places-query.dto';
import { CreateMountainDto, UpdateMountainDto } from './dto/mountain-write.dto';
import { CreateSacredPlaceDto, UpdateSacredPlaceDto } from './dto/sacred-place-write.dto';

@Controller('admin')
@UseGuards(BetterAuthGuard, AdminGuard)
export class AdminPlacesController {
  constructor(private readonly adminPlacesService: AdminPlacesService) {}

  @Get('mountains')
  findAllMountains(@Query() query: AdminPlacesQueryDto) {
    return this.adminPlacesService.findAllMountains(query);
  }

  @Post('mountains')
  createMountain(@Body() dto: CreateMountainDto) {
    return this.adminPlacesService.createMountain(dto);
  }

  @Get('mountains/:id')
  findOneMountain(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.adminPlacesService.findOneMountain(id);
  }

  @Patch('mountains/:id')
  updateMountain(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateMountainDto,
  ) {
    return this.adminPlacesService.updateMountain(id, dto);
  }

  @Get('sacred-places')
  findAllSacredPlaces(@Query() query: AdminPlacesQueryDto) {
    return this.adminPlacesService.findAllSacredPlaces(query);
  }

  @Post('sacred-places')
  createSacredPlace(@Body() dto: CreateSacredPlaceDto) {
    return this.adminPlacesService.createSacredPlace(dto);
  }

  @Get('sacred-places/:id')
  findOneSacredPlace(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.adminPlacesService.findOneSacredPlace(id);
  }

  @Patch('sacred-places/:id')
  updateSacredPlace(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateSacredPlaceDto,
  ) {
    return this.adminPlacesService.updateSacredPlace(id, dto);
  }
}
