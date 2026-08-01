'use client';

import { CommunityApiError, communityApi, communityErrorMessage } from '@/lib/api/community';
import { REPORT_REASON_LABELS, REPORT_TARGET_LABELS } from '@/lib/community/report-constants';
import type { ReportReasonCode, ReportTargetType } from '@/types/community';
import { ArrowLeft, CheckCircle2, Flag, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useState } from 'react';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isConflictError(reason: unknown): boolean {
  return (
    (reason instanceof CommunityApiError && reason.status === 409) ||
    (typeof reason === 'object' && reason !== null && 'status' in reason && reason.status === 409)
  );
}

export function reportSubmitErrorMessage(reason: unknown): string {
  return isConflictError(reason)
    ? 'この対象への未対応の通報は、すでに受け付けています。'
    : communityErrorMessage(reason);
}

export function ReportFormPage({
  targetType,
  targetId,
}: {
  targetType?: string;
  targetId?: string;
}) {
  const validTarget =
    (targetType === 'thread' || targetType === 'comment') &&
    typeof targetId === 'string' &&
    UUID_PATTERN.test(targetId);
  const [reasonCode, setReasonCode] = useState<ReportReasonCode | ''>('');
  const [detail, setDetail] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validTarget || submitting) return;
    if (!reasonCode) {
      setReasonError('通報理由を選択してください。');
      return;
    }
    setReasonError(null);
    setSubmitError(null);
    setSubmitting(true);
    void communityApi
      .createReport({
        targetType: targetType as ReportTargetType,
        targetId,
        reasonCode,
        detail: detail.trim() || undefined,
      })
      .then(() => setCompleted(true))
      .catch((reason: unknown) => {
        setSubmitError(reportSubmitErrorMessage(reason));
      })
      .finally(() => setSubmitting(false));
  }

  if (!validTarget) {
    return (
      <section className="mx-auto max-w-2xl px-4 pb-12 sm:px-6">
        <h1 className="text-2xl font-bold">通報対象を確認できません</h1>
        <p className="text-iwa mt-3">通報ボタンから、もう一度お試しください。</p>
        <Link href="/community" className="text-secondary mt-5 inline-block underline">
          コミュニティへ戻る
        </Link>
      </section>
    );
  }

  if (completed) {
    return (
      <section className="mx-auto max-w-2xl px-4 pb-12 text-center sm:px-6">
        <div className="rounded-3xl bg-white p-8 shadow-sm" role="status">
          <CheckCircle2 className="text-secondary mx-auto size-12" />
          <h1 className="mt-4 text-2xl font-bold">通報を受け付けました</h1>
          <p className="text-iwa mt-3 leading-7">内容を確認し、必要に応じて運営が対応します。</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/community/reports"
              className="bg-secondary text-txt-sub rounded-xl px-5 py-3 font-semibold"
            >
              自分の通報を確認
            </Link>
            <Link
              href="/community"
              className="border-gray-scale rounded-xl border px-5 py-3 font-semibold"
            >
              コミュニティへ戻る
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-2xl px-4 pb-12 sm:px-6">
      <Link
        href="/community"
        className="text-secondary inline-flex items-center gap-2 text-sm font-semibold"
      >
        <ArrowLeft className="size-4" />
        コミュニティへ戻る
      </Link>
      <div className="mt-4 rounded-3xl bg-white p-6 shadow-sm sm:p-8">
        <h1 className="flex items-center gap-3 text-2xl font-bold">
          <Flag className="text-momiji size-7" />
          通報する
        </h1>
        <p className="text-iwa mt-3 text-sm">
          対象：{REPORT_TARGET_LABELS[targetType as ReportTargetType]}
        </p>
        <aside className="bg-accent/20 mt-5 rounded-2xl p-4 text-sm leading-7">
          <p className="flex items-center gap-2 font-bold">
            <ShieldCheck className="size-5" />
            プライバシーについて
          </p>
          <p>通報者の情報や通報内容が、対象の投稿者へ公開されることはありません。</p>
        </aside>
        <form onSubmit={submit} className="mt-6" noValidate>
          <label htmlFor="report-reason" className="font-semibold">
            通報理由 <span className="text-momiji">必須</span>
          </label>
          <select
            id="report-reason"
            value={reasonCode}
            onChange={(event) => {
              setReasonCode(event.target.value as ReportReasonCode | '');
              setReasonError(null);
            }}
            aria-describedby={reasonError ? 'report-reason-error' : undefined}
            aria-invalid={Boolean(reasonError)}
            disabled={submitting}
            className="border-gray-scale focus:border-secondary focus:ring-primary/50 mt-2 w-full rounded-xl border bg-white p-3 outline-none focus:ring-2"
          >
            <option value="">選択してください</option>
            {Object.entries(REPORT_REASON_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {reasonError && (
            <p id="report-reason-error" role="alert" className="text-momiji mt-2 text-sm">
              {reasonError}
            </p>
          )}

          <label htmlFor="report-detail" className="mt-6 block font-semibold">
            詳細 <span className="text-iwa text-sm font-normal">任意</span>
          </label>
          <textarea
            id="report-detail"
            value={detail}
            onChange={(event) => setDetail(event.target.value)}
            maxLength={1000}
            rows={6}
            disabled={submitting}
            placeholder="状況や問題だと感じた箇所を入力してください"
            className="border-gray-scale focus:border-secondary focus:ring-primary/50 mt-2 w-full resize-y rounded-xl border p-3 outline-none focus:ring-2"
          />
          <p className="text-iwa mt-1 text-right text-xs">{detail.length}/1000文字</p>
          {submitError && (
            <p role="alert" className="bg-momiji/10 text-momiji mt-4 rounded-xl p-3 text-sm">
              {submitError}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="bg-secondary text-txt-sub disabled:bg-gray-light disabled:text-iwa mt-6 w-full rounded-xl px-5 py-3 font-semibold"
          >
            {submitting ? '送信中…' : '通報を送信する'}
          </button>
        </form>
      </div>
    </section>
  );
}
