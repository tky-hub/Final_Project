export const AVATAR_STORAGE = Symbol('AVATAR_STORAGE');

export interface StoredAvatar {
  key: string;
  url: string;
}

export interface AvatarStorage {
  save(key: string, content: Buffer): Promise<StoredAvatar>;
  delete(key: string): Promise<void>;
  keyFromUrl(url: string): string | null;
}
