import {
  Controller,
  Post,
  Param,
  ParseUUIDPipe,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiBody } from '@nestjs/swagger';
import { ImageService } from './image.service';
import { UploadImageResponseDto } from './dto/upload-image-response.dto';
import { BetterAuthGuard } from '../../../auth/better-auth.guard';

/**
 * POST /api/posts/:postId/image
 * 投稿写真のアップロード処理（API設計書4-3参照）。
 *
 * 【前提】ブラウザ側（browser-image-compression）でリサイズ済みの
 * 画像を受け取る想定。サーバー側では追加のリサイズは行わない
 * （要件定義書12-4参照）。
 */
@Controller('posts')
export class ImageController {
  constructor(private readonly imageService: ImageService) {}

  @Post(':postId/image')
  @UseGuards(BetterAuthGuard)
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: '投稿写真のアップロード',
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MBまで（ブラウザ側リサイズ後の想定サイズより十分大きめに設定）
      fileFilter: (req, file, callback) => {
        const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
        if (!allowedMimeTypes.includes(file.mimetype)) {
          return callback(
            new BadRequestException('対応していないファイル形式です(jpeg/png/webpのみ)'),
            false,
          );
        }
        callback(null, true);
      },
    }),
  )
  async uploadImage(
    @Param('postId', ParseUUIDPipe) postId: string,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<UploadImageResponseDto> {
    if (!file) {
      throw new BadRequestException('画像ファイルが指定されていません');
    }

    const photoUrl = await this.imageService.uploadImage(postId, file);

    return { photoUrl };
  }

  @Post('image')
  @UseGuards(BetterAuthGuard)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (req, file, callback) => {
        const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
        if (!allowedMimeTypes.includes(file.mimetype)) {
          return callback(
            new BadRequestException('対応していないファイル形式です(jpeg/png/webpのみ)'),
            false,
          );
        }
        callback(null, true);
      },
    }),
  )
  async uploadPendingImage(
    @UploadedFile() file: Express.Multer.File,
  ): Promise<UploadImageResponseDto> {
    if (!file) {
      throw new BadRequestException('画像ファイルが指定されていません');
    }

    return { photoUrl: await this.imageService.uploadPendingImage(file) };
  }
}
