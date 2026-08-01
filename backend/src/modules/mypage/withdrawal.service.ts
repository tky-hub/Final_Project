import { Inject, Injectable } from '@nestjs/common';
import { AppException } from '../../common/exceptions/app-exception';
import { PrismaService } from '../../prisma/prisma.service';
import { ACCOUNT_AUTH, AccountAuthGateway } from './account-auth.port';
import { WithdrawAccountDto } from './dto/withdraw-account.dto';

const BLOCKING_SUBSCRIPTION_STATUSES = ['active', 'trialing', 'past_due'] as const;

@Injectable()
export class WithdrawalService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(ACCOUNT_AUTH)
    private readonly accountAuth: AccountAuthGateway,
  ) {}

  async withdraw(userId: string, dto: WithdrawAccountDto, headers: Headers): Promise<void> {
    await this.accountAuth.verifyPassword(headers, dto.currentPassword);

    await this.prisma.$transaction(async (transaction) => {
      const blockingSubscription = await transaction.subscription.findFirst({
        where: {
          userId,
          status: { in: [...BLOCKING_SUBSCRIPTION_STATUSES] },
        },
        select: { id: true, status: true },
      });

      if (blockingSubscription) {
        throw AppException.conflict('有効な契約があります。契約を解約してから退会してください');
      }

      const updated = await transaction.user.updateMany({
        where: {
          id: userId,
          status: 'active',
        },
        data: {
          status: 'withdrawn',
        },
      });

      if (updated.count !== 1) {
        throw AppException.conflict('このアカウントは既に退会済みです');
      }

      await transaction.session.deleteMany({
        where: { userId },
      });
    });
  }
}
