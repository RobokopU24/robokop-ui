import { PrismaClient } from '@prisma/client';
import { PromptType, PROMPT_TEMPLATES, PROMPT_TYPES, isPromptType } from '../constants/prompts';

const prisma = new PrismaClient();

export async function getDefaultPromptTemplates(): Promise<Record<PromptType, string>> {
  const overrides = await prisma.defaultPromptTemplate.findMany({
    where: {
      promptType: {
        in: Object.values(PROMPT_TYPES),
      },
    },
  });

  const mergedTemplates: Record<PromptType, string> = { ...PROMPT_TEMPLATES };

  for (const override of overrides) {
    if (isPromptType(override.promptType)) {
      mergedTemplates[override.promptType] = override.promptTemplate;
    }
  }

  return mergedTemplates;
}

export async function getDefaultPromptTemplate(promptType: PromptType): Promise<string> {
  const override = await prisma.defaultPromptTemplate.findUnique({
    where: { promptType },
    select: { promptTemplate: true },
  });

  return override?.promptTemplate ?? PROMPT_TEMPLATES[promptType];
}

export async function upsertDefaultPromptTemplate(promptType: PromptType, promptTemplate: string) {
  return prisma.defaultPromptTemplate.upsert({
    where: { promptType },
    update: { promptTemplate },
    create: { promptType, promptTemplate },
  });
}
