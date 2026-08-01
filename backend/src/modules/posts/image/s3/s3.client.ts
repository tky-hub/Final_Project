import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import { AppException } from '../../../../common/exceptions/app-exception';
import { ErrorCode } from '../../../../common/constants/error-code.enum';

/**
 * S3への画像アップロードを担当するクライアント。
 *
 * 【役割の範囲】
 * ④の役割は「リサイズ済み・EXIF削除済みの画像バイナリをS3へ保存し、
 * アクセス可能なURLを返す」ことのみ。リサイズ自体はフロント側
 * （browser-image-compression）で完了している前提（要件定義書12-4参照）。
 */
@Injectable()
export class S3Client_ {
  private readonly logger = new Logger(S3Client_.name);
  private readonly client: S3Client;
  private readonly bucketName: string;
  private readonly region: string;

  constructor() {
    this.region = process.env.AWS_REGION ?? '';
    this.bucketName = process.env.AWS_S3_BUCKET_NAME ?? '';

    this.client = new S3Client({
      region: this.region,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? '',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? '',
      },
    });
  }

  /**
   * 画像バイナリをS3にアップロードし、公開URLを返す。
   *
   * 【ファイル名について】
   * 元のファイル名をそのまま使わず、UUIDで生成し直す。
   * ユーザーが日本語ファイル名やパス区切り文字を含む名前で
   * アップロードした場合の事故を防ぐため（セキュリティ・互換性の両面）。
   */
  async upload(buffer: Buffer, contentType: string): Promise<string> {
    if (!this.bucketName || !this.region) {
      this.logger.error('AWS_S3_BUCKET_NAME または AWS_REGION が設定されていません');
      throw new AppException({
        code: ErrorCode.INTERNAL_SERVER_ERROR,
        message: 'サーバーエラーが発生しました',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      });
    }

    // 拡張子はcontentTypeから決める（image/jpeg -> jpg 等）
    const extension = this.resolveExtension(contentType);
    const key = `posts/${randomUUID()}.${extension}`;

    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucketName,
          Key: key,
          Body: buffer,
          ContentType: contentType,
        }),
      );
    } catch (error) {
      this.logger.error(
        'S3への画像アップロードに失敗しました',
        error instanceof Error ? error.stack : String(error),
      );
      throw new AppException({
        code: ErrorCode.INTERNAL_SERVER_ERROR,
        message: 'サーバーエラーが発生しました',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      });
    }

    return `https://${this.bucketName}.s3.${this.region}.amazonaws.com/${key}`;
  }

  private resolveExtension(contentType: string): string {
    switch (contentType) {
      case 'image/jpeg':
        return 'jpg';
      case 'image/png':
        return 'png';
      case 'image/webp':
        return 'webp';
      default:
        return 'jpg';
    }
  }
}
