import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { AllExceptionsFilter } from './filters/all-exceptions.filter';

/**
 * ④担当エンドポイント共通のレスポンス規約をまとめるモジュール。
 *
 * 【役割】
 * AllExceptionsFilter を APP_FILTER としてDI登録することで、
 * アプリ全体（全コントローラ）に自動適用する。
 *
 * 【使い方】
 * app.module.ts の imports 配列にこのモジュールを追加するだけでよい。
 * 各コントローラ側で個別に @UseFilters() する必要はない。
 *
 * 【なぜ main.ts で app.useGlobalFilters() しないのか】
 * その書き方でも動作はするが、NestJSのDIコンテナの外でインスタンス化されるため、
 * 将来 AllExceptionsFilter が他のサービス（例：エラー通知用のSlack連携など）を
 * 必要とした場合に対応できない。最初からモジュール経由の登録にしておくことで、
 * 将来の拡張に備えている。
 */
@Module({
  providers: [
    {
      provide: APP_FILTER, // NestJSが「グローバルフィルタ」として認識する特別なトークン
      useClass: AllExceptionsFilter,
    },
  ],
})
export class CommonModule {}
