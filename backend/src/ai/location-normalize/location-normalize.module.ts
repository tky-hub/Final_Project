import { Module } from '@nestjs/common';
import { LlmModule } from '../llm/llm.module';
import { LocationNormalizeService } from './location-normalize.service';

/**
 * 表記ゆれ吸収・正規化ロジックをモジュール化。
 * modules/posts/location-resolve から呼び出される。
 */
@Module({
  imports: [LlmModule],
  providers: [LocationNormalizeService],
  exports: [LocationNormalizeService], // 他モジュールから使えるようにexportする
})
export class LocationNormalizeModule {}
