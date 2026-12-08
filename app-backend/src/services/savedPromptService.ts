import { PrismaClient } from '@prisma/client';
import { PromptType } from '../constants/prompts';

const prisma = new PrismaClient();

export async function createSavedPrompt(
  userId: string,
  name: string,
  promptType: PromptType,
  promptTemplate: string,
) {
  return prisma.savedPrompt.create({
    data: { userId, name, promptType, promptTemplate },
  });
}

export async function getSavedPrompts(userId: string, promptType?: PromptType) {
  return prisma.savedPrompt.findMany({
    where: {
      userId,
      ...(promptType ? { promptType } : {}),
    },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function getSavedPromptByIdAndUser(id: string, userId: string) {
  return prisma.savedPrompt.findFirst({
    where: { id, userId },
  });
}

export async function updateSavedPrompt(
  id: string,
  userId: string,
  data: { name?: string; promptTemplate?: string },
) {
  return prisma.savedPrompt.updateMany({
    where: { id, userId },
    data,
  });
}

export async function deleteSavedPrompt(id: string, userId: string) {
  return prisma.savedPrompt.deleteMany({
    where: { id, userId },
  });
}
