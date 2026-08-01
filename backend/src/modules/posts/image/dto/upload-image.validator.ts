import { HttpStatus } from '@nestjs/common';
import { AppException } from '../../../../common/exceptions/app-exception';
import { ErrorCode } from '../../../../common/constants/error-code.enum';

/** 許可する画像形式（ブラウザ側リサイズ後の想定形式） */
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * ブラウザ側で1MB程度に圧縮された画像を受け取る前提だが、
 * 圧縮に失敗した場合・悪意あるリクエストを考慮し、
 * サーバー側でも上限（5MB）を設けておく（多少の余裕を持たせた値）。
 */
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

/**
 * アップロードされた画像ファイルの形式・サイズを検証する。
 * 【前提】ブラウザ側（browser-image-compression）で
 * maxSizeMB: 1, maxWidthOrHeight: 1280 に圧縮済みの画像を
 * 受け取る想定（要件定義書12-4参照）。
 */
export function validateUploadedImage(file: Express.Multer.File | undefined): void {
  if (!file) {
    throw new AppException({
      code: ErrorCode.VALIDATION_ERROR,
      message: '画像ファイルが指定されていません',
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }

  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    throw new AppException({
      code: ErrorCode.VALIDATION_ERROR,
      message: `対応していない画像形式です（対応形式: ${ALLOWED_MIME_TYPES.join(', ')}）`,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new AppException({
      code: ErrorCode.VALIDATION_ERROR,
      message: `画像ファイルのサイズが大きすぎます（上限: ${MAX_FILE_SIZE_BYTES / 1024 / 1024}MB）`,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}
