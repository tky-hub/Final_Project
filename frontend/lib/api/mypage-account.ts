import { mypageFetch } from '@/lib/api/mypage-client';
import type {
  AccountInformation,
  SubscriptionInformation,
  UpdateAccountInput,
  UpdatePasswordInput,
  UpdatePasswordResponse,
  WithdrawalResponse,
} from '@/types/mypage';

export function fetchAccount(): Promise<AccountInformation> {
  return mypageFetch<AccountInformation>('/api/mypage/account');
}

export function updateAccount(input: UpdateAccountInput): Promise<AccountInformation> {
  return mypageFetch<AccountInformation>('/api/mypage/account', {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function updatePassword(input: UpdatePasswordInput): Promise<UpdatePasswordResponse> {
  return mypageFetch<UpdatePasswordResponse>('/api/mypage/account/password', {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function fetchSubscription(): Promise<SubscriptionInformation> {
  return mypageFetch<SubscriptionInformation>('/api/mypage/subscription');
}

export function withdrawAccount(currentPassword: string): Promise<WithdrawalResponse> {
  return mypageFetch<WithdrawalResponse>('/api/mypage/account', {
    method: 'DELETE',
    body: JSON.stringify({ currentPassword }),
  });
}
