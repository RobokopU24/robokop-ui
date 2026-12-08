import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const userSelectWithoutSensitive = {
  id: true,
  email: true,
  createdAt: true,
  name: true,
  profilePicture: true,
  roleId: true,
  role: {
    include: { features: true },
  },
};

export async function getUserById(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    include: { role: { include: { features: true } } },
  });
}

export async function getUserByIdForProfile(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: userSelectWithoutSensitive,
  });
}

export async function getUserByIdWithWebauthn(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    include: { WebAuthnCredential: true },
  });
}

export async function getUserByIdWithWebauthnCount(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      ...userSelectWithoutSensitive,
      _count: {
        select: { WebAuthnCredential: true },
      },
    },
  });
}

export async function getUserByEmail(email: string) {
  return prisma.user.findUnique({ where: { email } });
}

export async function createUser(
  email: string,
  name: string | null,
  profilePicture: string | null,
) {
  const userRole = await prisma.roles.findUniqueOrThrow({ where: { roleName: 'User' } });
  return prisma.user.create({
    data: { email, name, profilePicture, roleId: userRole.id },
  });
}
