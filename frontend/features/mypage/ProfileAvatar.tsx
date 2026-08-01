import Image from 'next/image';

type ProfileAvatarProps = {
  avatarUrl: string | null;
  nickname: string;
  size?: 'medium' | 'large';
};

export function ProfileAvatar({ avatarUrl, nickname, size = 'large' }: ProfileAvatarProps) {
  const dimension = size === 'large' ? 112 : 72;
  const sizeClass = size === 'large' ? 'size-28 text-4xl' : 'size-18 text-2xl';
  const initial = nickname.trim().charAt(0) || '人';

  if (!avatarUrl) {
    return (
      <div
        role="img"
        aria-label={`${nickname}のアバター（未設定）`}
        className={`bg-primary text-secondary flex shrink-0 items-center justify-center rounded-full font-bold ${sizeClass}`}
      >
        {initial}
      </div>
    );
  }

  return (
    <Image
      src={avatarUrl}
      alt={`${nickname}のアバター`}
      width={dimension}
      height={dimension}
      unoptimized
      className={`border-primary shrink-0 rounded-full border-4 object-cover ${sizeClass}`}
    />
  );
}
