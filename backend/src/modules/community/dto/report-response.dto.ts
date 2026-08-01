import { ReportReasonCode, ReportTargetType } from './create-report.dto';

export interface ReportResponseDto {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  reasonCode: ReportReasonCode;
  detail: string | null;
  status: string;
  createdAt: Date;
}
