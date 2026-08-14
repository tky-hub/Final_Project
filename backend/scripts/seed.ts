import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { seedData, validateSeedData } from '../src/seed/seed-data';

async function main(): Promise<void> {
  validateSeedData();

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL is required');

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });

  try {
    await prisma.$transaction(
      async (tx) => {
        for (const category of seedData.categories) {
          await tx.category.upsert({
            where: { id: category.id },
            create: category,
            update: { name: category.name, sortOrder: category.sortOrder },
          });
        }

        for (const mountain of seedData.mountains) {
          const {
            recommendationEligible: _recommendationEligible,
            searchAttributes,
            tags,
            ...mountainData
          } = mountain;
          await tx.mountain.upsert({
            where: { id: mountain.id },
            create: mountainData,
            update: mountainData,
          });
          await tx.mountainSearchAttributes.upsert({
            where: { mountainId: mountain.id },
            create: {
              mountainId: mountain.id,
              ...searchAttributes,
              verifiedAt: new Date(searchAttributes.verifiedAt),
            },
            update: {
              ...searchAttributes,
              verifiedAt: new Date(searchAttributes.verifiedAt),
            },
          });

          await tx.mountainTag.deleteMany({
            where: {
              mountainId: mountain.id,
              tagCode: { notIn: tags.map((tag) => tag.tagCode) },
            },
          });
          for (const tag of tags) {
            const tagData = { ...tag, verifiedAt: new Date(tag.verifiedAt) };
            await tx.mountainTag.upsert({
              where: { mountainId_tagCode: { mountainId: mountain.id, tagCode: tag.tagCode } },
              create: { mountainId: mountain.id, ...tagData },
              update: tagData,
            });
          }
        }

        for (const site of seedData.sacredSites) {
          await tx.sacredSite.upsert({ where: { id: site.id }, create: site, update: site });
        }
        for (const reference of seedData.mountainReferences) {
          const data = { ...reference, verifiedAt: new Date(reference.verifiedAt) };
          await tx.mountainReference.upsert({
            where: { id: reference.id },
            create: data,
            update: data,
          });
        }
        for (const reference of seedData.sacredSiteReferences) {
          const data = { ...reference, verifiedAt: new Date(reference.verifiedAt) };
          await tx.sacredSiteReference.upsert({
            where: { id: reference.id },
            create: data,
            update: data,
          });
        }
        for (const equipment of seedData.equipment) {
          await tx.equipment.upsert({
            where: { id: equipment.id },
            create: equipment,
            update: { name: equipment.name, icon: equipment.icon },
          });
        }
        for (const item of seedData.mountainEquipment) {
          await tx.mountainEquipment.upsert({ where: { id: item.id }, create: item, update: item });
        }
        for (const announcement of seedData.announcements) {
          const announcementData = {
            ...announcement,
            publishedAt: new Date(announcement.publishedAt),
          };
          await tx.announcement.upsert({
            where: { id: announcement.id },
            create: announcementData,
            update: announcementData,
          });
        }
      },
      {
        // MVPデータ全件を直列upsertするため、Prisma既定の5秒では環境によって不足する。
        timeout: 30_000,
      },
    );

    console.log(
      `Seed completed: ${seedData.mountains.length} mountains, ${seedData.sacredSites.length} sacred sites.`,
    );
    const missing = seedData.mountains.reduce(
      (counts, mountain) => {
        const attributes = mountain.searchAttributes;
        if (attributes.roundTripMinutes === null) counts.roundTripMinutes += 1;
        if (attributes.dayTripSuitable === null) counts.dayTripSuitable += 1;
        if (attributes.publicTransportAccess === null) counts.publicTransportAccess += 1;
        if (!attributes.sourceUrl) counts.sourceUrl += 1;
        if (!attributes.verifiedAt) counts.verifiedAt += 1;
        return counts;
      },
      {
        roundTripMinutes: 0,
        dayTripSuitable: 0,
        publicTransportAccess: 0,
        sourceUrl: 0,
        verifiedAt: 0,
      },
    );
    console.log('Missing mountain route fields:', missing);
  } finally {
    await prisma.$disconnect();
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'seed failed');
  process.exitCode = 1;
});
