import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

interface DrugDiseasePair {
  drug_name: string;
  drug_id: string;
  disease_name: string;
  disease_id: string;
  score: number;
  known: boolean;
}

interface GetDrugDiseasePairsParams {
  sort?: {
    drug_name?: 'asc' | 'desc';
    disease_name?: 'asc' | 'desc';
    score?: 'asc' | 'desc';
    known?: 'asc' | 'desc';
  };
  filters?: {
    drug_name?: string;
    drug_id?: string;
    disease_name?: string;
    disease_id?: string;
  };
  pagination: {
    limit: number;
    offset: number;
  };
}

interface GetDrugDiseasePairsResult {
  rows: DrugDiseasePair[];
  num_of_results: number;
  limit: number;
  offset: number;
}

/**
 * Get drug-disease pairs with filtering, sorting, and pagination
 */
export async function getDrugDiseasePairs({
  sort,
  filters,
  pagination,
}: GetDrugDiseasePairsParams): Promise<GetDrugDiseasePairsResult> {
  const where = buildWhereClause(filters);
  const orderBy = buildOrderByClause(sort);

  const [rows, total] = await Promise.all([
    prisma.drugDiseasePair.findMany({
      where,
      orderBy,
      take: pagination.limit,
      skip: pagination.offset,
    }),
    prisma.drugDiseasePair.count({ where }),
  ]);

  const transformedRows: DrugDiseasePair[] = rows.map((row) => ({
    drug_name: row.drugName,
    drug_id: row.drugId,
    disease_name: row.diseaseName,
    disease_id: row.diseaseId,
    score: row.score,
    known: row.known,
  }));

  return {
    rows: transformedRows,
    num_of_results: total,
    ...pagination,
  };
}

function buildWhereClause(
  filters?: GetDrugDiseasePairsParams['filters'],
): Prisma.DrugDiseasePairWhereInput {
  if (!filters) return {};

  const where: Prisma.DrugDiseasePairWhereInput = {};

  if (filters.drug_name) {
    where.drugName = {
      contains: filters.drug_name,
      mode: 'insensitive',
    };
  }

  if (filters.drug_id) {
    where.drugId = {
      contains: filters.drug_id,
      mode: 'insensitive',
    };
  }

  if (filters.disease_name) {
    where.diseaseName = {
      contains: filters.disease_name,
      mode: 'insensitive',
    };
  }

  if (filters.disease_id) {
    where.diseaseId = {
      contains: filters.disease_id,
      mode: 'insensitive',
    };
  }

  return where;
}

function buildOrderByClause(
  sort?: GetDrugDiseasePairsParams['sort'],
): Prisma.DrugDiseasePairOrderByWithRelationInput[] {
  if (!sort) return [];

  const orderBy: Prisma.DrugDiseasePairOrderByWithRelationInput[] = [];

  const fieldMap: Record<string, keyof Prisma.DrugDiseasePairOrderByWithRelationInput> = {
    drug_name: 'drugName',
    disease_name: 'diseaseName',
    score: 'score',
    known: 'known',
  };

  for (const [column, direction] of Object.entries(sort)) {
    const prismaField = fieldMap[column];
    if (prismaField && ['asc', 'desc'].includes(direction)) {
      orderBy.push({ [prismaField]: direction });
    }
  }

  return orderBy;
}

export { prisma };
