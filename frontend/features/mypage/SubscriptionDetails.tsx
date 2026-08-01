import type { SubscriptionSummary } from '@/types/mypage';

const STATUS_LABELS: Record<string, string> = {
  active: '契約中',
  trialing: '無料体験中',
  past_due: '支払い確認中',
  canceled: '解約済み',
  incomplete: '手続き未完了',
};

export const BLOCKING_SUBSCRIPTION_STATUSES = new Set(['active', 'trialing', 'past_due']);

function formatDate(value: string | null) {
  if (!value) return '設定なし';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '確認できません';
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

export function SubscriptionDetails({
  subscription,
}: {
  subscription: SubscriptionSummary | null;
}) {
  if (!subscription) {
    return (
      <p className="text-txt-main/70 rounded-xl py-2 text-sm">現在契約中のプランはありません。</p>
    );
  }

  return (
    <dl className="divide-gray-scale divide-y">
      <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
        <dt className="text-txt-main/70 text-sm">契約状態</dt>
        <dd className="text-txt-main font-semibold">
          {STATUS_LABELS[subscription.status] ?? subscription.status}
        </dd>
      </div>
      <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
        <dt className="text-txt-main/70 text-sm">プラン</dt>
        <dd className="text-txt-main">{subscription.plan}</dd>
      </div>
      <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
        <dt className="text-txt-main/70 text-sm">決済方法</dt>
        <dd className="text-txt-main">{subscription.paymentMethodSummary ?? '登録なし'}</dd>
      </div>
      <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
        <dt className="text-txt-main/70 text-sm">契約期間終了日</dt>
        <dd className="text-txt-main">{formatDate(subscription.currentPeriodEnd)}</dd>
      </div>
    </dl>
  );
}
