import { Module } from '@nestjs/common';
import { LocationResolveModule } from './location-resolve/location-resolve.module';
import { MapPinsModule } from './map-pins/map-pins.module';
import { ImageModule } from './image/image.module';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuthModule } from '../../auth/auth.module';

/**
 * postsドメインの親モジュール。
 * #76（写真投稿CRUD）対応：posts.controller.ts・posts.service.ts を追加。
 * #78（地図ピン一覧API）対応：MapPinsModuleを追加。
 * #77（画像アップロード）対応：ImageModuleを追加。
 */
@Module({
  imports: [AuthModule, LocationResolveModule, MapPinsModule, ImageModule, PrismaModule],
  controllers: [PostsController],
  providers: [PostsService],
})
export class PostsModule {}
