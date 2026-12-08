import { generatePastReleases } from '../src/services/releaseServices';
import { PrismaClient } from '@prisma/client';

const seedReleases = async () => {
  const prisma = new PrismaClient();
  const releases = await generatePastReleases();

  // Clear existing releases
  await prisma.releases.deleteMany({});

  // Insert new releases
  await prisma.releases.createMany({ data: releases });

  await prisma.$disconnect();
};

seedReleases()
  .then(() => {
    console.log('Releases seeded successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Error seeding releases:', error);
    process.exit(1);
  });
