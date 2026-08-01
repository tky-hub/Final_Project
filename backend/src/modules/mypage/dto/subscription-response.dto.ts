export class SubscriptionSummaryDto {
  plan!: string;
  status!: string;
  paymentMethodSummary!: string | null;
  currentPeriodEnd!: string | null;
}

export class SubscriptionResponseDto {
  subscription!: SubscriptionSummaryDto | null;
}
