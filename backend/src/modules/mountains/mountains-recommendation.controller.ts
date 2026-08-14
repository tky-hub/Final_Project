import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RecommendMountainsDto } from './dto/recommend-mountains.dto';
import { MountainRecommendationRateLimitGuard } from './mountain-recommendation-rate-limit.guard';
import { MountainsRecommendationService } from './mountains-recommendation.service';

@ApiTags('mountains')
@Controller('mountains')
export class MountainsRecommendationController {
  constructor(private readonly recommendationService: MountainsRecommendationService) {}

  @Post('recommend')
  @UseGuards(MountainRecommendationRateLimitGuard)
  @ApiOperation({ summary: '聖地のある山をAIで探す' })
  @ApiOkResponse({ description: '登録済みDBから抽出した山推薦結果' })
  recommend(@Body() dto: RecommendMountainsDto) {
    return this.recommendationService.recommend(dto);
  }
}
