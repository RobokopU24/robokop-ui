import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface UserFilters {
  search?: string;
  roleId?: number;
  page?: number;
  limit?: number;
}

export async function getAllUsers(filters: UserFilters = {}) {
  const { search, roleId, page = 1, limit = 20 } = filters;
  const skip = (page - 1) * limit;

  const where: {
    OR?: {
      name?: { contains: string; mode: 'insensitive' };
      email?: { contains: string; mode: 'insensitive' };
    }[];
    roleId?: number;
    isActive: boolean;
  } = {
    isActive: true,
  };

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (roleId) {
    where.roleId = roleId;
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { role: true },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function updateUsersRole(userIds: string[], newRoleId: number) {
  return prisma.user.updateMany({
    where: { id: { in: userIds } },
    data: { roleId: newRoleId },
  });
}

export async function getRoleById(roleId: number) {
  return prisma.roles.findUnique({
    where: { id: roleId },
    include: { features: true },
  });
}

export async function softDeleteUsers(userIds: string[]) {
  return prisma.user.updateMany({
    where: { id: { in: userIds } },
    data: { isActive: false },
  });
}
