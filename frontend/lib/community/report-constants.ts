import type { ReportReasonCode, ReportTargetType } from '@/types/community';

export const REPORT_REASON_LABELS: Record<ReportReasonCode, string> = {
  nuisance: '迷惑行為・荒らし',
  defamation: '誹謗中傷',
  dangerous_information: '危険・誤解を招く情報',
  personal_information: '個人情報の掲載',
  commercial_solicitation: '営利目的・勧誘',
  copyright: '著作権侵害',
  other: 'その他',
};

export const REPORT_TARGET_LABELS: Record<ReportTargetType, string> = {
  thread: 'スレッド',
  comment: 'コメント',
};

export const REPORT_STATUS_LABELS: Record<string, string> = {
  pending: '受付済み',
  in_review: '確認中',
  resolved: '対応済み',
  rejected: '対応なし',
};
