import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function getAllFeatures() {
  return prisma.features.findMany({
    where: { isActive: true },
    include: { rolesAllowed: { where: { isActive: true } } },
  });
}

export async function updateFeatureRoles(featureId: number, roleIds: number[]) {
  return prisma.features.update({
    where: { id: featureId },
    data: {
      rolesAllowed: {
        set: roleIds.map((id) => ({ id })),
      },
    },
    include: { rolesAllowed: true },
  });
}

export async function createFeature(
  featureId: string,
  featureName: string,
  description: string,
  roleIds: number[],
) {
  return prisma.features.create({
    data: {
      featureId,
      featureName,
      description,
      rolesAllowed: {
        connect: roleIds.map((id) => ({ id })),
      },
    },
    include: { rolesAllowed: true },
  });
}

export async function softDeleteFeatures(featureIds: number[]) {
  return prisma.features.updateMany({
    where: { id: { in: featureIds } },
    data: { isActive: false },
  });
}
