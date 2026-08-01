import sharp from 'sharp';
import { HttpStatus, Logger } from '@nestjs/common';
import { AppException } from '../../../../common/exceptions/app-exception';
import { ErrorCode } from '../../../../common/constants/error-code.enum';

const logger = new Logger('StripExif');

/**
 * 画像バイナリからEXIF情報（メタデータ）を削除する。
 *
 * 【仕組み】
 * sharpは明示的に .withMetadata() を呼ばない限り、
 * 画像を再エンコードする過程でEXIF等のメタデータを保持しない。
 * そのため「読み込んで、そのまま書き出す」だけでEXIF除去が完了する
 * （要件定義書12-5・API設計書4-3参照）。
 *
 * 【リサイズについて】
 * ブラウザ側（browser-image-compression）で既にリサイズ済みの画像を
 * 受け取る前提のため、ここでは追加のリサイズは行わない
 * （要件定義書12-4参照。二重リサイズによる画質劣化を避けるため）。
 */
export async function stripExif(buffer: Buffer): Promise<Buffer> {
  try {
    // .rotate() を挟むのは、EXIFのOrientation情報（回転情報）が
    // 消える前に、画像自体を正しい向きに回転させておくため。
    // これをしないと、EXIF除去後に横向き写真が変な向きで
    // 表示されてしまうことがある。
    return await sharp(buffer).rotate().toBuffer();
  } catch (error) {
    logger.error(
      'EXIF削除処理に失敗しました（画像形式が不正な可能性）',
      error instanceof Error ? error.stack : String(error),
    );
    throw new AppException({
      code: ErrorCode.VALIDATION_ERROR,
      message: '画像ファイルの形式が不正です',
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}
