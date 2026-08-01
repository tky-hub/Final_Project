// frontend/features/sacred-place/CtaButtons.tsx
'use client';

import { AuthPromptModal } from '@/components/auth/AuthPromptModal';
import { useIsMember } from '@/hooks/useIsMember';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface CtaButtonsProps {
  siteId: string;
  communityUrl: string;
}

/**
 * 「この聖地について話す」「自分も投稿する」CTA群。
 * どちらのボタンも、未ログイン時はAuthPromptModal（ログイン・新規登録を促すモーダル）を表示し、
 * ログイン時はそれぞれの遷移先へ進む。モーダルの案内文は、押したボタンに応じて出し分ける。
 */
export function CtaButtons({ siteId, communityUrl }: CtaButtonsProps) {
  const isMember = useIsMember();
  const router = useRouter();
  const [authPromptMessage, setAuthPromptMessage] = useState<string | null>(null);

  const handleCommunityClick = () => {
    if (!isMember) {
      setAuthPromptMessage('コミュニティに参加するには、ログインまたは新規登録が必要です。');
      return;
    }
    router.push(communityUrl);
  };

  const handlePostClick = () => {
    if (!isMember) {
      setAuthPromptMessage('写真を投稿するには、ログインまたは新規登録が必要です。');
      return;
    }
    router.push(`/posts/new?siteId=${siteId}`);
  };

  return (
    <div className="flex flex-col gap-3" data-testid="cta-buttons">
      <button
        type="button"
        onClick={handleCommunityClick}
        className="bg-accent text-txt-main block w-full rounded-full py-2.5 text-center text-sm font-bold"
        data-testid="community-cta-button"
      >
        この聖地について話す
      </button>

      <button
        type="button"
        onClick={handlePostClick}
        className="bg-secondary text-txt-sub block w-full rounded-full py-2.5 text-center text-sm font-bold"
        data-testid="post-cta-button"
      >
        自分も投稿する
      </button>

      <AuthPromptModal
        isOpen={authPromptMessage !== null}
        onClose={() => setAuthPromptMessage(null)}
        message={authPromptMessage ?? ''}
      />
    </div>
  );
}
