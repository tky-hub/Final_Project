import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../../auth/admin.guard';
import { BetterAuthGuard } from '../../auth/better-auth.guard';
import { CurrentUserId } from '../../auth/current-user-id.decorator';
import { PlaceCandidateQueryDto } from './dto/place-candidate-query.dto';
import { CreatePlaceRegistrationRequestDto, ReviewPlaceRegistrationRequestDto } from './dto/place-request.dto';
import { PlaceSelectionService } from './place-selection.service';

@Controller()
export class PlaceSelectionController {
  constructor(private readonly service: PlaceSelectionService) {}

  @Get('place-candidates')
  findCandidates(@Query() query: PlaceCandidateQueryDto) {
    return this.service.findCandidates(query);
  }

  @Post('place-registration-requests')
  @UseGuards(BetterAuthGuard)
  createRequest(@CurrentUserId() userId: string, @Body() dto: CreatePlaceRegistrationRequestDto) {
    return this.service.createRequest(userId, dto);
  }

  @Get('place-registration-requests/mine')
  @UseGuards(BetterAuthGuard)
  findMine(@CurrentUserId() userId: string) {
    return this.service.findMyRequests(userId);
  }

  @Get('admin/place-registration-requests')
  @UseGuards(BetterAuthGuard, AdminGuard)
  findAllRequests(@Query('status') status?: string) {
    return this.service.findAllRequests(status);
  }

  @Patch('admin/place-registration-requests/:id')
  @UseGuards(BetterAuthGuard, AdminGuard)
  reviewRequest(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUserId() userId: string,
    @Body() dto: ReviewPlaceRegistrationRequestDto,
  ) {
    return this.service.reviewRequest(id, userId, dto);
  }
}
