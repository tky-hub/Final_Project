import type { ThreadStatus } from '@/types/community';

export const THREAD_STATUS_LABELS: Record<ThreadStatus, string> = {
  open: '受付中',
  closed: '受付終了',
};

export const COMMUNITY_PAGE_SIZE = 20;

export const COMMUNITY_SAFETY_NOTICE =
  'コミュニティの情報は安全を保証するものではありません。天候・交通・登山道などの最新情報は、自治体や山岳管理者などの公式情報を確認してください。';

export function formatCommunityDate(value: string): string {
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}
