import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

function getExpiryDuration(expiry: '1d' | '7d' | '30d' | '90d'): number {
  const oneDayMs = 24 * 60 * 60 * 1000;

  switch (expiry) {
    case '1d':
      return oneDayMs;
    case '7d':
      return 7 * oneDayMs;
    case '30d':
      return 30 * oneDayMs;
    case '90d':
      return 90 * oneDayMs;
    default:
      throw new Error(`Unsupported expiry value: ${expiry}`);
  }
}

export async function createSavedQuery(userId: string, name: string | undefined, query: any) {
  return prisma.savedQuery.create({
    data: { userId, name, query },
  });
}

export async function getSavedQueries(userId: string) {
  return prisma.savedQuery.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getSavedQueryByIdAndReturnUserId(queryId: string) {
  return prisma.savedQuery.findUnique({
    where: { id: queryId },
    select: {
      id: true,
      userId: true,
    },
  });
}

export async function findQueriesByPredicate(predicate: string) {
  return prisma.$queryRaw<Array<any>>`
    SELECT * FROM "SavedQuery" sq WHERE EXISTS (
      SELECT 1 FROM jsonb_each(sq.query->'message'->'query_graph'->'edges') AS e(key, val)
      WHERE val->'predicates' ? ${predicate}
    )
  `;
}

export async function deleteSavedQuery(queryId: string) {
  return prisma.savedQuery.delete({
    where: { id: queryId },
  });
}

export async function createShareQuery(sharedQuery: any, expiry: '1d' | '7d' | '30d' | '90d') {
  return prisma.shareQuery.create({
    data: { query: sharedQuery, expiresAt: new Date(Date.now() + getExpiryDuration(expiry)) },
  });
}

export async function getBookmarkedQuery(queryId: string) {
  return prisma.savedQuery.findUnique({
    where: { id: queryId },
    select: { query: true },
  });
}

export async function getShareQuery(queryId: string) {
  return prisma.shareQuery.findUnique({
    where: { id: queryId },
    select: { query: true },
  });
}

export async function deleteExpiredShareQueries() {
  const now = new Date();
  console.log(now);
  await prisma.shareQuery.deleteMany({
    where: {
      expiresAt: {
        lt: now,
      },
    },
  });
}
