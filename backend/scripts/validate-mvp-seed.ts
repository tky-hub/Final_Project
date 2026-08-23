import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const ALLOWED_TAG_CODES = new Set(['autumn_leaves', 'scenic_view']);
const ALLOWED_TRANSPORT_ACCESS = new Set(['good', 'limited', 'none']);

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL is required');

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });

  try {
    const mountains = await prisma.mountain.findMany({
      where: { isPublished: true },
      select: {
        id: true,
        name: true,
        searchAttributes: true,
        tags: true,
      },
      orderBy: { id: 'asc' },
    });
    const problems: string[] = [];

    if (mountains.length === 0) problems.push('公開中の山が0件です。');

    for (const mountain of mountains) {
      const attributes = mountain.searchAttributes;
      const label = `${mountain.name} (${mountain.id})`;
      if (!attributes) {
        problems.push(`${label}: mountain_search_attributesがありません。`);
      } else {
        if (attributes.roundTripMinutes === null) {
          problems.push(`${label}: roundTripMinutesが未登録です。`);
        }
        if (attributes.dayTripSuitable === null) {
          problems.push(`${label}: dayTripSuitableが未登録です。`);
        }
        if (attributes.publicTransportAccess === null) {
          problems.push(`${label}: publicTransportAccessが未登録です。`);
        } else if (!ALLOWED_TRANSPORT_ACCESS.has(attributes.publicTransportAccess)) {
          problems.push(
            `${label}: publicTransportAccessが許可値ではありません (${attributes.publicTransportAccess})。`,
          );
        }
        if (!attributes.sourceUrl.trim()) {
          problems.push(`${label}: 構造化属性の根拠URLが空です。`);
        }
        if (Number.isNaN(attributes.verifiedAt.getTime())) {
          problems.push(`${label}: 構造化属性の確認日時が不正です。`);
        }
      }

      for (const tag of mountain.tags) {
        if (!ALLOWED_TAG_CODES.has(tag.tagCode)) {
          problems.push(`${label}: タグコードが許可値ではありません (${tag.tagCode})。`);
        }
        if (!tag.sourceUrl.trim()) problems.push(`${label}: ${tag.tagCode}の根拠URLが空です。`);
        if (Number.isNaN(tag.verifiedAt.getTime())) {
          problems.push(`${label}: ${tag.tagCode}の確認日時が不正です。`);
        }
      }
    }

    console.log(
      JSON.stringify(
        {
          publishedMountains: mountains.length,
          mountainsWithSearchAttributes: mountains.filter((mountain) => mountain.searchAttributes)
            .length,
          mountainTags: mountains.reduce((count, mountain) => count + mountain.tags.length, 0),
          allowedTagCodes: [...ALLOWED_TAG_CODES],
          problems: problems.length,
        },
        null,
        2,
      ),
    );

    if (problems.length > 0) throw new Error(problems.join('\n'));
  } finally {
    await prisma.$disconnect();
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'MVP seed validation failed');
  process.exitCode = 1;
});
