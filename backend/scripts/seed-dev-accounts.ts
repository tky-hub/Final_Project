import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { hashPassword } from 'better-auth/crypto';
import { PrismaClient } from '../src/generated/prisma/client';

const DEV_ACCOUNTS = [
  {
    name: '一般ユーザー',
    email: 'user@meguri-musubi.test',
    password: 'MeguriUser2026!',
    role: 'user',
  },
  {
    name: '管理者',
    email: 'admin@meguri-musubi.test',
    password: 'MeguriAdmin2026!',
    role: 'admin',
  },
] as const;

async function main(): Promise<void> {
  const environment = process.env.NODE_ENV ?? 'development';
  const databaseUrl = process.env.DATABASE_URL;

  if (environment !== 'development') {
    throw new Error('seed:dev-accounts is restricted to the local development environment');
  }
  if (!databaseUrl) throw new Error('DATABASE_URL is required');

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });

  try {
    for (const account of DEV_ACCOUNTS) {
      const password = await hashPassword(account.password);

      await prisma.$transaction(async (transaction) => {
        const user = await transaction.user.upsert({
          where: { email: account.email },
          create: {
            id: randomUUID(),
            name: account.name,
            email: account.email,
            emailVerified: true,
            status: 'active',
            role: account.role,
          },
          update: {
            name: account.name,
            emailVerified: true,
            status: 'active',
            role: account.role,
          },
        });

        await transaction.userProfile.upsert({
          where: { userId: user.id },
          create: {
            userId: user.id,
            nickname: account.name,
          },
          update: {
            nickname: account.name,
          },
        });

        const credential = await transaction.account.findFirst({
          where: {
            userId: user.id,
            providerId: 'credential',
          },
          select: { id: true },
        });

        if (credential) {
          await transaction.account.update({
            where: { id: credential.id },
            data: {
              accountId: user.id,
              password,
            },
          });
        } else {
          await transaction.account.create({
            data: {
              id: randomUUID(),
              userId: user.id,
              accountId: user.id,
              providerId: 'credential',
              password,
            },
          });
        }

        await transaction.session.deleteMany({
          where: { userId: user.id },
        });
      });
    }

    console.log('Development login accounts are ready.');
    for (const account of DEV_ACCOUNTS) {
      console.log(`${account.role}: ${account.email} / ${account.password}`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'account seed failed');
  process.exitCode = 1;
});
