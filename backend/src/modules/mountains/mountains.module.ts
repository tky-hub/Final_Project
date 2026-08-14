import { Module } from '@nestjs/common';
import { LlmModule } from '../../ai/llm/llm.module';
import { MountainRecommendationRateLimitGuard } from './mountain-recommendation-rate-limit.guard';
import { RecommendationConditionExtractorService } from './recommendation-condition-extractor.service';
import { MountainsRecommendationController } from './mountains-recommendation.controller';
import { MountainsRecommendationService } from './mountains-recommendation.service';

@Module({
  imports: [LlmModule],
  controllers: [MountainsRecommendationController],
  providers: [
    MountainsRecommendationService,
    RecommendationConditionExtractorService,
    MountainRecommendationRateLimitGuard,
  ],
})
export class MountainsModule {}
