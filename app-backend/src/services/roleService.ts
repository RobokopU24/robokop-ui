import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function getAllRoles() {
  return prisma.roles.findMany({
    where: { isActive: true },
    include: { features: { where: { isActive: true } } },
  });
}

export async function softDeleteRoles(roleIds: number[]) {
  return prisma.roles.updateMany({
    where: { id: { in: roleIds } },
    data: { isActive: false },
  });
}

export async function createRole(roleName: string, description: string, featureIds: number[]) {
  return prisma.roles.create({
    data: {
      roleName,
      description,
      features: {
        connect: featureIds.map((id) => ({ id })),
      },
    },
    include: { features: true },
  });
}

export async function updateRole(
  roleId: number,
  data: { roleName?: string; description?: string; featureIds?: number[] },
) {
  const updateData: {
    roleName?: string;
    description?: string;
    features?: { set: { id: number }[] };
  } = {};

  if (data.roleName) updateData.roleName = data.roleName;
  if (data.description) updateData.description = data.description;
  if (data.featureIds) {
    updateData.features = { set: data.featureIds.map((id) => ({ id })) };
  }

  return prisma.roles.update({
    where: { id: roleId },
    data: updateData,
    include: { features: true },
  });
}
