import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { toNodeHandler } from 'better-auth/node';
import express from 'express';
import { AppModule } from './app.module';
import { auth } from './auth/auth';
import { parseTrustedOrigins } from './auth/auth.utils';
import { NestExpressApplication } from '@nestjs/platform-express';
import { resolve } from 'node:path';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });
  const expressApp = app.getHttpAdapter().getInstance();
  const authHandler = toNodeHandler(auth);

  app.enableCors({
    origin: parseTrustedOrigins(process.env.BETTER_AUTH_TRUSTED_ORIGINS),
    credentials: true,
  });

  expressApp.all('/api/auth/sign-up', (request, response) => {
    request.url = '/api/auth/sign-up/email';
    return authHandler(request, response);
  });
  expressApp.all('/api/auth/sign-in', (request, response) => {
    request.url = '/api/auth/sign-in/email';
    return authHandler(request, response);
  });
  expressApp.all('/api/auth/session', (request, response) => {
    request.url = '/api/auth/get-session';
    return authHandler(request, response);
  });
  expressApp.all('/api/auth/*splat', authHandler);
  expressApp.use(express.json());
  expressApp.use(express.urlencoded({ extended: true }));

  const uploadStorageDirectory =
    process.env.POST_IMAGE_STORAGE_DIR ?? process.env.AVATAR_STORAGE_DIR ?? 'uploads';
  app.useStaticAssets(resolve(process.cwd(), uploadStorageDirectory), { prefix: '/uploads/' });

  // 【④担当】API設計書のエンドポイントは全て /api/* prefixで統一されているため、
  // ここでグローバルに設定する。これにより各コントローラは
  // @Controller('posts') のように書くだけで /api/posts になる。
  app.setGlobalPrefix('api');

  // 【④担当・#73】全リクエストの入力値バリデーションをここで一元的に有効化する。
  // これにより各コントローラの引数（DTO）に付けた @IsInt() 等のデコレータが実際に機能する。
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  // 【④担当】API設計書5章「Swagger UI（/docs）で動作確認する運用とする」に対応。
  // 未実装だったため追加。Swagger UI自体は /docs 配下に表示され、
  // setGlobalPrefix('api') の影響は受けない（/api/docs にはならない）。
  const config = new DocumentBuilder()
    .setTitle('めぐり結び API')
    .setDescription(
      'API仕様確認・試験専用。Swagger UIを本番データの登録・修正手順には使用しません。',
    )
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
