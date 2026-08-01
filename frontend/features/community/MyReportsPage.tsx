'use client';

import { EmptyState, ErrorState, LoadingState } from '@/components/community/CommunityAsyncState';
import { communityApi, communityErrorMessage } from '@/lib/api/community';
import { formatCommunityDate } from '@/lib/community/constants';
import {
  REPORT_REASON_LABELS,
  REPORT_STATUS_LABELS,
  REPORT_TARGET_LABELS,
} from '@/lib/community/report-constants';
import type { PaginatedResponse, ReportItem } from '@/types/community';
import { ArrowLeft, ClipboardList } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const REPORT_PAGE_SIZE = 20;

export function MyReportsPage() {
  const [page, setPage] = useState(1);
  const [reports, setReports] = useState<PaginatedResponse<ReportItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    communityApi
      .findMyReports(page, REPORT_PAGE_SIZE)
      .then((response) => {
        if (!active) return;
        setReports(response);
        setError(null);
      })
      .catch((reason: unknown) => {
        if (active) setError(communityErrorMessage(reason));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, retryKey]);

  return (
    <section className="mx-auto max-w-4xl px-4 pb-12 sm:px-6">
      <Link
        href="/community"
        className="text-secondary inline-flex items-center gap-2 text-sm font-semibold"
      >
        <ArrowLeft className="size-4" />
        コミュニティへ戻る
      </Link>
      <h1 className="mt-5 flex items-center gap-3 text-2xl font-bold">
        <ClipboardList className="text-secondary size-7" />
        自分の通報
      </h1>
      <p className="text-iwa mt-2 text-sm">受け付けた通報の状況を確認できます。</p>

      {loading && (
        <div className="mt-6">
          <LoadingState title="通報を読み込んでいます" />
        </div>
      )}
      {!loading && error && (
        <div className="mt-6">
          <ErrorState
            title="通報を取得できませんでした"
            description={error}
            onRetry={() => {
              setLoading(true);
              setRetryKey((value) => value + 1);
            }}
          />
        </div>
      )}
      {!loading && !error && reports?.items.length === 0 && (
        <div className="mt-6">
          <EmptyState
            title="通報履歴はありません"
            description="送信した通報はここに表示されます。"
          />
        </div>
      )}
      {!loading && !error && reports && reports.items.length > 0 && (
        <>
          <ul className="mt-6 space-y-3">
            {reports.items.map((report) => (
              <li key={report.id} className="rounded-2xl bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold">{REPORT_TARGET_LABELS[report.targetType]}への通報</p>
                    <p className="text-iwa mt-1 text-sm">
                      理由：{REPORT_REASON_LABELS[report.reasonCode]}
                    </p>
                  </div>
                  <span className="bg-accent/30 text-txt-main rounded-full px-3 py-1 text-sm font-semibold">
                    {REPORT_STATUS_LABELS[report.status] ?? report.status}
                  </span>
                </div>
                <p className="text-iwa mt-4 text-xs">
                  通報日時：{formatCommunityDate(report.createdAt)}
                </p>
              </li>
            ))}
          </ul>
          <nav
            aria-label="自分の通報一覧のページ"
            className="mt-6 flex items-center justify-center gap-4"
          >
            <button
              type="button"
              disabled={reports.page <= 1}
              onClick={() => {
                setLoading(true);
                setPage((value) => value - 1);
              }}
              className="border-gray-scale rounded-xl border px-4 py-2 disabled:opacity-40"
            >
              前へ
            </button>
            <span>{reports.page}ページ</span>
            <button
              type="button"
              disabled={!reports.hasNext}
              onClick={() => {
                setLoading(true);
                setPage((value) => value + 1);
              }}
              className="border-gray-scale rounded-xl border px-4 py-2 disabled:opacity-40"
            >
              次へ
            </button>
          </nav>
        </>
      )}
    </section>
  );
}
