export type UserStatus = 'active' | 'withdrawn';
export type UserRole = 'user' | 'admin';

export type MypageSessionUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  status?: UserStatus;
  role?: UserRole;
};

export type MypageSession = {
  user: MypageSessionUser;
  session: {
    id: string;
    userId: string;
    expiresAt: Date | string;
  };
};

export type PublicProfile = {
  avatarUrl: string | null;
  nickname: string;
  bio: string | null;
  registeredAt: string;
  threadCount: number;
};

export type PublicUserProfile = {
  userId: string;
  nickname: string;
  avatarUrl: string | null;
  bio: string | null;
  profileRegistered: boolean;
};

export type UpdatePublicProfileInput = {
  nickname: string;
  bio: string | null;
};

export type AvatarUploadResponse = {
  avatarUrl: string;
};

export type AccountInformation = {
  name: string;
  email: string;
  passwordConfigured: boolean;
  updatedAt: string;
  emailChangePending: boolean;
};

export type UpdateAccountInput = {
  name: string;
  email: string;
};

export type UpdatePasswordInput = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export type UpdatePasswordResponse = {
  passwordChanged: boolean;
};

export type SubscriptionSummary = {
  plan: string;
  status: string;
  paymentMethodSummary: string | null;
  currentPeriodEnd: string | null;
};

export type SubscriptionInformation = {
  subscription: SubscriptionSummary | null;
};

export type WithdrawalResponse = {
  withdrawn: boolean;
};

export type ThreadSummary = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
};

export type PaginatedResponse<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
};
