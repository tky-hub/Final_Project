// frontend/types/map-pin.ts
export type MapPin = {
  id: string;
  name: string;
  prefecture: string;
  lat: number;
  lng: number;
  thumbnailUrl: string | null;
  isSeed: boolean;
  authorId: string | null; // シードデータの場合は投稿者不在のため null。バックエンド側の対応待ち
};
