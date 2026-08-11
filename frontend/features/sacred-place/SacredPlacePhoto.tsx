interface SacredPlacePhotoProps {
  src: string | null;
  alt: string;
  className?: string;
  emptyLabel?: string;
}

/** 管理画面から登録される任意ホストの画像URLと、画像なし状態を共通して扱う。 */
export function SacredPlacePhoto({
  src,
  alt,
  className = '',
  emptyLabel = '写真はありません',
}: SacredPlacePhotoProps) {
  if (!src) {
    return (
      <div
        className={`bg-gray-scale/20 text-txt-main/60 flex h-full items-center justify-center text-sm ${className}`}
        data-testid="sacred-place-photo-empty"
      >
        {emptyLabel}
      </div>
    );
  }

  // URLのホストは管理画面で任意登録できるため、Next Imageの固定remotePatternsでは扱わない。
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={`h-full w-full object-cover ${className}`} />;
}
