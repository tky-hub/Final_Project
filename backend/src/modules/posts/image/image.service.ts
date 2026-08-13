import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { PrismaService } from '../../../prisma/prisma.service';
import { AppException } from '../../../common/exceptions/app-exception';
import { ErrorCode } from '../../../common/constants/error-code.enum';

interface StoredPostImage {
  filePath: string;
  url: string;
}

@Injectable()
export class ImageService {
  private readonly logger = new Logger(ImageService.name);
  private readonly storageRoot: string;
  private readonly publicBaseUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    configService: ConfigService,
  ) {
    this.storageRoot = resolve(
      process.cwd(),
      configService.get<string>('POST_IMAGE_STORAGE_DIR') ??
        configService.get<string>('AVATAR_STORAGE_DIR') ??
        'uploads',
    );
    this.publicBaseUrl = (
      configService.get<string>('POST_IMAGE_PUBLIC_BASE_URL') ??
      configService.get<string>('AVATAR_PUBLIC_BASE_URL') ??
      `${configService.get<string>('BETTER_AUTH_URL') ?? 'http://localhost:3001'}/uploads`
    ).replace(/\/+$/, '');
  }

  /** 既存投稿へEXIF除去済み画像を保存し、投稿の画像URLを更新する。 */
  async uploadImage(postId: string, file: Express.Multer.File): Promise<string> {
    const post = await this.prisma.post.findUnique({ where: { id: postId } });

    if (!post || post.deletedAt) {
      throw AppException.notFound('投稿が見つかりません');
    }

    const image = await this.processAndSave(file, `posts/${postId}`);

    try {
      await this.prisma.post.update({
        where: { id: postId },
        data: { photoUrl: image.url },
      });
    } catch (error) {
      this.logger.error(
        'DB更新に失敗したため、保存済みの投稿画像を削除します',
        error instanceof Error ? error.stack : String(error),
      );
      await this.deleteFile(image.filePath);
      throw new AppException({
        code: ErrorCode.INTERNAL_SERVER_ERROR,
        message: 'サーバーエラーが発生しました',
        statusCode: 500,
      });
    }

    return image.url;
  }

  /** 投稿作成前の画像をEXIF除去してローカルストレージへ保存する。 */
  async uploadPendingImage(file: Express.Multer.File): Promise<string> {
    const image = await this.processAndSave(file, 'posts/pending');
    return image.url;
  }

  private async processAndSave(
    file: Express.Multer.File,
    relativeDirectory: string,
  ): Promise<StoredPostImage> {
    const content = await this.stripExif(file);
    const key = `${relativeDirectory}/${randomUUID()}.jpg`;
    const filePath = resolve(this.storageRoot, ...key.split('/'));

    try {
      await mkdir(dirname(filePath), { recursive: true });
      await writeFile(filePath, content, { flag: 'wx' });
    } catch (error) {
      this.logger.error(
        '投稿画像のローカル保存に失敗しました',
        error instanceof Error ? error.stack : String(error),
      );
      throw new AppException({
        code: ErrorCode.INTERNAL_SERVER_ERROR,
        message: '画像のアップロードに失敗しました。時間をおいて再度お試しください',
        statusCode: 500,
      });
    }

    return {
      filePath,
      url: `${this.publicBaseUrl}/${key}`,
    };
  }

  private async deleteFile(filePath: string): Promise<void> {
    try {
      await unlink(filePath);
    } catch (error) {
      this.logger.error(
        '保存済み投稿画像の削除に失敗しました。手動確認が必要です',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  private async stripExif(file: Express.Multer.File): Promise<Buffer> {
    try {
      return await sharp(file.buffer).rotate().jpeg({ quality: 85 }).toBuffer();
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
  }
}
