import { mypageFetch } from '@/lib/api/mypage-client';
import type {
  AvatarUploadResponse,
  PublicProfile,
  PublicUserProfile,
  UpdatePublicProfileInput,
} from '@/types/mypage';

export function fetchMyProfile(): Promise<PublicProfile> {
  return mypageFetch<PublicProfile>('/api/mypage/profile');
}

export function updateMyProfile(input: UpdatePublicProfileInput): Promise<PublicProfile> {
  return mypageFetch<PublicProfile>('/api/mypage/profile', {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function uploadMyAvatar(file: File): Promise<AvatarUploadResponse> {
  const body = new FormData();
  body.append('avatar', file);

  return mypageFetch<AvatarUploadResponse>('/api/mypage/profile/avatar', {
    method: 'POST',
    body,
  });
}

export function fetchPublicUserProfile(userId: string): Promise<PublicUserProfile> {
  return mypageFetch<PublicUserProfile>(
    `/api/community/users/${encodeURIComponent(userId)}/profile`,
  );
}
