'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ErrorState, LoadingState } from '@/components/mypage/AsyncState';
import { fetchSubscription } from '@/lib/api/mypage-account';
import type { SubscriptionInformation } from '@/types/mypage';
import { SubscriptionDetails } from './SubscriptionDetails';

export function SubscriptionPageContent() {
  const [data, setData] = useState<SubscriptionInformation | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let ignore = false;
    fetchSubscription()
      .then((result) => {
        if (!ignore) setData(result);
      })
      .catch(() => {
        if (!ignore) setErrorMessage('契約情報を取得できませんでした。');
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [retryCount]);

  if (isLoading) return <LoadingState title="契約情報を読み込んでいます" />;

  if (errorMessage || !data) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-8">
        <ErrorState
          title="契約情報を表示できません"
          description={errorMessage}
          onRetry={() => {
            setIsLoading(true);
            setErrorMessage('');
            setRetryCount((count) => count + 1);
          }}
        />
      </div>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <section className="border-gray-scale bg-gray-light rounded-3xl border p-6 shadow-sm sm:p-8">
        <p className="text-secondary text-sm font-semibold">契約・決済</p>
        <h1 className="text-txt-main mt-1 text-2xl font-bold">契約情報</h1>
        <div className="mt-5">
          <SubscriptionDetails subscription={data.subscription} />
        </div>
        <Link
          href="/mypage/account"
          className="border-secondary text-secondary hover:bg-primary/20 mt-6 block rounded-xl border px-4 py-3 text-center font-semibold"
        >
          登録情報へ戻る
        </Link>
      </section>
    </main>
  );
}
