import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function getAllLlmModels() {
  return prisma.llmModel.findMany({
    orderBy: { name: 'asc' },
  });
}

export async function getActiveLlmModels() {
  return prisma.llmModel.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
  });
}

export async function getDefaultLlmModel() {
  return prisma.llmModel.findFirst({
    where: { isDefault: true, isActive: true },
  });
}

export async function createLlmModel(name: string, modelId: string, isDefault = false) {
  if (isDefault) {
    return prisma.$transaction(async (tx) => {
      await tx.llmModel.updateMany({ data: { isDefault: false } });
      return tx.llmModel.create({
        data: { name, modelId, isDefault: true, isActive: true },
      });
    });
  }

  return prisma.llmModel.create({
    data: { name, modelId },
  });
}

export async function updateLlmModel(
  id: number,
  data: { name?: string; modelId?: string; isActive?: boolean; isDefault?: boolean },
) {
  const updateData = { ...data };

  if (updateData.isDefault === true) {
    updateData.isActive = true;
  }

  if (updateData.isActive === false) {
    updateData.isDefault = false;
  }

  if (updateData.isDefault === true) {
    return prisma.$transaction(async (tx) => {
      await tx.llmModel.updateMany({
        where: { id: { not: id } },
        data: { isDefault: false },
      });
      return tx.llmModel.update({
        where: { id },
        data: updateData,
      });
    });
  }

  return prisma.llmModel.update({
    where: { id },
    data: updateData,
  });
}

export async function softDeleteLlmModels(modelIds: number[]) {
  return prisma.llmModel.updateMany({
    where: { id: { in: modelIds } },
    data: { isActive: false, isDefault: false },
  });
}
