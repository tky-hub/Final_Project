import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const ALLOWED_ENVIRONMENTS = new Set(['development', 'staging']);
const CONFIRMATION = 'PROMOTE_FIRST_ADMIN';

async function main(): Promise<void> {
  const environment = process.env.NODE_ENV ?? 'development';
  const databaseUrl = process.env.DATABASE_URL;
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();

  if (!ALLOWED_ENVIRONMENTS.has(environment)) {
    throw new Error('admin:bootstrap is restricted to development and staging');
  }
  if (!databaseUrl) throw new Error('DATABASE_URL is required');
  if (!email) throw new Error('BOOTSTRAP_ADMIN_EMAIL is required');
  if (process.env.BOOTSTRAP_ADMIN_CONFIRM !== CONFIRMATION) {
    throw new Error(`BOOTSTRAP_ADMIN_CONFIRM must be ${CONFIRMATION}`);
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });

  try {
    const [existingAdmin, target] = await Promise.all([
      prisma.user.findFirst({ where: { role: 'admin' }, select: { email: true } }),
      prisma.user.findUnique({
        where: { email },
        select: { id: true, emailVerified: true, status: true, role: true },
      }),
    ]);

    if (existingAdmin) {
      if (existingAdmin.email === email) {
        console.log(`${email} is already the administrator; no change was made.`);
        return;
      }
      throw new Error('an administrator already exists; use an audited operational process');
    }
    if (!target) throw new Error('the target user does not exist');
    if (!target.emailVerified) throw new Error('the target user must verify their email first');
    if (target.status !== 'active') throw new Error('the target user must be active');
    if (target.role !== 'user') throw new Error('the target user has an invalid role');

    await prisma.user.update({ where: { id: target.id }, data: { role: 'admin' } });
    console.log(`Promoted ${email} to admin.`);
  } finally {
    await prisma.$disconnect();
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'admin bootstrap failed');
  process.exitCode = 1;
});
