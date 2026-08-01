'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FeedbackMessage } from '@/components/FeedbackMessage';
import { ErrorState, LoadingState } from '@/components/mypage/AsyncState';
import { fetchAccount, fetchSubscription, withdrawAccount } from '@/lib/api/mypage-account';
import { authClient } from '@/lib/auth-client';
import type { AccountInformation, SubscriptionInformation } from '@/types/mypage';
import { BLOCKING_SUBSCRIPTION_STATUSES, SubscriptionDetails } from './SubscriptionDetails';
import { WithdrawalDialog } from './WithdrawalDialog';

function formatUpdatedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '確認できません';
  return new Intl.DateTimeFormat('ja-JP', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(date);
}

export function AccountOverview() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [account, setAccount] = useState<AccountInformation | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionInformation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [isWithdrawalOpen, setIsWithdrawalOpen] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [withdrawalError, setWithdrawalError] = useState('');

  useEffect(() => {
    let ignore = false;

    Promise.all([fetchAccount(), fetchSubscription()])
      .then(([accountResult, subscriptionResult]) => {
        if (ignore) return;
        setAccount(accountResult);
        setSubscription(subscriptionResult);
      })
      .catch(() => {
        if (!ignore) {
          setLoadError('登録情報または契約情報を取得できませんでした。');
        }
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [retryCount]);

  const closeWithdrawal = useCallback(() => {
    if (isWithdrawing) return;
    setIsWithdrawalOpen(false);
    setWithdrawalError('');
  }, [isWithdrawing]);

  async function handleWithdrawal(currentPassword: string) {
    if (isWithdrawing) return;
    setIsWithdrawing(true);
    setWithdrawalError('');

    try {
      const result = await withdrawAccount(currentPassword);
      if (!result.withdrawn) {
        setWithdrawalError('退会処理を完了できませんでした。');
        return;
      }
      await authClient.signOut();
      router.replace('/account-unavailable');
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : '退会処理に失敗しました。もう一度お試しください。';
      setWithdrawalError(message);
    } finally {
      setIsWithdrawing(false);
    }
  }

  if (isLoading) {
    return <LoadingState title="登録情報を読み込んでいます" />;
  }

  if (loadError || !account || !subscription) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-8">
        <ErrorState
          title="登録情報を表示できません"
          description={loadError}
          onRetry={() => {
            setIsLoading(true);
            setLoadError('');
            setRetryCount((count) => count + 1);
          }}
        />
      </div>
    );
  }

  const hasBlockingSubscription = Boolean(
    subscription.subscription &&
    BLOCKING_SUBSCRIPTION_STATUSES.has(subscription.subscription.status),
  );
  const updated = searchParams.get('updated');

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <div className="space-y-6">
        {updated === 'account' && (
          <FeedbackMessage tone="success">登録情報を更新しました。</FeedbackMessage>
        )}
        {updated === 'password' && (
          <FeedbackMessage tone="success">パスワードを変更しました。</FeedbackMessage>
        )}

        <section className="border-gray-scale bg-gray-light rounded-3xl border p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-secondary text-sm font-semibold">非公開情報</p>
              <h1 className="text-txt-main mt-1 text-2xl font-bold">登録情報</h1>
            </div>
            <Link
              href="/mypage/account/edit"
              className="bg-accent text-txt-main hover:bg-accent-yellow rounded-xl px-4 py-2.5 text-center text-sm font-semibold"
            >
              登録情報を編集
            </Link>
          </div>

          <dl className="divide-gray-scale mt-5 divide-y">
            <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
              <dt className="text-txt-main/70 text-sm">名前</dt>
              <dd className="text-txt-main">{account.name}</dd>
            </div>
            <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
              <dt className="text-txt-main/70 text-sm">メールアドレス</dt>
              <dd className="text-txt-main break-all">{account.email}</dd>
            </div>
            <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
              <dt className="text-txt-main/70 text-sm">パスワード</dt>
              <dd className="text-txt-main">
                {account.passwordConfigured ? '••••••••' : '未設定'}
              </dd>
            </div>
            <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
              <dt className="text-txt-main/70 text-sm">最終更新日時</dt>
              <dd className="text-txt-main">{formatUpdatedAt(account.updatedAt)}</dd>
            </div>
          </dl>

          {account.emailChangePending && (
            <div className="mt-4">
              <FeedbackMessage tone="success">
                新しいメールアドレスに確認メールを送信しました。
              </FeedbackMessage>
            </div>
          )}

          <Link
            href="/mypage/account/password"
            className="border-secondary text-secondary hover:bg-primary/20 mt-5 inline-flex rounded-xl border px-4 py-2.5 text-sm font-semibold"
          >
            パスワードを変更
          </Link>
        </section>

        <section className="border-gray-scale bg-gray-light rounded-3xl border p-6 shadow-sm sm:p-8">
          <p className="text-secondary text-sm font-semibold">契約・決済</p>
          <h2 className="text-txt-main mt-1 text-xl font-bold">契約情報</h2>
          <div className="mt-4">
            <SubscriptionDetails subscription={subscription.subscription} />
          </div>
        </section>

        <section className="border-momiji/50 bg-momiji/10 rounded-3xl border p-6">
          <h2 className="text-txt-main text-xl font-bold">退会手続き</h2>
          <p className="text-txt-main/80 mt-2 text-sm leading-6">
            退会後はマイページや会員向け機能を利用できません。投稿済みの内容は削除されません。
          </p>
          {hasBlockingSubscription && (
            <p className="text-txt-main mt-3 text-sm font-semibold">
              現在有効な契約があるため、先に契約の解約が必要です。
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              setWithdrawalError('');
              setIsWithdrawalOpen(true);
            }}
            className="bg-momiji text-txt-main hover:bg-momiji/80 mt-4 rounded-xl px-4 py-2.5 font-semibold"
          >
            退会手続きへ
          </button>
        </section>

        <Link
          href="/mypage"
          className="border-secondary text-secondary hover:bg-primary/20 block rounded-xl border px-4 py-3 text-center font-semibold"
        >
          マイページへ戻る
        </Link>
      </div>

      <WithdrawalDialog
        isOpen={isWithdrawalOpen}
        isSubmitting={isWithdrawing}
        hasBlockingSubscription={hasBlockingSubscription}
        errorMessage={withdrawalError}
        onCancel={closeWithdrawal}
        onConfirm={handleWithdrawal}
      />
    </main>
  );
}
