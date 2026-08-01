import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { AvatarStorage, StoredAvatar } from './avatar-storage';

@Injectable()
export class LocalAvatarStorage implements AvatarStorage {
  private readonly rootDirectory: string;
  private readonly publicBaseUrl: string;

  constructor(configService: ConfigService) {
    this.rootDirectory = resolve(
      process.cwd(),
      configService.get<string>('AVATAR_STORAGE_DIR') ?? 'uploads',
    );
    this.publicBaseUrl = (
      configService.get<string>('AVATAR_PUBLIC_BASE_URL') ??
      `${configService.get<string>('BETTER_AUTH_URL') ?? 'http://localhost:3001'}/uploads`
    ).replace(/\/+$/, '');
  }

  async save(key: string, content: Buffer): Promise<StoredAvatar> {
    const destination = this.resolveKey(key);
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, content, { flag: 'wx' });

    return {
      key,
      url: `${this.publicBaseUrl}/${key}`,
    };
  }

  async delete(key: string): Promise<void> {
    try {
      await unlink(this.resolveKey(key));
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'ENOENT'
      ) {
        return;
      }

      throw error;
    }
  }

  keyFromUrl(url: string): string | null {
    const prefix = `${this.publicBaseUrl}/`;
    return url.startsWith(prefix) ? url.slice(prefix.length) : null;
  }

  private resolveKey(key: string): string {
    const destination = resolve(this.rootDirectory, key);
    const rootPrefix = `${this.rootDirectory}${sep}`;

    if (!destination.startsWith(rootPrefix)) {
      throw new Error('Invalid avatar storage key.');
    }

    return destination;
  }
}
