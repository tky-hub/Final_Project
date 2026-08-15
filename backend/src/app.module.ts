import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CommonModule } from './common/common.module'; // ④担当：共通レスポンス規約（#73）
import { LlmModule } from './ai/llm/llm.module'; // ④担当：LLM呼び出し抽象化レイヤー（#74）
import { PrismaModule } from './prisma/prisma.module';
import { PostsModule } from './modules/posts/posts.module'; // ④担当：座標マッピングAPI（#75）
import { SacredPlacesModule } from './modules/sacred-places/sacred-places.module';
import { MypageModule } from './modules/mypage/mypage.module';
import { CommunityModule } from './modules/community/community.module';
import { AdminPlacesModule } from './modules/admin-places/admin-places.module';
import { AnnouncementsModule } from './modules/announcements/announcements.module';
import { FavoritesModule } from './modules/favorites/favorites.module';
import { MountainsModule } from './modules/mountains/mountains.module';
import { PlaceSelectionModule } from './modules/place-selection/place-selection.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true, // これでアプリ全体どこでも process.env の代わりに ConfigService が使える
      envFilePath: '../.env', // backendの1つ上(プロジェクトルート)にある.envを読み込む
    }),
    CommonModule, // AllExceptionsFilterをAPP_FILTERとしてアプリ全体に適用する
    LlmModule,
    PrismaModule,
    PostsModule, // location-resolve等、postsドメインのエンドポイントをここから読み込む
    SacredPlacesModule,
    MypageModule,
    CommunityModule,
    AdminPlacesModule,
    AnnouncementsModule,
    FavoritesModule,
    MountainsModule,
    PlaceSelectionModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
