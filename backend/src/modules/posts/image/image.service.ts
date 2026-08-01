import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import sharp from 'sharp';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../../prisma/prisma.service';
import { AppException } from '../../../common/exceptions/app-exception';
import { ErrorCode } from '../../../common/constants/error-code.enum';

@Injectable()
export class ImageService {
  private readonly logger = new Logger(ImageService.name);
  private readonly s3Client: S3Client;
  private readonly bucketName: string;
  private readonly region: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.region = this.configService.get<string>('AWS_REGION') ?? 'ap-northeast-1';
    this.bucketName = this.configService.get<string>('AWS_S3_BUCKET_NAME') ?? '';

    this.s3Client = new S3Client({
      region: this.region,
      credentials: {
        accessKeyId: this.configService.get<string>('AWS_ACCESS_KEY_ID') ?? '',
        secretAccessKey: this.configService.get<string>('AWS_SECRET_ACCESS_KEY') ?? '',
      },
    });
  }

  /**
   * 投稿画像をアップロードする。
   *
   * 【処理の流れ】(#77タスク)
   * 1. postIdが実在する投稿かを確認
   * 2. sharpでEXIF情報(メタデータ)を除去し、JPEGに統一変換する
   *    (入力形式(PNG/WebP等)に関わらず出力をJPEGへ統一することで、
   *    拡張子・ContentTypeとの不整合を防ぐ)
   * 3. S3へアップロード
   * 4. posts.photoUrl を更新(失敗時はS3のオブジェクトを削除してロールバックする)
   * 5. アップロード後のURLを返す
   *
   * 【前提】ブラウザ側（browser-image-compression）ですでにリサイズ済みの
   * 画像を受け取る想定のため、ここでのリサイズ処理は行わない。
   */
  async uploadImage(postId: string, file: Express.Multer.File): Promise<string> {
    const post = await this.prisma.post.findUnique({ where: { id: postId } });

    if (!post || post.deletedAt) {
      throw AppException.notFound('投稿が見つかりません');
    }

    // sharpでEXIF情報（撮影日時・位置情報等のメタデータ）を除去し、JPEGに統一変換する。
    // .rotate()でEXIFの回転情報を画像自体に反映してから、.jpeg()で出力形式を固定する。
    let strippedBuffer: Buffer;
    try {
      strippedBuffer = await sharp(file.buffer).rotate().jpeg({ quality: 85 }).toBuffer();
    } catch (error) {
      this.logger.error(
        '画像の処理に失敗しました',
        error instanceof Error ? error.stack : String(error),
      );
      throw new AppException({
        code: ErrorCode.VALIDATION_ERROR,
        message: '画像ファイルの処理に失敗しました。対応形式のファイルか確認してください',
        statusCode: 400,
      });
    }

    const key = `posts/${postId}/${randomUUID()}.jpg`;

    try {
      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.bucketName,
          Key: key,
          Body: strippedBuffer,
          ContentType: 'image/jpeg',
        }),
      );
    } catch (error) {
      this.logger.error(
        'S3へのアップロードに失敗しました',
        error instanceof Error ? error.stack : String(error),
      );
      throw new AppException({
        code: ErrorCode.INTERNAL_SERVER_ERROR,
        message: 'サーバーエラーが発生しました',
        statusCode: 500,
      });
    }

    const photoUrl = `https://${this.bucketName}.s3.${this.region}.amazonaws.com/${key}`;

    try {
      await this.prisma.post.update({
        where: { id: postId },
        data: { photoUrl },
      });
    } catch (error) {
      // DB更新が失敗した場合、S3に孤立ファイルを残さないよう削除してロールバックする
      this.logger.error(
        'DB更新に失敗したため、アップロード済みのS3オブジェクトを削除します',
        error instanceof Error ? error.stack : String(error),
      );
      await this.s3Client
        .send(new DeleteObjectCommand({ Bucket: this.bucketName, Key: key }))
        .catch((cleanupError: unknown) => {
          this.logger.error(
            'S3オブジェクトの削除にも失敗しました(手動確認が必要です)',
            cleanupError instanceof Error ? cleanupError.stack : String(cleanupError),
          );
        });
      throw new AppException({
        code: ErrorCode.INTERNAL_SERVER_ERROR,
        message: 'サーバーエラーが発生しました',
        statusCode: 500,
      });
    }

    return photoUrl;
  }
}
